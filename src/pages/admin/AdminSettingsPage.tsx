import React, { useState, useEffect } from 'react';
import { Navbar } from '../../components/common/Navbar';
import { AdminSidebar } from '../../components/admin/AdminSidebar';
import { GDGLoadingAnimation } from '../../components/common/GDGLoadingAnimation';
import { api } from '../../services/api';
import { Settings, RefreshCw, Save, AlertTriangle, Shield, Check, Eye, EyeOff, KeyRound } from 'lucide-react';

export const AdminSettingsPage: React.FC = () => {
  const [eventName, setEventName] = useState('CTRL+SPIN Championship');
  const [minAssignments, setMinAssignments] = useState(3);
  const [minScore, setMinScore] = useState(0);
  const [maxScore, setMaxScore] = useState(100);
  const [loading, setLoading] = useState(true);
  
  const ROUND_CONTROL_PIN = 'nammathan';
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetPassword, setResetPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  
  const [message, setMessage] = useState<string | null>(null);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const data = await api.getEventStatus();
      if (data.event) {
        setEventName(data.event.event_name);
        setMinAssignments(data.event.min_game_assignments || 3);
        setMinScore(data.event.min_score || 0);
        setMaxScore(data.event.max_score || 100);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.updateSettings({
        eventName,
        minGameAssignments: minAssignments,
        minScore,
        maxScore
      });
      try {
        const bc = new BroadcastChannel('ctrl_spin_realtime');
        bc.postMessage({ type: 'EVENT_UPDATED', minScore, maxScore, eventName });
        bc.close();
      } catch (err) {}

      setMessage('Event settings updated successfully.');
      setTimeout(() => setMessage(null), 4000);
    } catch (err: any) {
      alert(err.message || 'Failed to update settings.');
    }
  };

  const handleResetEvent = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (resetPassword.trim() !== ROUND_CONTROL_PIN) {
      setResetError('Invalid Round Control Password. Access denied.');
      return;
    }

    try {
      await api.resetEvent();
      try {
        const bc = new BroadcastChannel('ctrl_spin_realtime');
        bc.postMessage({ type: 'EVENT_RESET' });
        bc.close();
      } catch (err) {}

      setShowResetModal(false);
      setResetPassword('');
      setResetError(null);
      setMessage('Event test data successfully reset and cleared.');
      setTimeout(() => setMessage(null), 4000);
      fetchSettings();
    } catch (err: any) {
      setResetError(err.message || 'Failed to reset event.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-slate-900">
      <Navbar />

      <div className="flex-1 max-w-7xl w-full mx-auto flex flex-col lg:flex-row">
        <AdminSidebar />

        <main className="flex-1 p-4 sm:p-6 space-y-6">
          {loading ? (
            <GDGLoadingAnimation
              message="SYNCHRONIZING EVENT SETTINGS..."
              subMessage="Loading championship titles, evaluation criteria & system configs..."
              fullScreen={false}
              size={130}
            />
          ) : (
            <>
              <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                <div>
                  <span className="text-xs font-mono uppercase tracking-widest text-[#4285F4] font-bold">
                    EVENT CONFIGURATION
                  </span>
                  <h1 className="text-3xl font-black text-slate-900 tracking-tight">
                    EVENT & DISTRIBUTION SETTINGS
                  </h1>
                  <p className="text-slate-500 text-sm font-sans mt-1">
                    Configure competition title, score bounds, and system reset parameters.
                  </p>
                </div>
              </div>

          {message && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-bold flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600" />
              <span>{message}</span>
            </div>
          )}

          {/* Settings Form */}
          <form onSubmit={handleSaveSettings} className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-6 max-w-2xl">
            <h2 className="text-lg font-black text-slate-900 font-sans flex items-center gap-2">
              <Settings className="w-5 h-5 text-[#4285F4]" />
              GAME DISTRIBUTION & SCORE LIMITS
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-mono font-bold uppercase text-slate-500 mb-1.5">
                  EVENT NAME
                </label>
                <input
                  type="text"
                  value={eventName}
                  onChange={(e) => setEventName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-bold focus:outline-none focus:ring-2 focus:ring-[#4285F4]/30"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-slate-500 mb-1.5">
                    MINIMUM SCORE
                  </label>
                  <input
                    type="number"
                    value={minScore}
                    onChange={(e) => setMinScore(Number(e.target.value))}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-bold focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold uppercase text-slate-500 mb-1.5">
                    MAXIMUM SCORE
                  </label>
                  <input
                    type="number"
                    value={maxScore}
                    onChange={(e) => setMaxScore(Number(e.target.value))}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-bold focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="btn-gdg-blue flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              SAVE SETTINGS
            </button>
          </form>

          {/* Reset Event Box */}
          <div className="p-6 rounded-2xl bg-rose-50 border border-rose-200 space-y-3 max-w-2xl">
            <div className="flex items-center gap-2 text-rose-700 font-black text-base">
              <AlertTriangle className="w-5 h-5" />
              DANGER ZONE: RESET EVENT DATA
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Resetting will wipe all created rounds, wheel spin assignments, and recorded scores. Registered teams and game configurations will be preserved.
            </p>
            <button
              type="button"
              onClick={() => setShowResetModal(true)}
              className="btn-gdg-red text-xs py-2 px-4"
            >
              RESET COMPETITION DATA
            </button>
          </div>

          {/* Reset Confirmation Modal */}
          {showResetModal && (
            <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-7 space-y-5 shadow-2xl text-center animate-in fade-in zoom-in-95 duration-200">
                <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-200 text-[#EA4335] mx-auto flex items-center justify-center shadow-sm">
                  <Shield className="w-8 h-8" />
                </div>
                
                <div>
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-800 text-[11px] font-mono font-bold uppercase tracking-widest mb-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" /> SECURITY CONFIRMATION
                  </span>
                  <h3 className="text-2xl font-black text-slate-900 tracking-tight">
                    CONFIRM EVENT RESET
                  </h3>
                  <p className="text-slate-500 text-xs mt-1">
                    Enter the <strong className="text-slate-800">Round Control Password</strong> to authorize wiping all active rounds, spins, and score data:
                  </p>
                </div>

                {resetError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2 text-left">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                    <span>{resetError}</span>
                  </div>
                )}

                <form onSubmit={handleResetEvent} className="space-y-4 text-left">
                  <div>
                    <label className="block text-[11px] font-mono font-bold uppercase text-slate-500 mb-1 tracking-wider">
                      ROUND CONTROL PASSWORD
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={resetPassword}
                        onChange={(e) => {
                          setResetPassword(e.target.value);
                          setResetError(null);
                        }}
                        placeholder="Enter round control password"
                        className="w-full pl-4 pr-11 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-mono text-sm focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 focus:outline-none transition-all"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-700 focus:outline-none"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowResetModal(false);
                        setResetPassword('');
                        setResetError(null);
                      }}
                      className="flex-1 py-3 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 text-sm transition-all"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 btn-gdg-red py-3 rounded-xl text-sm font-black shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all"
                    >
                      Confirm Reset
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
            </>
          )}

        </main>
      </div>
    </div>
  );
};
