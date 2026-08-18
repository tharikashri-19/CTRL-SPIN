// @ts-ignore
import { createClient } from '@supabase/supabase-js';

const env = (import.meta as any).env || {};
const SUPABASE_URL = env.VITE_SUPABASE_URL || 'https://xyzcompany.supabase.co';
const SUPABASE_ANON_KEY = env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.dummy_key_ctrl_spin';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export async function fetchSupabaseTeams() {
  const { data, error } = await supabase
    .from('teams')
    .select('*')
    .order('id', { ascending: true });
  
  if (error) {
    console.warn('[Supabase Client] fetchTeams fallback or error:', error.message);
    return null;
  }
  return data;
}

export async function fetchSupabaseGames() {
  const { data, error } = await supabase
    .from('games')
    .select('*')
    .order('id', { ascending: true });

  if (error) {
    console.warn('[Supabase Client] fetchGames fallback or error:', error.message);
    return null;
  }
  return data;
}

export async function fetchSupabaseAssignments(roundId?: number) {
  let query = supabase.from('assignments').select('*, teams(*), games(*)');
  if (roundId) {
    query = query.eq('round_id', roundId);
  }
  const { data, error } = await query;
  if (error) {
    console.warn('[Supabase Client] fetchAssignments fallback or error:', error.message);
    return null;
  }
  return data;
}
