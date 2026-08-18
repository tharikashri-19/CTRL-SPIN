// @ts-ignore
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';

dotenv.config();

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || 'https://vutdzaitrxyrjunvvayq.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_ddHo2bAW-igSa1m-q9Cxbg_lG-IsT5T';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

console.log('[Supabase DB] Connected to:', SUPABASE_URL);

/**
 * Auto-seeds Supabase database if tables are empty
 */
export async function initSupabaseDB() {
  try {
    // 1. Check & Seed Event
    const { data: events, error: eventErr } = await supabase.from('events').select('id').limit(1);
    if (!eventErr && (!events || events.length === 0)) {
      await supabase.from('events').insert({
        id: 1,
        event_name: 'GDG CTRL+SPIN Championship',
        description: 'Google Developer Groups Dynamic Interactive Competition',
        rules: 'Teams participate in game rounds. Only Admin can trigger wheel spins and score entries.',
        status: 'READY',
        min_game_assignments: 3,
        min_score: 0,
        max_score: 100
      });
      console.log('[Supabase Seed] Initialized default event.');
    }

    // 2. Check & Seed Games
    const { data: games } = await supabase.from('games').select('id').limit(1);
    if (!games || games.length === 0) {
      await supabase.from('games').insert([
        { game_name: 'Memory Challenge', icon: 'brain', color: '#4285F4', is_active: 1 },
        { game_name: 'Coding Battle', icon: 'code', color: '#EA4335', is_active: 1 },
        { game_name: 'Puzzle Quest', icon: 'puzzle', color: '#FBBC04', is_active: 1 },
        { game_name: 'Speed Quiz', icon: 'zap', color: '#34A853', is_active: 1 }
      ]);
      console.log('[Supabase Seed] Initialized 4 GDG competition games.');
    }

    // 3. Check & Seed Teams
    const { data: teams } = await supabase.from('teams').select('id').limit(1);
    if (!teams || teams.length === 0) {
      await supabase.from('teams').insert([
        { team_name: 'Alpha Developers', color: '#4285F4' },
        { team_name: 'Beta Hackers', color: '#EA4335' },
        { team_name: 'Gamma Coders', color: '#FBBC04' },
        { team_name: 'Delta Engineers', color: '#34A853' }
      ]);
      console.log('[Supabase Seed] Initialized default sample teams.');
    }

    // 4. Check & Seed Admin (password: gdg@2026new)
    const { data: admins } = await supabase.from('admins').select('id').limit(1);
    if (!admins || admins.length === 0) {
      const hash = bcrypt.hashSync('gdg@2026new', 10);
      await supabase.from('admins').insert({
        username: 'admin',
        password_hash: hash
      });
      console.log('[Supabase Seed] Initialized default admin account.');
    }

    console.log('[Supabase DB] Database verified & ready.');
  } catch (err) {
    console.error('[Supabase DB] Init check:', err);
  }
}
