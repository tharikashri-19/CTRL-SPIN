import React, { useState, useEffect } from 'react';
import { Navbar } from '../components/common/Navbar';
import { api } from '../services/api';
import { getSocket } from '../services/socket';
import { Team, Game } from '../types';
import { Users, Gamepad2, Trophy, Flame, CheckCircle, Clock, Sparkles, Brain, Code, Puzzle, Zap } from 'lucide-react';

const ICON_MAP: Record<string, any> = {
  brain: Brain,
  code: Code,
  puzzle: Puzzle,
  zap: Zap,
};

export const MemberTeamPage: React.FC = () => {
  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState<number | null>(null);
  const [currentRoundNumber, setCurrentRoundNumber] = useState<number>(1);
  const [activeAssignment, setActiveAssignment] = useState<any | null>(null);
  const [teamHistory, setTeamHistory] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchMemberData = async () => {
    try {
      setLoading(true);
      const [teamsData, roundData] = await Promise.all([
        api.getTeams(),
        api.getCurrentRound()
      ]);

      setTeams(teamsData);

      if (roundData.activeRound) {
        setCurrentRoundNumber(roundData.activeRound.round_number);
      }

      const teamToSelect = selectedTeamId || (teamsData.length > 0 ? teamsData[0].id : null);
      if (teamToSelect) {
        setSelectedTeamId(teamToSelect);
        loadTeamAssignmentAndHistory(teamToSelect, roundData);
      }
    } catch (e) {
      console.error('Failed to load member data:', e);
    } finally {
      setLoading(false);
    }
  };

  const loadTeamAssignmentAndHistory = async (teamId: number, roundDataObj?: any) => {
    try {
      const rd = roundDataObj || await api.getCurrentRound();
      if (rd.assignments) {
        const found = rd.assignments.find((a: any) => a.team_id === teamId);
        setActiveAssignment(found || null);
      } else {
        setActiveAssignment(null);
      }

      const historyData = await api.getTeamHistory(teamId);
      setTeamHistory(historyData);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchMemberData();

    const socket = getSocket();
    const refresh = () => {
      if (selectedTeamId) {
        loadTeamAssignmentAndHistory(selectedTeamId);
      } else {
        fetchMemberData();
      }
    };

    socket.on('TEAM_SPUN', refresh);
    socket.on('ROUND_STARTED', fetchMemberData);
    socket.on('ROUND_SUBMITTED', refresh);
    socket.on('EVENT_UPDATED', fetchMemberData);

    return () => {
      socket.off('TEAM_SPUN', refresh);
      socket.off('ROUND_STARTED', fetchMemberData);
      socket.off('ROUND_SUBMITTED', refresh);
      socket.off('EVENT_UPDATED', fetchMemberData);
    };
  }, [selectedTeamId]);

  const handleTeamChange = (teamId: number) => {
    setSelectedTeamId(teamId);
    loadTeamAssignmentAndHistory(teamId);
  };

  const selectedTeamName = teams.find(t => t.id === selectedTeamId)?.team_name || 'Select Team';

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-slate-900">
      <Navbar currentRoundNumber={currentRoundNumber} />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8 space-y-8">
        
        {/* Page Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#4285F4]/10 border border-[#4285F4]/30 text-[#4285F4] text-xs font-mono font-bold uppercase tracking-widest">
            <Users className="w-3.5 h-3.5" /> GDG MEMBER TEAM DASHBOARD
          </div>
          <h1 className="text-4xl sm:text-5xl font-black text-slate-900 tracking-tight">
            MY TEAM DASHBOARD
          </h1>
          <p className="text-slate-500 text-sm font-mono">
            Select your team name to view your assigned game for the current round and score history.
          </p>
        </div>

        {/* Team Selector Dropdown & Quick Chips */}
        <div className="max-w-xl mx-auto p-6 rounded-2xl glass-panel space-y-4 shadow-sm">
          <div className="space-y-2">
            <label className="block text-xs font-mono font-bold uppercase text-slate-500">
              SELECT YOUR TEAM
            </label>
            <div className="relative">
              <select
                value={selectedTeamId || ''}
                onChange={(e) => handleTeamChange(Number(e.target.value))}
                className="w-full py-3.5 px-4 rounded-xl bg-white border border-slate-300 text-slate-900 font-bold text-lg focus:outline-none focus:ring-2 focus:ring-[#4285F4] cursor-pointer shadow-sm appearance-none"
              >
                {teams.map((team) => (
                  <option key={team.id} value={team.id} className="text-slate-900 font-bold">
                    {team.team_name}
                  </option>
                ))}
              </select>
              <div className="absolute right-4 top-4 text-[#4285F4] pointer-events-none text-sm">
                ▼
              </div>
            </div>
          </div>

          {/* Interactive Team Quick Chips */}
          <div className="pt-1">
            <span className="block text-[11px] font-mono uppercase font-bold text-slate-400 mb-2">
              QUICK TEAM SELECTION:
            </span>
            <div className="flex flex-wrap gap-2">
              {teams.map((t) => {
                const isSelected = t.id === selectedTeamId;
                return (
                  <button
                    key={t.id}
                    onClick={() => handleTeamChange(t.id)}
                    className={`px-3.5 py-1.5 rounded-xl font-bold text-xs transition-all duration-200 shadow-sm flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-[#4285F4] text-white shadow-[#4285F4]/30 ring-2 ring-[#4285F4]/40 scale-105'
                        : 'bg-white text-slate-700 border border-slate-200 hover:border-[#4285F4] hover:text-[#4285F4] hover:bg-[#4285F4]/5'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: isSelected ? '#ffffff' : (t.color || '#4285F4') }} />
                    {t.team_name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Current Game Assignment Card */}
        <div className="max-w-2xl mx-auto w-full">
          {activeAssignment ? (
            <div
              className="p-8 rounded-3xl bg-white border-2 shadow-card-soft text-center space-y-4 relative overflow-hidden transition-all duration-300"
              style={{ borderColor: activeAssignment.color || '#4285F4' }}
            >
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-extrabold font-mono uppercase tracking-wider">
                <CheckCircle className="w-4 h-4 text-emerald-600" /> GAME ASSIGNED FOR ROUND {currentRoundNumber}
              </div>

              <div className="space-y-1">
                <span className="text-xs uppercase font-mono text-slate-400 block font-bold">
                  {selectedTeamName}
                </span>
                <h2 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight">
                  🎯 {activeAssignment.game_name}
                </h2>
              </div>

              <div
                className="p-4 rounded-2xl border text-white font-extrabold text-lg shadow-md inline-block px-8"
                style={{ backgroundColor: activeAssignment.color || '#4285F4', borderColor: activeAssignment.color }}
              >
                ROUND {currentRoundNumber} CHALLENGE
              </div>

              <p className="text-slate-600 text-sm max-w-md mx-auto">
                Head over to the challenge zone and perform your best! Admin will enter your final score upon completion.
              </p>
            </div>
          ) : (
            <div className="p-8 rounded-3xl bg-white border border-slate-200 text-center space-y-4 shadow-sm">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <Clock className="w-6 h-6 animate-pulse" />
              </div>
              <h2 className="text-2xl font-black text-slate-800">
                NO GAME ASSIGNED YET FOR ROUND {currentRoundNumber}
              </h2>
              <p className="text-slate-500 text-sm max-w-md mx-auto font-mono">
                Please wait for the Event Administrator to trigger the wheel spin for <strong>{selectedTeamName}</strong>.
              </p>
            </div>
          )}
        </div>

        {/* Team Score Stats & Round Breakdown */}
        {teamHistory && (
          <div className="max-w-2xl mx-auto w-full p-6 rounded-2xl glass-panel space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <span className="text-xs font-mono uppercase text-slate-400 font-bold">PERFORMANCE HISTORY</span>
                <h3 className="text-xl font-bold text-slate-900">{teamHistory.team.team_name}</h3>
              </div>
              <div className="text-right">
                <span className="text-xs font-mono uppercase text-slate-400 block font-bold">TOTAL SCORE</span>
                <span className="text-2xl font-black text-[#4285F4] font-mono">
                  {teamHistory.totalScore} PTS
                </span>
              </div>
            </div>

            <div className="space-y-2">
              {teamHistory.history && teamHistory.history.length > 0 ? (
                teamHistory.history.map((item: any, idx: number) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-slate-100/80 border border-slate-200 flex items-center justify-between text-sm"
                  >
                    <div>
                      <span className="text-[10px] font-mono uppercase text-slate-400 block font-bold">
                        ROUND {item.roundNumber}
                      </span>
                      <span className="font-bold text-slate-800">🎯 {item.gameName}</span>
                    </div>
                    <span className="font-mono font-extrabold text-[#34A853] bg-emerald-50 px-3 py-1 rounded-lg border border-emerald-200">
                      +{item.points} PTS
                    </span>
                  </div>
                ))
              ) : (
                <div className="text-sm text-slate-400 italic text-center py-2">
                  No completed round scores yet.
                </div>
              )}
            </div>
          </div>
        )}

      </main>
    </div>
  );
};
