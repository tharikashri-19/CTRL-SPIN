import React, { useState, useEffect } from 'react';
import { Navbar } from '../../components/common/Navbar';
import { AdminSidebar } from '../../components/admin/AdminSidebar';
import { LeaderboardPreviewModal } from '../../components/admin/LeaderboardPreviewModal';
import { api } from '../../services/api';
import { Edit3, Check, Save, Eye, AlertCircle, Sparkles, Trophy } from 'lucide-react';

export const AdminScoresPage: React.FC = () => {
  const [currentRoundData, setCurrentRoundData] = useState<any>(null);
  const [scoresInput, setScoresInput] = useState<{ [teamId: number]: number }>({});
  const [previewData, setPreviewData] = useState<any | null>(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchRoundScores = async () => {
    try {
      setLoading(true);
      const data = await api.getCurrentRound();
      setCurrentRoundData(data);

      const initialScores: { [teamId: number]: number } = {};
      if (data.scores) {
        data.scores.forEach((s: any) => {
          initialScores[s.team_id] = s.points;
        });
      }
      setScoresInput(initialScores);
    } catch (e) {
      console.error('Failed to load score data:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoundScores();
  }, []);

  const handleScoreChange = (teamId: number, val: string) => {
    const num = parseInt(val, 10);
    setScoresInput(prev => ({
      ...prev,
      [teamId]: isNaN(num) ? 0 : num
    }));
  };

  const handleSaveIndividualScore = async (teamId: number) => {
    if (!currentRoundData?.activeRound) return;
    const points = scoresInput[teamId] || 0;

    try {
      setErrorMsg(null);
      await api.saveScore(currentRoundData.activeRound.id, teamId, points);
      setSuccessMsg('Score saved successfully.');
      setTimeout(() => setSuccessMsg(null), 3000);
      fetchRoundScores();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save score.');
    }
  };

  const handleOpenPreview = async () => {
    try {
      setErrorMsg(null);
      const data = await api.getLeaderboardPreview();
      setPreviewData(data);
      setShowPreviewModal(true);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to generate preview.');
    }
  };

  const handleConfirmSubmitScores = async () => {
    if (!currentRoundData?.activeRound) return;
    try {
      setErrorMsg(null);
      await api.submitRoundScores(currentRoundData.activeRound.id);
      setShowPreviewModal(false);
      setSuccessMsg(`Round ${currentRoundData.activeRound.round_number} scores submitted & published!`);
      fetchRoundScores();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to submit round.');
    }
  };

  const activeRound = currentRoundData?.activeRound;
  const allTeams = currentRoundData?.allTeams || [];
  const assignments = currentRoundData?.assignments || [];

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-slate-900">
      <Navbar />

      <div className="flex-1 max-w-7xl w-full mx-auto flex">
        <AdminSidebar />

        <main className="flex-1 p-6 space-y-6">
          
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <div>
              <span className="text-xs font-mono uppercase tracking-widest text-[#EA4335] font-bold">
                SCORE EVALUATION ROOM
              </span>
              <h1 className="text-3xl font-black text-slate-900 tracking-tight">
                {activeRound ? `ROUND ${activeRound.round_number} SCORE ENTRY` : 'SCORE ENTRY'}
              </h1>
            </div>

            {activeRound && (
              <button
                onClick={handleOpenPreview}
                className="btn-gdg-blue flex items-center gap-2"
              >
                <Eye className="w-4 h-4" />
                PREVIEW & SUBMIT ROUND
              </button>
            )}
          </div>

          {successMsg && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2 font-bold">
              <span>{successMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {!activeRound ? (
            <div className="p-8 rounded-3xl bg-white border border-slate-200 text-center space-y-3 shadow-sm">
              <h3 className="text-xl font-bold text-slate-800">NO ACTIVE ROUND</h3>
              <p className="text-slate-500 text-sm">
                Please create and start a round in Round Control before entering points.
              </p>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="text-xs font-mono font-bold uppercase text-slate-400">TEAM & ASSIGNED GAME</span>
                <span className="text-xs font-mono font-bold uppercase text-slate-400">POINTS (0 - 100)</span>
              </div>

              <div className="space-y-3">
                {allTeams.map((team: any) => {
                  const assignment = assignments.find((a: any) => a.team_id === team.id);
                  const currentScore = scoresInput[team.id] ?? '';

                  return (
                    <div
                      key={team.id}
                      className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: team.color || '#4285F4' }} />
                          <h4 className="font-extrabold text-base text-slate-900">{team.team_name}</h4>
                        </div>
                        <span className="text-xs font-mono text-slate-400 block mt-0.5">
                          Assigned Challenge: {assignment ? <strong className="text-slate-700">🎯 {assignment.game_name}</strong> : <span className="text-amber-600 font-bold">Unassigned</span>}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={currentScore}
                          onChange={(e) => handleScoreChange(team.id, e.target.value)}
                          placeholder="0"
                          className="w-28 px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 font-mono font-bold text-center text-lg focus:outline-none focus:ring-2 focus:ring-[#4285F4]"
                        />
                        <button
                          onClick={() => handleSaveIndividualScore(team.id)}
                          className="p-2.5 rounded-xl bg-[#4285F4]/10 hover:bg-[#4285F4]/20 text-[#4285F4] transition-all font-bold text-xs flex items-center gap-1"
                          title="Save Score"
                        >
                          <Save className="w-4 h-4" /> Save
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Leaderboard Preview Modal */}
          {showPreviewModal && previewData && (
            <LeaderboardPreviewModal
              data={previewData}
              onClose={() => setShowPreviewModal(false)}
              onConfirm={handleConfirmSubmitScores}
            />
          )}

        </main>
      </div>
    </div>
  );
};
