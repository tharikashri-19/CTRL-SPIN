import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../components/common/Navbar';
import { AdminSidebar } from '../components/admin/AdminSidebar';
import { SpinWheel } from '../components/spin/SpinWheel';
import { api, getAuthToken } from '../services/api';
import { Team, Game, SpinResultData } from '../types';
import { Disc, CheckCircle, AlertCircle, Lock, Shield, ArrowRight, RotateCcw, Check, Sparkles, HelpCircle, Scale, Target } from 'lucide-react';

export const TeamSpinPage: React.FC = () => {
  const [teams, setTeams] = useState<Team[]>([]);
  const [games, setGames] = useState<Game[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState<number | null>(null);
  const [activeRound, setActiveRound] = useState<any | null>(null);
  const [assignments, setAssignments] = useState<any[]>([]);

  const [targetSliceIndex, setTargetSliceIndex] = useState<number | null>(null);
  const [isSpinning, setIsSpinning] = useState(false);
  const [pendingSpinResult, setPendingSpinResult] = useState<SpinResultData | null>(null);
  const [isSubmittingAssignment, setIsSubmittingAssignment] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const isAdminLoggedIn = !!getAuthToken();

  const fetchData = async () => {
    try {
      setLoading(true);
      const [teamsData, gamesData, roundData] = await Promise.all([
        api.getTeams(),
        api.getGames(),
        api.getCurrentRound()
      ]);

      setTeams(teamsData);
      setGames(gamesData);
      setActiveRound(roundData.activeRound || null);
      setAssignments(roundData.assignments || []);

      if (teamsData.length > 0 && !selectedTeamId) {
        // Pick first unassigned team if possible
        const assignedIds = new Set((roundData.assignments || []).map((a: any) => a.team_id));
        const unassigned = teamsData.find(t => !assignedIds.has(t.id));
        setSelectedTeamId(unassigned ? unassigned.id : teamsData[0].id);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load wheel spin data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const selectedTeamAssignment = assignments.find(a => a.team_id === selectedTeamId);
  const selectedTeamName = teams.find(t => t.id === selectedTeamId)?.team_name || 'Select Team';

  // Handle Wheel Spin
  const handleStartSpin = async () => {
    if (!isAdminLoggedIn) {
      setErrorMsg('Admin authentication required to spin the wheel.');
      return;
    }
    if (!selectedTeamId || isSpinning) return;
    if (!activeRound) {
      setErrorMsg('No active round found. Please start a round first in Round Control.');
      return;
    }

    try {
      setErrorMsg(null);
      setSuccessMsg(null);
      setIsSpinning(true);

      // Request fair spin result (without auto-commit so admin can re-spin if needed)
      const result: SpinResultData = await api.spinWheel(selectedTeamId, false);

      setTargetSliceIndex(result.sliceIndex);
      setPendingSpinResult(result);
    } catch (err: any) {
      setIsSpinning(false);
      setErrorMsg(err.message || 'Spin calculation failed.');
    }
  };

  const handleSpinComplete = () => {
    setIsSpinning(false);
  };

  // Submit and commit allocated game to DB
  const handleSubmitAssignment = async () => {
    if (!pendingSpinResult || !selectedTeamId || !activeRound) return;

    try {
      setIsSubmittingAssignment(true);
      setErrorMsg(null);

      await api.assignTeamGame(activeRound.id, selectedTeamId, pendingSpinResult.gameId);

      setSuccessMsg(`${pendingSpinResult.gameName} allocated to ${selectedTeamName} and saved to database!`);
      setPendingSpinResult(null);
      
      // Refresh assignments
      const roundData = await api.getCurrentRound();
      setAssignments(roundData.assignments || []);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save assignment.');
    } finally {
      setIsSubmittingAssignment(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-slate-900">
      <Navbar currentRoundNumber={activeRound?.round_number || 1} />

      <div className="flex-1 max-w-7xl w-full mx-auto flex flex-col lg:flex-row">
        {isAdminLoggedIn && <AdminSidebar />}

        <main className="flex-1 p-3 sm:p-6 space-y-4 sm:space-y-6 flex flex-col items-center">
          
          {/* Header */}
          <div className="w-full text-center space-y-1.5 sm:space-y-2 border-b border-slate-200 pb-3 sm:pb-4">
            <div className="inline-flex items-center gap-1.5 sm:gap-2 px-3 py-1 rounded-full bg-[#4285F4]/10 border border-[#4285F4]/30 text-[#4285F4] text-[10px] sm:text-xs font-mono font-bold uppercase tracking-widest">
              <Disc className="w-3.5 h-3.5 animate-spin-slow" /> GDG WHEEL CONTROL — ROUND {activeRound?.round_number || 1}
            </div>
            <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
              TEAM WHEEL SPIN & ALLOCATION
            </h1>
            <p className="text-slate-500 text-xs sm:text-sm font-sans max-w-xl mx-auto px-2">
              Spin the wheel to allocate games. Features automatic rule enforcement (no consecutive repeats + fair game balancing) and optional re-spinning before saving.
            </p>
          </div>

          {/* Rules Banner */}
          <div className="w-full max-w-2xl p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-wrap items-center justify-around gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-mono text-slate-600">
            <span className="flex items-center gap-1 font-bold text-[#4285F4]">
              <RotateCcw className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#4285F4]" /> No Repeats
            </span>
            <span className="text-slate-300">|</span>
            <span className="flex items-center gap-1 font-bold text-[#34A853]">
              <Scale className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#34A853]" /> Fair Allocation
            </span>
            <span className="text-slate-300">|</span>
            <span className="flex items-center gap-1 font-bold text-[#FBBC04]">
              <Target className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#FBBC04]" /> Re-Spin Option
            </span>
          </div>

          {/* Success / Error Alerts */}
          {errorMsg && (
            <div className="w-full max-w-xl p-4 rounded-2xl bg-[#EA4335]/10 border border-[#EA4335]/30 text-[#EA4335] text-sm flex items-center gap-3">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
          {successMsg && (
            <div className="w-full max-w-xl p-4 rounded-2xl bg-[#34A853]/10 border border-[#34A853]/30 text-[#34A853] text-sm flex items-center gap-3 font-bold">
              <CheckCircle className="w-5 h-5 flex-shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Team Selector & Status Chips */}
          <div className="w-full max-w-xl p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-mono font-bold uppercase text-slate-500">
                CHOOSE TEAM TO SPIN
              </label>
              <span className="text-[11px] font-mono text-slate-400">
                {assignments.length} of {teams.length} teams allocated
              </span>
            </div>

            <div className="relative">
              <select
                value={selectedTeamId || ''}
                onChange={(e) => {
                  setSelectedTeamId(Number(e.target.value));
                  setPendingSpinResult(null);
                  setSuccessMsg(null);
                  setErrorMsg(null);
                }}
                disabled={isSpinning}
                className="w-full py-3.5 px-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-bold text-base focus:outline-none focus:ring-2 focus:ring-[#4285F4] appearance-none cursor-pointer"
              >
                {teams.map((team) => {
                  const isAssigned = assignments.some(a => a.team_id === team.id);
                  return (
                    <option key={team.id} value={team.id} className="text-slate-900 font-bold">
                      {team.team_name} {isAssigned ? '(Allocated)' : '(Needs Spin)'}
                    </option>
                  );
                })}
              </select>
              <div className="absolute right-4 top-4 text-[#4285F4] pointer-events-none text-sm">
                ▼
              </div>
            </div>

            {/* Quick Team Chips */}
            <div className="pt-2 flex flex-wrap gap-1.5">
              {teams.map((t) => {
                const isSelected = t.id === selectedTeamId;
                const isAssigned = assignments.some(a => a.team_id === t.id);
                return (
                  <button
                    key={t.id}
                    onClick={() => {
                      setSelectedTeamId(t.id);
                      setPendingSpinResult(null);
                      setSuccessMsg(null);
                      setErrorMsg(null);
                    }}
                    disabled={isSpinning}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm ${
                      isSelected
                        ? 'bg-[#4285F4] text-white ring-2 ring-[#4285F4]/40 scale-105'
                        : isAssigned
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:border-emerald-400'
                        : 'bg-slate-100 text-slate-700 border border-slate-200 hover:border-[#4285F4]'
                    }`}
                  >
                    {isAssigned ? (
                      <Check className="w-3 h-3 text-emerald-600" />
                    ) : (
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                    )}
                    {t.team_name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Spin Wheel Component */}
          <div className="w-full flex flex-col items-center justify-center space-y-5">
            <SpinWheel
              games={games}
              targetSliceIndex={targetSliceIndex}
              isSpinning={isSpinning}
              onSpinComplete={handleSpinComplete}
            />

            {/* ACTION BUTTONS: Spin, Re-spin, and Submit Allocation */}
            <div className="w-full max-w-md flex flex-col items-center space-y-4">
              
              {/* 1. If a spin result just landed (Pending Confirmation or Re-spin) */}
              {pendingSpinResult && !isSpinning && (
                <div
                  className="w-full p-6 rounded-3xl bg-white border-2 shadow-lg text-center space-y-4 animate-in fade-in zoom-in-95 duration-200"
                  style={{ borderColor: pendingSpinResult.gameColor || '#4285F4' }}
                >
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-extrabold font-mono uppercase">
                    <Sparkles className="w-3.5 h-3.5 text-[#FBBC04]" /> WHEEL LANDED ON:
                  </div>

                  <div>
                    <span className="text-xs uppercase font-mono text-slate-400 font-bold block">
                      {selectedTeamName}
                    </span>
                    <h2 className="text-3xl font-black text-slate-900 flex items-center justify-center gap-2">
                      <Target className="w-7 h-7 text-[#4285F4]" /> {pendingSpinResult.gameName}
                    </h2>
                  </div>

                  <div
                    className="p-3 rounded-xl text-white font-extrabold text-sm shadow-sm inline-block px-6"
                    style={{ backgroundColor: pendingSpinResult.gameColor || '#4285F4' }}
                  >
                    Allocated Challenge for Round {activeRound?.round_number || 1}
                  </div>

                  <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
                    {/* Re-Spin Button */}
                    <button
                      onClick={handleStartSpin}
                      disabled={isSpinning || isSubmittingAssignment}
                      className="btn-gdg-pill-secondary text-sm py-3 px-5 flex items-center justify-center gap-2 text-slate-700 hover:text-[#EA4335] hover:border-[#EA4335]/40"
                    >
                      <RotateCcw className="w-4 h-4 text-[#EA4335]" />
                      Re-Spin Wheel
                    </button>

                    {/* Submit and Save to DB Button */}
                    <button
                      onClick={handleSubmitAssignment}
                      disabled={isSubmittingAssignment}
                      className="bg-[#34A853] hover:bg-[#2d9448] text-white font-black py-3 px-6 rounded-full shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 text-sm hover:scale-105 active:scale-95"
                    >
                      <Check className="w-4 h-4" />
                      {isSubmittingAssignment ? 'Saving to DB...' : 'Submit & Save to DB'}
                    </button>
                  </div>
                </div>
              )}

              {/* 2. If Team already has confirmed assignment in DB */}
              {!pendingSpinResult && selectedTeamAssignment && !isSpinning && (
                <div className="w-full p-6 rounded-3xl bg-white border border-emerald-200 shadow-sm text-center space-y-3">
                  <div className="inline-flex items-center gap-2 text-emerald-700 bg-emerald-50 border border-emerald-200 px-3.5 py-1 rounded-full text-xs font-bold font-mono uppercase">
                    <CheckCircle className="w-4 h-4 text-[#34A853]" /> CONFIRMED IN DATABASE
                  </div>
                  <h3 className="text-xl font-bold text-slate-900">
                    {selectedTeamAssignment.team_name}
                  </h3>
                  <div className="text-sm text-slate-500">
                    Assigned Game for Round {activeRound?.round_number || 1}:
                  </div>
                  <div
                    className="p-3.5 rounded-xl text-white font-extrabold text-lg shadow-sm flex items-center justify-center gap-2"
                    style={{ backgroundColor: selectedTeamAssignment.color || '#4285F4' }}
                  >
                    <Target className="w-5 h-5 text-white" /> {selectedTeamAssignment.game_name}
                  </div>

                  <div className="pt-2">
                    <button
                      onClick={handleStartSpin}
                      disabled={isSpinning}
                      className="text-xs font-mono font-bold text-[#EA4335] hover:underline flex items-center justify-center gap-1.5 mx-auto"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Re-Spin / Change Assignment for {selectedTeamName}
                    </button>
                  </div>
                </div>
              )}

              {/* 3. Primary Spin Button (when team not yet spun or ready to spin) */}
              {!pendingSpinResult && !selectedTeamAssignment && (
                <button
                  onClick={handleStartSpin}
                  disabled={isSpinning || !selectedTeamId || !isAdminLoggedIn || !activeRound}
                  className={`btn-gdg-pill-primary text-lg py-4 px-10 rounded-full flex items-center gap-3 ${
                    !isAdminLoggedIn || isSpinning || !activeRound ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                >
                  <Disc className={`w-5 h-5 ${isSpinning ? 'animate-spin' : ''}`} />
                  {isSpinning
                    ? 'SPINNING WHEEL...'
                    : `SPIN WHEEL FOR ${selectedTeamName.toUpperCase()}`}
                </button>
              )}

            </div>
          </div>

        </main>
      </div>
    </div>
  );
};
