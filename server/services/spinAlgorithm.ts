import db from '../db.js';

export interface SpinResult {
  assignmentId: number;
  teamId: number;
  gameId: number;
  gameName: string;
  gameIcon: string;
  gameColor: string;
  roundNumber: number;
  sliceIndex: number;
  totalGames: number;
}

export function generateGameAssignment(eventId: number, roundId: number, roundNumber: number, teamId: number): SpinResult {
  // 1. Check if team already assigned in current round
  const existing = db.prepare(`
    SELECT a.id, g.id as gameId, g.game_name as gameName, g.icon as gameIcon, g.color as gameColor
    FROM assignments a
    JOIN games g ON a.game_id = g.id
    WHERE a.round_id = ? AND a.team_id = ?
  `).get(roundId, teamId) as any;

  if (existing) {
    throw new Error(`Team has already received a game for Round ${roundNumber}.`);
  }

  // 2. Get all active games for event
  const allGames = db.prepare(`
    SELECT id, game_name, icon, color
    FROM games
    WHERE event_id = ? AND is_active = 1
    ORDER BY id ASC
  `).all(eventId) as { id: number; game_name: string; icon: string; color: string }[];

  if (allGames.length === 0) {
    throw new Error('No active games found for this event.');
  }

  // 3. Find immediately previous game played by this team (round_number - 1)
  let previousGameId: number | null = null;
  if (roundNumber > 1) {
    const prevRound = db.prepare(`
      SELECT id FROM rounds WHERE event_id = ? AND round_number = ?
    `).get(eventId, roundNumber - 1) as { id: number } | undefined;

    if (prevRound) {
      const prevAssignment = db.prepare(`
        SELECT game_id FROM assignments WHERE round_id = ? AND team_id = ?
      `).get(prevRound.id, teamId) as { game_id: number } | undefined;

      if (prevAssignment) {
        previousGameId = prevAssignment.game_id;
      }
    }
  }

  // 4. Calculate total distribution counts per game in current event
  const gameCountsRaw = db.prepare(`
    SELECT game_id, COUNT(*) as count
    FROM assignments
    WHERE event_id = ?
    GROUP BY game_id
  `).all(eventId) as { game_id: number; count: number }[];

  const countMap = new Map<number, number>();
  for (const g of allGames) {
    countMap.set(g.id, 0);
  }
  for (const r of gameCountsRaw) {
    countMap.set(r.game_id, Number(r.count));
  }

  // 5. Filter candidate games enforcing Previous Game Restriction
  let candidates = allGames.filter(g => g.id !== previousGameId);

  // Fallback if all games excluded (e.g. only 1 active game)
  if (candidates.length === 0) {
    candidates = allGames;
  }

  // 6. Select game with lowest assignment count for fair distribution
  let minCount = Infinity;
  for (const c of candidates) {
    const cnt = countMap.get(c.id) || 0;
    if (cnt < minCount) {
      minCount = cnt;
    }
  }

  const bestCandidates = candidates.filter(c => (countMap.get(c.id) || 0) === minCount);

  // Randomly pick one among best candidates
  const selectedGame = bestCandidates[Math.floor(Math.random() * bestCandidates.length)];

  // 7. Atomic DB insert
  const stmt = db.prepare(`
    INSERT INTO assignments (event_id, round_id, team_id, game_id)
    VALUES (?, ?, ?, ?)
  `);
  const info = stmt.run(eventId, roundId, teamId, selectedGame.id);

  // Calculate slice index in order of allGames array
  const sliceIndex = allGames.findIndex(g => g.id === selectedGame.id);

  return {
    assignmentId: Number(info.lastInsertRowid),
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
