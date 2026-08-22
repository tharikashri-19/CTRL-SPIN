const API_BASE = '/api';

export function getAuthToken(): string | null {
  return localStorage.getItem('ctrl_admin_token');
}

export function setAuthToken(token: string) {
  localStorage.setItem('ctrl_admin_token', token);
}

export function clearAuthToken() {
  localStorage.removeItem('ctrl_admin_token');
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json();

  if (!response.ok) {
    if (response.status === 401 && endpoint !== '/admin/login') {
      clearAuthToken();
    }
    throw new Error(data.error || 'An unexpected error occurred.');
  }

  return data as T;
}

export const api = {
  // Auth
  loginAdmin: (username: string, password: string) => 
    request<{ token: string; admin: { id: number; username: string } }>('/admin/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  
  getAdminMe: () => request<{ admin: { id: number; username: string } }>('/admin/me'),

  // Event
  getEventStatus: () => request<any>('/event'),
  startEvent: () => request<{ message: string; status: string }>('/event/start', { method: 'POST' }),
  endEvent: () => request<{ message: string; status: string; winner: any }>('/event/end', { method: 'POST' }),
  resetEvent: () => request<{ message: string }>('/event/reset', { method: 'POST' }),
  updateSettings: (settings: any) => request<{ message: string }>('/event/settings', {
    method: 'PUT',
    body: JSON.stringify(settings),
  }),

  // Teams
  getTeams: () => request<any[]>('/teams'),
  createTeam: (teamName: string) => request<any>('/teams', {
    method: 'POST',
    body: JSON.stringify({ teamName }),
  }),
  updateTeam: (id: number, teamName: string) => request<any>(`/teams/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ teamName }),
  }),
  deleteTeam: (id: number) => request<any>(`/teams/${id}`, { method: 'DELETE' }),
  getTeamHistory: (id: number) => request<any>(`/teams/${id}/history`),

  // Games (Max 4 Games)
  getGames: () => request<any[]>('/games'),
  getGameTeams: (id: number) => request<{
    game: any;
    totalAssignedCount: number;
    rounds: Array<{
      roundId: number;
      roundNumber: number;
      roundStatus: string;
      teams: Array<{
        teamId: number;
        teamName: string;
        teamColor: string;
        assignedAt: string;
        points: number | null;
        isScored: boolean;
      }>;
    }>;
  }>(`/games/${id}/teams`),
  createGame: (data: { gameName: string; icon?: string; color?: string }) => request<any>('/games', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  updateGame: (id: number, data: { gameName?: string; icon?: string; color?: string; isActive?: number | boolean }) => request<any>(`/games/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  }),
  deleteGame: (id: number) => request<any>(`/games/${id}`, { method: 'DELETE' }),

  // Rounds
  getRounds: () => request<any[]>('/rounds'),
  getCurrentRound: () => request<any>('/rounds/current'),
  startNewRound: () => request<{ message: string; round: any }>('/rounds/start', { method: 'POST' }),
  stopRound: (id: number) => request<{ message: string }>(`/rounds/${id}/stop`, { method: 'POST' }),

  // Spin
  spinWheel: (teamId: number, autoCommit?: boolean) => request<any>('/spin', {
    method: 'POST',
    body: JSON.stringify({ teamId, autoCommit }),
  }),
  assignTeamGame: (roundId: number, teamId: number, gameId: number) => request<{ message: string; assignment: any }>('/spin/assign', {
    method: 'POST',
    body: JSON.stringify({ roundId, teamId, gameId }),
  }),

  // Scores
  saveScore: (roundId: number, teamId: number, points: number) => request<any>('/scores', {
    method: 'POST',
    body: JSON.stringify({ roundId, teamId, points }),
  }),
  getLeaderboardPreview: () => request<{ roundNumber: number; preview: any[] }>('/leaderboard/preview'),
  submitRoundScores: (roundId: number) => request<{ message: string; leaderboard: any[] }>(`/rounds/${roundId}/submit`, {
    method: 'POST',
  }),

  // Leaderboard
  getLeaderboard: () => request<{ event: any; leaderboard: any[] }>('/leaderboard'),

  // Display Board Announcements
  getDisplayMessages: () => request<Array<{ id: number; message: string; created_at: string }>>('/messages'),
  postDisplayMessage: (message: string) => request<{ message: string; data: any }>('/messages', {
    method: 'POST',
    body: JSON.stringify({ message }),
  }),
  deleteAllDisplayMessages: () => request<{ message: string }>('/messages', { method: 'DELETE' }),
  deleteDisplayMessage: (id: number) => request<{ message: string }>(`/messages/${id}`, { method: 'DELETE' }),
};

