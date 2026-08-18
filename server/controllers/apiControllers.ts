import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../db.js';
import { JWT_SECRET } from '../middleware/auth.js';
import { calculateFairSpin, commitGameAssignment } from '../services/spinAlgorithm.js';
import { broadcastEvent } from '../socket/socketHandler.js';

// Helper to get main event
export function getActiveEvent() {
  return db.prepare('SELECT * FROM events ORDER BY id ASC LIMIT 1').get() as any;
}

// ----------------------------------------------------
// AUTH CONTROLLER
// ----------------------------------------------------
export function adminLogin(req: Request, res: Response) {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required.' });
  }

  const admin = db.prepare('SELECT * FROM admins WHERE username = ?').get(username) as any;
  if (!admin) {
    return res.status(401).json({ error: 'Invalid admin credentials.' });
  }

  const isMatch = bcrypt.compareSync(password, admin.password_hash);
  if (!isMatch) {
    return res.status(401).json({ error: 'Invalid admin credentials.' });
  }

  const token = jwt.sign({ id: admin.id, username: admin.username }, JWT_SECRET, { expiresIn: '24h' });
  return res.json({ token, admin: { id: admin.id, username: admin.username } });
}

export function getAdminMe(req: Request, res: Response) {
  const adminReq = req as any;
  return res.json({ admin: adminReq.admin });
}

// ----------------------------------------------------
// EVENT CONTROLLER
// ----------------------------------------------------
export function getEventStatus(req: Request, res: Response) {
  const event = getActiveEvent();
  if (!event) {
    return res.status(444).json({ error: 'No event initialized.' });
  }

  const teamsCount = db.prepare('SELECT COUNT(*) as count FROM teams WHERE event_id = ?').get(event.id) as any;
  const gamesCount = db.prepare('SELECT COUNT(*) as count FROM games WHERE event_id = ? AND is_active = 1').get(event.id) as any;
  const completedRounds = db.prepare('SELECT COUNT(*) as count FROM rounds WHERE event_id = ? AND status = "COMPLETED"').get(event.id) as any;
  const currentRound = db.prepare('SELECT * FROM rounds WHERE event_id = ? AND status = "ACTIVE" ORDER BY round_number DESC LIMIT 1').get(event.id) as any;

  return res.json({
    event,
    stats: {
      teams: teamsCount ? teamsCount.count : 0,
      games: gamesCount ? gamesCount.count : 0,
      completedRounds: completedRounds ? completedRounds.count : 0,
      currentRoundNumber: currentRound ? currentRound.round_number : (completedRounds ? completedRounds.count : 0)
    },
    currentRound
  });
}

export function startEvent(req: Request, res: Response) {
  const event = getActiveEvent();
  if (!event) return res.status(404).json({ error: 'Event not found' });

  if (event.status === 'LIVE' || event.status === 'ROUND_ACTIVE' || event.status === 'SCORING') {
    return res.status(400).json({ error: 'Event is already live.' });
  }

  if (event.status === 'EVENT_ENDED') {
    return res.status(400).json({ error: 'Cannot start an ended event.' });
  }

  db.prepare(`
    UPDATE events
    SET status = 'LIVE', started_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(event.id);

  db.prepare('INSERT INTO activity_logs (event_id, action, details) VALUES (?, ?, ?)').run(
    event.id, 'EVENT_STARTED', 'Admin started the competition'
  );

  broadcastEvent('EVENT_UPDATED', { status: 'LIVE' });
  return res.json({ message: 'Event started successfully', status: 'LIVE' });
}

export function endEvent(req: Request, res: Response) {
  const event = getActiveEvent();
  if (!event) return res.status(404).json({ error: 'Event not found' });

  if (event.status === 'EVENT_ENDED') {
    return res.status(400).json({ error: 'Event has already been ended.' });
  }

  // Mark current round as completed if scoring
  db.prepare('UPDATE rounds SET status = "COMPLETED", completed_at = CURRENT_TIMESTAMP WHERE event_id = ? AND status = "ACTIVE"').run(event.id);

  db.prepare(`
    UPDATE events
    SET status = 'EVENT_ENDED', ended_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(event.id);

  db.prepare('INSERT INTO activity_logs (event_id, action, details) VALUES (?, ?, ?)').run(
    event.id, 'EVENT_ENDED', 'Admin permanently ended the competition'
  );

  // Fetch final leaderboard
  const finalLeaderboard = getLeaderboardData(event.id);

  broadcastEvent('EVENT_ENDED', { finalLeaderboard, winner: finalLeaderboard[0] || null });
  return res.json({ message: 'Event ended successfully', status: 'EVENT_ENDED', winner: finalLeaderboard[0] || null });
}

export function resetEvent(req: Request, res: Response) {
  const event = getActiveEvent();
  if (!event) return res.status(404).json({ error: 'Event not found' });

  // Delete assignments, scores, rounds
  db.prepare('DELETE FROM scores WHERE event_id = ?').run(event.id);
  db.prepare('DELETE FROM assignments WHERE event_id = ?').run(event.id);
  db.prepare('DELETE FROM rounds WHERE event_id = ?').run(event.id);

  db.prepare(`
    UPDATE events
    SET status = 'READY', started_at = NULL, ended_at = NULL
    WHERE id = ?
  `).run(event.id);

  db.prepare('INSERT INTO activity_logs (event_id, action, details) VALUES (?, ?, ?)').run(
    event.id, 'EVENT_RESET', 'Admin reset event test data'
  );

  broadcastEvent('EVENT_RESET', {});
  return res.json({ message: 'Event test data reset successfully.' });
}

export function updateEventSettings(req: Request, res: Response) {
  const event = getActiveEvent();
  if (!event) return res.status(404).json({ error: 'Event not found' });

  const { eventName, description, rules, minGameAssignments, minScore, maxScore } = req.body;

  db.prepare(`
    UPDATE events
    SET event_name = COALESCE(?, event_name),
        description = COALESCE(?, description),
        rules = COALESCE(?, rules),
        min_game_assignments = COALESCE(?, min_game_assignments),
        min_score = COALESCE(?, min_score),
        max_score = COALESCE(?, max_score)
    WHERE id = ?
  `).run(eventName, description, rules, minGameAssignments, minScore, maxScore, event.id);

  broadcastEvent('EVENT_UPDATED', { settings: req.body });
  return res.json({ message: 'Settings updated successfully' });
}

// ----------------------------------------------------
// TEAM CONTROLLER
// ----------------------------------------------------
export function getTeams(req: Request, res: Response) {
  const event = getActiveEvent();
  if (!event) return res.status(404).json({ error: 'Event not found' });

  const teams = db.prepare(`
    SELECT 
      t.id, 
      t.team_name, 
      t.created_at,
      COALESCE(SUM(s.points), 0) as totalScore,
      COUNT(DISTINCT s.round_id) as roundsPlayed
    FROM teams t
    LEFT JOIN scores s ON t.id = s.team_id AND s.event_id = ?
    WHERE t.event_id = ?
    GROUP BY t.id
    ORDER BY totalScore DESC, t.team_name ASC
  `).all(event.id, event.id);

  return res.json(teams);
}

export function createTeam(req: Request, res: Response) {
  const event = getActiveEvent();
  if (!event) return res.status(404).json({ error: 'Event not found' });

  const { teamName } = req.body;
  if (!teamName || !teamName.trim()) {
    return res.status(400).json({ error: 'Team name is required.' });
  }

  const info = db.prepare('INSERT INTO teams (event_id, team_name) VALUES (?, ?)').run(event.id, teamName.trim());
  
  broadcastEvent('TEAMS_UPDATED', {});
  return res.json({ id: Number(info.lastInsertRowid), team_name: teamName.trim(), totalScore: 0, roundsPlayed: 0 });
}

export function updateTeam(req: Request, res: Response) {
  const { id } = req.params;
  const { teamName } = req.body;
  if (!teamName || !teamName.trim()) {
    return res.status(400).json({ error: 'Team name is required.' });
  }

  db.prepare('UPDATE teams SET team_name = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(teamName.trim(), id);
  broadcastEvent('TEAMS_UPDATED', {});
  return res.json({ message: 'Team updated successfully' });
}

export function deleteTeam(req: Request, res: Response) {
  const { id } = req.params;
  db.prepare('DELETE FROM teams WHERE id = ?').run(id);
  broadcastEvent('TEAMS_UPDATED', {});
  return res.json({ message: 'Team deleted successfully' });
}

export function getTeamHistory(req: Request, res: Response) {
  const { id } = req.params;
  const team = db.prepare('SELECT * FROM teams WHERE id = ?').get(id) as any;
  if (!team) return res.status(404).json({ error: 'Team not found' });

  const history = db.prepare(`
    SELECT 
      r.round_number as roundNumber,
      g.game_name as gameName,
      g.icon as gameIcon,
      g.color as gameColor,
      COALESCE(s.points, 0) as points,
      a.assigned_at as assignedAt
    FROM rounds r
    LEFT JOIN assignments a ON r.id = a.round_id AND a.team_id = ?
    LEFT JOIN games g ON a.game_id = g.id
    LEFT JOIN scores s ON r.id = s.round_id AND s.team_id = ?
    WHERE r.event_id = ?
    ORDER BY r.round_number ASC
  `).all(id, id, team.event_id);

  const total = db.prepare('SELECT COALESCE(SUM(points), 0) as totalScore FROM scores WHERE team_id = ?').get(id) as any;

  return res.json({
    team,
    totalScore: total ? total.totalScore : 0,
    history
  });
}

// ----------------------------------------------------
// GAME CONTROLLER
// ----------------------------------------------------
export function getGames(req: Request, res: Response) {
  const event = getActiveEvent();
  if (!event) return res.status(404).json({ error: 'Event not found' });

  const games = db.prepare('SELECT * FROM games WHERE event_id = ? ORDER BY id ASC').all(event.id);
  return res.json(games);
}

export function updateGame(req: Request, res: Response) {
  const { id } = req.params;
  const { gameName, icon, color } = req.body;
  if (!gameName || !gameName.trim()) {
    return res.status(400).json({ error: 'Game name is required.' });
  }

  db.prepare(`
    UPDATE games
    SET game_name = ?, icon = COALESCE(?, icon), color = COALESCE(?, color), updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(gameName.trim(), icon, color, id);

  broadcastEvent('GAMES_UPDATED', {});
  return res.json({ message: 'Game updated successfully' });
}

// ----------------------------------------------------
// ROUND CONTROLLER
// ----------------------------------------------------
export function getRounds(req: Request, res: Response) {
  const event = getActiveEvent();
  if (!event) return res.status(404).json({ error: 'Event not found' });

  const rounds = db.prepare('SELECT * FROM rounds WHERE event_id = ? ORDER BY round_number ASC').all(event.id);
  return res.json(rounds);
}

export function getCurrentRound(req: Request, res: Response) {
  const event = getActiveEvent();
  if (!event) return res.status(404).json({ error: 'Event not found' });

  const activeRound = db.prepare('SELECT * FROM rounds WHERE event_id = ? AND status = "ACTIVE" ORDER BY round_number DESC LIMIT 1').get(event.id) as any;
  const allTeams = db.prepare('SELECT id, team_name FROM teams WHERE event_id = ? ORDER BY id ASC').all(event.id) as any[];

  if (!activeRound) {
    return res.json({
      activeRound: null,
      eventStatus: event.status,
      allTeams,
      assignments: [],
      scores: []
    });
  }

  const assignments = db.prepare(`
    SELECT a.id, a.team_id, a.game_id, t.team_name, g.game_name, g.icon, g.color
    FROM assignments a
    JOIN teams t ON a.team_id = t.id
    JOIN games g ON a.game_id = g.id
    WHERE a.round_id = ?
  `).all(activeRound.id) as any[];

  const scores = db.prepare(`
    SELECT s.id, s.team_id, s.points, t.team_name
    FROM scores s
    JOIN teams t ON s.team_id = t.id
    WHERE s.round_id = ?
  `).all(activeRound.id) as any[];

  return res.json({
    activeRound,
    eventStatus: event.status,
    allTeams,
    assignments,
    scores
  });
}

export function startNewRound(req: Request, res: Response) {
  const event = getActiveEvent();
  if (!event) return res.status(404).json({ error: 'Event not found' });

  if (event.status === 'EVENT_ENDED') {
    return res.status(400).json({ error: 'Cannot create a new round after the event has ended.' });
  }

  // Find max round number
  const maxRound = db.prepare('SELECT MAX(round_number) as maxNum FROM rounds WHERE event_id = ?').get(event.id) as any;
  const newRoundNumber = (maxRound && maxRound.maxNum !== null) ? maxRound.maxNum + 1 : 1;

  // Mark old rounds completed
  db.prepare('UPDATE rounds SET status = "COMPLETED", completed_at = CURRENT_TIMESTAMP WHERE event_id = ? AND status = "ACTIVE"').run(event.id);

  // Insert new round
  const info = db.prepare(`
    INSERT INTO rounds (event_id, round_number, status)
    VALUES (?, ?, 'ACTIVE')
  `).run(event.id, newRoundNumber);

  // Update event status if READY/LIVE
  db.prepare('UPDATE events SET status = "ROUND_ACTIVE" WHERE id = ?').run(event.id);

  db.prepare('INSERT INTO activity_logs (event_id, action, details) VALUES (?, ?, ?)').run(
    event.id, 'ROUND_STARTED', `Admin started Round ${newRoundNumber}`
  );

  const newRound = { id: Number(info.lastInsertRowid), round_number: newRoundNumber, status: 'ACTIVE' };

  broadcastEvent('ROUND_STARTED', { roundNumber: newRoundNumber, round: newRound });
  return res.json({ message: `Round ${newRoundNumber} started!`, round: newRound });
}

// ----------------------------------------------------
// SPIN CONTROLLER
// ----------------------------------------------------
export function spinWheel(req: Request, res: Response) {
  const event = getActiveEvent();
  if (!event) return res.status(404).json({ error: 'Event not found' });

  if (event.status === 'EVENT_ENDED') {
    return res.status(400).json({ error: 'Event has ended. Spinning is disabled.' });
  }

  const { teamId, autoCommit } = req.body;
  if (!teamId) {
    return res.status(400).json({ error: 'Team ID is required.' });
  }

  const currentRound = db.prepare('SELECT * FROM rounds WHERE event_id = ? AND status = "ACTIVE" ORDER BY round_number DESC LIMIT 1').get(event.id) as any;
  if (!currentRound) {
    return res.status(400).json({ error: 'No active round found. Please start a round first in Round Control.' });
  }

  try {
    const result = calculateFairSpin(event.id, currentRound.id, currentRound.round_number, Number(teamId));

    // If autoCommit is requested, save immediately
    if (autoCommit) {
      commitGameAssignment(event.id, currentRound.id, Number(teamId), result.gameId);
      broadcastEvent('TEAM_SPUN', {
        teamId: Number(teamId),
        roundNumber: currentRound.round_number,
        gameName: result.gameName,
        gameColor: result.gameColor
      });
    }

    return res.json(result);
  } catch (err: any) {
    return res.status(400).json({ error: err.message || 'Spin failed.' });
  }
}

export function assignTeamGame(req: Request, res: Response) {
  const event = getActiveEvent();
  if (!event) return res.status(404).json({ error: 'Event not found' });

  const { roundId, teamId, gameId } = req.body;
  if (!teamId || !gameId) {
    return res.status(400).json({ error: 'teamId and gameId are required.' });
  }

  const currentRound = roundId
    ? db.prepare('SELECT * FROM rounds WHERE id = ?').get(roundId) as any
    : db.prepare('SELECT * FROM rounds WHERE event_id = ? AND status = "ACTIVE" ORDER BY round_number DESC LIMIT 1').get(event.id) as any;

  if (!currentRound) {
    return res.status(400).json({ error: 'Active round not found.' });
  }

  try {
    const assignment = commitGameAssignment(event.id, currentRound.id, Number(teamId), Number(gameId));

    db.prepare('INSERT INTO activity_logs (event_id, action, details) VALUES (?, ?, ?)').run(
      event.id, 'TEAM_ASSIGNED', `Team ${assignment.team_name} assigned ${assignment.game_name} for Round ${currentRound.round_number}`
    );

    broadcastEvent('TEAM_SPUN', {
      teamId: Number(teamId),
      roundNumber: currentRound.round_number,
      gameName: assignment.game_name,
      gameColor: assignment.color
    });

    return res.json({ message: 'Assignment confirmed and saved to database.', assignment });
  } catch (err: any) {
    return res.status(400).json({ error: err.message || 'Failed to save assignment.' });
  }
}

// ----------------------------------------------------
// SCORE CONTROLLER
// ----------------------------------------------------
export function saveScore(req: Request, res: Response) {
  const event = getActiveEvent();
  if (!event) return res.status(404).json({ error: 'Event not found' });

  const { roundId, teamId, points } = req.body;
  if (roundId === undefined || teamId === undefined || points === undefined) {
    return res.status(400).json({ error: 'roundId, teamId, and points are required.' });
  }

  const numericPoints = parseInt(points, 10);
  if (isNaN(numericPoints)) {
    return res.status(400).json({ error: 'Score must be a valid integer.' });
  }

  if (event.min_score !== null && numericPoints < event.min_score) {
    return res.status(400).json({ error: `Score cannot be less than minimum allowed (${event.min_score}).` });
  }

  if (event.max_score !== null && numericPoints > event.max_score) {
    return res.status(400).json({ error: `Score cannot exceed maximum allowed (${event.max_score}).` });
  }

  // Insert or Replace
  db.prepare(`
    INSERT INTO scores (event_id, round_id, team_id, points)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(round_id, team_id) DO UPDATE SET points = excluded.points, updated_at = CURRENT_TIMESTAMP
  `).run(event.id, roundId, teamId, numericPoints);

  return res.json({ message: 'Score saved', teamId, points: numericPoints });
}

export function submitRoundScores(req: Request, res: Response) {
  const event = getActiveEvent();
  if (!event) return res.status(404).json({ error: 'Event not found' });

  const { roundId } = req.params;
  const round = db.prepare('SELECT * FROM rounds WHERE id = ? AND event_id = ?').get(roundId, event.id) as any;
  if (!round) {
    return res.status(404).json({ error: 'Round not found' });
  }

  // Ensure all teams have scores
  const allTeams = db.prepare('SELECT id, team_name FROM teams WHERE event_id = ?').all(event.id) as any[];
  const existingScores = db.prepare('SELECT team_id FROM scores WHERE round_id = ?').all(roundId) as any[];
  const scoredTeamIds = new Set(existingScores.map(s => s.team_id));

  const missingTeams = allTeams.filter(t => !scoredTeamIds.has(t.id));
  if (missingTeams.length > 0) {
    const missingNames = missingTeams.map(t => t.team_name).join(', ');
    return res.status(400).json({ error: `Cannot submit round. Scores missing for: ${missingNames}` });
  }

  // Mark round completed
  db.prepare('UPDATE rounds SET status = "COMPLETED", completed_at = CURRENT_TIMESTAMP WHERE id = ?').run(roundId);
  db.prepare('UPDATE events SET status = "ROUND_COMPLETED" WHERE id = ?').run(event.id);

  db.prepare('INSERT INTO activity_logs (event_id, action, details) VALUES (?, ?, ?)').run(
    event.id, 'ROUND_SUBMITTED', `Admin submitted scores for Round ${round.round_number}`
  );

  const updatedLeaderboard = getLeaderboardData(event.id);

  broadcastEvent('ROUND_SUBMITTED', {
    roundNumber: round.round_number,
    leaderboard: updatedLeaderboard,
    newLeader: updatedLeaderboard[0] || null
  });

  return res.json({
    message: `Round ${round.round_number} scores submitted!`,
    leaderboard: updatedLeaderboard
  });
}

// ----------------------------------------------------
// LEADERBOARD CONTROLLER
// ----------------------------------------------------
export function getLeaderboardData(eventId: number) {
  const rows = db.prepare(`
    SELECT 
      t.id as teamId,
      t.team_name as teamName,
      COALESCE(SUM(s.points), 0) as totalScore,
      COUNT(DISTINCT s.round_id) as roundsPlayed
    FROM teams t
    LEFT JOIN scores s ON t.id = s.team_id AND s.event_id = ?
    WHERE t.event_id = ?
    GROUP BY t.id
    ORDER BY totalScore DESC, t.team_name ASC
  `).all(eventId, eventId) as any[];

  // Attach per-round breakdown for each team
  for (const row of rows) {
    const roundBreakdown = db.prepare(`
      SELECT 
        r.round_number as roundNumber,
        g.game_name as gameName,
        g.icon as gameIcon,
        g.color as gameColor,
        COALESCE(s.points, 0) as points
      FROM rounds r
      LEFT JOIN assignments a ON r.id = a.round_id AND a.team_id = ?
      LEFT JOIN games g ON a.game_id = g.id
      LEFT JOIN scores s ON r.id = s.round_id AND s.team_id = ?
      WHERE r.event_id = ?
      ORDER BY r.round_number ASC
    `).all(row.teamId, row.teamId, eventId);

    row.rounds = roundBreakdown;
  }

  return rows;
}

export function getLeaderboard(req: Request, res: Response) {
  const event = getActiveEvent();
  if (!event) return res.status(404).json({ error: 'Event not found' });

  const leaderboard = getLeaderboardData(event.id);
  return res.json({ event, leaderboard });
}

export function getLeaderboardPreview(req: Request, res: Response) {
  const event = getActiveEvent();
  if (!event) return res.status(404).json({ error: 'Event not found' });

  const currentRound = db.prepare('SELECT * FROM rounds WHERE event_id = ? AND status = "ACTIVE" ORDER BY round_number DESC LIMIT 1').get(event.id) as any;
  if (!currentRound) {
    return res.status(400).json({ error: 'No active round to preview.' });
  }

  // Calculate current baseline scores (excluding active round)
  const baseline = db.prepare(`
    SELECT 
      t.id as teamId,
      t.team_name as teamName,
      COALESCE(SUM(s.points), 0) as currentTotal
    FROM teams t
    LEFT JOIN scores s ON t.id = s.team_id AND s.event_id = ? AND s.round_id != ?
    WHERE t.event_id = ?
    GROUP BY t.id
    ORDER BY currentTotal DESC, t.team_name ASC
  `).all(event.id, currentRound.id, event.id) as any[];

  const currentRankMap = new Map<number, number>();
  baseline.forEach((team, index) => {
    currentRankMap.set(team.teamId, index + 1);
  });

  // Calculate new totals including active round scores
  const newTotals = db.prepare(`
    SELECT 
      t.id as teamId,
      t.team_name as teamName,
      COALESCE(SUM(s.points), 0) as newTotal,
      (SELECT points FROM scores WHERE round_id = ? AND team_id = t.id) as currentRoundPoints
    FROM teams t
    LEFT JOIN scores s ON t.id = s.team_id AND s.event_id = ?
    WHERE t.event_id = ?
    GROUP BY t.id
    ORDER BY newTotal DESC, t.team_name ASC
  `).all(currentRound.id, event.id, event.id) as any[];

  const preview = newTotals.map((team, index) => {
    const newRank = index + 1;
    const currentRank = currentRankMap.get(team.teamId) || newRank;
    const rankDelta = currentRank - newRank; // positive = moved up, negative = moved down

    return {
      teamId: team.teamId,
      teamName: team.teamName,
      currentRank,
      newRank,
      rankDelta,
      currentTotal: team.newTotal - (team.currentRoundPoints || 0),
      currentRoundPoints: team.currentRoundPoints || 0,
      newTotal: team.newTotal
    };
  });

  return res.json({
    roundNumber: currentRound.round_number,
    preview
  });
}
