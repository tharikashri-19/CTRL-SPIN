import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../../components/common/Navbar';
import { AdminSidebar } from '../../components/admin/AdminSidebar';
import { LeaderboardPreviewModal } from '../../components/admin/LeaderboardPreviewModal';
import { GDGLoadingAnimation } from '../../components/common/GDGLoadingAnimation';
import { api } from '../../services/api';
import {
  Edit3,
  Check,
  Save,
  Eye,
  AlertCircle,
  Sparkles,
  Trophy,
  Lock,
  ArrowRight,
  Info,
  CheckCircle2,
  Disc,
  Target,
  Download,
  FileText
} from 'lucide-react';
import { downloadLeaderboardTxt } from '../../utils/exportTxt';
import { getSocket } from '../../services/socket';

export const AdminScoresPage: React.FC = () => {
  const [currentRoundData, setCurrentRoundData] = useState<any>(null);
  const [scoresInput, setScoresInput] = useState<{ [teamId: number]: string }>({});
  const [lockedScores, setLockedScores] = useState<{ [teamId: number]: number }>({});
  const [minScore, setMinScore] = useState<number>(0);
  const [maxScore, setMaxScore] = useState<number>(100);
  
  const [previewData, setPreviewData] = useState<any | null>(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savingTeamId, setSavingTeamId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchRoundScores = async () => {
    try {
      setLoading(true);
      const data = await api.getCurrentRound();
      setCurrentRoundData(data);

      if (data.event) {
        setMinScore(data.event.min_score !== undefined ? Number(data.event.min_score) : 0);
        setMaxScore(data.event.max_score !== undefined ? Number(data.event.max_score) : 100);
      }

      const existingScores: { [teamId: number]: number } = {};
      const inputs: { [teamId: number]: string } = {};

      if (data.scores) {
        data.scores.forEach((s: any) => {
          existingScores[s.team_id] = s.points;
          inputs[s.team_id] = String(s.points);
        });
      }
      setLockedScores(existingScores);
      setScoresInput(inputs);
    } catch (e) {
      console.error('Failed to load score data:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoundScores();

    const socket = getSocket();

    const handleEventUpdated = (payload: any) => {
      if (payload?.minScore !== undefined) setMinScore(Number(payload.minScore));
      if (payload?.maxScore !== undefined) setMaxScore(Number(payload.maxScore));
      fetchRoundScores();
    };

    socket.on('EVENT_UPDATED', handleEventUpdated);
    socket.on('ROUND_STARTED', fetchRoundScores);
    socket.on('ROUND_STOPPED', fetchRoundScores);
    socket.on('TEAM_SPUN', fetchRoundScores);
    socket.on('TEAMS_UPDATED', fetchRoundScores);

    // Cross-tab broadcast listener
    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel('ctrl_spin_realtime');
      bc.onmessage = (e) => {
        if (e.data?.type === 'EVENT_UPDATED' || e.data?.type === 'SCORE_SAVED') {
          fetchRoundScores();
        }
      };
    } catch (e) {}

    return () => {
      socket.off('EVENT_UPDATED', handleEventUpdated);
      socket.off('ROUND_STARTED', fetchRoundScores);
      socket.off('ROUND_STOPPED', fetchRoundScores);
      socket.off('TEAM_SPUN', fetchRoundScores);
      socket.off('TEAMS_UPDATED', fetchRoundScores);
      if (bc) bc.close();
    };
  }, []);

  const handleScoreChange = (teamId: number, val: string) => {
    if (lockedScores[teamId] !== undefined) return;
    setScoresInput(prev => ({
      ...prev,
      [teamId]: val
    }));
  };

  // Save mark for individual team (Validation: MUST be assigned on wheel first & within minScore-maxScore range)
  const handleSaveIndividualScore = async (teamId: number, hasAssignment: boolean) => {
    if (!currentRoundData?.activeRound) return;
    
    if (!hasAssignment) {
      setErrorMsg('Cannot enter marks! This team has not been allocated a challenge on the wheel for this round yet. Please spin the wheel first.');
      return;
    }

    if (lockedScores[teamId] !== undefined) {
      setErrorMsg('Marks for this team are already locked and cannot be changed.');
      return;
    }

    const valStr = scoresInput[teamId];
    if (valStr === undefined || valStr.trim() === '') {
      setErrorMsg(`Please enter a valid point value (${minScore} - ${maxScore}).`);
      return;
    }

    const points = parseInt(valStr, 10);
    if (isNaN(points) || points < minScore || points > maxScore) {
      setErrorMsg(`Points must be a number between ${minScore} and ${maxScore}.`);
      return;
    }

    try {
      setSavingTeamId(teamId);
      setErrorMsg(null);

      await api.saveScore(currentRoundData.activeRound.id, teamId, points);

      // Broadcast to cross-tab channel for instant local tab update
      try {
        const bc = new BroadcastChannel('ctrl_spin_realtime');
        bc.postMessage({ type: 'SCORE_SAVED', roundId: currentRoundData.activeRound.id, teamId, points });
        bc.close();
      } catch (e) {}

      setSuccessMsg(`Marks (${points} PTS) successfully entered and locked!`);
      setTimeout(() => setSuccessMsg(null), 3000);
      fetchRoundScores();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save score.');
    } finally {
      setSavingTeamId(null);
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
  const scoredCount = Object.keys(lockedScores).length;
  const allTeamsScored = allTeams.length > 0 && scoredCount >= allTeams.length;

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-slate-900">
      <Navbar />

      <div className="flex-1 max-w-7xl w-full mx-auto flex flex-col lg:flex-row">
        <AdminSidebar />

        <main className="flex-1 p-4 sm:p-6 space-y-6">
          {loading ? (
            <GDGLoadingAnimation
              message="SYNCHRONIZING SCORE ENTRY..."
              subMessage="Loading round team assignments, locked scores & evaluation bounds..."
              fullScreen={false}
              size={130}
            />
          ) : (
            <>
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-4 gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono uppercase tracking-widest text-[#EA4335] font-bold">
                      EVALUATION ROOM
                    </span>
                <span className="px-2.5 py-0.5 rounded-full bg-red-50 text-[#EA4335] border border-red-200 text-xs font-mono font-black">
                  {scoredCount} / {allTeams.length} TEAMS SCORED
                </span>
              </div>
              <h1 className="text-3xl font-black text-slate-900 tracking-tight mt-1">
                {activeRound ? `ROUND ${activeRound.round_number} SCORE ENTRY` : 'SCORE ENTRY'}
              </h1>
            </div>

            {activeRound && (
              <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const res = await api.getLeaderboard();
                      const lb = res?.leaderboard || [];
                      downloadLeaderboardTxt(lb, `CTRL_SPIN_ROUND_${activeRound.round_number}_LEADERBOARD.txt`);
                    } catch (e) {
                      setErrorMsg('Failed to export leaderboard text file.');
                    }
                  }}
                  className="bg-white border border-slate-300 hover:border-[#4285F4] text-slate-700 hover:text-[#4285F4] font-mono font-bold text-xs py-2.5 px-3.5 rounded-xl flex items-center gap-1.5 shadow-sm transition-all active:scale-95"
                >
                  <FileText className="w-3.5 h-3.5 text-[#4285F4]" />
                  <span>Export .txt</span>
                  <Download className="w-3.5 h-3.5 text-slate-400" />
                </button>

                <button
                  onClick={handleOpenPreview}
                  className="btn-gdg-blue flex items-center gap-2 text-xs py-2.5 px-4"
                >
                  <Eye className="w-4 h-4" />
                  PREVIEW & SUBMIT ROUND
                </button>
              </div>
            )}
          </div>

          {/* Success / Error Alerts */}
          {successMsg && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2.5 font-bold">
              <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-[#34A853]" />
              <span>{successMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center gap-2.5 font-bold">
              <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Validation Rules Info Callout */}
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
            <div className="flex items-center gap-2.5">
              <Info className="w-4 h-4 text-[#4285F4] flex-shrink-0" />
              <span>
                <strong>Validation Enforced:</strong> Teams <strong>must spin and be assigned on the wheel</strong> before marks can be entered. Allowed marks: <strong>{minScore} to {maxScore} PTS</strong> (configured in Settings). Once saved, marks are <strong>permanently locked</strong>.
              </span>
            </div>

            {allTeamsScored && (
              <Link
                to="/admin/round"
                className="btn-gdg-blue text-xs py-1.5 px-3.5 flex items-center gap-1.5 whitespace-nowrap"
              >
                PROCEED TO NEXT ROUND <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>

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
                <span className="text-xs font-mono font-bold uppercase text-slate-400">
                  PARTICIPATING TEAMS ({allTeams.length})
                </span>
                <span className="text-xs font-mono font-bold uppercase text-slate-400">
                  MARKS ({minScore} - {maxScore} PTS) · LOCKED AFTER SAVE
                </span>
              </div>

              <div className="space-y-3">
                {allTeams.map((team: any) => {
                  const assignment = assignments.find((a: any) => a.team_id === team.id);
                  const isLocked = lockedScores[team.id] !== undefined;
                  const currentScore = scoresInput[team.id] ?? '';
                  const hasAssignment = !!assignment;

                  return (
                    <div
                      key={team.id}
                      className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
                        isLocked
                          ? 'bg-emerald-50/40 border-emerald-200'
                          : !hasAssignment
                          ? 'bg-slate-50/60 border-slate-200 opacity-80'
                          : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: team.color || '#4285F4' }} />
                          <h4 className="font-extrabold text-base text-slate-900">{team.team_name}</h4>
                          {isLocked && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-mono font-bold">
                              <Lock className="w-3 h-3" /> Locked
                            </span>
                          )}
                          {!hasAssignment && !isLocked && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-mono font-bold">
                              <AlertCircle className="w-3 h-3 text-amber-700" /> Unassigned
                            </span>
                          )}
                        </div>
                        <span className="text-xs font-mono text-slate-400 block mt-0.5">
                          {hasAssignment ? (
                            <span className="flex items-center gap-1">Challenge: <Target className="w-3.5 h-3.5 text-[#4285F4]" /> <strong className="text-slate-800">{assignment.game_name}</strong></span>
                          ) : (
                            <span className="text-amber-600 font-medium">Challenge: Wheel Spin Required Before Scoring</span>
                          )}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        {isLocked ? (
                          /* Locked State */
                          <div className="flex items-center gap-2">
                            <div className="px-5 py-2.5 rounded-xl bg-white border border-emerald-300 text-emerald-800 font-mono font-black text-lg shadow-sm flex items-center gap-1.5">
                              <span>+{lockedScores[team.id]}</span>
                              <span className="text-xs font-mono text-emerald-600 font-bold">PTS</span>
                            </div>
                            <div className="p-2 rounded-xl bg-emerald-100/60 text-emerald-700" title="Score locked">
                              <Lock className="w-4 h-4" />
                            </div>
                          </div>
                        ) : !hasAssignment ? (
                          /* Unassigned State - Action to Spin Wheel First */
                          <div className="flex items-center gap-2">
                            <Link
                              to="/admin/spin"
                              className="btn-gdg-outline text-xs py-2 px-3 font-bold flex items-center gap-1.5"
                            >
                              <Disc className="w-3.5 h-3.5 text-[#EA4335]" /> SPIN WHEEL FIRST
                            </Link>
                          </div>
                        ) : (
                          /* Assigned & Editable State */
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              min={minScore}
                              max={maxScore}
                              value={currentScore}
                              onChange={(e) => handleScoreChange(team.id, e.target.value)}
                              placeholder={`${minScore}-${maxScore}`}
                              className="w-28 px-3 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 font-mono font-bold text-center text-lg focus:outline-none focus:ring-2 focus:ring-[#4285F4]"
                            />
                            <button
                              onClick={() => handleSaveIndividualScore(team.id, hasAssignment)}
                              disabled={savingTeamId === team.id || !currentScore.trim()}
                              className="btn-gdg-blue text-xs py-2.5 px-4 font-bold flex items-center gap-1.5 disabled:opacity-50"
                              title="Save and lock score"
                            >
                              <Save className="w-3.5 h-3.5" />
                              {savingTeamId === team.id ? 'Saving...' : 'Save & Lock'}
                            </button>
                          </div>
                        )}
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
            </>
          )}

        </main>
      </div>
    </div>
  );
};
