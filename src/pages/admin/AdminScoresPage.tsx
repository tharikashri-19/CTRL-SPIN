import React, { useState, useEffect } from 'react';
import { Navbar } from '../../components/common/Navbar';
import { AdminSidebar } from '../../components/admin/AdminSidebar';
import { LeaderboardPreviewModal } from '../../components/admin/LeaderboardPreviewModal';
import { api } from '../../services/api';
import { Edit3, CheckCircle, Eye, AlertCircle } from 'lucide-react';

export const AdminScoresPage: React.FC = () => {
  const [currentRoundData, setCurrentRoundData] = useState<any>(null);
  const [scoresMap, setScoresMap] = useState<Record<number, number | string>>({});
  const [previewData, setPreviewData] = useState<any[]>([]);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchScores = async () => {
    try {
      setLoading(true);
      const data = await api.getCurrentRound();
      setCurrentRoundData(data);

      if (data.scores) {
        const initialMap: Record<number, number | string> = {};
        data.scores.forEach((s: any) => {
          initialMap[s.team_id] = s.points;
        });
        setScoresMap(initialMap);
      }
    } catch (e) {
      console.error('Failed to load score entry data:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchScores();
  }, []);

  const activeRound = currentRoundData?.activeRound;
  const allTeams = currentRoundData?.allTeams || [];
  const assignments = currentRoundData?.assignments || [];

  const handleScoreChange = (teamId: number, val: string) => {
    setScoresMap(prev => ({ ...prev, [teamId]: val }));
  };

  const handleScoreSave = async (teamId: number) => {
    if (!activeRound) return;
    const val = scoresMap[teamId];
    if (val === undefined || val === '') return;

    const points = Number(val);
    if (isNaN(points) || points < 0) {
      setErrorMsg('Invalid score input. Points must be a non-negative number.');
      return;
    }

    try {
      setErrorMsg(null);
      await api.saveScore(activeRound.id, teamId, points);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save score.');
    }
  };

  const handleOpenPreview = async () => {
    if (!activeRound) return;
    
    // Save all current score values first
    for (const team of allTeams) {
      const val = scoresMap[team.id];
      if (val !== undefined && val !== '') {
        const pts = Number(val);
        if (!isNaN(pts) && pts >= 0) {
          await api.saveScore(activeRound.id, team.id, pts);
        }
      }
    }

    try {
      setErrorMsg(null);
      const previewRes = await api.getLeaderboardPreview();
      setPreviewData(previewRes.preview);
      setShowPreviewModal(true);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to generate leaderboard preview.');
    }
  };

  const handleSubmitRound = async () => {
    if (!activeRound) return;
    try {
      setIsSubmitting(true);
      await api.submitRoundScores(activeRound.id);
      setShowPreviewModal(false);
      fetchScores();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to submit round.');
    } finally {
      setIsSubmitting(false);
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
                SCORE MANAGEMENT
              </span>
              <h1 className="text-3xl font-black text-white">
                {activeRound ? `ROUND ${activeRound.round_number} SCORE ENTRY` : 'ROUND SCORES'}
              </h1>
            </div>

            {activeRound && (
              <button
                onClick={handleOpenPreview}
                className="btn-neon-cyan flex items-center gap-2"
              >
                <Eye className="w-5 h-5" />
                PREVIEW LEADERBOARD
              </button>
            )}
          </div>

          {/* Error Banner */}
          {errorMsg && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-rose-400 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Score Input Table Matrix */}
          <div className="rounded-2xl glass-panel overflow-hidden border border-slate-800">
            <div className="p-4 bg-slate-900/80 border-b border-slate-800 grid grid-cols-12 text-xs font-mono font-bold uppercase text-slate-400">
              <div className="col-span-4">TEAM NAME</div>
              <div className="col-span-4">ASSIGNED GAME</div>
              <div className="col-span-4 text-right">POINTS ENTRY (0 - 100)</div>
            </div>

            <div className="divide-y divide-slate-800/80">
              {allTeams.map((team: any) => {
                const assignment = assignments.find((a: any) => a.team_id === team.id);
                const scoreValue = scoresMap[team.id] !== undefined ? scoresMap[team.id] : '';

                return (
                  <div key={team.id} className="p-4 grid grid-cols-12 items-center hover:bg-slate-900/40">
                    <div className="col-span-4 font-bold text-white text-base">
                      {team.team_name}
                    </div>

                    <div className="col-span-4 font-mono text-sm text-cyan-400">
                      {assignment ? `🎯 ${assignment.game_name}` : 'Pending Spin'}
                    </div>

                    <div className="col-span-4 flex justify-end">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={scoreValue}
                        onChange={(e) => handleScoreChange(team.id, e.target.value)}
                        onBlur={() => handleScoreSave(team.id)}
                        disabled={!activeRound}
                        placeholder="0"
                        className="w-32 px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono font-bold text-right focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Leaderboard Preview Modal Component */}
          <LeaderboardPreviewModal
            roundNumber={activeRound ? activeRound.round_number : 1}
            preview={previewData}
            isOpen={showPreviewModal}
            onClose={() => setShowPreviewModal(false)}
            onSubmit={handleSubmitRound}
            isSubmitting={isSubmitting}
          />

        </main>
      </div>
    </div>
  );
};
