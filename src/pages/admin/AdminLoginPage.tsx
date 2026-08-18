import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, setAuthToken } from '../../services/api';
import { Shield, Lock, ArrowRight, AlertCircle, Disc } from 'lucide-react';

export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) {
      setErrorMsg('Password is required.');
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMsg(null);

      // Validate with backend API (jwt generation)
      const res = await api.loginAdmin(username, password);
      setAuthToken(res.token);

      navigate('/admin/dashboard');
    } catch (err: any) {
      setErrorMsg(err.message || 'Invalid admin credentials.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080c14] flex items-center justify-center p-4">
      <div className="w-full max-w-md glass-panel-glow border-pink-500/30 p-8 rounded-3xl space-y-6 shadow-[0_0_50px_rgba(255,0,127,0.15)]">
        
        {/* Header Icon */}
        <div className="text-center space-y-3">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-tr from-pink-600 via-purple-600 to-cyan-400 p-[2px] shadow-[0_0_25px_rgba(255,0,127,0.5)]">
            <div className="w-full h-full bg-[#080c14] rounded-[14px] flex items-center justify-center text-pink-400">
              <Shield className="w-8 h-8" />
            </div>
          </div>
          <div>
            <h1 className="text-3xl font-black text-white tracking-wide">
              CTRL<span className="text-pink-500">+</span>SPIN
            </h1>
            <span className="text-xs uppercase font-mono text-slate-400 tracking-widest block">
              ADMIN CONTROL CENTER
            </span>
          </div>
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-mono font-bold uppercase text-slate-400 mb-1.5">
              ADMIN USERNAME
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono focus:border-pink-500 focus:ring-1 focus:ring-pink-500 focus:outline-none"
              placeholder="Username"
            />
          </div>

          <div>
            <label className="block text-xs font-mono font-bold uppercase text-slate-400 mb-1.5">
              ADMIN PASSWORD
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono focus:border-pink-500 focus:ring-1 focus:ring-pink-500 focus:outline-none"
              placeholder="••••••••••••"
              autoFocus
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full btn-neon-magenta py-3 rounded-xl flex items-center justify-center gap-2 text-base shadow-[0_0_20px_rgba(255,0,127,0.4)]"
          >
            <Lock className="w-4 h-4" />
            {isSubmitting ? 'VERIFYING AUTHORIZATION...' : 'LOGIN TO ADMIN'}
          </button>
        </form>

        <div className="text-center pt-2">
          <span className="text-[11px] text-slate-500 font-mono">
            Default credentials: <code className="text-slate-400">admin / admin123</code>
          </span>
        </div>

      </div>
    </div>
  );
};
