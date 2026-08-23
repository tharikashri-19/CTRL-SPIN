import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Navbar } from '../../components/common/Navbar';
import { AdminSidebar } from '../../components/admin/AdminSidebar';
import { GDGLoadingAnimation } from '../../components/common/GDGLoadingAnimation';
import { api } from '../../services/api';
import { Activity, PlayCircle, Edit3, Users, Gamepad2, Trophy, TrendingUp } from 'lucide-react';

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
      if (err.message?.includes('Unauthorized')) navigate('/admin');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchStatus(); }, []);

  const handleStartEvent = async () => {
    try { await api.startEvent(); fetchStatus(); }
    catch (err: any) { alert(err.message || 'Failed to start event.'); }
  };

  const statusColor = (s: string) => {
    if (s === 'LIVE' || s === 'ROUND_ACTIVE') return { bg: '#e6f4ea', text: '#34A853', dot: '#34A853' };
    if (s === 'SCORING') return { bg: '#e8f0fe', text: '#4285F4', dot: '#4285F4' };
    if (s === 'EVENT_ENDED') return { bg: '#fef7e0', text: '#FBBC04', dot: '#FBBC04' };
    return { bg: '#f1f3f4', text: '#5f6368', dot: '#9aa0a6' };
  };
  const sc = statusColor(eventData?.status || '');

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-slate-900">
      <Navbar eventStatus={eventData?.status} currentRoundNumber={stats.currentRoundNumber} />

      <div className="flex-1 max-w-7xl w-full mx-auto flex flex-col lg:flex-row">
        <AdminSidebar />

        <main className="flex-1 p-4 sm:p-6 space-y-6">
          {loading ? (
            <GDGLoadingAnimation
              message="INITIALIZING ADMIN DASHBOARD..."
              subMessage="Loading championship state, registered teams & round analytics..."
              fullScreen={false}
              size={130}
            />
          ) : (
            <>
              {/* Page Header */}
              <div className="flex items-center justify-between pb-4 border-b border-slate-200">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-widest text-[#4285F4] font-bold">
                CTRL+SPIN CONTROL ROOM
              </span>
              <h1 className="text-2xl font-black text-slate-900 mt-0.5">Admin Dashboard</h1>
            </div>
            <div>
              {eventData?.status === 'READY' || eventData?.status === 'DRAFT' ? (
                <button
                  onClick={handleStartEvent}
                  className="bg-[#34A853] hover:bg-[#2d9448] text-white font-bold px-5 py-2.5 rounded-xl flex items-center gap-2 shadow-sm transition-all hover:scale-105 active:scale-95"
                >
                  <PlayCircle className="w-4 h-4" /> Start Event
                </button>
              ) : (
                <Link
                  to="/admin/round"
                  className="bg-[#4285F4] hover:bg-[#3367D6] text-white font-bold px-5 py-2.5 rounded-xl flex items-center gap-2 shadow-sm transition-all hover:scale-105 active:scale-95"
                >
                  <PlayCircle className="w-4 h-4" /> Manage Round {stats.currentRoundNumber}
                </Link>
              )}
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Event Status */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-2">
                <Activity className="w-4 h-4 text-[#4285F4]" />
                <span className="text-[11px] font-mono uppercase font-bold text-slate-500">Status</span>
              </div>
              <div className="flex items-center gap-2 mt-1">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: sc.dot }} />
                <span className="text-lg font-black font-mono" style={{ color: sc.text }}>
                  {eventData?.status || 'READY'}
                </span>
              </div>
            </div>

            {/* Current Round */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-4 h-4 text-[#34A853]" />
                <span className="text-[11px] font-mono uppercase font-bold text-slate-500">Round</span>
              </div>
              <div className="text-2xl font-black text-slate-900 font-mono mt-1">
                {stats.currentRoundNumber}
              </div>
            </div>

            {/* Teams */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-2">
                <Users className="w-4 h-4 text-[#4285F4]" />
                <span className="text-[11px] font-mono uppercase font-bold text-slate-500">Teams</span>
              </div>
              <div className="text-2xl font-black text-slate-900 font-mono mt-1">{stats.teams}</div>
            </div>

            {/* Completed Rounds */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-2">
                <Trophy className="w-4 h-4 text-[#FBBC04]" />
                <span className="text-[11px] font-mono uppercase font-bold text-slate-500">Done</span>
              </div>
              <div className="text-2xl font-black text-slate-900 font-mono mt-1">{stats.completedRounds}</div>
            </div>
          </div>

          {/* Workflow Shortcuts */}
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-slate-700 uppercase font-mono tracking-wider">Event Workflow</h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Link to="/admin/round" className="bg-white rounded-2xl border border-slate-200 hover:border-[#34A853]/50 hover:shadow-md p-5 transition-all group space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold uppercase text-[#34A853]">STEP 1</span>
                  <PlayCircle className="w-5 h-5 text-[#34A853] group-hover:scale-110 transition-transform" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Round Control</h3>
                <p className="text-xs text-slate-500">Start rounds, trigger wheel spins, end event.</p>
              </Link>

              <Link to="/admin/scores" className="bg-white rounded-2xl border border-slate-200 hover:border-[#EA4335]/50 hover:shadow-md p-5 transition-all group space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold uppercase text-[#EA4335]">STEP 2</span>
                  <Edit3 className="w-5 h-5 text-[#EA4335] group-hover:scale-110 transition-transform" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Score Entry</h3>
                <p className="text-xs text-slate-500">Enter team points and preview rank deltas.</p>
              </Link>

              <Link to="/admin/teams" className="bg-white rounded-2xl border border-slate-200 hover:border-[#4285F4]/50 hover:shadow-md p-5 transition-all group space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold uppercase text-[#4285F4]">CONFIG</span>
                  <Users className="w-5 h-5 text-[#4285F4] group-hover:scale-110 transition-transform" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Teams & Games</h3>
                <p className="text-xs text-slate-500">Add/edit teams and customize 4 game titles.</p>
              </Link>
            </div>
          </div>
            </>
          )}

        </main>
      </div>
    </div>
  );
};
