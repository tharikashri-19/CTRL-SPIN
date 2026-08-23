import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../components/common/Navbar';
import { AnimatedSvgLoader } from '../components/common/AnimatedSvgLoader';
import { api } from '../services/api';
import { getSocket } from '../services/socket';
import { supabase } from '../services/supabase';
import { Team, LeaderboardEntry } from '../types';
import {
  Users,
  Gamepad2,
  Trophy,
  Flame,
  CheckCircle,
  Clock,
  Sparkles,
  Lock,
  ArrowRight,
  AlertCircle,
  ShieldCheck,
  Target,
  Crown,
  Medal,
  TrendingUp,
  Award
} from 'lucide-react';

export const MemberTeamPage: React.FC = () => {
  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState<number | null>(() => {
    const saved = localStorage.getItem('ctrl_spin_member_team_id');
    return saved ? parseInt(saved, 10) : null;
  });
  const selectedTeamRef = React.useRef<number | null>(selectedTeamId);
  selectedTeamRef.current = selectedTeamId;

  const [currentRoundNumber, setCurrentRoundNumber] = useState<number>(1);
  const [activeRoundData, setActiveRoundData] = useState<any | null>(null);
  const [eventStatus, setEventStatus] = useState<string>('READY');
  const [teamHistory, setTeamHistory] = useState<any | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  // In-memory team history cache for zero-latency switching between team options
  const historyCacheRef = React.useRef<Map<number, any>>(new Map());

  // 1. Instant O(1) Team Map Indexing
  const teamsById = useMemo(() => {
    const map = new Map<number, Team>();
    for (const t of teams) {
      map.set(t.id, t);
    }
    return map;
  }, [teams]);

  // 2. Instant O(1) Active Round Assignments Map Indexing (Game Identification)
  const assignmentsByTeamId = useMemo(() => {
    const map = new Map<number, any>();
    if (activeRoundData?.assignments) {
      for (const a of activeRoundData.assignments) {
        map.set(a.team_id, a);
      }
    }
    return map;
  }, [activeRoundData]);

  // 3. Instant O(1) Active Round Scores Map Indexing
  const scoresByTeamId = useMemo(() => {
    const map = new Map<number, any>();
    if (activeRoundData?.scores) {
      for (const s of activeRoundData.scores) {
        map.set(s.team_id, s);
      }
    }
    return map;
  }, [activeRoundData]);

  // Instantly identify assigned game and score on screen for selected team (0ms)
  const activeAssignment = selectedTeamId ? assignmentsByTeamId.get(selectedTeamId) || null : null;
  const currentRoundScore = selectedTeamId ? scoresByTeamId.get(selectedTeamId) || null : null;

  const fetchMemberData = async (initial = false) => {
    try {
      if (initial) setLoading(true);
      const [teamsData, roundData, eventData, lbData] = await Promise.all([
        api.getTeams(),
        api.getCurrentRound(),
        api.getEventStatus(),
        api.getLeaderboard()
      ]);

      setTeams(teamsData);
      setEventStatus(eventData.event?.status || roundData.eventStatus || 'READY');
      setActiveRoundData(roundData.activeRound || null);
      setLeaderboard(lbData.leaderboard || []);

      if (roundData.activeRound) {
        setCurrentRoundNumber(roundData.activeRound.round_number);
      } else if (eventData.stats?.currentRoundNumber) {
        setCurrentRoundNumber(eventData.stats.currentRoundNumber);
      }

      // Check current selected team
      let teamToSelect = selectedTeamRef.current;
      const isValidSelected = teamToSelect && teamsData.some((t: any) => t.id === teamToSelect);

      if (!isValidSelected) {
        teamToSelect = teamsData.length > 0 ? teamsData[0].id : null;
      }

      if (teamToSelect) {
        setSelectedTeamId(teamToSelect);
        selectedTeamRef.current = teamToSelect;
        localStorage.setItem('ctrl_spin_member_team_id', String(teamToSelect));
        loadTeamHistory(teamToSelect);
      }
    } catch (e) {
      console.error('Failed to load member data:', e);
    } finally {
      if (initial) setLoading(false);
    }
  };

  const loadTeamHistory = async (teamId: number) => {
    // Instant cache-first lookup
    if (historyCacheRef.current.has(teamId)) {
      setTeamHistory(historyCacheRef.current.get(teamId));
    }
    try {
      const historyData = await api.getTeamHistory(teamId);
      historyCacheRef.current.set(teamId, historyData);
      if (selectedTeamRef.current === teamId) {
        setTeamHistory(historyData);
      }
    } catch (e) {
      console.error('Failed to fetch team history:', e);
    }
  };

  useEffect(() => {
    fetchMemberData(true);

    const socket = getSocket();
    const refresh = () => {
      const curTeam = selectedTeamRef.current;
      if (curTeam) {
        // Quick background sync of round and history
        api.getCurrentRound().then((rd) => {
          setActiveRoundData(rd.activeRound || null);
          setEventStatus(rd.eventStatus || 'READY');
          if (rd.activeRound) setCurrentRoundNumber(rd.activeRound.round_number);
        }).catch(() => {});

        api.getLeaderboard().then((lb) => {
          setLeaderboard(lb.leaderboard || []);
        }).catch(() => {});

        loadTeamHistory(curTeam);
      } else {
        fetchMemberData(false);
      }
    };

    const handleGlobalEvent = () => {
      fetchMemberData(false);
    };

    socket.on('TEAM_SPUN', refresh);
    socket.on('SCORE_SAVED', refresh);
    socket.on('ROUND_STARTED', handleGlobalEvent);
    socket.on('ROUND_STOPPED', refresh);
    socket.on('ROUND_SUBMITTED', refresh);
    socket.on('EVENT_UPDATED', handleGlobalEvent);
    socket.on('EVENT_ENDED', handleGlobalEvent);
    socket.on('EVENT_RESET', handleGlobalEvent);
    socket.on('TEAMS_UPDATED', handleGlobalEvent);

    // Supabase Realtime Channel for mobile synchronization
    const channel = supabase
      .channel('member-team-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'scores' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'assignments' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rounds' }, handleGlobalEvent)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'events' }, handleGlobalEvent)
      .subscribe();

    // Cross-tab channel
    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel('ctrl_spin_realtime');
      bc.onmessage = refresh;
    } catch (e) {}

    // Auto sync heartbeat (every 3s)
    const intervalId = setInterval(refresh, 3000);

    return () => {
      socket.off('TEAM_SPUN', refresh);
      socket.off('SCORE_SAVED', refresh);
      socket.off('ROUND_STARTED', handleGlobalEvent);
      socket.off('ROUND_STOPPED', refresh);
      socket.off('ROUND_SUBMITTED', refresh);
      socket.off('EVENT_UPDATED', handleGlobalEvent);
      socket.off('EVENT_ENDED', handleGlobalEvent);
      socket.off('EVENT_RESET', handleGlobalEvent);
      socket.off('TEAMS_UPDATED', handleGlobalEvent);

      supabase.removeChannel(channel);
      if (bc) bc.close();
      clearInterval(intervalId);
    };
  }, []);

  const handleTeamChange = (teamId: number) => {
    setSelectedTeamId(teamId);
    selectedTeamRef.current = teamId;
    localStorage.setItem('ctrl_spin_member_team_id', String(teamId));
    // Immediately identify game & score on screen, then load history
    loadTeamHistory(teamId);
  };

  const selectedTeam = selectedTeamId ? teamsById.get(selectedTeamId) : teams[0];
  const selectedTeamName = selectedTeam?.team_name || 'Select Team';

  // Compute live standing position with fast index
  const rankStats = useMemo(() => {
    if (!selectedTeamId || leaderboard.length === 0) return null;
    const idx = leaderboard.findIndex(e => e.teamId === selectedTeamId);
    if (idx === -1) return null;
    const entry = leaderboard[idx];
    const topScore = leaderboard[0]?.totalScore || 0;
    const isLeader = idx === 0;
    const gapToLeader = Math.max(0, topScore - entry.totalScore);

    return {
      rank: entry.rank || (idx + 1),
      totalScore: entry.totalScore,
      isLeader,
      gapToLeader,
      totalTeams: leaderboard.length
    };
  }, [selectedTeamId, leaderboard]);

  // Helper renderer for assignment & round challenge status
  const renderCurrentRoundChallengeCard = () => {
    // 1. EVENT ENDED STATE
    if (eventStatus === 'EVENT_ENDED') {
      return (
        <div className="p-8 rounded-3xl bg-gradient-to-r from-amber-500/10 via-yellow-500/20 to-amber-500/10 border-2 border-amber-300 text-center space-y-4 shadow-card-soft">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-xs font-mono font-black uppercase tracking-widest">
            <Trophy className="w-4 h-4 text-[#FBBC04]" /> COMPETITION CONCLUDED
          </div>
          <div className="space-y-1">
            <span className="text-xs uppercase font-mono text-slate-500 font-bold block">
              {selectedTeamName}
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight flex items-center justify-center gap-2">
              EVENT COMPLETED <Sparkles className="w-7 h-7 text-[#FBBC04] animate-spin-slow" />
            </h2>
          </div>
          <p className="text-slate-600 text-sm max-w-md mx-auto">
            All rounds are officially finished! Check the Live Leaderboard to see your final standing and ceremony results.
          </p>
          <div className="pt-2 flex justify-center">
            <Link to="/leaderboard" className="btn-gdg-blue flex items-center gap-2 text-sm py-2.5 px-5">
              <Trophy className="w-4 h-4 text-[#FBBC04]" />
              VIEW OFFICIAL LEADERBOARD
            </Link>
          </div>
        </div>
      );
    }

    // 2. ROUND NOT STARTED YET (NIL STATE)
    if (!activeRoundData) {
      return (
        <div className="p-8 rounded-3xl bg-white border border-slate-200 text-center space-y-4 shadow-sm">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 border border-slate-200 text-slate-500 flex items-center justify-center">
            <Clock className="w-7 h-7" />
          </div>
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-600 text-xs font-mono font-bold uppercase tracking-widest">
            STATUS: NIL
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tight">
            ROUND NOT STARTED
          </h2>
          <p className="text-slate-500 text-sm max-w-md mx-auto font-sans">
            Round {currentRoundNumber || 1} has not started yet. Please wait for the Event Administrator to start the round.
          </p>
        </div>
      );
    }

    const roundNum = activeRoundData.round_number;

    // 3. ROUND STARTED BUT NOT ASSIGNED YET FOR THIS TEAM
    if (!activeAssignment) {
      return (
        <div className="p-8 rounded-3xl bg-white border-2 border-amber-200 text-center space-y-4 shadow-sm relative overflow-hidden">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center">
            <Clock className="w-7 h-7 animate-pulse" />
          </div>
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-mono font-extrabold uppercase tracking-wider">
            STATUS: NIL · WHEEL SPIN PENDING
          </div>
          <div className="space-y-1">
            <span className="text-xs uppercase font-mono text-slate-400 font-bold block">
              {selectedTeamName}
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              ROUND {roundNum} STARTED, BUT NOT ASSIGNED FOR YOU YET
            </h2>
          </div>
          <p className="text-slate-500 text-sm max-w-md mx-auto font-sans">
            Round {roundNum} is active! Please wait for the Event Administrator to trigger the wheel spin for <strong>{selectedTeamName}</strong>.
          </p>
        </div>
      );
    }

    // 4. ROUND STARTED, GAME ASSIGNED, BUT SCORED ALREADY (COMPLETED FOR THIS TEAM)
    if (currentRoundScore) {
      return (
        <div
          className="p-8 rounded-3xl bg-white border-2 shadow-card-soft text-center space-y-4 relative overflow-hidden transition-all duration-300"
          style={{ borderColor: activeAssignment.color || '#34A853' }}
        >
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-300 text-xs font-extrabold font-mono uppercase tracking-wider shadow-sm">
            <ShieldCheck className="w-4 h-4 text-[#34A853]" /> ROUND {roundNum} COMPLETED & SCORED
          </div>

          <div className="space-y-1">
            <span className="text-xs uppercase font-mono text-slate-400 block font-bold">
              {selectedTeamName}
            </span>
            <h2 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight flex items-center justify-center gap-2">
              <Target className="w-8 h-8 text-[#34A853]" /> {activeAssignment.game_name}
            </h2>
          </div>

          {/* Locked Score Pill */}
          <div className="inline-flex items-center gap-2 px-6 py-2.5 rounded-2xl bg-emerald-50 border-2 border-emerald-300 text-emerald-800 text-2xl font-mono font-black shadow-sm">
            <Lock className="w-5 h-5 text-[#34A853]" /> +{currentRoundScore.points} PTS (LOCKED)
          </div>

          <p className="text-slate-600 text-sm max-w-md mx-auto font-sans">
            Great performance, <strong>{selectedTeamName}</strong>! Your score for Round {roundNum} has been officially locked. Please wait for the next round to start.
          </p>
        </div>
      );
    }

    // 5. ROUND STARTED & ASSIGNED FOR YOU (CHALLENGE IN PROGRESS)
    return (
      <div
        className="p-8 rounded-3xl bg-white border-2 shadow-card-soft text-center space-y-4 relative overflow-hidden transition-all duration-300"
        style={{ borderColor: activeAssignment.color || '#4285F4' }}
      >
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-50 text-[#4285F4] border border-blue-200 text-xs font-extrabold font-mono uppercase tracking-wider">
          <Flame className="w-4 h-4 text-[#4285F4] animate-bounce" /> ROUND {roundNum} STARTED
        </div>

        <div className="space-y-1">
          <span className="text-xs uppercase font-mono text-slate-400 block font-bold">
            {selectedTeamName} · ASSIGNED CHALLENGE:
          </span>
          <h2 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight flex items-center justify-center gap-2">
            <Target className="w-8 h-8 text-[#4285F4]" /> {activeAssignment.game_name}
          </h2>
        </div>

        <div
          className="p-3.5 rounded-2xl border text-white font-extrabold text-base sm:text-lg shadow-md inline-block px-8"
          style={{ backgroundColor: activeAssignment.color || '#4285F4', borderColor: activeAssignment.color }}
        >
          ROUND {roundNum} ASSIGNED GAME FOR YOU
        </div>

        <p className="text-slate-600 text-sm max-w-md mx-auto font-sans">
          Proceed to your challenge station and give it your best! The Administrator will record and lock your score upon completion.
        </p>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-transparent text-slate-900">
        <Navbar currentRoundNumber={currentRoundNumber} />
        <main className="flex-1 flex items-center justify-center p-4">
          <AnimatedSvgLoader
            message="INITIALIZING MY TEAM DASHBOARD..."
            subMessage="Synchronizing your team challenge status, wheel allocation & live scores..."
            fullScreen={true}
          />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-slate-900">
      <Navbar currentRoundNumber={activeRoundData ? activeRoundData.round_number : currentRoundNumber} />

      <main className="flex-1 max-w-5xl w-full mx-auto px-3 sm:px-4 py-4 sm:py-8 space-y-5 sm:space-y-8">
        
        {/* Page Header */}
        <div className="text-center space-y-1.5 sm:space-y-2">
          <div className="inline-flex items-center gap-1.5 sm:gap-2 px-3 py-1 rounded-full bg-[#4285F4]/10 border border-[#4285F4]/30 text-[#4285F4] text-[10px] sm:text-xs font-mono font-bold uppercase tracking-widest">
            <Users className="w-3.5 h-3.5" /> GDG MEMBER TEAM DASHBOARD
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight">
            MY TEAM DASHBOARD
          </h1>
          <p className="text-slate-500 text-xs sm:text-sm font-mono px-2">
            Select your team name to view live round allocation status, assigned challenges, and score history.
          </p>
        </div>

        {/* Team Selector Dropdown & Quick Chips */}
        <div className="max-w-xl mx-auto p-4 sm:p-6 rounded-2xl glass-panel space-y-3 sm:space-y-4 shadow-sm">
          <div className="space-y-1.5 sm:space-y-2">
            <label className="block text-[11px] sm:text-xs font-mono font-bold uppercase text-slate-500">
              SELECT YOUR TEAM
            </label>
            <div className="relative">
              <select
                value={selectedTeamId || ''}
                onChange={(e) => handleTeamChange(Number(e.target.value))}
                className="w-full py-2.5 sm:py-3.5 px-3.5 sm:px-4 rounded-xl bg-white border border-slate-300 text-slate-900 font-bold text-base sm:text-lg focus:outline-none focus:ring-2 focus:ring-[#4285F4] cursor-pointer shadow-sm appearance-none"
              >
                {teams.map((team) => (
                  <option key={team.id} value={team.id} className="text-slate-900 font-bold">
                    {team.team_name}
                  </option>
                ))}
              </select>
              <div className="absolute right-4 top-3.5 sm:top-4 text-[#4285F4] pointer-events-none text-xs sm:text-sm">
                ▼
              </div>
            </div>
          </div>

          {/* Interactive Team Quick Chips */}
          <div className="pt-1">
            <span className="block text-[10px] sm:text-[11px] font-mono uppercase font-bold text-slate-400 mb-1.5 sm:mb-2">
              QUICK TEAM SELECTION:
            </span>
            <div className="flex flex-wrap gap-1.5 sm:gap-2">
              {teams.map((t) => {
                const isSelected = t.id === selectedTeamId;
                return (
                  <button
                    type="button"
                    key={t.id}
                    onClick={() => handleTeamChange(t.id)}
                    className={`px-3 sm:px-3.5 py-1.5 rounded-xl font-bold text-xs transition-all duration-200 shadow-sm flex items-center gap-1.5 ${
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

        {/* Live Leaderboard Standing Card */}
        {rankStats && (
          <div className="max-w-2xl mx-auto w-full p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-white border-2 border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4 sm:gap-5">
            <div className="flex items-center gap-3 sm:gap-4 w-full sm:w-auto">
              <div className={`w-13 h-13 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center font-black text-xl sm:text-2xl shadow-sm flex-shrink-0 p-2.5 ${
                rankStats.rank === 1
                  ? 'bg-amber-100 text-amber-900 border-2 border-amber-300 ring-2 ring-amber-200/60'
                  : rankStats.rank === 2
                  ? 'bg-slate-100 text-slate-800 border-2 border-slate-300'
                  : rankStats.rank === 3
                  ? 'bg-amber-50 text-amber-900 border-2 border-amber-300'
                  : 'bg-blue-50 text-[#4285F4] border-2 border-blue-200'
              }`}>
                {rankStats.rank === 1 ? (
                  <Crown className="w-7 h-7 sm:w-8 sm:h-8 text-amber-500" />
                ) : rankStats.rank === 2 ? (
                  <Medal className="w-7 h-7 sm:w-8 sm:h-8 text-slate-400" />
                ) : rankStats.rank === 3 ? (
                  <Medal className="w-7 h-7 sm:w-8 sm:h-8 text-amber-700" />
                ) : (
                  `#${rankStats.rank}`
                )}
              </div>

              <div>
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <span className={`px-2 sm:px-2.5 py-0.5 rounded-full text-[10px] sm:text-xs font-mono font-extrabold uppercase tracking-wide inline-flex items-center gap-1.5 ${
                    rankStats.rank === 1
                      ? 'bg-amber-100 text-amber-900 border border-amber-300'
                      : rankStats.rank === 2
                      ? 'bg-slate-100 text-slate-800 border border-slate-300'
                      : rankStats.rank === 3
                      ? 'bg-amber-50 text-amber-900 border border-amber-300'
                      : 'bg-blue-50 text-[#4285F4] border border-blue-200'
                  }`}>
                    {rankStats.rank === 1 ? (
                      <>
                        <Crown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-600" /> 1ST PLACE LEADER
                      </>
                    ) : rankStats.rank === 2 ? (
                      <>
                        <Medal className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-500" /> 2ND PLACE
                      </>
                    ) : rankStats.rank === 3 ? (
                      <>
                        <Medal className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-700" /> 3RD PLACE
                      </>
                    ) : (
                      <>
                        <TrendingUp className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#4285F4]" /> RANK #{rankStats.rank} OF {rankStats.totalTeams}
                      </>
                    )}
                  </span>
                </div>
                <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-0.5">
                  {selectedTeamName}
                </h3>
                <p className="text-[11px] sm:text-xs text-slate-500 font-mono mt-0.5">
                  {rankStats.rank === 1
                    ? 'Currently leading the competition in 1st place!'
                    : rankStats.gapToLeader > 0
                    ? `${rankStats.gapToLeader} PTS behind 1st place leader`
                    : 'Tied for 1st place leader!'}
                </p>
              </div>
            </div>

            {/* Cumulative Score & Live Leaderboard Link */}
            <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-2 border-t sm:border-t-0 border-slate-100 pt-2.5 sm:pt-0">
              <div className="text-left sm:text-right">
                <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase text-slate-400 block">TOTAL SCORE</span>
                <span className="text-2xl sm:text-3xl font-black font-mono text-[#4285F4]">
                  {rankStats.totalScore} PTS
                </span>
              </div>
              <Link
                to="/leaderboard"
                className="btn-gdg-outline text-xs py-1.5 px-3 flex items-center gap-1.5 font-bold hover:bg-[#4285F4] hover:text-white transition-all shadow-sm"
              >
                <Trophy className="w-3.5 h-3.5 text-[#FBBC04]" /> Standings <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>
        )}

        {/* Dynamic Assignment & Status Card */}
        <div className="max-w-2xl mx-auto w-full">
          {renderCurrentRoundChallengeCard()}
        </div>

        {/* Team Score Stats & Round Breakdown */}
        {teamHistory && (
          <div className="max-w-2xl mx-auto w-full p-6 rounded-2xl glass-panel space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <span className="text-xs font-mono uppercase text-slate-400 font-bold">PERFORMANCE HISTORY</span>
                <h3 className="text-xl font-bold text-slate-900">{teamHistory.team?.team_name || selectedTeamName}</h3>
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
                      <span className="font-bold text-slate-800 flex items-center gap-1.5">
                        {item.gameName ? (
                          <>
                            <Target className="w-3.5 h-3.5 text-[#4285F4]" /> {item.gameName}
                          </>
                        ) : (
                          <span className="text-slate-400 italic">No game assigned (NIL)</span>
                        )}
                      </span>
                    </div>
                    <span className={`font-mono font-extrabold px-3 py-1 rounded-lg border text-xs flex items-center gap-1 ${
                      item.points > 0
                        ? 'text-[#34A853] bg-emerald-50 border-emerald-200'
                        : 'text-slate-500 bg-slate-50 border-slate-200'
                    }`}>
                      {item.points > 0 ? (
                        <>
                          <Lock className="w-3 h-3 text-[#34A853]" /> +{item.points} PTS (Locked)
                        </>
                      ) : (
                        '0 PTS'
                      )}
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
