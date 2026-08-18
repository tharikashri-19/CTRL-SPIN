import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, Gamepad2, PlayCircle, Edit3, Settings, LogOut, Shield, Disc } from 'lucide-react';
import { clearAuthToken } from '../../services/api';

export const AdminSidebar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    clearAuthToken();
    navigate('/admin');
  };

  const navItems = [
    { label: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard, color: '#4285F4' },
    { label: 'Round Control', path: '/admin/round', icon: PlayCircle, color: '#34A853' },
    { label: 'Spin Wheel', path: '/admin/spin', icon: Disc, color: '#EA4335' },
    { label: 'Score Entry', path: '/admin/scores', icon: Edit3, color: '#EA4335' },
    { label: 'Teams', path: '/admin/teams', icon: Users, color: '#4285F4' },
    { label: 'Games (Max 4)', path: '/admin/games', icon: Gamepad2, color: '#FBBC04' },
    { label: 'Settings', path: '/admin/settings', icon: Settings, color: '#34A853' },
  ];

  return (
    <>
      {/* Desktop Vertical Sidebar (lg screens) */}
      <aside className="hidden lg:flex w-64 bg-white border-r border-slate-200 min-h-[calc(100vh-4rem)] p-4 flex-col justify-between shadow-sm flex-shrink-0">
        <div className="space-y-5">
          {/* Admin Branding Header */}
          <div className="p-3 rounded-2xl bg-gradient-to-r from-[#4285F4]/8 to-[#4285F4]/4 border border-[#4285F4]/20 flex items-center gap-3">
            <div className="p-2 rounded-xl bg-[#4285F4]/15">
              <Shield className="w-5 h-5 text-[#4285F4]" />
            </div>
            <div>
              <h2 className="font-extrabold text-sm text-slate-900 tracking-wide">ADMIN PANEL</h2>
              <span className="text-[10px] text-slate-500 font-mono">CTRL+SPIN CONTROLLER</span>
            </div>
          </div>

          {/* GDG 4-color stripe */}
          <div style={{ background: 'linear-gradient(to right, #4285F4 25%, #EA4335 25% 50%, #FBBC04 50% 75%, #34A853 75%)', height: '3px', borderRadius: '2px' }} />

          {/* Navigation */}
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-semibold text-sm transition-all duration-200 ${
                    active
                      ? 'bg-[#4285F4]/10 border border-[#4285F4]/25 text-[#4285F4] shadow-sm font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50 border border-transparent'
                  }`}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" style={{ color: active ? item.color : undefined }} />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Logout */}
        <div className="pt-4 border-t border-slate-200">
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#EA4335]/8 hover:bg-[#EA4335]/15 border border-[#EA4335]/25 text-[#EA4335] font-bold text-sm transition-all"
          >
            <LogOut className="w-4 h-4" />
            Log Out
          </button>
        </div>
      </aside>

      {/* Mobile / Tablet Horizontal Navigation Tabs (< lg screens) */}
      <div className="lg:hidden w-full bg-white border-b border-slate-200 px-3 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar shadow-xs">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex-shrink-0 ${
                active
                  ? 'bg-[#4285F4] text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {item.label}
            </Link>
          );
        })}
        <button
          onClick={handleLogout}
          className="flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100 flex-shrink-0 ml-auto"
        >
          <LogOut className="w-3.5 h-3.5" />
          Logout
        </button>
      </div>
    </>
  );
};
