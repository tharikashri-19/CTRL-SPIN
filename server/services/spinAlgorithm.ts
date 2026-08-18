import db from '../db.js';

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
 * Calculates fair game assignment following event rules:
 * 1. Previous Game Restriction (never repeat game played in immediately previous round)
 * 2. Fair distribution (favors games with lowest assignment count in current event)
 * 3. Only chooses among active games
 * (Does not commit to DB immediately, allowing re-spins)
 */
export function calculateFairSpin(eventId: number, roundId: number, roundNumber: number, teamId: number): SpinResult {
  // 1. Get all active games for event
  const allGames = db.prepare(`
    SELECT id, game_name, icon, color
    FROM games
    WHERE event_id = ? AND is_active = 1
    ORDER BY id ASC
  `).all(eventId) as { id: number; game_name: string; icon: string; color: string }[];

  if (allGames.length === 0) {
    throw new Error('No active games found for this event.');
  }

  // 2. Find immediately previous game played by this team in round_number - 1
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

  // 3. Calculate total distribution counts per game in current event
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

  // 4. Filter candidate games enforcing Previous Game Restriction
  let candidates = allGames.filter(g => g.id !== previousGameId);

  // Fallback if all games excluded
  if (candidates.length === 0) {
    candidates = allGames;
  }

  // 5. Select game with lowest assignment count for fair distribution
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

  // Calculate slice index in order of allGames array
  const sliceIndex = allGames.findIndex(g => g.id === selectedGame.id);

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
 * Commits or updates the allocated game for a team in a round in DB
 */
export function commitGameAssignment(eventId: number, roundId: number, teamId: number, gameId: number) {
  // Check if assignment already exists
  const existing = db.prepare(`
    SELECT id FROM assignments WHERE round_id = ? AND team_id = ?
  `).get(roundId, teamId) as { id: number } | undefined;

  let assignmentId: number;

  if (existing) {
    // Update existing assignment (handles re-spins)
    db.prepare(`
      UPDATE assignments
      SET game_id = ?, assigned_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(gameId, existing.id);
    assignmentId = existing.id;
  } else {
    // Insert new assignment
    const stmt = db.prepare(`
      INSERT INTO assignments (event_id, round_id, team_id, game_id)
      VALUES (?, ?, ?, ?)
    `);
    const info = stmt.run(eventId, roundId, teamId, gameId);
    assignmentId = Number(info.lastInsertRowid);
  }

  // Get details
  const details = db.prepare(`
    SELECT a.id, a.round_id, a.team_id, a.game_id, t.team_name, g.game_name, g.icon, g.color
    FROM assignments a
    JOIN teams t ON a.team_id = t.id
    JOIN games g ON a.game_id = g.id
    WHERE a.id = ?
  `).get(assignmentId) as any;

  return details;
}
