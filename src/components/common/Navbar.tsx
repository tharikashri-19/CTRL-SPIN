import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Disc, Trophy, Monitor, Shield, Volume2, VolumeX, Activity, Users } from 'lucide-react';
import { isSoundEnabled, toggleSound } from '../../services/sound';

interface NavbarProps {
  eventStatus?: string;
  currentRoundNumber?: number;
}

export const Navbar: React.FC<NavbarProps> = ({ eventStatus = 'LIVE', currentRoundNumber = 1 }) => {
  const location = useLocation();
  const [soundOn, setSoundOn] = useState(isSoundEnabled());

  const handleToggleSound = () => {
    const updated = toggleSound();
    setSoundOn(updated);
  };

  const isActive = (path: string) => {
    if (path === '/' && location.pathname === '/') return true;
    if (path !== '/' && location.pathname.startsWith(path)) return true;
    return false;
  };

  const getStatusBadge = () => {
    switch (eventStatus) {
      case 'LIVE':
      case 'ROUND_ACTIVE':
      case 'SCORING':
        return (
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#4285F4]/10 border border-[#4285F4]/30 text-[#4285F4] text-xs font-bold tracking-wider animate-pulse">
            <span className="w-2 h-2 rounded-full bg-[#4285F4] animate-ping" />
            GDG LIVE • ROUND {currentRoundNumber}
          </span>
        );
      case 'EVENT_ENDED':
        return (
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FBBC04]/20 border border-[#FBBC04]/40 text-amber-700 text-xs font-bold tracking-wider">
            🏆 EVENT FINALE
          </span>
        );
      default:
        return (
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-200 border border-slate-300 text-slate-600 text-xs font-semibold">
            ● {eventStatus || 'READY'}
          </span>
        );
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full glass-panel border-b border-slate-200 backdrop-blur-md">
      {/* GDG Official Colors Header Line */}
      <div className="gdg-header-stripe" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        
        {/* GDG CTRL+SPIN Branding */}
        <Link to="/" className="flex items-center gap-3 group">
          <div className="relative w-10 h-10 rounded-xl bg-gradient-to-tr from-[#4285F4] via-[#EA4335] to-[#FBBC04] p-[1.5px] shadow-sm group-hover:shadow-md transition-all duration-300">
            <div className="w-full h-full bg-white rounded-[10.5px] flex items-center justify-center">
              <Disc className="w-5 h-5 text-[#4285F4] animate-spin-slow group-hover:scale-110 transition-transform" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-xl tracking-wider text-slate-900 font-sans">
                GDG <span className="text-[#4285F4]">CTRL</span><span className="text-[#EA4335]">+</span><span className="text-[#FBBC04]">SPIN</span>
              </span>
            </div>
            <span className="text-[10px] uppercase font-mono tracking-widest text-slate-400 block -mt-1 font-semibold">
              GOOGLE DEVELOPER GROUPS
            </span>
          </div>
        </Link>

        {/* Public Navigation Bar (Light White Theme) */}
        <nav className="hidden md:flex items-center gap-1 bg-slate-100 p-1.5 rounded-2xl border border-slate-200">
          <Link
            to="/"
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
              isActive('/')
                ? 'bg-white text-[#4285F4] border border-[#4285F4]/30 shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            <Activity className="w-4 h-4" />
            Home
          </Link>

          <Link
            to="/team"
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
              isActive('/team')
                ? 'bg-white text-[#4285F4] border border-[#4285F4]/30 shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            <Users className="w-4 h-4 text-[#34A853]" />
            My Team
          </Link>

          <Link
            to="/leaderboard"
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
              isActive('/leaderboard')
                ? 'bg-white text-[#4285F4] border border-[#4285F4]/30 shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            <Trophy className="w-4 h-4 text-[#FBBC04]" />
            Leaderboard
          </Link>

          <Link
            to="/presentation"
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
              isActive('/presentation')
                ? 'bg-white text-[#4285F4] border border-[#4285F4]/30 shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            <Monitor className="w-4 h-4" />
            Display Board
          </Link>
        </nav>

        {/* Status & Admin Action */}
        <div className="flex items-center gap-3">
          {getStatusBadge()}

          <button
            onClick={handleToggleSound}
            className="p-2 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-[#4285F4] hover:border-[#4285F4]/40 transition-all shadow-sm"
            title={soundOn ? 'Sound FX Enabled' : 'Sound FX Muted'}
          >
            {soundOn ? <Volume2 className="w-4 h-4 text-[#4285F4]" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
          </button>

          <Link
            to="/admin"
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold tracking-wider uppercase transition-all ${
              location.pathname.startsWith('/admin')
                ? 'bg-[#EA4335] text-white shadow-sm'
                : 'bg-white border border-[#EA4335]/40 text-[#EA4335] hover:bg-[#EA4335]/10 shadow-sm'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            Admin Login
          </Link>
        </div>

      </div>
    </header>
  );
};
