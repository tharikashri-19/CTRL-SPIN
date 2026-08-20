import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Disc, Trophy, Monitor, Shield, Volume2, VolumeX, Activity, Users, Menu, X } from 'lucide-react';
import { isSoundEnabled, toggleSound } from '../../services/sound';

interface NavbarProps {
  eventStatus?: string;
  currentRoundNumber?: number;
}

export const Navbar: React.FC<NavbarProps> = ({ eventStatus = 'LIVE', currentRoundNumber = 1 }) => {
  const location = useLocation();
  const [soundOn, setSoundOn] = useState(isSoundEnabled());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
          <span className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-[#4285F4]/10 border border-[#4285F4]/30 text-[#4285F4] text-[11px] sm:text-xs font-bold tracking-wider animate-pulse whitespace-nowrap">
            <span className="w-2 h-2 rounded-full bg-[#4285F4] animate-ping" />
            <span className="hidden xs:inline">GDG LIVE •</span> R{currentRoundNumber}
          </span>
        );
      case 'EVENT_ENDED':
        return (
          <span className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-[#FBBC04]/20 border border-[#FBBC04]/40 text-amber-700 text-[11px] sm:text-xs font-bold tracking-wider whitespace-nowrap">
            <Trophy className="w-3.5 h-3.5 text-amber-600" /> FINALE
          </span>
        );
      default:
        return (
          <span className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-slate-200 border border-slate-300 text-slate-600 text-[11px] sm:text-xs font-semibold whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400" /> {eventStatus || 'READY'}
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
        <Link to="/" className="flex items-center gap-2.5 sm:gap-3 group">
          <div className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-[#4285F4] via-[#EA4335] to-[#FBBC04] p-[1.5px] shadow-sm group-hover:shadow-md transition-all duration-300 flex-shrink-0">
            <div className="w-full h-full bg-white rounded-[9.5px] sm:rounded-[10.5px] flex items-center justify-center">
              <Disc className="w-5 h-5 text-[#4285F4] animate-spin-slow group-hover:scale-110 transition-transform" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-1">
              <span className="font-black text-lg sm:text-xl tracking-tight text-slate-900 font-sans whitespace-nowrap">
                GDG <span className="text-[#4285F4]">CTRL</span><span className="text-[#EA4335]">+</span><span className="text-[#FBBC04]">SPIN</span>
              </span>
            </div>
            <span className="text-[9px] sm:text-[10px] uppercase font-mono tracking-widest text-slate-400 block -mt-1 font-semibold">
              GOOGLE DEVELOPER GROUPS
            </span>
          </div>
        </Link>

        {/* Public Desktop Navigation Bar */}
        <nav className="hidden md:flex items-center gap-1 bg-slate-100 p-1.5 rounded-2xl border border-slate-200">
          <Link
            to="/"
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-sm font-semibold transition-all ${
              isActive('/')
                ? 'bg-white text-[#4285F4] border border-[#4285F4]/30 shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            <Activity className="w-4 h-4 text-[#4285F4]" />
            Home
          </Link>

          <Link
            to="/team"
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-sm font-semibold transition-all ${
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
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-sm font-semibold transition-all ${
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
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-sm font-semibold transition-all ${
              isActive('/presentation')
                ? 'bg-white text-[#4285F4] border border-[#4285F4]/30 shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            <Monitor className="w-4 h-4 text-[#EA4335]" />
            Display Board
          </Link>
        </nav>

        {/* Right Actions (Status, Sound, Admin, Mobile Toggle) */}
        <div className="flex items-center gap-2 sm:gap-3">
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
            className={`hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold tracking-wider uppercase transition-all whitespace-nowrap ${
              location.pathname.startsWith('/admin')
                ? 'bg-[#EA4335] text-white shadow-sm'
                : 'bg-white border border-[#EA4335]/40 text-[#EA4335] hover:bg-[#EA4335]/10 shadow-sm'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            Admin
          </Link>

          {/* Mobile Menu Toggle Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 md:hidden shadow-sm"
            aria-label="Toggle Navigation Menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

      </div>

      {/* Mobile Drawer Dropdown Navigation */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white/95 backdrop-blur-md px-4 py-3 space-y-1.5 shadow-lg">
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-bold transition-all ${
              isActive('/') ? 'bg-[#4285F4]/10 text-[#4285F4]' : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Activity className="w-4 h-4 text-[#4285F4]" />
            Home
          </Link>

          <Link
            to="/team"
            onClick={() => setMobileMenuOpen(false)}
            className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-bold transition-all ${
              isActive('/team') ? 'bg-[#4285F4]/10 text-[#4285F4]' : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Users className="w-4 h-4 text-[#34A853]" />
            My Team
          </Link>

          <Link
            to="/leaderboard"
            onClick={() => setMobileMenuOpen(false)}
            className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-bold transition-all ${
              isActive('/leaderboard') ? 'bg-[#4285F4]/10 text-[#4285F4]' : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Trophy className="w-4 h-4 text-[#FBBC04]" />
            Leaderboard
          </Link>

          <Link
            to="/presentation"
            onClick={() => setMobileMenuOpen(false)}
            className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-bold transition-all ${
              isActive('/presentation') ? 'bg-[#4285F4]/10 text-[#4285F4]' : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Monitor className="w-4 h-4 text-[#EA4335]" />
            Display Board
          </Link>

          <Link
            to="/admin"
            onClick={() => setMobileMenuOpen(false)}
            className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-bold transition-all ${
              location.pathname.startsWith('/admin') ? 'bg-[#EA4335] text-white' : 'text-[#EA4335] hover:bg-rose-50'
            }`}
          >
            <Shield className="w-4 h-4" />
            Admin Panel
          </Link>
        </div>
      )}
    </header>
  );
};
