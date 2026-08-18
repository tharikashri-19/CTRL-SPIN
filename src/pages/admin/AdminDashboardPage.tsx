import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Navbar } from '../../components/common/Navbar';
import { AdminSidebar } from '../../components/admin/AdminSidebar';
import { api } from '../../services/api';
import { Activity, PlayCircle, StopCircle, Edit3, Users, Gamepad2, Trophy, Shield, Sparkles } from 'lucide-react';

export const AdminDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [eventData, setEventData] = useState<any>(null);
  const [stats, setStats] = useState<any>({ teams: 0, games: 0, completedRounds: 0, currentRoundNumber: 1 });
  const [loading, setLoading] = useState(true);

  const fetchStatus = async () => {
    try {
      const data = await api.getEventStatus();
      setEventData(data.event);
      setStats(data.stats);
    } catch (err: any) {
      if (err.message?.includes('Unauthorized')) {
        navigate('/admin');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  const handleStartEvent = async () => {
    try {
      await api.startEvent();
      fetchStatus();
    } catch (err: any) {
      alert(err.message || 'Failed to start event.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#080c14] text-slate-100">
      <Navbar eventStatus={eventData?.status} currentRoundNumber={stats.currentRoundNumber} />

      <div className="flex-1 max-w-7xl w-full mx-auto flex">
        <AdminSidebar />

        <main className="flex-1 p-6 space-y-8">
          
          {/* Header Banner */}
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <span className="text-xs font-mono uppercase tracking-widest text-pink-400 font-bold">
                CTRL+SPIN CONTROL ROOM
              </span>
              <h1 className="text-3xl font-black text-white">
                ADMIN DASHBOARD
              </h1>
            </div>

            {/* Quick State Actions */}
            <div>
              {eventData?.status === 'READY' || eventData?.status === 'DRAFT' ? (
                <button
                  onClick={handleStartEvent}
                  className="btn-neon-cyan flex items-center gap-2"
                >
                  <PlayCircle className="w-5 h-5" />
                  START EVENT (SET LIVE)
                </button>
              ) : (
                <Link
                  to="/admin/round"
                  className="btn-neon-magenta flex items-center gap-2"
                >
                  <PlayCircle className="w-5 h-5" />
                  MANAGE ROUND {stats.currentRoundNumber}
                </Link>
              )}
            </div>
          </div>

          {/* Core Stats Overview Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl glass-panel-glow border-cyan-500/30">
              <span className="text-xs font-mono uppercase font-bold text-slate-400">EVENT STATUS</span>
              <div className="text-2xl font-black text-cyan-400 font-mono mt-1">
                ● {eventData?.status || 'READY'}
              </div>
            </div>

            <div className="p-5 rounded-2xl glass-panel">
              <span className="text-xs font-mono uppercase font-bold text-slate-400">CURRENT ROUND</span>
              <div className="text-2xl font-black text-white font-mono mt-1">
                ROUND {stats.currentRoundNumber}
              </div>
            </div>

            <div className="p-5 rounded-2xl glass-panel">
              <span className="text-xs font-mono uppercase font-bold text-slate-400">REGISTERED TEAMS</span>
              <div className="text-2xl font-black text-white font-mono mt-1">
                {stats.teams} TEAMS
              </div>
            </div>

            <div className="p-5 rounded-2xl glass-panel">
              <span className="text-xs font-mono uppercase font-bold text-slate-400">COMPLETED ROUNDS</span>
              <div className="text-2xl font-black text-amber-400 font-mono mt-1">
                {stats.completedRounds} ROUNDS
              </div>
            </div>
          </div>

          {/* Workflow Step Shortcut Buttons */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-white font-mono">
              EVENT LIFECYCLE WORKFLOW
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Link
                to="/admin/round"
                className="p-5 rounded-2xl glass-panel hover:border-cyan-500/50 transition-all group space-y-2"
              >
                <div className="flex items-center justify-between text-cyan-400">
                  <span className="text-xs font-mono font-bold uppercase">STEP 1: ROUND CONTROL</span>
                  <PlayCircle className="w-5 h-5 group-hover:scale-110 transition-transform" />
                </div>
                <h3 className="text-lg font-bold text-white">Start / Manage Round</h3>
                <p className="text-xs text-slate-400">
                  Create Round N+1, track spinning progress per team, or end event.
                </p>
              </Link>

              <Link
                to="/admin/scores"
                className="p-5 rounded-2xl glass-panel hover:border-pink-500/50 transition-all group space-y-2"
              >
                <div className="flex items-center justify-between text-pink-400">
                  <span className="text-xs font-mono font-bold uppercase">STEP 2: SCORE MANAGEMENT</span>
                  <Edit3 className="w-5 h-5 group-hover:scale-110 transition-transform" />
                </div>
                <h3 className="text-lg font-bold text-white">Enter & Preview Scores</h3>
                <p className="text-xs text-slate-400">
                  Enter team points, validate scores, and preview rank deltas before submitting.
                </p>
              </Link>

              <Link
                to="/admin/teams"
                className="p-5 rounded-2xl glass-panel hover:border-emerald-500/50 transition-all group space-y-2"
              >
                <div className="flex items-center justify-between text-emerald-400">
                  <span className="text-xs font-mono font-bold uppercase">CONFIG: TEAMS & GAMES</span>
                  <Users className="w-5 h-5 group-hover:scale-110 transition-transform" />
                </div>
                <h3 className="text-lg font-bold text-white">Team & Game Setup</h3>
                <p className="text-xs text-slate-400">
                  Add/edit teams, inspect round history, and customize the 4 game titles.
                </p>
              </Link>
            </div>
          </div>

        </main>
      </div>
    </div>
  );
};
