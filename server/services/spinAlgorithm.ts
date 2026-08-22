import { supabase } from '../supabaseClient.js';

export interface SpinResult {
  teamId: number;
  gameId: number;
  gameName: string;
  gameIcon: string;
  gameColor: string;
  roundNumber: number;
  sliceIndex: number;
  totalGames: number;
}

// In-memory cache for fast active game lookup
let cachedActiveGames: { data: any[]; timestamp: number } | null = null;
const CACHE_TTL_MS = 15000; // 15 seconds cache

export function invalidateGameCache() {
  cachedActiveGames = null;
}

/**
 * Calculates fair game assignment using Supabase PostgreSQL with parallelized indexing:
 * 1. Previous Game Restriction (never repeat game played in immediately previous round)
 * 2. Fair distribution (favors games with lowest assignment count in current event)
 * 3. Fast O(1) Map indexing over all assignments
 */
export async function calculateFairSpin(
  eventId: number,
  roundId: number,
  roundNumber: number,
  teamId: number
): Promise<SpinResult> {
  // 1. Parallel fetch: active games, event assignments, and previous round (if roundNumber > 1)
  const isCacheValid = cachedActiveGames && (Date.now() - cachedActiveGames.timestamp < CACHE_TTL_MS);

  const gamesPromise = isCacheValid
    ? Promise.resolve({ data: cachedActiveGames!.data, error: null })
    : supabase
        .from('games')
        .select('id, game_name, icon, color')
        .eq('is_active', 1)
        .order('id', { ascending: true });

  const assignmentsPromise = supabase
    .from('assignments')
    .select('game_id, round_id, team_id')
    .eq('event_id', eventId);

  const prevRoundPromise = roundNumber > 1
    ? supabase
        .from('rounds')
        .select('id')
        .eq('event_id', eventId)
        .eq('round_number', roundNumber - 1)
        .maybeSingle()
    : Promise.resolve({ data: null, error: null });

  const [gamesRes, assignmentsRes, prevRoundRes] = await Promise.all([
    gamesPromise,
    assignmentsPromise,
    prevRoundPromise
  ]);

  const allGames = gamesRes.data;
  if (!allGames || allGames.length === 0) {
    throw new Error('No active games found in Supabase.');
  }

  // Update in-memory games cache
  if (!isCacheValid && allGames) {
    cachedActiveGames = { data: allGames, timestamp: Date.now() };
  }

  const allAssignments = assignmentsRes.data || [];
  const prevRound = prevRoundRes.data as any;

  // 2. Identify previous game played by this team in O(1) from assignments list
  let previousGameId: number | null = null;
  if (prevRound && prevRound.id) {
    const prevAssign = allAssignments.find(
      (a: any) => a.round_id === prevRound.id && a.team_id === teamId
    );
    if (prevAssign && prevAssign.game_id) {
      previousGameId = prevAssign.game_id;
    }
  }

  // 3. Fast O(1) Map-indexed distribution count per game in current event
  const countMap = new Map<number, number>();
  for (const g of (allGames as any[])) {
    countMap.set(g.id, 0);
  }
  for (const a of allAssignments) {
    if (a.game_id && countMap.has(a.game_id)) {
      countMap.set(a.game_id, (countMap.get(a.game_id) || 0) + 1);
    }
  }

  // 4. Filter candidate games enforcing Previous Game Restriction
  let candidates = (allGames as any[]).filter((g: any) => g.id !== previousGameId);
  if (candidates.length === 0) {
    candidates = allGames as any[];
  }

  // 5. Select game with lowest assignment count for fair distribution
  let minCount = Infinity;
  for (const c of candidates) {
    const cnt = countMap.get(c.id) || 0;
    if (cnt < minCount) {
      minCount = cnt;
    }
  }

  const bestCandidates = candidates.filter((c: any) => (countMap.get(c.id) || 0) === minCount);

  // Randomly pick one among best candidates
  const selectedGame = bestCandidates[Math.floor(Math.random() * bestCandidates.length)];

  // Calculate slice index
  const sliceIndex = (allGames as any[]).findIndex((g: any) => g.id === selectedGame.id);

  return {
    teamId,
    gameId: selectedGame.id,
    gameName: selectedGame.game_name,
    gameIcon: selectedGame.icon,
    gameColor: selectedGame.color,
    roundNumber,
    sliceIndex: sliceIndex >= 0 ? sliceIndex : 0,
    totalGames: allGames.length
  };
}

/**
 * Commits or updates the allocated game for a team in a round in Supabase DB
 */
export async function commitGameAssignment(
  eventId: number,
  roundId: number,
  teamId: number,
  gameId: number
) {
  // Parallel fetch: check existing assignment, and fetch team & game metadata
  const [{ data: existing }, { data: team }, { data: game }] = await Promise.all([
    supabase
      .from('assignments')
      .select('id')
      .eq('round_id', roundId)
      .eq('team_id', teamId)
      .maybeSingle(),
    supabase.from('teams').select('team_name').eq('id', teamId).single(),
    supabase.from('games').select('game_name, icon, color').eq('id', gameId).single()
  ]);

  let assignmentId: number;

  if (existing) {
    await supabase
      .from('assignments')
      .update({
        game_id: gameId,
        assigned_at: new Date().toISOString()
      })
      .eq('id', (existing as any).id);
    assignmentId = (existing as any).id;
  } else {
    const { data: inserted, error: insErr } = await supabase
      .from('assignments')
      .insert({
        event_id: eventId,
        round_id: roundId,
        team_id: teamId,
        game_id: gameId
      })
      .select('id')
      .single();

    if (insErr) {
      throw new Error(`Failed to save assignment in Supabase: ${insErr.message}`);
    }
    assignmentId = (inserted as any).id;
  }

  return {
    id: assignmentId,
    round_id: roundId,
    team_id: teamId,
    game_id: gameId,
    team_name: (team as any)?.team_name || 'Team',
    game_name: (game as any)?.game_name || 'Game',
    icon: (game as any)?.icon || 'gamepad',
    color: (game as any)?.color || '#4285F4'
  };
}
