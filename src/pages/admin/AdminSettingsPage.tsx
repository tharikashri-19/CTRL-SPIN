import React, { useState, useEffect } from 'react';
import { Navbar } from '../../components/common/Navbar';
import { AdminSidebar } from '../../components/admin/AdminSidebar';
import { api } from '../../services/api';
import { Settings, RefreshCw, Save, AlertTriangle, Shield, Check } from 'lucide-react';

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

      <div className="flex-1 max-w-7xl w-full mx-auto flex flex-col lg:flex-row">
        <AdminSidebar />

        <main className="flex-1 p-4 sm:p-6 space-y-6">
          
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
            <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 space-y-4 shadow-xl text-center">
                <div className="w-14 h-14 rounded-2xl bg-rose-50 text-[#EA4335] mx-auto flex items-center justify-center">
                  <AlertTriangle className="w-7 h-7" />
                </div>
                <h3 className="text-2xl font-black text-slate-900">
                  CONFIRM EVENT RESET
                </h3>
                <p className="text-slate-500 text-sm">
                  Type <strong className="text-rose-600 font-mono">RESET</strong> below to confirm deletion of rounds and scores:
                </p>
                <input
                  type="text"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="Type RESET"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-rose-300 text-slate-900 font-mono font-bold text-center uppercase"
                />
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => {
                      setShowResetModal(false);
                      setConfirmText('');
                    }}
                    className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleResetEvent}
                    className="flex-1 btn-gdg-red py-2.5 rounded-xl"
                  >
                    Confirm Reset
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
