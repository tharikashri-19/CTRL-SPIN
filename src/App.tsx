import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { GDGBackground } from './components/common/GDGBackground';
import { PublicHome } from './pages/PublicHome';
import { MemberTeamPage } from './pages/MemberTeamPage';
import { LiveLeaderboardPage } from './pages/LiveLeaderboardPage';
import { PresentationPage } from './pages/PresentationPage';

// Admin Pages
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminTeamsPage } from './pages/admin/AdminTeamsPage';
import { AdminGamesPage } from './pages/admin/AdminGamesPage';
import { AdminRoundPage } from './pages/admin/AdminRoundPage';
import { AdminScoresPage } from './pages/admin/AdminScoresPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';
import { TeamSpinPage } from './pages/TeamSpinPage';

export const App: React.FC = () => {
  return (
    <Router>
      <GDGBackground />
      <div className="relative z-10 min-h-screen">
        <Routes>
        {/* Public & Member Routes */}
        <Route path="/" element={<PublicHome />} />
        <Route path="/team" element={<MemberTeamPage />} />
        <Route path="/leaderboard" element={<LiveLeaderboardPage />} />
        <Route path="/presentation" element={<PresentationPage />} />

        {/* Wheel Spin (Admin Controller) */}
        <Route path="/admin/spin" element={<TeamSpinPage />} />

        {/* Admin Routes */}
        <Route path="/admin" element={<AdminLoginPage />} />
        <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
        <Route path="/admin/teams" element={<AdminTeamsPage />} />
        <Route path="/admin/games" element={<AdminGamesPage />} />
        <Route path="/admin/round" element={<AdminRoundPage />} />
        <Route path="/admin/scores" element={<AdminScoresPage />} />
        <Route path="/admin/settings" element={<AdminSettingsPage />} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </div>
    </Router>
  );
};

export default App;
