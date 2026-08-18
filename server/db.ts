import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbFilePath = path.join(__dirname, '..', 'ctrl_spin_db.json');

interface Schema {
  events: any[];
  teams: any[];
  games: any[];
  rounds: any[];
  assignments: any[];
  scores: any[];
  admins: any[];
  activity_logs: any[];
  counters: { [key: string]: number };
}

let state: Schema = {
  events: [],
  teams: [],
  games: [],
  rounds: [],
  assignments: [],
  scores: [],
  admins: [],
  activity_logs: [],
  counters: {
    events: 0,
    teams: 0,
    games: 0,
    rounds: 0,
    assignments: 0,
    scores: 0,
    admins: 0,
    activity_logs: 0
  }
};

function saveState() {
  try {
    fs.writeFileSync(dbFilePath, JSON.stringify(state, null, 2), 'utf-8');
  } catch (err) {
    console.error('[DB] Failed to save state to disk:', err);
  }
}

function loadState() {
  if (fs.existsSync(dbFilePath)) {
    try {
      const content = fs.readFileSync(dbFilePath, 'utf-8');
      state = JSON.parse(content);
    } catch (e) {
      console.error('[DB] Resetting corrupt DB file.');
    }
  }
}

export function initDatabase() {
  loadState();

  // Seed Admin if missing
  if (state.admins.length === 0) {
    state.counters.admins = (state.counters.admins || 0) + 1;
    const adminId = state.counters.admins;
    const hash = bcrypt.hashSync('admin123', 10);
    state.admins.push({
      id: adminId,
      username: 'admin',
      password_hash: hash,
      created_at: new Date().toISOString()
    });
    console.log('[DB] Created default admin account (username: admin, password: admin123)');
  }

  // Seed Event if missing
  if (state.events.length === 0) {
    state.counters.events = (state.counters.events || 0) + 1;
    const eventId = state.counters.events;
    state.events.push({
      id: eventId,
      event_name: 'GDG CTRL+SPIN Championship',
      description: 'Google Developer Groups Dynamic Interactive Competition',
      rules: 'Teams participate in game rounds. Only Admin can trigger wheel spins and score entries.',
      status: 'READY',
      min_game_assignments: 3,
      min_score: 0,
      max_score: 100,
      created_at: new Date().toISOString(),
      started_at: null,
      ended_at: null
    });

    // 4 GDG Colored Games
    const defaultGames = [
      { name: 'Memory Challenge', icon: 'brain', color: '#4285F4' }, // GDG Blue
      { name: 'Coding Battle', icon: 'code', color: '#EA4335' },    // GDG Red
      { name: 'Puzzle Rush', icon: 'puzzle', color: '#FBBC04' },    // GDG Yellow
      { name: 'Reaction Test', icon: 'zap', color: '#34A853' }      // GDG Green
    ];

    for (const g of defaultGames) {
      state.counters.games = (state.counters.games || 0) + 1;
      state.games.push({
        id: state.counters.games,
        event_id: eventId,
        game_name: g.name,
        icon: g.icon,
        color: g.color,
        is_active: 1,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
    }

    const defaultTeams = [
      'Team Alpha',
      'Team Beta',
      'Team Gamma',
      'Team Delta',
      'Team Echo',
      'Team Foxtrot',
      'Team Nexus',
      'Team Cyber'
    ];

    for (const name of defaultTeams) {
      state.counters.teams = (state.counters.teams || 0) + 1;
      state.teams.push({
        id: state.counters.teams,
        event_id: eventId,
        team_name: name,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
    }

    state.counters.activity_logs = (state.counters.activity_logs || 0) + 1;
    state.activity_logs.push({
      id: state.counters.activity_logs,
      event_id: eventId,
      action: 'EVENT_INITIALIZED',
      details: 'GDG Event created with 4 GDG colored games and 8 teams',
      created_at: new Date().toISOString()
    });

    saveState();
    console.log('[DB] Seeded GDG event.');
  }

  saveState();
  console.log('[DB] Pure JS DB ready.');
}

// SQL-like interface compatibility layer
class Statement {
  private sql: string;
  constructor(sql: string) {
    this.sql = sql.trim();
  }

  get(...params: any[]): any {
    const res = this.all(...params);
    return res.length > 0 ? res[0] : undefined;
  }

  all(...params: any[]): any[] {
    const lower = this.sql.toLowerCase();

    if (lower.includes('select count(*) as count from admins')) {
      return [{ count: state.admins.length }];
    }
    if (lower.includes('select count(*) as count from events')) {
      return [{ count: state.events.length }];
    }
    if (lower.includes('select * from events')) {
      return state.events.length > 0 ? [state.events[0]] : [];
    }
    if (lower.includes('select * from admins where username = ?')) {
      const username = params[0];
      const found = state.admins.find(a => a.username === username);
      return found ? [found] : [];
    }
    if (lower.includes('select count(*) as count from teams')) {
      const eventId = params[0];
      const count = state.teams.filter(t => t.event_id === Number(eventId)).length;
      return [{ count }];
    }
    if (lower.includes('select count(*) as count from games')) {
      const eventId = params[0];
      const count = state.games.filter(g => g.event_id === Number(eventId) && g.is_active === 1).length;
      return [{ count }];
    }
    if (lower.includes('select count(*) as count from rounds where event_id = ? and status = "completed"')) {
      const eventId = params[0];
      const count = state.rounds.filter(r => r.event_id === Number(eventId) && r.status === 'COMPLETED').length;
      return [{ count }];
    }
    if (lower.includes('from rounds where event_id = ? and status = "active"')) {
      const eventId = params[0];
      const active = state.rounds
        .filter(r => r.event_id === Number(eventId) && r.status === 'ACTIVE')
        .sort((a, b) => b.round_number - a.round_number);
      return active.length > 0 ? [active[0]] : [];
    }
    if (lower.includes('from teams t left join scores s')) {
      const eventId = params[0];
      const teams = state.teams.filter(t => t.event_id === Number(eventId));
      const result = teams.map(t => {
        const teamScores = state.scores.filter(s => s.team_id === t.id && s.event_id === Number(eventId));
        const totalScore = teamScores.reduce((acc, curr) => acc + curr.points, 0);
        const roundsPlayed = new Set(teamScores.map(s => s.round_id)).size;
        return {
          id: t.id,
          team_name: t.team_name,
          created_at: t.created_at,
          totalScore,
          roundsPlayed
        };
      }).sort((a, b) => b.totalScore - a.totalScore || a.team_name.localeCompare(b.team_name));
      return result;
    }
    if (lower.includes('select * from teams where id = ?')) {
      const id = Number(params[0]);
      const team = state.teams.find(t => t.id === id);
      return team ? [team] : [];
    }
    if (lower.includes('select id, team_name from teams where event_id = ?')) {
      const eventId = Number(params[0]);
      return state.teams.filter(t => t.event_id === eventId).map(t => ({ id: t.id, team_name: t.team_name }));
    }
    if (lower.includes('from games where event_id = ?')) {
      const eventId = Number(params[0]);
      let list = state.games.filter(g => g.event_id === eventId);
      if (lower.includes('is_active = 1')) {
        list = list.filter(g => g.is_active === 1);
      }
      return list.sort((a, b) => a.id - b.id);
    }
    if (lower.includes('from rounds where event_id = ? order by round_number asc')) {
      const eventId = Number(params[0]);
      return state.rounds.filter(r => r.event_id === eventId).sort((a, b) => a.round_number - b.round_number);
    }
    if (lower.includes('select max(round_number) as maxnum from rounds')) {
      const eventId = Number(params[0]);
      const rounds = state.rounds.filter(r => r.event_id === eventId);
      if (rounds.length === 0) return [{ maxNum: null }];
      const maxNum = Math.max(...rounds.map(r => r.round_number));
      return [{ maxNum }];
    }
    if (lower.includes('from rounds where event_id = ? and round_number = ?')) {
      const eventId = Number(params[0]);
      const roundNumber = Number(params[1]);
      const r = state.rounds.find(r => r.event_id === eventId && r.round_number === roundNumber);
      return r ? [r] : [];
    }
    if (lower.includes('from rounds where id = ? and event_id = ?')) {
      const id = Number(params[0]);
      const eventId = Number(params[1]);
      const r = state.rounds.find(r => r.id === id && r.event_id === eventId);
      return r ? [r] : [];
    }
    if (lower.includes('from assignments a join teams t')) {
      const roundId = Number(params[0]);
      const items = state.assignments.filter(a => a.round_id === roundId).map(a => {
        const team = state.teams.find(t => t.id === a.team_id);
        const game = state.games.find(g => g.id === a.game_id);
        return {
          id: a.id,
          team_id: a.team_id,
          game_id: a.game_id,
          team_name: team ? team.team_name : 'Unknown',
          game_name: game ? game.game_name : 'Unknown',
          icon: game ? game.icon : 'gamepad',
          color: game ? game.color : '#4285F4'
        };
      });
      return items;
    }
    if (lower.includes('from scores s join teams t where s.round_id = ?')) {
      const roundId = Number(params[0]);
      const items = state.scores.filter(s => s.round_id === roundId).map(s => {
        const team = state.teams.find(t => t.id === s.team_id);
        return {
          id: s.id,
          team_id: s.team_id,
          points: s.points,
          team_name: team ? team.team_name : 'Unknown'
        };
      });
      return items;
    }
    if (lower.includes('from assignments a join games g where a.round_id = ? and a.team_id = ?')) {
      const roundId = Number(params[0]);
      const teamId = Number(params[1]);
      const a = state.assignments.find(a => a.round_id === roundId && a.team_id === teamId);
      if (!a) return [];
      const g = state.games.find(g => g.id === a.game_id);
      return [{
        id: a.id,
        gameId: a.game_id,
        gameName: g ? g.game_name : 'Unknown',
        gameIcon: g ? g.icon : 'gamepad',
        gameColor: g ? g.color : '#4285F4'
      }];
    }
    if (lower.includes('from assignments where round_id = ? and team_id = ?')) {
      const roundId = Number(params[0]);
      const teamId = Number(params[1]);
      const a = state.assignments.find(a => a.round_id === roundId && a.team_id === teamId);
      return a ? [a] : [];
    }
    if (lower.includes('select game_id, count(*) as count from assignments where event_id = ? group by game_id')) {
      const eventId = Number(params[0]);
      const counts: { [key: number]: number } = {};
      state.assignments.filter(a => a.event_id === eventId).forEach(a => {
        counts[a.game_id] = (counts[a.game_id] || 0) + 1;
      });
      return Object.keys(counts).map(k => ({ game_id: Number(k), count: counts[Number(k)] }));
    }
    if (lower.includes('from rounds r left join assignments a')) {
      const teamId = Number(params[0]);
      const eventId = Number(params[2]);
      const rounds = state.rounds.filter(r => r.event_id === eventId).sort((a, b) => a.round_number - b.round_number);
      return rounds.map(r => {
        const a = state.assignments.find(assign => assign.round_id === r.id && assign.team_id === teamId);
        const g = a ? state.games.find(game => game.id === a.game_id) : null;
        const s = state.scores.find(score => score.round_id === r.id && score.team_id === teamId);
        return {
          roundNumber: r.round_number,
          gameName: g ? g.game_name : 'N/A',
          gameIcon: g ? g.icon : 'gamepad',
          gameColor: g ? g.color : '#4285F4',
          points: s ? s.points : 0,
          assignedAt: a ? a.assigned_at : r.started_at
        };
      });
    }
    if (lower.includes('select coalesce(sum(points), 0) as totalscore from scores where team_id = ?')) {
      const teamId = Number(params[0]);
      const sum = state.scores.filter(s => s.team_id === teamId).reduce((acc, curr) => acc + curr.points, 0);
      return [{ totalScore: sum }];
    }
    if (lower.includes('select team_id from scores where round_id = ?')) {
      const roundId = Number(params[0]);
      return state.scores.filter(s => s.round_id === roundId).map(s => ({ team_id: s.team_id }));
    }
    if (lower.includes('from teams t left join scores s on t.id = s.team_id and s.event_id = ? and s.round_id != ?')) {
      const eventId = Number(params[0]);
      const roundId = Number(params[1]);
      const teams = state.teams.filter(t => t.event_id === eventId);
      const res = teams.map(t => {
        const scores = state.scores.filter(s => s.team_id === t.id && s.event_id === eventId && s.round_id !== roundId);
        const currentTotal = scores.reduce((acc, curr) => acc + curr.points, 0);
        return {
          teamId: t.id,
          teamName: t.team_name,
          currentTotal
        };
      }).sort((a, b) => b.currentTotal - a.currentTotal || a.teamName.localeCompare(b.teamName));
      return res;
    }
    if (lower.includes('(select points from scores where round_id = ? and team_id = t.id) as currentroundpoints')) {
      const roundId = Number(params[0]);
      const eventId = Number(params[1]);
      const teams = state.teams.filter(t => t.event_id === eventId);
      const res = teams.map(t => {
        const scores = state.scores.filter(s => s.team_id === t.id && s.event_id === eventId);
        const newTotal = scores.reduce((acc, curr) => acc + curr.points, 0);
        const curScore = state.scores.find(s => s.round_id === roundId && s.team_id === t.id);
        return {
          teamId: t.id,
          teamName: t.team_name,
          newTotal,
          currentRoundPoints: curScore ? curScore.points : 0
        };
      }).sort((a, b) => b.newTotal - a.newTotal || a.teamName.localeCompare(b.teamName));
      return res;
    }

    return [];
  }

  run(...params: any[]): { lastInsertRowid: number; changes: number } {
    const lower = this.sql.toLowerCase();

    if (lower.includes('update events')) {
      if (state.events.length > 0) {
        const ev = state.events[0];
        if (lower.includes("status = 'live'")) {
          ev.status = 'LIVE';
          ev.started_at = new Date().toISOString();
        } else if (lower.includes("status = 'event_ended'")) {
          ev.status = 'EVENT_ENDED';
          ev.ended_at = new Date().toISOString();
        } else if (lower.includes("status = 'round_completed'")) {
          ev.status = 'ROUND_COMPLETED';
        } else if (lower.includes("status = 'round_active'")) {
          ev.status = 'ROUND_ACTIVE';
        } else if (lower.includes("status = 'ready'")) {
          ev.status = 'READY';
          ev.started_at = null;
          ev.ended_at = null;
        }

        if (lower.includes('set event_name = coalesce')) {
          const [eventName, description, rules, minGameAssignments, minScore, maxScore] = params;
          if (eventName !== undefined && eventName !== null) ev.event_name = eventName;
          if (description !== undefined && description !== null) ev.description = description;
          if (rules !== undefined && rules !== null) ev.rules = rules;
          if (minGameAssignments !== undefined && minGameAssignments !== null) ev.min_game_assignments = Number(minGameAssignments);
          if (minScore !== undefined && minScore !== null) ev.min_score = Number(minScore);
          if (maxScore !== undefined && maxScore !== null) ev.max_score = Number(maxScore);
        }

        saveState();
        return { lastInsertRowid: ev.id, changes: 1 };
      }
    }

    if (lower.includes('update rounds set status = "completed"')) {
      const eventId = params[0];
      const activeRounds = state.rounds.filter(r => r.event_id === Number(eventId) && r.status === 'ACTIVE');
      activeRounds.forEach(r => {
        r.status = 'COMPLETED';
        r.completed_at = new Date().toISOString();
      });
      saveState();
      return { lastInsertRowid: 0, changes: activeRounds.length };
    }

    if (lower.includes('update rounds set status = "completed", completed_at = current_timestamp where id = ?')) {
      const roundId = Number(params[0]);
      const r = state.rounds.find(r => r.id === roundId);
      if (r) {
        r.status = 'COMPLETED';
        r.completed_at = new Date().toISOString();
      }
      saveState();
      return { lastInsertRowid: 0, changes: 1 };
    }

    if (lower.includes('insert into rounds')) {
      const eventId = Number(params[0]);
      const roundNumber = Number(params[1]);
      state.counters.rounds = (state.counters.rounds || 0) + 1;
      const newRound = {
        id: state.counters.rounds,
        event_id: eventId,
        round_number: roundNumber,
        status: 'ACTIVE',
        started_at: new Date().toISOString(),
        completed_at: null
      };
      state.rounds.push(newRound);
      saveState();
      return { lastInsertRowid: newRound.id, changes: 1 };
    }

    if (lower.includes('insert into assignments')) {
      const [eventId, roundId, teamId, gameId] = params.map(Number);
      const dup = state.assignments.find(a => a.round_id === roundId && a.team_id === teamId);
      if (dup) {
        throw new Error(`Team has already received a game for this round.`);
      }

      state.counters.assignments = (state.counters.assignments || 0) + 1;
      const newA = {
        id: state.counters.assignments,
        event_id: eventId,
        round_id: roundId,
        team_id: teamId,
        game_id: gameId,
        assigned_at: new Date().toISOString()
      };
      state.assignments.push(newA);
      saveState();
      return { lastInsertRowid: newA.id, changes: 1 };
    }

    if (lower.includes('insert into scores')) {
      const eventId = Number(params[0]);
      const roundId = Number(params[1]);
      const teamId = Number(params[2]);
      const points = Number(params[3]);

      const existing = state.scores.find(s => s.round_id === roundId && s.team_id === teamId);
      if (existing) {
        existing.points = points;
        existing.updated_at = new Date().toISOString();
        saveState();
        return { lastInsertRowid: existing.id, changes: 1 };
      } else {
        state.counters.scores = (state.counters.scores || 0) + 1;
        const newS = {
          id: state.counters.scores,
          event_id: eventId,
          round_id: roundId,
          team_id: teamId,
          points,
          submitted_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };
        state.scores.push(newS);
        saveState();
        return { lastInsertRowid: newS.id, changes: 1 };
      }
    }

    if (lower.includes('insert into teams')) {
      const eventId = Number(params[0]);
      const teamName = params[1];
      state.counters.teams = (state.counters.teams || 0) + 1;
      const newT = {
        id: state.counters.teams,
        event_id: eventId,
        team_name: teamName,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      state.teams.push(newT);
      saveState();
      return { lastInsertRowid: newT.id, changes: 1 };
    }

    if (lower.includes('update teams set team_name')) {
      const teamName = params[0];
      const id = Number(params[1]);
      const t = state.teams.find(t => t.id === id);
      if (t) {
        t.team_name = teamName;
        t.updated_at = new Date().toISOString();
      }
      saveState();
      return { lastInsertRowid: 0, changes: t ? 1 : 0 };
    }

    if (lower.includes('delete from teams where id = ?')) {
      const id = Number(params[0]);
      state.teams = state.teams.filter(t => t.id !== id);
      state.assignments = state.assignments.filter(a => a.team_id !== id);
      state.scores = state.scores.filter(s => s.team_id !== id);
      saveState();
      return { lastInsertRowid: 0, changes: 1 };
    }

    if (lower.includes('update games')) {
      const gameName = params[0];
      const icon = params[1];
      const color = params[2];
      const id = Number(params[3]);
      const g = state.games.find(g => g.id === id);
      if (g) {
        if (gameName) g.game_name = gameName;
        if (icon) g.icon = icon;
        if (color) g.color = color;
        g.updated_at = new Date().toISOString();
      }
      saveState();
      return { lastInsertRowid: 0, changes: g ? 1 : 0 };
    }

    if (lower.includes('delete from scores')) {
      const eventId = Number(params[0]);
      state.scores = state.scores.filter(s => s.event_id !== eventId);
      saveState();
      return { lastInsertRowid: 0, changes: 1 };
    }

    if (lower.includes('delete from assignments')) {
      const eventId = Number(params[0]);
      state.assignments = state.assignments.filter(a => a.event_id !== eventId);
      saveState();
      return { lastInsertRowid: 0, changes: 1 };
    }

    if (lower.includes('delete from rounds')) {
      const eventId = Number(params[0]);
      state.rounds = state.rounds.filter(r => r.event_id !== eventId);
      saveState();
      return { lastInsertRowid: 0, changes: 1 };
    }

    if (lower.includes('insert into activity_logs')) {
      const [eventId, action, details] = params;
      state.counters.activity_logs = (state.counters.activity_logs || 0) + 1;
      state.activity_logs.push({
        id: state.counters.activity_logs,
        event_id: Number(eventId),
        action,
        details,
        created_at: new Date().toISOString()
      });
      saveState();
      return { lastInsertRowid: state.counters.activity_logs, changes: 1 };
    }

    return { lastInsertRowid: 0, changes: 0 };
  }
}

export const db = {
  prepare: (sql: string) => new Statement(sql)
};

export default db;
