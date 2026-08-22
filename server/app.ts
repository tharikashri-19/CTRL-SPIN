import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

import { initSupabaseDB } from './supabaseClient.js';
import { requireAdmin } from './middleware/auth.js';
import {
  adminLogin,
  getAdminMe,
  getEventStatus,
  startEvent,
  endEvent,
  resetEvent,
  updateEventSettings,
  getTeams,
  createTeam,
  updateTeam,
  deleteTeam,
  getTeamHistory,
  getGames,
  getGameAssignments,
  createGame,
  updateGame,
  deleteGame,
  getRounds,
  getCurrentRound,
  startNewRound,
  stopActiveRound,
  spinWheel,
  assignTeamGame,
  saveScore,
  submitRoundScores,
  getLeaderboard,
  getLeaderboardPreview,
  getDisplayMessages,
  postDisplayMessage,
  deleteAllDisplayMessages,
  deleteDisplayMessage
} from './controllers/apiControllers.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const app = express();

app.use(cors());
app.use(express.json());

// Initialize Supabase DB check
initSupabaseDB();

// ------------------- API ROUTES -------------------

// Public Auth
app.post('/api/admin/login', adminLogin);
app.get('/api/admin/me', requireAdmin, getAdminMe);

// Public Event Status & Leaderboard
app.get('/api/event', getEventStatus);
app.get('/api/leaderboard', getLeaderboard);
app.get('/api/teams', getTeams);
app.get('/api/teams/:id/history', getTeamHistory);
app.get('/api/games', getGames);
app.get('/api/games/:id/teams', getGameAssignments);
app.get('/api/rounds', getRounds);
app.get('/api/rounds/current', getCurrentRound);

// Public Display Board Messages
app.get('/api/messages', getDisplayMessages);
app.post('/api/messages', requireAdmin, postDisplayMessage);
app.delete('/api/messages', requireAdmin, deleteAllDisplayMessages);
app.delete('/api/messages/:id', requireAdmin, deleteDisplayMessage);

// Public Wheel Spin (Backend validation & assignment)
app.post('/api/spin', spinWheel);
app.post('/api/spin/assign', requireAdmin, assignTeamGame);

// Protected Admin Controls
app.post('/api/event/start', requireAdmin, startEvent);
app.post('/api/event/end', requireAdmin, endEvent);
app.post('/api/event/reset', requireAdmin, resetEvent);
app.put('/api/event/settings', requireAdmin, updateEventSettings);

app.post('/api/teams', requireAdmin, createTeam);
app.put('/api/teams/:id', requireAdmin, updateTeam);
app.delete('/api/teams/:id', requireAdmin, deleteTeam);

app.post('/api/games', requireAdmin, createGame);
app.put('/api/games/:id', requireAdmin, updateGame);
app.delete('/api/games/:id', requireAdmin, deleteGame);

app.post('/api/rounds/start', requireAdmin, startNewRound);
app.post('/api/rounds/:id/stop', requireAdmin, stopActiveRound);

app.post('/api/scores', requireAdmin, saveScore);
app.get('/api/leaderboard/preview', requireAdmin, getLeaderboardPreview);
app.post('/api/rounds/:id/submit', requireAdmin, submitRoundScores);

// Serve static frontend assets in production build if needed
const distPath = path.join(__dirname, '..', 'dist');
app.use(express.static(distPath));

export default app;
