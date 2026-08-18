import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, Gamepad2, PlayCircle, Edit3, Settings, LogOut, Disc, Shield } from 'lucide-react';
import { clearAuthToken } from '../../services/api';

export const AdminSidebar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    clearAuthToken();
    navigate('/admin');
  };

  const navItems = [
    { label: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Round Control', path: '/admin/round', icon: PlayCircle },
    { label: 'Score Entry', path: '/admin/scores', icon: Edit3 },
    { label: 'Team Management', path: '/admin/teams', icon: Users },
    { label: 'Game Settings', path: '/admin/games', icon: Gamepad2 },
    { label: 'Event Settings', path: '/admin/settings', icon: Settings },
  ];

  return (
    <aside className="w-64 glass-panel border-r border-slate-800 min-h-[calc(100vh-4rem)] p-4 flex flex-col justify-between">
      <div className="space-y-6">
        
        {/* Admin Header */}
        <div className="p-3 rounded-2xl bg-gradient-to-r from-pink-500/10 via-purple-500/10 to-slate-900 border border-pink-500/30 flex items-center gap-3">
          <div className="p-2 rounded-xl bg-pink-500/20 text-pink-400">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-extrabold text-sm text-white font-sans tracking-wide">ADMIN PANEL</h2>
            <span className="text-[10px] text-slate-400 font-mono">CTRL+SPIN CONTROLLER</span>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.path;

            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl font-semibold text-sm transition-all ${
                  active
                    ? 'bg-gradient-to-r from-cyan-500/20 to-slate-900 border border-cyan-500/40 text-cyan-400 shadow-[0_0_15px_rgba(0,240,255,0.15)]'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-cyan-400' : 'text-slate-500'}`} />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Logout Action */}
      <div className="pt-4 border-t border-slate-800">
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 font-bold text-sm transition-all"
        >
          <LogOut className="w-4 h-4" />
          Log Out Admin
        </button>
      </div>
    </aside>
  );
};
