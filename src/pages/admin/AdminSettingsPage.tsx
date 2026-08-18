import React, { useState, useEffect } from 'react';
import { Navbar } from '../../components/common/Navbar';
import { AdminSidebar } from '../../components/admin/AdminSidebar';
import { api } from '../../services/api';
import { Settings, RefreshCw, Save, AlertTriangle, Shield } from 'lucide-react';

export const AdminSettingsPage: React.FC = () => {
  const [eventName, setEventName] = useState('CTRL+SPIN Championship');
  const [minAssignments, setMinAssignments] = useState(3);
  const [minScore, setMinScore] = useState(0);
  const [maxScore, setMaxScore] = useState(100);
  
  const [showResetModal, setShowResetModal] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  
  const [message, setMessage] = useState<string | null>(null);

  const fetchSettings = async () => {
    try {
      const data = await api.getEventStatus();
      if (data.event) {
        setEventName(data.event.event_name);
        setMinAssignments(data.event.min_game_assignments || 3);
        setMinScore(data.event.min_score || 0);
        setMaxScore(data.event.max_score || 100);
      }
    } catch (e) {
      console.error(e);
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
      setMessage('Event settings updated successfully.');
      setTimeout(() => setMessage(null), 4000);
    } catch (err: any) {
      alert(err.message || 'Failed to update settings.');
    }
  };

  const handleResetEvent = async () => {
    if (confirmText !== 'RESET') {
      alert('Type "RESET" to confirm.');
      return;
    }

    try {
      await api.resetEvent();
      setShowResetModal(false);
      setConfirmText('');
      setMessage('Event test data cleared successfully.');
      fetchSettings();
    } catch (err: any) {
      alert(err.message || 'Failed to reset event.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-slate-900">
      <Navbar />

      <div className="flex-1 max-w-7xl w-full mx-auto flex">
        <AdminSidebar />

        <main className="flex-1 p-6 space-y-6">
          
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <span className="text-xs font-mono uppercase tracking-widest text-pink-400 font-bold">
                EVENT CONFIGURATION
              </span>
              <h1 className="text-3xl font-black text-white">
                EVENT & DISTRIBUTION SETTINGS
              </h1>
            </div>
          </div>

          {message && (
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm">
              {message}
            </div>
          )}

          {/* Settings Form */}
          <form onSubmit={handleSaveSettings} className="p-6 rounded-2xl glass-panel space-y-6 max-w-2xl">
            <h2 className="text-lg font-extrabold text-white font-mono flex items-center gap-2">
              <Settings className="w-5 h-5 text-cyan-400" />
              GAME DISTRIBUTION & SCORE LIMITS
            </h2>

            <div>
              <label className="block text-xs font-mono font-bold uppercase text-slate-400 mb-1.5">
                EVENT TITLE
              </label>
              <input
                type="text"
                value={eventName}
                onChange={(e) => setEventName(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-700 text-white font-bold"
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-mono font-bold uppercase text-slate-400 mb-1.5">
                  MIN GAME ASSIGNMENTS
                </label>
                <input
                  type="number"
                  value={minAssignments}
                  onChange={(e) => setMinAssignments(Number(e.target.value))}
                  className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-slate-400 mb-1.5">
                  MIN SCORE PER ROUND
                </label>
                <input
                  type="number"
                  value={minScore}
                  onChange={(e) => setMinScore(Number(e.target.value))}
                  className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-slate-400 mb-1.5">
                  MAX SCORE PER ROUND
                </label>
                <input
                  type="number"
                  value={maxScore}
                  onChange={(e) => setMaxScore(Number(e.target.value))}
                  className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono font-bold"
                />
              </div>
            </div>

            <button type="submit" className="btn-neon-cyan flex items-center gap-2">
              <Save className="w-4 h-4" />
              SAVE SETTINGS
            </button>
          </form>

          {/* Test Reset Area */}
          <div className="p-6 rounded-2xl border border-rose-500/30 bg-rose-500/5 space-y-4 max-w-2xl">
            <h2 className="text-lg font-extrabold text-rose-400 font-mono flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" />
              TEST MODE / EVENT RESET
            </h2>
            <p className="text-xs text-slate-400">
              Clear test data, delete all generated test rounds, wheel assignments, and score records to restart clean for the live event.
            </p>
            <button
              onClick={() => setShowResetModal(true)}
              className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm shadow-[0_0_15px_rgba(244,63,94,0.4)]"
            >
              RESET EVENT TEST DATA
            </button>
          </div>

          {/* Double Confirmation Modal */}
          {showResetModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
              <div className="w-full max-w-md glass-panel border border-rose-500/50 rounded-3xl p-6 space-y-6">
                <h2 className="text-2xl font-black text-rose-400">CONFIRM EVENT RESET</h2>
                <p className="text-sm text-slate-300">
                  This will delete all test rounds, wheel assignments, and score records. Type <code className="text-rose-400 font-bold">RESET</code> below to confirm.
                </p>

                <input
                  type="text"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="Type RESET"
                  className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono font-bold"
                />

                <div className="flex justify-end gap-3">
                  <button
                    onClick={() => setShowResetModal(false)}
                    className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold"
                  >
                    CANCEL
                  </button>
                  <button
                    onClick={handleResetEvent}
                    className="btn-neon-magenta bg-rose-600 hover:bg-rose-500"
                  >
                    PERFORM RESET
                  </button>
                </div>
              </div>
            </div>
          )}

        </main>
      </div>
    </div>
  );
};
