import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../components/common/Navbar';
import { SpinWheel } from '../components/spin/SpinWheel';
import { api, getAuthToken } from '../services/api';
import { Team, Game, SpinResultData } from '../types';
import { Disc, CheckCircle, AlertCircle, Lock, Shield, ArrowRight } from 'lucide-react';

export const TeamSpinPage: React.FC = () => {
  const [teams, setTeams] = useState<Team[]>([]);
  const [games, setGames] = useState<Game[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState<number | null>(null);
  const [currentRoundNumber, setCurrentRoundNumber] = useState<number>(1);
  
  const [targetSliceIndex, setTargetSliceIndex] = useState<number | null>(null);
  const [isSpinning, setIsSpinning] = useState(false);
  const [spinResult, setSpinResult] = useState<SpinResultData | null>(null);
  const [alreadyAssigned, setAlreadyAssigned] = useState<any>(null);
  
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

      if (roundData.activeRound) {
        setCurrentRoundNumber(roundData.activeRound.round_number);
      }

      if (teamsData.length > 0 && !selectedTeamId) {
        setSelectedTeamId(teamsData[0].id);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load spin data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (!selectedTeamId) return;
    checkTeamAssignment(selectedTeamId);
  }, [selectedTeamId]);

  const checkTeamAssignment = async (teamId: number) => {
    try {
      setSpinResult(null);
      setErrorMsg(null);
      setTargetSliceIndex(null);
      
      const roundData = await api.getCurrentRound();
      if (roundData.assignments) {
        const found = roundData.assignments.find((a: any) => a.team_id === teamId);
        if (found) {
          setAlreadyAssigned(found);
        } else {
          setAlreadyAssigned(null);
        }
      }
    } catch (e) {
      // Ignore
    }
  };

  const handleStartSpin = async () => {
    if (!isAdminLoggedIn) {
      setErrorMsg('🔒 Admin authentication required. Only the Event Admin can trigger wheel spins.');
      return;
    }

    if (!selectedTeamId || isSpinning) return;

    try {
      setErrorMsg(null);
      setIsSpinning(true);

      const result: SpinResultData = await api.spinWheel(selectedTeamId);

      setTargetSliceIndex(result.sliceIndex);
      setSpinResult(result);
    } catch (err: any) {
      setIsSpinning(false);
      setErrorMsg(err.message || 'Spin failed.');
    }
  };

  const handleSpinComplete = () => {
    setIsSpinning(false);
    if (selectedTeamId) {
      checkTeamAssignment(selectedTeamId);
    }
  };

  const selectedTeamName = teams.find(t => t.id === selectedTeamId)?.team_name || 'Select Team';

  return (
    <div className="min-h-screen flex flex-col bg-[#0a0e17] text-slate-100">
      <Navbar currentRoundNumber={currentRoundNumber} />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8 space-y-8 flex flex-col items-center">
        
        {/* Header Title */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#4285F4]/10 border border-[#4285F4]/30 text-[#4285F4] text-xs font-mono font-bold uppercase tracking-widest">
            <Disc className="w-3.5 h-3.5 animate-spin-slow" /> GDG ROUND {currentRoundNumber} GAME WHEEL
          </div>
          <h1 className="text-4xl sm:text-5xl font-black text-white">
            TEAM SPIN WHEEL
          </h1>
          <p className="text-slate-400 text-sm font-mono">
            {isAdminLoggedIn
              ? 'Admin Wheel Control: Select team and trigger spin for game assignment.'
              : 'Public View: Wheel spins are controlled exclusively by the Event Administrator.'}
          </p>
        </div>

        {/* Admin Access Restriction Notice */}
        {!isAdminLoggedIn && (
          <div className="w-full max-w-lg p-5 rounded-2xl glass-panel-glow border-[#EA4335]/40 text-center space-y-3">
            <div className="inline-flex items-center gap-2 text-[#EA4335] font-extrabold text-sm uppercase tracking-wider">
              <Lock className="w-4 h-4" /> ADMIN SPIN CONTROL RESTRICTION
            </div>
            <p className="text-slate-300 text-sm">
              Without Admin access, participants cannot manually trigger the wheel. Please ask your Event Admin to log in and spin for your team.
            </p>
            <Link to="/admin" className="btn-gdg-red text-xs inline-flex items-center gap-2 mt-2">
              <Shield className="w-3.5 h-3.5" /> ADMIN LOGIN TO SPIN <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        {/* Team Selection Bar */}
        <div className="w-full max-w-md p-4 rounded-2xl glass-panel space-y-3">
          <label className="block text-xs font-mono font-bold uppercase text-slate-400">
            SELECT SPINNING TEAM
          </label>
          <div className="relative">
            <select
              value={selectedTeamId || ''}
              onChange={(e) => setSelectedTeamId(Number(e.target.value))}
              disabled={isSpinning}
              className="w-full py-3 px-4 rounded-xl bg-slate-900 border border-[#4285F4]/40 text-white font-bold focus:outline-none focus:ring-2 focus:ring-[#4285F4] appearance-none cursor-pointer"
            >
              {teams.map((team) => (
                <option key={team.id} value={team.id} className="bg-slate-900 text-white">
                  {team.team_name}
                </option>
              ))}
            </select>
            <div className="absolute right-4 top-3.5 text-[#4285F4] pointer-events-none">
              ▼
            </div>
          </div>
        </div>

        {/* Error Notification */}
        {errorMsg && (
          <div className="w-full max-w-md p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-rose-400 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Spin Wheel Area */}
        <div className="w-full flex flex-col items-center justify-center space-y-6">
          <SpinWheel
            games={games}
            targetSliceIndex={targetSliceIndex}
            isSpinning={isSpinning}
            onSpinComplete={handleSpinComplete}
          />

          {alreadyAssigned ? (
            <div className="p-6 rounded-3xl glass-panel-glow border-[#34A853]/40 text-center max-w-md w-full space-y-2">
              <div className="inline-flex items-center gap-2 text-[#34A853] text-xs font-bold font-mono uppercase tracking-wider">
                <CheckCircle className="w-4 h-4" /> ASSIGNMENT CONFIRMED
              </div>
              <h3 className="text-2xl font-black text-white">
                {alreadyAssigned.team_name}
              </h3>
              <div className="text-sm text-slate-300">
                Assigned game for Round {currentRoundNumber}:
              </div>
              <div className="p-3 rounded-xl bg-[#34A853]/20 border border-[#34A853]/40 text-[#34A853] text-xl font-extrabold tracking-wide mt-2">
                🎯 {alreadyAssigned.game_name}
              </div>
            </div>
          ) : (
            <button
              onClick={handleStartSpin}
              disabled={isSpinning || !selectedTeamId || !isAdminLoggedIn}
              className={`btn-gdg-blue text-xl px-10 py-4 rounded-2xl flex items-center gap-3 ${
                !isAdminLoggedIn || isSpinning ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              {!isAdminLoggedIn ? <Lock className="w-5 h-5" /> : <Disc className={`w-6 h-6 ${isSpinning ? 'animate-spin' : ''}`} />}
              {isSpinning
                ? 'SPINNING WHEEL...'
                : !isAdminLoggedIn
                ? 'ADMIN LOGIN REQUIRED TO SPIN'
                : `SPIN WHEEL FOR ${selectedTeamName}`}
            </button>
          )}
        </div>

      </main>
    </div>
  );
};
