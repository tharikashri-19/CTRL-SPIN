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

/**
 * Calculates fair game assignment using Supabase PostgreSQL:
 * 1. Previous Game Restriction (never repeat game played in immediately previous round)
 * 2. Fair distribution (favors games with lowest assignment count in current event)
 * 3. Only chooses among active games
 */
export async function calculateFairSpin(
  eventId: number,
  roundId: number,
  roundNumber: number,
  teamId: number
): Promise<SpinResult> {
  // 1. Fetch active games from Supabase
  const { data: allGames, error: gamesErr } = await supabase
    .from('games')
    .select('id, game_name, icon, color')
    .eq('is_active', 1)
    .order('id', { ascending: true });

  if (gamesErr || !allGames || allGames.length === 0) {
    throw new Error('No active games found in Supabase.');
  }

  // 2. Find immediately previous game played by this team in round_number - 1
  let previousGameId: number | null = null;
  if (roundNumber > 1) {
    const { data: prevRound } = await supabase
      .from('rounds')
      .select('id')
      .eq('event_id', eventId)
      .eq('round_number', roundNumber - 1)
      .maybeSingle();

    if (prevRound) {
      const { data: prevAssign } = await supabase
        .from('assignments')
        .select('game_id')
        .eq('round_id', (prevRound as any).id)
        .eq('team_id', teamId)
        .maybeSingle();

      if (prevAssign) {
        previousGameId = (prevAssign as any).game_id;
      }
    }
  }

  // 3. Calculate total distribution counts per game in current event from Supabase
  const { data: assignments } = await supabase
    .from('assignments')
    .select('game_id')
    .eq('event_id', eventId);

  const countMap = new Map<number, number>();
  for (const g of (allGames as any[])) {
    countMap.set(g.id, 0);
  }
  if (assignments) {
    for (const a of (assignments as any[])) {
      if (a.game_id && countMap.has(a.game_id)) {
        countMap.set(a.game_id, (countMap.get(a.game_id) || 0) + 1);
      }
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
  // Check if assignment already exists
  const { data: existing } = await supabase
    .from('assignments')
    .select('id')
    .eq('round_id', roundId)
    .eq('team_id', teamId)
    .maybeSingle();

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

  // Fetch team & game details from Supabase
  const [{ data: team }, { data: game }] = await Promise.all([
    supabase.from('teams').select('team_name').eq('id', teamId).single(),
    supabase.from('games').select('game_name, icon, color').eq('id', gameId).single()
  ]);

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
