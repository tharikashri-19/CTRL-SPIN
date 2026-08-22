// @ts-ignore
import { createClient } from '@supabase/supabase-js';

const env = (import.meta as any).env || {};
const SUPABASE_URL = env.VITE_SUPABASE_URL || 'https://xyzcompany.supabase.co';
const SUPABASE_ANON_KEY = env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.dummy_key_ctrl_spin';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Client-side quick caches for zero-latency UI identification
let cachedTeams: { data: any[]; timestamp: number } | null = null;
let cachedGames: { data: any[]; timestamp: number } | null = null;
const CLIENT_CACHE_TTL_MS = 10000;

export async function fetchSupabaseTeams(force = false) {
  if (!force && cachedTeams && (Date.now() - cachedTeams.timestamp < CLIENT_CACHE_TTL_MS)) {
    return cachedTeams.data;
  }

  const { data, error } = await supabase
    .from('teams')
    .select('*')
    .order('id', { ascending: true });
  
  if (error) {
    console.warn('[Supabase Client] fetchTeams fallback or error:', error.message);
    return cachedTeams?.data || null;
  }

  if (data) {
    cachedTeams = { data, timestamp: Date.now() };
  }
  return data;
}

export async function fetchSupabaseGames(force = false) {
  if (!force && cachedGames && (Date.now() - cachedGames.timestamp < CLIENT_CACHE_TTL_MS)) {
    return cachedGames.data;
  }

  const { data, error } = await supabase
    .from('games')
    .select('*')
    .order('id', { ascending: true });

  if (error) {
    console.warn('[Supabase Client] fetchGames fallback or error:', error.message);
    return cachedGames?.data || null;
  }

  if (data) {
    cachedGames = { data, timestamp: Date.now() };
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

