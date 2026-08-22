import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { supabase } from '../supabaseClient.js';
import { JWT_SECRET } from '../middleware/auth.js';
import { calculateFairSpin, commitGameAssignment, invalidateGameCache } from '../services/spinAlgorithm.js';
import { broadcastEvent } from '../socket/socketHandler.js';

// Helper to get active event from Supabase
export async function getActiveEvent(): Promise<any> {
  const { data: event } = await supabase.from('events').select('*').limit(1).maybeSingle();
  return event;
}

// ----------------------------------------------------
// AUTH CONTROLLER (Supabase Admins Table)
// ----------------------------------------------------
export async function adminLogin(req: Request, res: Response) {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required.' });
  }

  const { data: admin, error } = await supabase
    .from('admins')
    .select('*')
    .eq('username', username.trim())
    .maybeSingle();

  if (error || !admin) {
    return res.status(401).json({ error: 'Invalid admin credentials.' });
  }

  const adminData = admin as any;
  const isMatch = bcrypt.compareSync(password, adminData.password_hash);
  if (!isMatch) {
    return res.status(401).json({ error: 'Invalid admin credentials.' });
  }

  const token = jwt.sign({ id: adminData.id, username: adminData.username }, JWT_SECRET, { expiresIn: '24h' });
  return res.json({ token, admin: { id: adminData.id, username: adminData.username } });
}

export function getAdminMe(req: Request, res: Response) {
  const adminReq = req as any;
  return res.json({ admin: adminReq.admin });
}

// ----------------------------------------------------
// EVENT LIFECYCLE CONTROLLER (Supabase Events Table)
// ----------------------------------------------------
export async function getEventStatus(req: Request, res: Response) {
  try {
    const event = await getActiveEvent();
    if (!event) return res.status(404).json({ error: 'Event not found in Supabase.' });

    const [{ count: teamCount }, { count: gameCount }, { count: completedRoundsCount }, { data: activeRound }] = await Promise.all([
      supabase.from('teams').select('*', { count: 'exact', head: true }),
      supabase.from('games').select('*', { count: 'exact', head: true }).eq('is_active', 1),
      supabase.from('rounds').select('*', { count: 'exact', head: true }).eq('event_id', event.id).eq('status', 'COMPLETED'),
      supabase.from('rounds').select('round_number').eq('event_id', event.id).eq('status', 'ACTIVE').order('round_number', { ascending: false }).limit(1).maybeSingle()
    ]);

    const activeRoundData = activeRound as any;
    return res.json({
      event,
      stats: {
        teams: teamCount || 0,
        games: gameCount || 0,
        completedRounds: completedRoundsCount || 0,
        currentRoundNumber: activeRoundData ? activeRoundData.round_number : (completedRoundsCount ? (completedRoundsCount + 1) : 1)
      }
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Failed to get event status.' });
  }
}

export async function startEvent(req: Request, res: Response) {
  const event = await getActiveEvent();
  if (!event) return res.status(404).json({ error: 'Event not found in Supabase.' });

  await supabase
    .from('events')
    .update({ status: 'LIVE', started_at: new Date().toISOString() })
    .eq('id', event.id);

  await supabase.from('activity_logs').insert({
    event_id: event.id,
    action: 'EVENT_STARTED',
    details: 'Admin started the competition'
  });

  broadcastEvent('EVENT_STARTED', { status: 'LIVE' });
  return res.json({ message: 'Event is now LIVE!', status: 'LIVE' });
}

export async function endEvent(req: Request, res: Response) {
  const event = await getActiveEvent();
  if (!event) return res.status(404).json({ error: 'Event not found in Supabase.' });

  await supabase
    .from('events')
    .update({ status: 'EVENT_ENDED', ended_at: new Date().toISOString() })
    .eq('id', event.id);

  // Complete any active round
  await supabase
    .from('rounds')
    .update({ status: 'COMPLETED', completed_at: new Date().toISOString() })
    .eq('event_id', event.id)
    .eq('status', 'ACTIVE');

  // Compute Winner
  const { data: scores } = await supabase.from('scores').select('team_id, points');
  const scoreTotals = new Map<number, number>();
  if (scores) {
    for (const s of (scores as any[])) {
      scoreTotals.set(s.team_id, (scoreTotals.get(s.team_id) || 0) + s.points);
    }
  }

  const { data: teams } = await supabase.from('teams').select('*');
  let winner = null;
  let maxScore = -1;
  if (teams) {
    for (const t of (teams as any[])) {
      const pts = scoreTotals.get(t.id) || 0;
      if (pts > maxScore) {
        maxScore = pts;
        winner = { ...t, totalScore: pts };
      }
    }
  }

  broadcastEvent('EVENT_ENDED', { status: 'EVENT_ENDED', winner });
  return res.json({ message: 'Event concluded.', status: 'EVENT_ENDED', winner });
}

export async function resetEvent(req: Request, res: Response) {
  const event = await getActiveEvent();
  if (!event) return res.status(404).json({ error: 'Event not found in Supabase.' });

  // Delete all scores, assignments, rounds, and logs for event
  await Promise.all([
    supabase.from('scores').delete().neq('id', 0),
    supabase.from('assignments').delete().neq('id', 0),
    supabase.from('rounds').delete().neq('id', 0),
    supabase.from('activity_logs').delete().neq('id', 0)
  ]);

  await supabase
    .from('events')
    .update({ status: 'READY', started_at: null, ended_at: null })
    .eq('id', event.id);

  broadcastEvent('EVENT_RESET', {});
  return res.json({ message: 'Event successfully reset. All test data cleared from Supabase.' });
}

export async function updateEventSettings(req: Request, res: Response) {
  const event = await getActiveEvent();
  if (!event) return res.status(404).json({ error: 'Event not found in Supabase.' });

  const { eventName, minGameAssignments, minScore, maxScore, totalRounds } = req.body;

  const updateData: any = {};
  if (eventName) updateData.event_name = eventName.trim();
  if (minGameAssignments !== undefined) updateData.min_game_assignments = minGameAssignments;
  if (minScore !== undefined) updateData.min_score = minScore;
  if (maxScore !== undefined) updateData.max_score = maxScore;
  if (totalRounds !== undefined) updateData.total_rounds = Number(totalRounds);

  const { error } = await supabase
    .from('events')
    .update(updateData)
    .eq('id', event.id);

  if (error) {
    // If column total_rounds is missing, update other fields
    delete updateData.total_rounds;
    if (Object.keys(updateData).length > 0) {
      await supabase.from('events').update(updateData).eq('id', event.id);
    }
  }

  const updatedTotal = totalRounds !== undefined ? Number(totalRounds) : (event.total_rounds || 3);
  const updatedMinScore = minScore !== undefined ? Number(minScore) : (event.min_score ?? 0);
  const updatedMaxScore = maxScore !== undefined ? Number(maxScore) : (event.max_score ?? 100);

  broadcastEvent('EVENT_UPDATED', {
    eventName: eventName || event.event_name,
    totalRounds: updatedTotal,
    minScore: updatedMinScore,
    maxScore: updatedMaxScore,
    minGameAssignments: minGameAssignments ?? event.min_game_assignments
  });

  return res.json({
    message: 'Settings updated in Supabase successfully.',
    totalRounds: updatedTotal,
    minScore: updatedMinScore,
    maxScore: updatedMaxScore
  });
}

// ----------------------------------------------------
// TEAM CONTROLLER (Supabase Teams Table)
// ----------------------------------------------------
export async function getTeams(req: Request, res: Response) {
  const [{ data: teams }, { data: scores }] = await Promise.all([
    supabase.from('teams').select('*').order('id', { ascending: true }),
    supabase.from('scores').select('team_id, points, round_id')
  ]);

  const totalMap = new Map<number, { total: number; rounds: Set<number> }>();
  if (scores) {
    for (const s of (scores as any[])) {
      if (!totalMap.has(s.team_id)) {
        totalMap.set(s.team_id, { total: 0, rounds: new Set() });
      }
      const entry = totalMap.get(s.team_id)!;
      entry.total += s.points;
      if (s.round_id) entry.rounds.add(s.round_id);
    }
  }

  const result = ((teams as any[]) || []).map((t: any) => {
    const stats = totalMap.get(t.id);
    return {
      ...t,
      totalScore: stats ? stats.total : 0,
      roundsPlayed: stats ? stats.rounds.size : 0
    };
  });

  return res.json(result);
}

export async function createTeam(req: Request, res: Response) {
  const { teamName } = req.body;
  if (!teamName || !teamName.trim()) {
    return res.status(400).json({ error: 'Team name is required.' });
  }

  const trimmedName = teamName.trim();

  // Check if team name already exists (case-insensitive)
  const { data: existingTeam } = await supabase
    .from('teams')
    .select('id, team_name')
    .ilike('team_name', trimmedName)
    .maybeSingle();

  if (existingTeam) {
    return res.status(400).json({ error: 'team name already registered choose new' });
  }

  const colors = ['#4285F4', '#EA4335', '#FBBC04', '#34A853'];
  const randomColor = colors[Math.floor(Math.random() * colors.length)];

  const { data: team, error } = await supabase
    .from('teams')
    .insert({
      team_name: trimmedName,
      color: randomColor
    })
    .select()
    .single();

  if (error) {
    if (error.code === '23505' || error.message?.toLowerCase().includes('unique') || error.message?.toLowerCase().includes('duplicate')) {
      return res.status(400).json({ error: 'team name already registered choose new' });
    }
    return res.status(400).json({ error: error.message || 'Failed to create team in Supabase.' });
  }

  broadcastEvent('TEAMS_UPDATED', {});
  return res.json({ ...(team as any), totalScore: 0, roundsPlayed: 0 });
}

export async function updateTeam(req: Request, res: Response) {
  const { id } = req.params;
  const { teamName } = req.body;
  if (!teamName || !teamName.trim()) {
    return res.status(400).json({ error: 'Team name is required.' });
  }

  const trimmedName = teamName.trim();

  // Check if another team has this name (case-insensitive)
  const { data: existingTeam } = await supabase
    .from('teams')
    .select('id, team_name')
    .ilike('team_name', trimmedName)
    .neq('id', id)
    .maybeSingle();

  if (existingTeam) {
    return res.status(400).json({ error: 'team name already registered choose new' });
  }

  const { error } = await supabase
    .from('teams')
    .update({ team_name: trimmedName })
    .eq('id', id);

  if (error) {
    if (error.code === '23505' || error.message?.toLowerCase().includes('unique') || error.message?.toLowerCase().includes('duplicate')) {
      return res.status(400).json({ error: 'team name already registered choose new' });
    }
    return res.status(400).json({ error: error.message });
  }

  broadcastEvent('TEAMS_UPDATED', {});
  return res.json({ message: 'Team updated successfully in Supabase.' });
}

export async function deleteTeam(req: Request, res: Response) {
  const { id } = req.params;
  const { error } = await supabase.from('teams').delete().eq('id', id);
  if (error) return res.status(400).json({ error: error.message });

  broadcastEvent('TEAMS_UPDATED', {});
  return res.json({ message: 'Team deleted successfully from Supabase.' });
}

export async function getTeamHistory(req: Request, res: Response) {
  const { id } = req.params;
  const { data: team } = await supabase.from('teams').select('*').eq('id', id).maybeSingle();
  if (!team) return res.status(404).json({ error: 'Team not found in Supabase.' });

  const [{ data: rounds }, { data: assignments }, { data: games }, { data: scores }] = await Promise.all([
    supabase.from('rounds').select('*').order('round_number', { ascending: true }),
    supabase.from('assignments').select('*').eq('team_id', id),
    supabase.from('games').select('*'),
    supabase.from('scores').select('*').eq('team_id', id)
  ]);

  const gamesMap = new Map(((games as any[]) || []).map((g: any) => [g.id, g]));
  const assignMap = new Map(((assignments as any[]) || []).map((a: any) => [a.round_id, a]));
  const scoreMap = new Map(((scores as any[]) || []).map((s: any) => [s.round_id, s]));

  let totalScore = 0;
  const history = ((rounds as any[]) || []).map((r: any) => {
    const a = assignMap.get(r.id);
    const s = scoreMap.get(r.id);
    const g = a ? gamesMap.get(a.game_id) : null;
    const pts = s ? s.points : 0;
    totalScore += pts;

    return {
      roundNumber: r.round_number,
      gameName: g ? g.game_name : null,
      gameIcon: g ? g.icon : null,
      gameColor: g ? g.color : null,
      points: pts,
      assignedAt: a ? a.assigned_at : null
    };
  });

  return res.json({
    team,
    totalScore,
    history
  });
}

// ----------------------------------------------------
// GAME CONTROLLER (Supabase Games Table - Max 4 Games)
// ----------------------------------------------------
let cachedAllGames: { data: any[]; timestamp: number } | null = null;
const GAMES_CACHE_TTL_MS = 15000;

export async function getGames(req: Request, res: Response) {
  if (cachedAllGames && (Date.now() - cachedAllGames.timestamp < GAMES_CACHE_TTL_MS)) {
    return res.json(cachedAllGames.data);
  }

  const { data: games, error } = await supabase
    .from('games')
    .select('*')
    .order('id', { ascending: true });

  if (error) return res.status(500).json({ error: error.message });

  const result = games || [];
  cachedAllGames = { data: result, timestamp: Date.now() };
  return res.json(result);
}

export async function createGame(req: Request, res: Response) {
  const event = await getActiveEvent();
  if (event && event.status !== 'READY') {
    return res.status(400).json({
      error: 'Cannot add new games after the competition has started! Please reset the event in Settings if you need to reconfigure challenges.'
    });
  }

  const { gameName, icon, color } = req.body;
  if (!gameName || !gameName.trim()) {
    return res.status(400).json({ error: 'Game name is required.' });
  }

  // Enforce Max 4 Games Limit
  const { count } = await supabase.from('games').select('*', { count: 'exact', head: true }).eq('is_active', 1);
  if (count && count >= 4) {
    return res.status(400).json({ error: 'Maximum 4 games allowed on the wheel. Please remove or deactivate a game first.' });
  }

  const defaultColors = ['#4285F4', '#EA4335', '#FBBC04', '#34A853'];
  const gameColor = color || defaultColors[(count || 0) % defaultColors.length];

  const { data: newGame, error } = await supabase
    .from('games')
    .insert({
      game_name: gameName.trim(),
      icon: icon || 'gamepad',
      color: gameColor,
      is_active: 1
    })
    .select()
    .single();

  if (error) return res.status(400).json({ error: error.message });

  cachedAllGames = null;
  invalidateGameCache();
  broadcastEvent('GAMES_UPDATED', {});
  return res.json({ message: 'Game added successfully.', game: newGame });
}

export async function updateGame(req: Request, res: Response) {
  const event = await getActiveEvent();
  if (event && event.status !== 'READY') {
    return res.status(400).json({
      error: 'Cannot edit or modify games after the competition has started! Please reset the event in Settings if you need to reconfigure challenges.'
    });
  }

  const { id } = req.params;
  const { gameName, icon, color, isActive } = req.body;

  const updateData: any = {};
  if (gameName && gameName.trim()) updateData.game_name = gameName.trim();
  if (icon) updateData.icon = icon;
  if (color) updateData.color = color;
  if (isActive !== undefined) {
    if (isActive === 0 || isActive === false) {
      const { count } = await supabase.from('games').select('*', { count: 'exact', head: true }).eq('is_active', 1);
      if (count && count <= 2) {
        return res.status(400).json({ error: 'At least 2 active games are required for the competition wheel.' });
      }
      updateData.is_active = 0;
    } else {
      const { count } = await supabase.from('games').select('*', { count: 'exact', head: true }).eq('is_active', 1);
      if (count && count >= 4) {
        return res.status(400).json({ error: 'Maximum 4 active games allowed.' });
      }
      updateData.is_active = 1;
    }
  }

  const { error } = await supabase.from('games').update(updateData).eq('id', id);
  if (error) return res.status(400).json({ error: error.message });

  cachedAllGames = null;
  invalidateGameCache();
  broadcastEvent('GAMES_UPDATED', {});
  return res.json({ message: 'Game updated successfully in Supabase.' });
}

export async function deleteGame(req: Request, res: Response) {
  const event = await getActiveEvent();
  if (event && event.status !== 'READY') {
    return res.status(400).json({
      error: 'Cannot delete games after the competition has started! Please reset the event in Settings if you need to reconfigure challenges.'
    });
  }

  const { id } = req.params;

  const { count } = await supabase.from('games').select('*', { count: 'exact', head: true }).eq('is_active', 1);
  if (count && count <= 2) {
    return res.status(400).json({ error: 'Cannot reduce games below 2. At least 2 active games are required for the wheel.' });
  }

  const { error } = await supabase.from('games').delete().eq('id', id);
  if (error) {
    // If foreign key exists from assignments, deactivate instead
    await supabase.from('games').update({ is_active: 0 }).eq('id', id);
  }

  cachedAllGames = null;
  invalidateGameCache();
  broadcastEvent('GAMES_UPDATED', {});
  return res.json({ message: 'Game deleted/deactivated successfully.' });
}

export async function getGameAssignments(req: Request, res: Response) {
  const { id } = req.params;
  const gameId = Number(id);

  const { data: game } = await supabase.from('games').select('*').eq('id', gameId).maybeSingle();
  if (!game) {
    return res.status(404).json({ error: 'Game not found in Supabase.' });
  }

  // Fetch all rounds, teams, assignments for this game, and scores
  const [
    { data: rounds },
    { data: teams },
    { data: assignments },
    { data: scores }
  ] = await Promise.all([
    supabase.from('rounds').select('*').order('round_number', { ascending: true }),
    supabase.from('teams').select('*'),
    supabase.from('assignments').select('*').eq('game_id', gameId),
    supabase.from('scores').select('*')
  ]);

  const teamMap = new Map(((teams as any[]) || []).map((t: any) => [t.id, t]));
  const scoreMap = new Map(((scores as any[]) || []).map((s: any) => [`${s.round_id}_${s.team_id}`, s]));

  const roundGroups = ((rounds as any[]) || []).map((r: any) => {
    const roundAssignments = ((assignments as any[]) || []).filter((a: any) => a.round_id === r.id);
    const assignedTeams = roundAssignments.map((a: any) => {
      const team = teamMap.get(a.team_id);
      const scoreObj = scoreMap.get(`${r.id}_${a.team_id}`);
      return {
        teamId: a.team_id,
        teamName: team ? team.team_name : 'Unknown Team',
        teamColor: team ? team.color : '#4285F4',
        assignedAt: a.assigned_at,
        points: scoreObj ? scoreObj.points : null,
        isScored: !!scoreObj
      };
    });

    return {
      roundId: r.id,
      roundNumber: r.round_number,
      roundStatus: r.status,
      teams: assignedTeams
    };
  });

  const totalAssignedCount = ((assignments as any[]) || []).length;

  return res.json({
    game,
    totalAssignedCount,
    rounds: roundGroups
  });
}

// ----------------------------------------------------
// ROUND CONTROLLER (Supabase Rounds Table)
// ----------------------------------------------------
export async function getRounds(req: Request, res: Response) {
  const { data: rounds, error } = await supabase
    .from('rounds')
    .select('*')
    .order('round_number', { ascending: true });

  if (error) return res.status(500).json({ error: error.message });
  return res.json(rounds || []);
}

export async function getCurrentRound(req: Request, res: Response) {
  const event = await getActiveEvent();
  if (!event) return res.status(404).json({ error: 'Event not found in Supabase.' });

  const [{ data: activeRound }, { data: allTeams }, { data: allGames }] = await Promise.all([
    supabase.from('rounds').select('*').eq('event_id', event.id).eq('status', 'ACTIVE').order('round_number', { ascending: false }).limit(1).maybeSingle(),
    supabase.from('teams').select('id, team_name').order('id', { ascending: true }),
    supabase.from('games').select('*')
  ]);

  if (!activeRound) {
    return res.json({
      activeRound: null,
      eventStatus: event.status,
      event: {
        id: event.id,
        event_name: event.event_name,
        min_score: event.min_score ?? 0,
        max_score: event.max_score ?? 100,
        min_game_assignments: event.min_game_assignments ?? 3,
        status: event.status
      },
      allTeams: allTeams || [],
      assignments: [],
      scores: []
    });
  }

  const activeRoundData = activeRound as any;
  const [{ data: assignments }, { data: scores }] = await Promise.all([
    supabase.from('assignments').select('*').eq('round_id', activeRoundData.id),
    supabase.from('scores').select('*').eq('round_id', activeRoundData.id)
  ]);

  const teamsMap = new Map(((allTeams as any[]) || []).map((t: any) => [t.id, t]));
  const gamesMap = new Map(((allGames as any[]) || []).map((g: any) => [g.id, g]));

  const detailedAssignments = ((assignments as any[]) || []).map((a: any) => {
    const t = teamsMap.get(a.team_id);
    const g = gamesMap.get(a.game_id);
    return {
      ...a,
      team_name: t ? t.team_name : 'Team',
      game_name: g ? g.game_name : 'Game',
      icon: g ? g.icon : 'gamepad',
      color: g ? g.color : '#4285F4'
    };
  });

  const detailedScores = ((scores as any[]) || []).map((s: any) => {
    const t = teamsMap.get(s.team_id);
    return {
      ...s,
      team_name: t ? t.team_name : 'Team'
    };
  });

  return res.json({
    activeRound,
    eventStatus: event.status,
    event: {
      id: event.id,
      event_name: event.event_name,
      min_score: event.min_score ?? 0,
      max_score: event.max_score ?? 100,
      min_game_assignments: event.min_game_assignments ?? 3,
      status: event.status
    },
    allTeams: allTeams || [],
    assignments: detailedAssignments,
    scores: detailedScores
  });
}

export async function startNewRound(req: Request, res: Response) {
  const event = await getActiveEvent();
  if (!event) return res.status(404).json({ error: 'Event not found in Supabase.' });

  if (event.status === 'EVENT_ENDED') {
    return res.status(400).json({ error: 'Cannot create round after event has ended.' });
  }

  // 1. Validation: Check if previous active round has scores entered for ALL registered teams
  const { data: currentActiveRound } = await supabase
    .from('rounds')
    .select('id, round_number')
    .eq('event_id', event.id)
    .eq('status', 'ACTIVE')
    .order('round_number', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (currentActiveRound) {
    const [{ count: teamCount }, { count: scoredCount }] = await Promise.all([
      supabase.from('teams').select('*', { count: 'exact', head: true }),
      supabase.from('scores').select('*', { count: 'exact', head: true }).eq('round_id', (currentActiveRound as any).id)
    ]);

    const totalTeams = teamCount || 0;
    const totalScored = scoredCount || 0;

    if (totalTeams > 0 && totalScored < totalTeams) {
      return res.status(400).json({
        error: `Cannot start new round! Marks must be entered for all teams first (${totalScored} of ${totalTeams} teams scored).`
      });
    }
  }

  // 2. Get max round number
  const { data: maxRound } = await supabase
    .from('rounds')
    .select('round_number')
    .eq('event_id', event.id)
    .order('round_number', { ascending: false })
    .limit(1)
    .maybeSingle();

  const maxRoundData = maxRound as any;
  const newRoundNumber = maxRoundData ? maxRoundData.round_number + 1 : 1;

  // Complete previous active rounds
  await supabase
    .from('rounds')
    .update({ status: 'COMPLETED', completed_at: new Date().toISOString() })
    .eq('event_id', event.id)
    .eq('status', 'ACTIVE');

  // Insert new active round in Supabase
  const { data: newRound, error: insErr } = await supabase
    .from('rounds')
    .insert({
      event_id: event.id,
      round_number: newRoundNumber,
      status: 'ACTIVE'
    })
    .select()
    .single();

  if (insErr) {
    return res.status(500).json({ error: `Failed to start round: ${insErr.message}` });
  }

  await supabase.from('events').update({ status: 'ROUND_ACTIVE' }).eq('id', event.id);

  await supabase.from('activity_logs').insert({
    event_id: event.id,
    action: 'ROUND_STARTED',
    details: `Admin started Round ${newRoundNumber}`
  });

  broadcastEvent('ROUND_STARTED', { roundNumber: newRoundNumber, round: newRound });
  return res.json({ message: `Round ${newRoundNumber} started!`, round: newRound });
}

export async function stopActiveRound(req: Request, res: Response) {
  const event = await getActiveEvent();
  if (!event) return res.status(404).json({ error: 'Event not found in Supabase.' });

  const { id } = req.params;

  await supabase.from('events').update({ status: 'SCORING' }).eq('id', event.id);

  await supabase.from('activity_logs').insert({
    event_id: event.id,
    action: 'ROUND_STOPPED',
    details: `Admin stopped Round ${id} for score entry`
  });

  broadcastEvent('ROUND_STOPPED', { roundId: Number(id) });
  return res.json({ message: 'Round stopped. You can now enter marks for all teams.' });
}

// ----------------------------------------------------
// SPIN WHEEL CONTROLLER (Supabase Backed)
// ----------------------------------------------------
export async function spinWheel(req: Request, res: Response) {
  const event = await getActiveEvent();
  if (!event) return res.status(404).json({ error: 'Event not found in Supabase.' });

  if (event.status === 'EVENT_ENDED') {
    return res.status(400).json({ error: 'Event has ended. Spinning is disabled.' });
  }

  const { teamId, autoCommit } = req.body;
  if (!teamId) {
    return res.status(400).json({ error: 'Team ID is required.' });
  }

  const { data: currentRound } = await supabase
    .from('rounds')
    .select('*')
    .eq('event_id', event.id)
    .eq('status', 'ACTIVE')
    .order('round_number', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!currentRound) {
    return res.status(400).json({ error: 'No active round found. Please start a round in Round Control.' });
  }

  const roundData = currentRound as any;

  try {
    const result = await calculateFairSpin(event.id, roundData.id, roundData.round_number, Number(teamId));

    if (autoCommit) {
      await commitGameAssignment(event.id, roundData.id, Number(teamId), result.gameId);
      broadcastEvent('TEAM_SPUN', {
        teamId: Number(teamId),
        roundNumber: roundData.round_number,
        gameName: result.gameName,
        gameColor: result.gameColor
      });
    }

    return res.json(result);
  } catch (err: any) {
    return res.status(400).json({ error: err.message || 'Spin calculation failed.' });
  }
}

export async function assignTeamGame(req: Request, res: Response) {
  const event = await getActiveEvent();
  if (!event) return res.status(404).json({ error: 'Event not found in Supabase.' });

  const { roundId, teamId, gameId } = req.body;
  if (!teamId || !gameId) {
    return res.status(400).json({ error: 'teamId and gameId are required.' });
  }

  let currentRoundId = roundId;
  if (!currentRoundId) {
    const { data: activeRound } = await supabase
      .from('rounds')
      .select('id')
      .eq('event_id', event.id)
      .eq('status', 'ACTIVE')
      .limit(1)
      .maybeSingle();
    if (!activeRound) return res.status(400).json({ error: 'Active round not found.' });
    currentRoundId = (activeRound as any).id;
  }

  try {
    const assignment = await commitGameAssignment(event.id, currentRoundId, Number(teamId), Number(gameId));

    await supabase.from('activity_logs').insert({
      event_id: event.id,
      action: 'TEAM_ASSIGNED',
      details: `Team ${assignment.team_name} assigned ${assignment.game_name}`
    });

    broadcastEvent('TEAM_SPUN', {
      teamId: Number(teamId),
      gameName: assignment.game_name,
      gameColor: assignment.color
    });

    return res.json({ message: 'Assignment confirmed and saved in Supabase.', assignment });
  } catch (err: any) {
    return res.status(400).json({ error: err.message || 'Failed to save assignment in Supabase.' });
  }
}

// ----------------------------------------------------
// SCORE CONTROLLER (Supabase Scores Table)
// ----------------------------------------------------
export async function saveScore(req: Request, res: Response) {
  const event = await getActiveEvent();
  if (!event) return res.status(404).json({ error: 'Event not found in Supabase.' });

  const { roundId, teamId, points } = req.body;
  if (!roundId || !teamId || points === undefined) {
    return res.status(400).json({ error: 'roundId, teamId, and points are required.' });
  }

  // Find assignment to get game_id - Validation: Team MUST be assigned on wheel first
  const { data: assignment } = await supabase
    .from('assignments')
    .select('game_id')
    .eq('round_id', roundId)
    .eq('team_id', teamId)
    .maybeSingle();

  if (!assignment || !(assignment as any).game_id) {
    return res.status(400).json({
      error: 'Cannot enter marks! This team has not been allocated a challenge on the wheel for this round yet. Please spin the wheel for this team first.'
    });
  }

  const gameId = (assignment as any).game_id;

  // Check if score already exists for (round_id, team_id) - Rule 4: once entered cannot be changed
  const { data: existing } = await supabase
    .from('scores')
    .select('id, points')
    .eq('round_id', roundId)
    .eq('team_id', teamId)
    .maybeSingle();

  if (existing) {
    return res.status(400).json({
      error: `Marks for this team in Round ${roundId} are already recorded (${(existing as any).points} PTS) and locked. Once entered, marks cannot be changed.`
    });
  }

  const minScore = event.min_score !== undefined && event.min_score !== null ? Number(event.min_score) : 0;
  const maxScore = event.max_score !== undefined && event.max_score !== null ? Number(event.max_score) : 100;
  const pts = Number(points);
  if (isNaN(pts) || pts < minScore || pts > maxScore) {
    return res.status(400).json({
      error: `Points must be a valid number between ${minScore} and ${maxScore}.`
    });
  }

  const { error: insErr } = await supabase
    .from('scores')
    .insert({
      event_id: event.id,
      round_id: roundId,
      team_id: teamId,
      game_id: gameId,
      points: pts
    });

  if (insErr) {
    return res.status(400).json({ error: insErr.message || 'Failed to record score in Supabase.' });
  }

  // Fetch updated leaderboard data to broadcast immediately
  const lbData = await fetchLeaderboardData(event.id);

  broadcastEvent('SCORE_SAVED', { roundId, teamId, points: pts, leaderboard: lbData });
  broadcastEvent('LEADERBOARD_UPDATED', { leaderboard: lbData });
  return res.json({ message: 'Score successfully recorded and locked in Supabase.', leaderboard: lbData });
}

export async function getLeaderboardPreview(req: Request, res: Response) {
  const event = await getActiveEvent();
  if (!event) return res.status(404).json({ error: 'Event not found in Supabase.' });

  const { data: activeRound } = await supabase
    .from('rounds')
    .select('*')
    .eq('event_id', event.id)
    .eq('status', 'ACTIVE')
    .limit(1)
    .maybeSingle();

  if (!activeRound) {
    return res.status(400).json({ error: 'No active round found.' });
  }

  const activeRoundData = activeRound as any;

  const [{ data: teams }, { data: allScores }] = await Promise.all([
    supabase.from('teams').select('*'),
    supabase.from('scores').select('*')
  ]);

  const prevScoresMap = new Map<number, number>();
  const roundScoresMap = new Map<number, number>();

  if (allScores) {
    for (const s of (allScores as any[])) {
      if (s.round_id === activeRoundData.id) {
        roundScoresMap.set(s.team_id, s.points);
      } else {
        prevScoresMap.set(s.team_id, (prevScoresMap.get(s.team_id) || 0) + s.points);
      }
    }
  }

  // Rank before current round
  const prevRankList = ((teams as any[]) || []).map((t: any) => ({
    teamId: t.id,
    teamName: t.team_name,
    prevTotal: prevScoresMap.get(t.id) || 0
  })).sort((a: any, b: any) => b.prevTotal - a.prevTotal);

  const prevRankMap = new Map<number, number>();
  prevRankList.forEach((item: any, idx: number) => {
    prevRankMap.set(item.teamId, idx + 1);
  });

  // Rank with new round points
  const preview = ((teams as any[]) || []).map((t: any) => {
    const prev = prevScoresMap.get(t.id) || 0;
    const rPts = roundScoresMap.get(t.id) || 0;
    const newTotal = prev + rPts;
    return {
      teamId: t.id,
      teamName: t.team_name,
      currentRank: prevRankMap.get(t.id) || 1,
      currentTotal: prev,
      currentRoundPoints: rPts,
      newTotal
    };
  }).sort((a: any, b: any) => b.newTotal - a.newTotal).map((item: any, idx: number) => {
    const newRank = idx + 1;
    return {
      ...item,
      newRank,
      rankDelta: item.currentRank - newRank
    };
  });

  return res.json({
    roundNumber: activeRoundData.round_number,
    preview
  });
}

export async function submitRoundScores(req: Request, res: Response) {
  const { id } = req.params;
  const event = await getActiveEvent();
  if (!event) return res.status(404).json({ error: 'Event not found in Supabase.' });

  await supabase
    .from('rounds')
    .update({ status: 'COMPLETED', completed_at: new Date().toISOString() })
    .eq('id', id);

  await supabase.from('events').update({ status: 'SCORING' }).eq('id', event.id);

  // Compute updated leaderboard
  const lbData = await fetchLeaderboardData(event.id);

  broadcastEvent('ROUND_SUBMITTED', { roundId: Number(id), leaderboard: lbData });
  return res.json({ message: 'Scores submitted and published to live leaderboard!', leaderboard: lbData });
}

// ----------------------------------------------------
// LEADERBOARD CONTROLLER (Supabase Driven)
// ----------------------------------------------------
async function fetchLeaderboardData(eventId: number) {
  const [{ data: teams }, { data: scores }, { data: games }, { data: rounds }] = await Promise.all([
    supabase.from('teams').select('*'),
    supabase.from('scores').select('*'),
    supabase.from('games').select('*'),
    supabase.from('rounds').select('*').order('round_number', { ascending: true })
  ]);

  const gamesMap = new Map(((games as any[]) || []).map((g: any) => [g.id, g]));
  const roundsMap = new Map(((rounds as any[]) || []).map((r: any) => [r.id, r]));

  const teamMap = new Map<number, { total: number; rounds: any[] }>();
  if (teams) {
    for (const t of (teams as any[])) {
      teamMap.set(t.id, { total: 0, rounds: [] });
    }
  }

  if (scores) {
    for (const s of (scores as any[])) {
      if (!teamMap.has(s.team_id)) continue;
      const entry = teamMap.get(s.team_id)!;
      entry.total += s.points;

      const r = roundsMap.get(s.round_id);
      const g = s.game_id ? gamesMap.get(s.game_id) : null;
      entry.rounds.push({
        roundNumber: r ? (r as any).round_number : 1,
        gameName: g ? (g as any).game_name : 'Challenge',
        points: s.points
      });
    }
  }

  const sorted = ((teams as any[]) || []).map((t: any) => {
    const data = teamMap.get(t.id) || { total: 0, rounds: [] };
    return {
      teamId: t.id,
      teamName: t.team_name,
      color: t.color,
      totalScore: data.total,
      roundsPlayed: data.rounds.length,
      rounds: data.rounds.sort((a: any, b: any) => a.roundNumber - b.roundNumber)
    };
  }).sort((a: any, b: any) => b.totalScore - a.totalScore);

  return sorted.map((item: any, idx: number) => ({
    ...item,
    rank: idx + 1
  }));
}

export async function getLeaderboard(req: Request, res: Response) {
  const event = await getActiveEvent();
  if (!event) return res.status(404).json({ error: 'Event not found in Supabase.' });

  const leaderboard = await fetchLeaderboardData(event.id);
  return res.json({
    event,
    leaderboard
  });
}

// ----------------------------------------------------
// DISPLAY BOARD MESSAGE CONTROLLER
// ----------------------------------------------------
let memoryDisplayMessages: Array<{ id: number; message: string; created_at: string }> = [];

export async function getDisplayMessages(req: Request, res: Response) {
  try {
    const { data, error } = await supabase
      .from('display_messages')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data) {
      return res.json(memoryDisplayMessages);
    }
    memoryDisplayMessages = data;
    return res.json(data);
  } catch (err) {
    return res.json(memoryDisplayMessages);
  }
}

export async function postDisplayMessage(req: Request, res: Response) {
  const { message } = req.body;
  if (!message || !message.trim()) {
    return res.status(400).json({ error: 'Message content cannot be empty.' });
  }

  const trimmed = message.trim();
  const newMsgObj = {
    id: Date.now(),
    message: trimmed,
    created_at: new Date().toISOString()
  };

  try {
    const { data, error } = await supabase
      .from('display_messages')
      .insert({ message: trimmed })
      .select()
      .single();

    if (!error && data) {
      newMsgObj.id = (data as any).id;
      newMsgObj.created_at = (data as any).created_at;
    }
  } catch (err) {
    console.warn('[Display Message] Supabase fallback to memory:', err);
  }

  // Prepend to memory cache
  memoryDisplayMessages = [newMsgObj, ...memoryDisplayMessages.filter(m => m.id !== newMsgObj.id)];

  broadcastEvent('DISPLAY_MESSAGE_UPDATED', {
    message: newMsgObj,
    messages: memoryDisplayMessages
  });

  return res.json({
    message: 'Message posted to display board successfully.',
    data: newMsgObj
  });
}

export async function deleteAllDisplayMessages(req: Request, res: Response) {
  try {
    await supabase.from('display_messages').delete().neq('id', 0);
  } catch (err) {
    console.warn('[Display Message] Clear error:', err);
  }

  memoryDisplayMessages = [];

  broadcastEvent('DISPLAY_MESSAGE_CLEARED', {});
  broadcastEvent('DISPLAY_MESSAGE_UPDATED', { messages: [] });

  return res.json({ message: 'All display messages removed successfully.' });
}

export async function deleteDisplayMessage(req: Request, res: Response) {
  const { id } = req.params;
  const msgId = Number(id);

  try {
    await supabase.from('display_messages').delete().eq('id', msgId);
  } catch (err) {
    console.warn('[Display Message] Delete error:', err);
  }

  memoryDisplayMessages = memoryDisplayMessages.filter(m => m.id !== msgId);

  broadcastEvent('DISPLAY_MESSAGE_UPDATED', { messages: memoryDisplayMessages });

  return res.json({ message: 'Message removed successfully.' });
}

