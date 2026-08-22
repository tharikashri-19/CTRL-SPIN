export type EventStatus = 
  | 'DRAFT' 
  | 'READY' 
  | 'LIVE' 
  | 'ROUND_ACTIVE' 
  | 'SCORING' 
  | 'ROUND_COMPLETED' 
  | 'EVENT_ENDED';

export interface EventData {
  id: number;
  event_name: string;
  description: string | null;
  rules: string | null;
  status: EventStatus;
  min_game_assignments: number;
  min_score: number;
  max_score: number;
  created_at: string;
  started_at: string | null;
  ended_at: string | null;
}

export interface EventStats {
  teams: number;
  games: number;
  completedRounds: number;
  currentRoundNumber: number;
}

export interface Team {
  id: number;
  team_name: string;
  color?: string;
  totalScore?: number;
  roundsPlayed?: number;
  created_at?: string;
}

export interface Game {
  id: number;
  game_name: string;
  icon: string;
  color: string;
  is_active: number;
}

export interface Round {
  id: number;
  event_id: number;
  round_number: number;
  status: 'ACTIVE' | 'COMPLETED';
  started_at: string;
  completed_at: string | null;
}

export interface Assignment {
  id: number;
  team_id: number;
  game_id: number;
  team_name: string;
  game_name: string;
  icon: string;
  color: string;
}

export interface Score {
  id: number;
  team_id: number;
  points: number;
  team_name: string;
}

export interface RoundHistoryItem {
  roundNumber: number;
  gameName: string;
  gameIcon: string;
  gameColor: string;
  points: number;
  assignedAt: string;
}

export interface LeaderboardEntry {
  teamId: number;
  teamName: string;
  totalScore: number;
  roundsPlayed: number;
  rank?: number;
  rounds?: RoundHistoryItem[];
}

export interface PreviewEntry {
  teamId: number;
  teamName: string;
  currentRank: number;
  newRank: number;
  rankDelta: number;
  currentTotal: number;
  currentRoundPoints: number;
  newTotal: number;
}

export interface SpinResultData {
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

export interface DisplayMessage {
  id: number;
  message: string;
  created_at: string;
}

