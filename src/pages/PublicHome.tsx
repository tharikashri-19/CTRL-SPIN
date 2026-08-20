import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../components/common/Navbar';
import { Shuffle } from '../components/common/Shuffle';
import { api } from '../services/api';
import { getSocket } from '../services/socket';
import { Trophy, Activity, Sparkles, Flame, Users, Gamepad2, ArrowRight } from 'lucide-react';

export const PublicHome: React.FC = () => {
  const [eventData, setEventData] = useState<any>(null);
  const [stats, setStats] = useState<any>({ teams: 0, games: 0, completedRounds: 0, currentRoundNumber: 1 });
  const [loading, setLoading] = useState(true);

  const fetchStatus = async () => {
    try {
      const data = await api.getEventStatus();
      setEventData(data.event);
      setStats(data.stats);
    } catch (e) {
      console.error('Failed to load event status:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();

    const socket = getSocket();
    socket.on('EVENT_UPDATED', fetchStatus);
    socket.on('ROUND_STARTED', fetchStatus);
    socket.on('ROUND_SUBMITTED', fetchStatus);
    socket.on('EVENT_ENDED', fetchStatus);
    socket.on('EVENT_RESET', fetchStatus);

    return () => {
      socket.off('EVENT_UPDATED', fetchStatus);
      socket.off('ROUND_STARTED', fetchStatus);
      socket.off('ROUND_SUBMITTED', fetchStatus);
      socket.off('EVENT_ENDED', fetchStatus);
      socket.off('EVENT_RESET', fetchStatus);
    };
  }, []);

  const getStatusDisplay = () => {
    if (!eventData) return null;
    const status = eventData.status;

    if (status === 'EVENT_ENDED') {
      return (
        <div className="p-8 rounded-3xl bg-gradient-to-r from-amber-500/10 via-yellow-500/20 to-amber-500/10 border-2 border-amber-300 text-center space-y-4 shadow-card-soft">
          <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold uppercase tracking-widest">
            <Trophy className="w-4 h-4 text-[#FBBC04]" /> EVENT COMPLETED
          </div>
          <h2 className="text-3xl sm:text-5xl font-black text-slate-900">
            CTRL+SPIN FINAL RESULTS
          </h2>
          <p className="text-slate-600 text-lg max-w-xl mx-auto">
            The championship has officially ended! View the final team standings and winner presentation.
          </p>
          <div className="pt-2 flex justify-center">
            <Link to="/leaderboard" className="btn-gdg-blue flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[#FBBC04]" />
              VIEW FINAL LEADERBOARD
            </Link>
          </div>
        </div>
      );
    }

    if (status === 'LIVE' || status === 'ROUND_ACTIVE' || status === 'SCORING') {
      return (
        <div className="p-8 rounded-3xl bg-white border border-slate-200 text-center space-y-4 relative overflow-hidden shadow-card-soft">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#4285F4]/10 border border-[#4285F4]/30 text-[#4285F4] text-xs font-extrabold uppercase tracking-widest">
            <Flame className="w-4 h-4 text-[#4285F4] animate-bounce" />
            GDG COMPETITION LIVE — ROUND {stats.currentRoundNumber}
          </div>
          <h2 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight">
            ROUND {stats.currentRoundNumber} CHALLENGE IN PROGRESS
          </h2>
          <p className="text-slate-600 text-lg max-w-xl mx-auto">
            Teams participate in assigned challenges. Check your team dashboard to view your current game!
          </p>
          <div className="pt-4 flex flex-wrap justify-center gap-4">
            <Link to="/team" className="btn-gdg-blue flex items-center gap-2 text-base px-6 py-3">
              <Users className="w-5 h-5" />
              VIEW MY TEAM DASHBOARD
            </Link>
            <Link to="/leaderboard" className="btn-gdg-outline flex items-center gap-2 text-base px-6 py-3">
              <Trophy className="w-5 h-5 text-[#FBBC04]" />
              LIVE LEADERBOARD
            </Link>
          </div>
        </div>
      );
    }

    return (
      <div className="p-8 rounded-3xl glass-panel text-center space-y-4">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-200 text-slate-700 text-xs font-bold uppercase tracking-widest">
          <span className="w-2 h-2 rounded-full bg-slate-500" /> PRE-EVENT WAITING ROOM
        </div>
        <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900">
          EVENT STARTING SOON
        </h2>
        <p className="text-slate-600 text-base max-w-lg mx-auto">
          The GDG CTRL+SPIN competition will begin shortly. Please wait for the event administrator to start Round 1.
        </p>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-slate-900">
      <Navbar eventStatus={eventData?.status} currentRoundNumber={stats.currentRoundNumber} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-6 sm:space-y-10">
        
        {/* Hero Header matching GDG on Campus CIT UI */}
        <div className="text-center space-y-3 sm:space-y-4 max-w-4xl mx-auto pt-2 sm:pt-6 pb-2">
          {/* Active Badge Pill */}
          <div className="gdg-pill-badge mx-auto text-xs px-3 sm:px-4 py-1">
            <span className="w-2.5 h-2.5 rounded-full bg-[#34A853] animate-pulse" />
            240+ Active Developers · CIT Chapter
          </div>

          {/* Main Title */}
          <h1 className="text-4xl sm:text-7xl md:text-8xl font-black tracking-tight font-sans text-slate-900 leading-none">
            <span className="text-[#4285F4]">GDG</span>{' '}
            <span className="text-slate-800">on Campus</span>
            <div className="text-[#34A853] text-3xl sm:text-6xl md:text-7xl font-extrabold mt-1">
              CIT
            </div>
          </h1>

          <p className="text-[10px] sm:text-sm uppercase font-mono tracking-widest text-slate-400 font-bold">
            COIMBATORE INSTITUTE OF TECHNOLOGY
          </p>

          {/* Animated Shuffle "CTRL+SPIN" with GDG Brand Colors */}
          <div className="pt-2 flex justify-center w-full overflow-hidden">
            <Shuffle
              text="CTRL+SPIN"
              tag="h2"
              charColors={[
                '#4285F4', '#4285F4', '#4285F4', '#4285F4', // CTRL (Blue)
                '#FBBC04',                                   // + (Yellow)
                '#EA4335', '#EA4335', '#EA4335', '#EA4335'  // SPIN (Red)
              ]}
              className="text-3xl sm:text-6xl md:text-7xl font-black tracking-tight font-sans cursor-pointer hover:scale-105 transition-transform"
              shuffleDirection="right"
              duration={0.35}
              animationMode="evenodd"
              shuffleTimes={2}
              ease="power3.out"
              stagger={0.03}
              threshold={0.1}
              triggerOnce={false}
              triggerOnHover={true}
              respectReducedMotion={true}
            />
          </div>

          <p className="text-slate-600 text-sm sm:text-lg max-w-2xl mx-auto font-sans leading-relaxed px-2">
            The official Google Developer Group on Campus team competition platform. Spin the wheel, complete real-world challenges, and level up with peer developers.
          </p>

          {/* Pill Action Buttons (Full width on mobile) */}
          <div className="pt-2 sm:pt-4 flex flex-col sm:flex-row justify-center items-stretch sm:items-center gap-3 sm:gap-4 max-w-md sm:max-w-none mx-auto">
            <Link to="/team" className="btn-gdg-pill-primary w-full sm:w-auto justify-center text-center py-3.5 sm:py-3">
              Go to Dashboard <ArrowRight className="w-5 h-5" />
            </Link>
            <Link to="/leaderboard" className="btn-gdg-pill-secondary w-full sm:w-auto justify-center text-center py-3.5 sm:py-3">
              <Trophy className="w-5 h-5 text-[#FBBC04]" /> Explore Leaderboard
            </Link>
          </div>
        </div>

        {/* Dynamic Status Display */}
        {getStatusDisplay()}

        {/* Quick Stats Grid (Light Theme) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4">
          <div className="p-4 sm:p-5 rounded-2xl glass-panel text-center">
            <Users className="w-5 h-5 sm:w-6 sm:h-6 text-[#4285F4] mx-auto mb-1.5" />
            <div className="text-2xl sm:text-3xl font-black text-slate-900 font-mono">{stats.teams}</div>
            <span className="text-[10px] sm:text-xs uppercase font-mono text-slate-500 font-bold">TEAMS</span>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl glass-panel text-center">
            <Gamepad2 className="w-5 h-5 sm:w-6 sm:h-6 text-[#EA4335] mx-auto mb-1.5" />
            <div className="text-2xl sm:text-3xl font-black text-slate-900 font-mono">{stats.games}</div>
            <span className="text-[10px] sm:text-xs uppercase font-mono text-slate-500 font-bold">GAMES</span>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl glass-panel text-center">
            <Activity className="w-5 h-5 sm:w-6 sm:h-6 text-[#34A853] mx-auto mb-1.5" />
            <div className="text-2xl sm:text-3xl font-black text-slate-900 font-mono">R{stats.currentRoundNumber}</div>
            <span className="text-[10px] sm:text-xs uppercase font-mono text-slate-500 font-bold">CURRENT</span>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl glass-panel text-center">
            <Trophy className="w-5 h-5 sm:w-6 sm:h-6 text-[#FBBC04] mx-auto mb-1.5" />
            <div className="text-2xl sm:text-3xl font-black text-slate-900 font-mono">{stats.completedRounds}</div>
            <span className="text-[10px] sm:text-xs uppercase font-mono text-slate-500 font-bold">ROUNDS</span>
          </div>
        </div>

      </main>
    </div>
  );
};
