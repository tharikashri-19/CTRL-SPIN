import React, { useState, useEffect } from 'react';
import { Navbar } from '../../components/common/Navbar';
import { AdminSidebar } from '../../components/admin/AdminSidebar';
import { api } from '../../services/api';
import { PlayCircle, StopCircle, CheckCircle, AlertTriangle, Disc, Users, Edit3, Trophy } from 'lucide-react';

export const AdminRoundPage: React.FC = () => {
  const [currentRoundData, setCurrentRoundData] = useState<any>(null);
  const [showNewRoundModal, setShowNewRoundModal] = useState(false);
  const [showEndEventModal, setShowEndEventModal] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchRoundStatus = async () => {
    try {
      setLoading(true);
      const data = await api.getCurrentRound();
      setCurrentRoundData(data);
    } catch (e) {
      console.error('Failed to load round status:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoundStatus();
  }, []);

  const handleStartNewRound = async () => {
    try {
      await api.startNewRound();
      setShowNewRoundModal(false);
      fetchRoundStatus();
    } catch (err: any) {
      alert(err.message || 'Failed to start new round.');
    }
  };

  const handleEndEvent = async () => {
    try {
      await api.endEvent();
      setShowEndEventModal(false);
      fetchRoundStatus();
    } catch (err: any) {
      alert(err.message || 'Failed to end event.');
    }
  };

  const activeRound = currentRoundData?.activeRound;
  const eventStatus = currentRoundData?.eventStatus;
  const allTeams = currentRoundData?.allTeams || [];
  const assignments = currentRoundData?.assignments || [];
  const scores = currentRoundData?.scores || [];

  const assignedTeamIds = new Set(assignments.map((a: any) => a.team_id));
  const scoredTeamIds = new Set(scores.map((s: any) => s.team_id));

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-slate-900">
      <Navbar />

      <div className="flex-1 max-w-7xl w-full mx-auto flex">
        <AdminSidebar />

        <main className="flex-1 p-6 space-y-6">
          
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <span className="text-xs font-mono uppercase tracking-widest text-pink-400 font-bold">
                DYNAMIC ROUND CONTROL PANEL
              </span>
              <h1 className="text-3xl font-black text-white">
                {activeRound ? `ROUND ${activeRound.round_number} CONTROL` : 'ROUND CONTROL CENTER'}
              </h1>
            </div>

            {/* Main Action Buttons */}
            {eventStatus !== 'EVENT_ENDED' && (
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setShowNewRoundModal(true)}
                  className="btn-neon-cyan flex items-center gap-2"
                >
                  <PlayCircle className="w-5 h-5" />
                  START NEW ROUND
                </button>

                <button
                  onClick={() => setShowEndEventModal(true)}
                  className="btn-neon-magenta flex items-center gap-2 bg-rose-600 hover:bg-rose-500 shadow-[0_0_20px_rgba(244,63,94,0.4)]"
                >
                  <StopCircle className="w-5 h-5" />
                  END EVENT
                </button>
              </div>
            )}
          </div>

          {/* Event Ended Banner */}
          {eventStatus === 'EVENT_ENDED' && (
            <div className="p-6 rounded-3xl bg-amber-500/10 border border-amber-400/40 text-center space-y-2">
              <div className="text-amber-300 font-bold font-mono uppercase text-sm">
                🏆 EVENT HAS BEEN PERMANENTLY FINISHED
              </div>
              <p className="text-slate-400 text-sm">
                No additional rounds can be created. The public site is currently displaying final leaderboards and winner animations.
              </p>
            </div>
          )}

          {/* Round Status Summary Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl glass-panel">
              <span className="text-xs font-mono uppercase font-bold text-slate-400">ACTIVE ROUND</span>
              <div className="text-2xl font-black text-white font-mono mt-1">
                {activeRound ? `ROUND ${activeRound.round_number}` : 'NO ACTIVE ROUND'}
              </div>
            </div>

            <div className="p-5 rounded-2xl glass-panel">
              <span className="text-xs font-mono uppercase font-bold text-slate-400">SPIN ASSIGNMENTS</span>
              <div className="text-2xl font-black text-cyan-400 font-mono mt-1">
                {assignments.length} / {allTeams.length} TEAMS
              </div>
            </div>

            <div className="p-5 rounded-2xl glass-panel">
              <span className="text-xs font-mono uppercase font-bold text-slate-400">SCORES ENTERED</span>
              <div className="text-2xl font-black text-emerald-400 font-mono mt-1">
                {scores.length} / {allTeams.length} SCORES
              </div>
            </div>
          </div>

          {/* Team Progress Checklist */}
          <div className="space-y-3">
            <h2 className="text-lg font-extrabold text-white font-mono flex items-center gap-2">
              <Users className="w-5 h-5 text-cyan-400" />
              TEAM ROUND COMPLETION CHECKLIST
            </h2>

            <div className="space-y-2">
              {allTeams.map((team: any) => {
                const hasAssigned = assignedTeamIds.has(team.id);
                const hasScored = scoredTeamIds.has(team.id);
                const assignment = assignments.find((a: any) => a.team_id === team.id);
                const score = scores.find((s: any) => s.team_id === team.id);

                return (
                  <div
                    key={team.id}
                    className="p-4 rounded-xl glass-panel flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3">
                      {hasScored ? (
                        <CheckCircle className="w-5 h-5 text-emerald-400" />
                      ) : (
                        <AlertTriangle className="w-5 h-5 text-amber-400" />
                      )}
                      <div>
                        <span className="font-bold text-white text-base">
                          {team.team_name}
                        </span>
                        <div className="text-xs font-mono text-slate-400">
                          Game: {assignment ? assignment.game_name : 'Pending Spin'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 font-mono text-sm">
                      <span className={`px-3 py-1 rounded-lg border ${
                        hasAssigned ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400' : 'bg-slate-800 text-slate-500'
                      }`}>
                        {hasAssigned ? '✓ Spun' : '✕ Unspun'}
                      </span>

                      <span className={`px-3 py-1 rounded-lg border ${
                        hasScored ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-slate-800 text-slate-500'
                      }`}>
                        {hasScored ? `Score: ${score.points} pts` : '✕ Score Missing'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Modal: Confirmation for Start New Round */}
          {showNewRoundModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
              <div className="w-full max-w-md glass-panel border border-cyan-500/40 rounded-3xl p-6 space-y-6">
                <div className="flex items-center gap-3 text-cyan-400">
                  <PlayCircle className="w-8 h-8" />
                  <h2 className="text-2xl font-black text-white">Start New Round?</h2>
                </div>

                <p className="text-slate-300 text-sm">
                  This will create <strong>Round {activeRound ? activeRound.round_number + 1 : 1}</strong>. All teams will become eligible for new wheel spins.
                </p>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    onClick={() => setShowNewRoundModal(false)}
                    className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold"
                  >
                    CANCEL
                  </button>

                  <button
                    onClick={handleStartNewRound}
                    className="btn-neon-cyan"
                  >
                    START ROUND {activeRound ? activeRound.round_number + 1 : 1}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Modal: Strong Confirmation for End Event */}
          {showEndEventModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
              <div className="w-full max-w-md glass-panel border border-rose-500/50 rounded-3xl p-6 space-y-6 shadow-[0_0_50px_rgba(244,63,94,0.3)]">
                <div className="flex items-center gap-3 text-rose-500">
                  <AlertTriangle className="w-8 h-8" />
                  <h2 className="text-2xl font-black text-white">PERMANENTLY END EVENT?</h2>
                </div>

                <div className="space-y-2 text-slate-300 text-sm">
                  <p>This will permanently finish CTRL+SPIN.</p>
                  <p className="text-rose-400 font-bold">
                    No additional rounds can be created after the event ends.
                  </p>
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    onClick={() => setShowEndEventModal(false)}
                    className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold"
                  >
                    CANCEL
                  </button>

                  <button
                    onClick={handleEndEvent}
                    className="btn-neon-magenta bg-rose-600 hover:bg-rose-500"
                  >
                    END EVENT PERMANENTLY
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
