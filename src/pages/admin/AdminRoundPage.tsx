import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../../components/common/Navbar';
import { AdminSidebar } from '../../components/admin/AdminSidebar';
import { api } from '../../services/api';
import { PlayCircle, StopCircle, CheckCircle, Disc, Users, AlertCircle, ArrowRight, Trophy, Flame } from 'lucide-react';

export const AdminRoundPage: React.FC = () => {
  const [currentRoundData, setCurrentRoundData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showNewRoundModal, setShowNewRoundModal] = useState(false);
  const [showEndEventModal, setShowEndEventModal] = useState(false);

  const fetchRoundData = async () => {
    try {
      setLoading(true);
      const data = await api.getCurrentRound();
      setCurrentRoundData(data);
    } catch (e) {
      console.error('Failed to load current round:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoundData();
  }, []);

  const handleStartRound = async () => {
    try {
      await api.startNewRound();
      setShowNewRoundModal(false);
      fetchRoundData();
    } catch (err: any) {
      alert(err.message || 'Failed to start new round.');
    }
  };

  const handleEndEvent = async () => {
    try {
      await api.endEvent();
      setShowEndEventModal(false);
      fetchRoundData();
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
          
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <div>
              <span className="text-xs font-mono uppercase tracking-widest text-[#4285F4] font-bold">
                DYNAMIC ROUND CONTROL PANEL
              </span>
              <h1 className="text-3xl font-black text-slate-900 tracking-tight">
                {activeRound ? `ROUND ${activeRound.round_number} CONTROL` : 'ROUND CONTROL CENTER'}
              </h1>
            </div>

            {/* Main Action Buttons */}
            {eventStatus !== 'EVENT_ENDED' && (
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setShowNewRoundModal(true)}
                  className="btn-gdg-blue flex items-center gap-2"
                >
                  <PlayCircle className="w-4 h-4" />
                  START NEW ROUND
                </button>

                <button
                  onClick={() => setShowEndEventModal(true)}
                  className="btn-gdg-red flex items-center gap-2"
                >
                  <StopCircle className="w-4 h-4" />
                  END EVENT
                </button>
              </div>
            )}
          </div>

          {/* Event Ended Banner */}
          {eventStatus === 'EVENT_ENDED' && (
            <div className="p-6 rounded-3xl bg-amber-50 border border-amber-200 text-center space-y-2">
              <div className="text-amber-800 font-bold font-mono uppercase text-sm">
                🏆 EVENT HAS BEEN FINISHED
              </div>
              <p className="text-slate-600 text-sm">
                No additional rounds can be created. The public site is currently displaying final leaderboards and winner animations.
              </p>
            </div>
          )}

          {/* Round Status Summary Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
              <span className="text-xs font-mono uppercase font-bold text-slate-400">ACTIVE ROUND</span>
              <div className="text-2xl font-black text-slate-900 font-mono mt-1">
                {activeRound ? `ROUND ${activeRound.round_number}` : 'NO ACTIVE ROUND'}
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
              <span className="text-xs font-mono uppercase font-bold text-slate-400">SPIN ALLOCATIONS</span>
              <div className="text-2xl font-black text-[#4285F4] font-mono mt-1">
                {assignments.length} / {allTeams.length} TEAMS
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
              <span className="text-xs font-mono uppercase font-bold text-slate-400">SCORES ENTERED</span>
              <div className="text-2xl font-black text-[#34A853] font-mono mt-1">
                {scores.length} / {allTeams.length} SCORES
              </div>
            </div>
          </div>

          {/* Team Progress Checklist */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black text-slate-900 font-sans flex items-center gap-2">
                <Users className="w-5 h-5 text-[#4285F4]" />
                TEAM ROUND ALLOCATION & PROGRESS
              </h2>
              <Link to="/admin/spin" className="btn-gdg-blue text-xs flex items-center gap-1.5 py-2 px-3.5">
                <Disc className="w-4 h-4" /> Open Wheel Spinner
              </Link>
            </div>

            <div className="space-y-2">
              {allTeams.map((team: any) => {
                const hasAssigned = assignedTeamIds.has(team.id);
                const hasScored = scoredTeamIds.has(team.id);
                const assignment = assignments.find((a: any) => a.team_id === team.id);
                const score = scores.find((s: any) => s.team_id === team.id);

                return (
                  <div
                    key={team.id}
                    className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-[#4285F4]/10 text-[#4285F4] flex items-center justify-center font-bold text-sm">
                        {team.team_name.charAt(0)}
                      </div>
                      <div>
                        <h4 className="font-extrabold text-base text-slate-900">{team.team_name}</h4>
                        <div className="flex items-center gap-3 text-xs font-mono text-slate-400">
                          <span>
                            Game: {assignment ? <strong className="text-slate-800">{assignment.game_name}</strong> : <span className="text-amber-600 font-bold">Pending Spin</span>}
                          </span>
                          <span>·</span>
                          <span>
                            Score: {score ? <strong className="text-[#34A853]">+{score.points} PTS</strong> : <span className="text-slate-400">Pending</span>}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {!hasAssigned ? (
                        <Link
                          to="/admin/spin"
                          className="btn-gdg-outline text-xs flex items-center gap-1.5 py-1.5 px-3 font-bold"
                        >
                          <Disc className="w-3.5 h-3.5 text-[#EA4335]" /> SPIN WHEEL
                        </Link>
                      ) : (
                        <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold font-mono">
                          ✓ Allocated
                        </span>
                      )}

                      {!hasScored ? (
                        <Link
                          to="/admin/scores"
                          className="btn-gdg-blue text-xs flex items-center gap-1.5 py-1.5 px-3"
                        >
                          ENTER SCORE
                        </Link>
                      ) : (
                        <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold font-mono">
                          ✓ Scored
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Start New Round Modal */}
          {showNewRoundModal && (
            <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 space-y-4 shadow-xl text-center">
                <div className="w-14 h-14 rounded-2xl bg-blue-50 text-[#4285F4] mx-auto flex items-center justify-center">
                  <PlayCircle className="w-7 h-7" />
                </div>
                <h3 className="text-2xl font-black text-slate-900">
                  START NEW ROUND?
                </h3>
                <p className="text-slate-500 text-sm">
                  This will finalize the previous round and increment the competition to Round {(activeRound?.round_number || 0) + 1}.
                </p>
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setShowNewRoundModal(false)}
                    className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleStartRound}
                    className="flex-1 btn-gdg-blue py-2.5 rounded-xl"
                  >
                    Confirm & Start
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* End Event Modal */}
          {showEndEventModal && (
            <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 space-y-4 shadow-xl text-center">
                <div className="w-14 h-14 rounded-2xl bg-rose-50 text-[#EA4335] mx-auto flex items-center justify-center">
                  <StopCircle className="w-7 h-7" />
                </div>
                <h3 className="text-2xl font-black text-slate-900">
                  END EVENT PERMANENTLY?
                </h3>
                <p className="text-slate-500 text-sm">
                  This will mark the event as COMPLETED, crown the winner on the live board, and disable additional rounds.
                </p>
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setShowEndEventModal(false)}
                    className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleEndEvent}
                    className="flex-1 btn-gdg-red py-2.5 rounded-xl"
                  >
                    End Event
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
