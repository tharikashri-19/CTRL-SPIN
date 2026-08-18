import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, setAuthToken } from '../../services/api';
import { Shield, Lock, AlertCircle, ArrowRight, Eye, EyeOff } from 'lucide-react';

export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) { setErrorMsg('Password is required.'); return; }
    try {
      setIsSubmitting(true);
      setErrorMsg(null);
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
    <div className="min-h-screen bg-transparent flex items-center justify-center p-4">
      <div className="w-full max-w-md">

        {/* Card */}
        <div className="bg-white rounded-3xl shadow-[0_20px_60px_-10px_rgba(66,133,244,0.18)] border border-slate-200 p-8 space-y-7">

          {/* Logo + Title */}
          <div className="text-center space-y-3">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-tr from-[#4285F4] via-[#EA4335] to-[#FBBC04] p-[2px] shadow-lg">
              <div className="w-full h-full bg-white rounded-[14px] flex items-center justify-center">
                <Shield className="w-8 h-8 text-[#4285F4]" />
              </div>
            </div>
            {/* GDG 4-color stripe under icon */}
            <div style={{ background: 'linear-gradient(to right, #4285F4 25%, #EA4335 25% 50%, #FBBC04 50% 75%, #34A853 75%)', height: '3px', borderRadius: '2px' }} className="w-24 mx-auto" />
            <div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                GDG <span className="text-[#4285F4]">CTRL</span><span className="text-[#EA4335]">+</span><span className="text-[#FBBC04]">SPIN</span>
              </h1>
              <span className="text-[11px] uppercase font-mono text-slate-400 tracking-widest">
                Admin Control Center
              </span>
            </div>
          </div>

          {/* Error Alert */}
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-[#EA4335]/8 border border-[#EA4335]/25 text-[#EA4335] text-sm flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-[11px] font-mono font-bold uppercase text-slate-500 mb-1.5 tracking-wider">
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-mono text-sm focus:border-[#4285F4] focus:ring-2 focus:ring-[#4285F4]/20 focus:outline-none transition-all"
                placeholder="admin"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono font-bold uppercase text-slate-500 mb-1.5 tracking-wider">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-4 pr-11 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-mono text-sm focus:border-[#4285F4] focus:ring-2 focus:ring-[#4285F4]/20 focus:outline-none transition-all"
                  placeholder="••••••••••••"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-700 transition-colors p-0.5 focus:outline-none"
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-[#4285F4] hover:bg-[#3367D6] disabled:opacity-60 text-white font-extrabold py-3.5 rounded-xl flex items-center justify-center gap-2 text-sm transition-all duration-200 shadow-[0_4px_16px_rgba(66,133,244,0.35)] hover:shadow-[0_6px_22px_rgba(66,133,244,0.5)] hover:scale-[1.02] active:scale-[0.98]"
            >
              <Lock className="w-4 h-4" />
              {isSubmitting ? 'Verifying...' : 'Sign in to Admin'}
              {!isSubmitting && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

        </div>
      </div>
    </div>
  );
};
