import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { LeaderboardEntry } from '../../types';
import {
  Trophy,
  ChevronDown,
  ChevronUp,
  Sparkles,
  TrendingUp,
  TrendingDown,
  Crown,
  Flame,
  RotateCcw,
  FastForward,
  Volume2,
  VolumeX,
  Users2,
  Search,
  Zap,
  Medal,
  Award,
  Target,
  Rocket,
  Clock
} from 'lucide-react';
import { soundFx, isSoundEnabled, toggleSound } from '../../services/sound';

interface LeaderboardTableProps {
  entries: LeaderboardEntry[];
  previousEntries?: LeaderboardEntry[];
  highlightNewLeader?: boolean;
}

const GDG_BAR_GRADIENTS = [
  'linear-gradient(90deg, rgba(66,133,244,0.18) 0%, rgba(66,133,244,0.48) 100%)', // Blue
  'linear-gradient(90deg, rgba(234,67,53,0.18) 0%, rgba(234,67,53,0.48) 100%)',  // Red
  'linear-gradient(90deg, rgba(251,188,4,0.22) 0%, rgba(251,188,4,0.52) 100%)', // Yellow
  'linear-gradient(90deg, rgba(52,168,83,0.18) 0%, rgba(52,168,83,0.48) 100%)',  // Green
];

type AnimationStage = 'BEFORE' | 'DELTA_REVEAL' | 'COUNTING_UP' | 'LEAPFROG' | 'FINAL';

export const LeaderboardTable: React.FC<LeaderboardTableProps> = ({
  entries,
  previousEntries = [],
  highlightNewLeader = false
}) => {
  const [expandedTeamId, setExpandedTeamId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [soundOn, setSoundOn] = useState(isSoundEnabled());
  const [stage, setStage] = useState<AnimationStage>('FINAL');
  const [animatedScores, setAnimatedScores] = useState<{ [teamId: number]: number }>({});
  const [isReplaying, setIsReplaying] = useState(false);
  const timeoutsRef = useRef<NodeJS.Timeout[]>([]);

  // Compute maximum score across all teams
  const maxScore = Math.max(...entries.map(e => e.totalScore), 100);

  // Compute previous scores (before the latest round) for each team
  const teamScoreData = useMemo(() => {
    return entries.map(entry => {
      const rounds = entry.rounds || [];
      const latestRound = rounds.length > 0 ? rounds[rounds.length - 1] : null;
      const latestRoundPoints = latestRound ? latestRound.points : 0;
      const prevScore = Math.max(0, entry.totalScore - latestRoundPoints);
      return {
        ...entry,
        latestRoundNumber: latestRound ? latestRound.roundNumber : 1,
        latestRoundPoints,
        prevScore,
        finalScore: entry.totalScore
      };
    });
  }, [entries]);

  // Function to calculate standard competition ranks (handles ties: 1, 2, 2, 4)
  const assignCompetitionRanks = (list: typeof teamScoreData, getScore: (item: typeof teamScoreData[0]) => number) => {
    const sorted = [...list].sort((a, b) => getScore(b) - getScore(a));
    const scoreCounts = new Map<number, number>();
    sorted.forEach(item => {
      const s = getScore(item);
      scoreCounts.set(s, (scoreCounts.get(s) || 0) + 1);
    });

    let currentRank = 1;
    return sorted.map((item, idx) => {
      const score = getScore(item);
      if (idx > 0 && score < getScore(sorted[idx - 1])) {
        currentRank = idx + 1;
      }
      return {
        ...item,
        currentScore: score,
        rank: currentRank,
        isTied: (scoreCounts.get(score) || 0) > 1,
        tieCount: scoreCounts.get(score) || 1
      };
    });
  };

  // Calculate previous rank mapping (sorted by prevScore)
  const prevRanked = useMemo(() => assignCompetitionRanks(teamScoreData, t => t.prevScore), [teamScoreData]);
  const prevRankMap = useMemo(() => {
    const map = new Map<number, number>();
    prevRanked.forEach(item => {
      map.set(item.teamId, item.rank);
    });
    return map;
  }, [prevRanked]);

  // Calculate current list and ranks depending on animation stage
  // Keep list ordered by prevScore during BEFORE, DELTA_REVEAL, and COUNTING_UP so rows remain stable during countup
  const isPreReorder = stage === 'BEFORE' || stage === 'DELTA_REVEAL' || stage === 'COUNTING_UP';
  const currentDisplayList = useMemo(() => {
    const ranked = isPreReorder
      ? assignCompetitionRanks(teamScoreData, t => t.prevScore)
      : assignCompetitionRanks(teamScoreData, t => t.finalScore);

    if (!searchQuery.trim()) return ranked;
    return ranked.filter(t => t.teamName.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [teamScoreData, stage, isPreReorder, searchQuery]);

  const clearAllTimeouts = () => {
    timeoutsRef.current.forEach(t => clearTimeout(t));
    timeoutsRef.current = [];
  };

  const startAnimationSequence = () => {
    clearAllTimeouts();
    setIsReplaying(true);

    // Initial state: previous round scores and baseline order
    const initialScores: { [teamId: number]: number } = {};
    teamScoreData.forEach(t => {
      initialScores[t.teamId] = t.prevScore;
    });
    setAnimatedScores(initialScores);
    setStage('BEFORE');

    // Stage 1: Reveal Delta Badges (+XX PTS in Round X) after 900ms
    const t1 = setTimeout(() => {
      setStage('DELTA_REVEAL');
      soundFx.playTick();
    }, 900);

    // Stage 2: Numbers tick up and progress bars stretch across the cards after 2200ms
    const t2 = setTimeout(() => {
      setStage('COUNTING_UP');
      
      const duration = 2000;
      const startTime = performance.now();

      const animateCount = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const ease = 1 - Math.pow(1 - progress, 3);

        const currentMap: { [teamId: number]: number } = {};
        teamScoreData.forEach(t => {
          currentMap[t.teamId] = Math.round(t.prevScore + (t.finalScore - t.prevScore) * ease);
        });
        setAnimatedScores(currentMap);

        if (progress < 1) {
          if (Math.random() < 0.35) soundFx.playCountUpTick(progress);
          requestAnimationFrame(animateCount);
        } else {
          const finalMap: { [teamId: number]: number } = {};
          teamScoreData.forEach(t => {
            finalMap[t.teamId] = t.finalScore;
          });
          setAnimatedScores(finalMap);
        }
      };

      requestAnimationFrame(animateCount);
    }, 2200);

    // Stage 3: Smooth spring glide reorder & leapfrog after 4500ms
    const t3 = setTimeout(() => {
      setStage('LEAPFROG');
      soundFx.playLeapfrog();
    }, 4500);

    // Stage 4: Finale & Confetti blast after 6400ms
    const t4 = setTimeout(() => {
      setStage('FINAL');
      setIsReplaying(false);
      soundFx.playWin();

      try {
        confetti({
          particleCount: 90,
          spread: 80,
          origin: { y: 0.6 }
        });
      } catch (e) {}
    }, 6400);

    timeoutsRef.current = [t1, t2, t3, t4];
  };

  const handleSkipAnimation = () => {
    clearAllTimeouts();
    const finalMap: { [teamId: number]: number } = {};
    teamScoreData.forEach(t => {
      finalMap[t.teamId] = t.finalScore;
    });
    setAnimatedScores(finalMap);
    setStage('FINAL');
    setIsReplaying(false);
  };

  useEffect(() => {
    if (entries.length > 0) {
      const hasRoundScores = entries.some(e => (e.rounds || []).length > 0);
      if (hasRoundScores) {
        startAnimationSequence();
      } else {
        setStage('FINAL');
      }
    }
    return () => clearAllTimeouts();
  }, [entries.length]);

  const handleSoundToggle = () => {
    const next = toggleSound();
    setSoundOn(next);
  };

  const getRankBadge = (rank: number, isTied: boolean) => {
    if (rank === 1) {
      return (
        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-gradient-to-tr from-amber-400 via-yellow-300 to-amber-200 text-slate-900 font-black flex flex-col items-center justify-center shadow-[0_4px_16px_rgba(251,188,4,0.45)] border border-amber-300 relative group flex-shrink-0">
          <Crown className="w-5 h-5 sm:w-6 sm:h-6 text-amber-950 animate-bounce" />
          {isTied && <span className="text-[7px] sm:text-[8px] font-mono font-black text-amber-950 uppercase -mt-1">TIE #1</span>}
        </div>
      );
    }
    if (rank === 2) {
      return (
        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-gradient-to-tr from-slate-200 via-slate-100 to-slate-50 text-slate-800 font-black flex flex-col items-center justify-center shadow-sm border border-slate-300 flex-shrink-0">
          <Medal className="w-5 h-5 sm:w-6 sm:h-6 text-slate-600" />
          {isTied && <span className="text-[7px] sm:text-[8px] font-mono font-black text-slate-600 uppercase -mt-1">TIE #2</span>}
        </div>
      );
    }
    if (rank === 3) {
      return (
        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-gradient-to-tr from-amber-600 to-amber-500 text-white font-black flex flex-col items-center justify-center shadow-sm border border-amber-400 flex-shrink-0">
          <Medal className="w-5 h-5 sm:w-6 sm:h-6 text-amber-100" />
          {isTied && <span className="text-[7px] sm:text-[8px] font-mono font-black text-amber-100 uppercase -mt-1">TIE #3</span>}
        </div>
      );
    }
    return (
      <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-slate-100 border border-slate-200 text-slate-600 font-mono font-bold flex flex-col items-center justify-center shadow-sm flex-shrink-0">
        <span className="text-xs sm:text-sm font-black">#{rank}</span>
        {isTied && <span className="text-[7px] sm:text-[8px] font-mono font-bold text-slate-400 uppercase -mt-0.5">TIE</span>}
      </div>
    );
  };

  // Top 3 for Podium
  const topThreeTeams = useMemo(() => {
    const list = assignCompetitionRanks(teamScoreData, t => t.finalScore);
    return list.slice(0, 3);
  }, [teamScoreData]);

  return (
    <div className="w-full space-y-6 relative">

      {/* Ambient Animated Glowing Blobs */}
      <div className="absolute -top-12 -left-12 w-64 h-64 bg-[#4285F4]/10 rounded-full blur-3xl pointer-events-none animate-pulse" />
      <div className="absolute top-1/2 -right-12 w-64 h-64 bg-[#FBBC04]/10 rounded-full blur-3xl pointer-events-none animate-pulse" style={{ animationDelay: '1s' }} />

      {/* TOP 3 3D PODIUM SHOWCASE (Animated Podium Cards) */}
      {topThreeTeams.length >= 2 && (
        <div className="p-6 rounded-3xl bg-gradient-to-b from-white to-slate-50 border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between mb-4 border-b border-slate-200/80 pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#FBBC04] animate-spin-slow" />
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-600">
                CHAMPIONSHIP PODIUM · TOP PERFORMERS
              </span>
            </div>
            <span className="text-xs font-mono font-bold text-slate-400">
              Live Standing
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3 sm:gap-6 items-end pt-4 pb-2">
            {/* Rank 2 (Silver) */}
            {topThreeTeams[1] && (
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.1 }}
                className="flex flex-col items-center text-center order-1"
              >
                <div className="relative mb-2">
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-tr from-slate-200 to-slate-100 border border-slate-300 shadow-md flex items-center justify-center">
                    <Medal className="w-8 h-8 text-slate-600" />
                  </div>
                  <span className="absolute -bottom-2 bg-slate-700 text-white font-mono font-black text-[10px] px-2 py-0.5 rounded-full shadow-sm">
                    #2
                  </span>
                </div>
                <h4 className="font-black text-sm sm:text-base text-slate-900 tracking-tight truncate max-w-full px-1">
                  {topThreeTeams[1].teamName}
                </h4>
                <div className="font-mono font-extrabold text-[#4285F4] text-sm sm:text-lg">
                  {topThreeTeams[1].finalScore} PTS
                </div>
                <div className="w-full h-16 sm:h-20 bg-slate-200/70 border border-slate-300 rounded-t-2xl mt-2 flex items-center justify-center font-mono font-black text-slate-500 text-xs shadow-inner">
                  2ND PLACE
                </div>
              </motion.div>
            )}

            {/* Rank 1 (Gold) */}
            {topThreeTeams[0] && (
              <motion.div
                initial={{ y: 30, opacity: 0, scale: 0.9 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                transition={{ duration: 0.6 }}
                className="flex flex-col items-center text-center order-2 sm:-translate-y-2"
              >
                <div className="relative mb-2">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-gradient-to-tr from-amber-400 via-yellow-300 to-amber-500 p-0.5 shadow-[0_8px_24px_rgba(251,188,4,0.4)] flex items-center justify-center text-3xl">
                    <div className="w-full h-full bg-white rounded-[22px] flex items-center justify-center">
                      <Crown className="w-9 h-9 text-amber-500 animate-bounce" />
                    </div>
                  </div>
                  <span className="absolute -bottom-2 bg-amber-500 text-white font-mono font-black text-[10px] sm:text-xs px-2.5 py-0.5 rounded-full shadow-md flex items-center gap-1">
                    <Crown className="w-3 h-3 text-white" /> 1ST
                  </span>
                </div>
                <h4 className="font-black text-base sm:text-lg text-slate-900 tracking-tight truncate max-w-full px-1">
                  {topThreeTeams[0].teamName}
                </h4>
                <div className="font-mono font-black text-amber-600 text-base sm:text-2xl">
                  {topThreeTeams[0].finalScore} PTS
                </div>
                <div className="w-full h-24 sm:h-28 bg-gradient-to-b from-amber-100 to-amber-50 border-2 border-amber-300 rounded-t-2xl mt-2 flex flex-col items-center justify-center font-mono font-black text-amber-900 text-xs shadow-sm">
                  <span className="flex items-center gap-1.5"><Trophy className="w-4 h-4 text-amber-900" /> LEADER</span>
                  <span className="text-[10px] text-amber-700 font-sans font-bold">1st Place</span>
                </div>
              </motion.div>
            )}

            {/* Rank 3 (Bronze) */}
            {topThreeTeams[2] && (
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="flex flex-col items-center text-center order-3"
              >
                <div className="relative mb-2">
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-tr from-amber-600 to-amber-500 text-white shadow-md flex items-center justify-center">
                    <Medal className="w-8 h-8 text-amber-100" />
                  </div>
                  <span className="absolute -bottom-2 bg-amber-800 text-white font-mono font-black text-[10px] px-2 py-0.5 rounded-full shadow-sm">
                    #3
                  </span>
                </div>
                <h4 className="font-black text-sm sm:text-base text-slate-900 tracking-tight truncate max-w-full px-1">
                  {topThreeTeams[2].teamName}
                </h4>
                <div className="font-mono font-extrabold text-[#4285F4] text-sm sm:text-lg">
                  {topThreeTeams[2].finalScore} PTS
                </div>
                <div className="w-full h-12 sm:h-16 bg-amber-700/10 border border-amber-600/30 rounded-t-2xl mt-2 flex items-center justify-center font-mono font-black text-amber-900 text-xs shadow-inner">
                  3RD PLACE
                </div>
              </motion.div>
            )}
          </div>
        </div>
      )}

      {/* Animation Control Bar & Search */}
      <div className="p-4 rounded-3xl bg-white border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Status Indicator */}
        <div className="flex items-center gap-2.5">
          <span className="w-3 h-3 rounded-full bg-[#4285F4] animate-ping" />
          <span className="text-xs font-mono font-bold text-slate-700 flex items-center gap-1.5">
            {stage === 'BEFORE' && <><Clock className="w-3.5 h-3.5 text-slate-500" /> Step 1: Loading previous standings baseline...</>}
            {stage === 'DELTA_REVEAL' && <><Target className="w-3.5 h-3.5 text-[#EA4335]" /> Step 2: Revealing newly scored round points!</>}
            {stage === 'COUNTING_UP' && <><Zap className="w-3.5 h-3.5 text-[#FBBC04]" /> Step 3: Counting up scores & stretching progress bars...</>}
            {stage === 'LEAPFROG' && <><Rocket className="w-3.5 h-3.5 text-[#4285F4]" /> Step 4: Teams gliding and leapfrogging into new ranks!</>}
            {stage === 'FINAL' && <><Trophy className="w-3.5 h-3.5 text-[#FBBC04]" /> Standings finalized! Real-time standings published.</>}
          </span>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Search Box */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search team..."
              className="pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-sans text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-[#4285F4]"
            />
          </div>

          <button
            onClick={startAnimationSequence}
            disabled={isReplaying}
            className="btn-gdg-blue text-xs py-2 px-3.5 flex items-center gap-1.5 shadow-sm disabled:opacity-50"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${isReplaying ? 'animate-spin' : ''}`} />
            <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
            {isReplaying ? 'Animating...' : 'Replay Race'}
          </button>

          {isReplaying && (
            <button
            onClick={handleSkipAnimation}
              className="btn-gdg-outline text-xs py-2 px-3 flex items-center gap-1 font-bold"
            >
              <FastForward className="w-3.5 h-3.5" /> Skip
            </button>
          )}

          <button
            onClick={handleSoundToggle}
            className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50 text-xs transition-colors"
            title={soundOn ? 'Mute sound' : 'Enable sound'}
          >
            {soundOn ? <Volume2 className="w-4 h-4 text-[#34A853]" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
          </button>
        </div>
      </div>

      {/* Leaderboard Moving List with Spring Layout Physics & Dynamic Rank Shifts */}
      <div className="space-y-3 relative">
        {currentDisplayList.length === 0 ? (
          <div className="p-8 rounded-3xl bg-white border border-slate-200 text-center space-y-2">
            <Trophy className="w-8 h-8 text-slate-400 mx-auto" />
            <h4 className="font-bold text-slate-700">No teams found</h4>
            <p className="text-xs text-slate-400">Try adjusting your search criteria.</p>
          </div>
        ) : (
          currentDisplayList.map((entry, index) => {
            const rank = entry.rank;
            const isTied = entry.isTied;
            const isExpanded = expandedTeamId === entry.teamId;

            const displayScore = stage === 'FINAL'
              ? entry.finalScore
              : (animatedScores[entry.teamId] ?? entry.prevScore);

            const barPercentage = Math.min(Math.max((displayScore / maxScore) * 100, 6), 100);
            const gradientBg = GDG_BAR_GRADIENTS[index % GDG_BAR_GRADIENTS.length];

            // Movement relative to previous rank
            const prevRank = prevRankMap.get(entry.teamId) || rank;
            const rankShift = prevRank - rank;
            const isClimbing = rankShift > 0 && (stage === 'LEAPFROG' || stage === 'FINAL');
            const isFalling = rankShift < 0 && (stage === 'LEAPFROG' || stage === 'FINAL');

            return (
              <motion.div
                key={entry.teamId}
                layout="position"
                initial={false}
                animate={{
                  scale: isClimbing ? 1.02 : isFalling ? 0.985 : 1,
                  boxShadow: isClimbing
                    ? '0 14px 30px -4px rgba(52, 168, 83, 0.22), 0 6px 12px -2px rgba(52, 168, 83, 0.12)'
                    : rank === 1 && (stage === 'FINAL' || stage === 'LEAPFROG')
                    ? '0 14px 32px -4px rgba(251, 188, 4, 0.35)'
                    : '0 2px 8px 0 rgba(0, 0, 0, 0.04)'
                }}
                transition={{
                  layout: {
                    type: 'spring',
                    stiffness: 85,
                    damping: 14,
                    mass: 0.9
                  },
                  scale: {
                    type: 'spring',
                    stiffness: 120,
                    damping: 15
                  },
                  boxShadow: { duration: 0.4 }
                }}
                style={{
                  zIndex: isClimbing ? 30 : isFalling ? 10 : 20,
                  position: 'relative'
                }}
                className={`relative rounded-3xl bg-white border-2 overflow-hidden transition-colors duration-300 ${
                  rank === 1 && (stage === 'FINAL' || stage === 'LEAPFROG')
                    ? 'border-amber-400 ring-4 ring-amber-200/80'
                    : isClimbing
                    ? 'border-emerald-400 ring-2 ring-emerald-200/90'
                    : isFalling
                    ? 'border-rose-300/80 ring-1 ring-rose-100'
                    : rank === 2
                    ? 'border-slate-300'
                    : rank === 3
                    ? 'border-amber-600/30'
                    : 'border-slate-200'
                }`}
              >
                {/* Mentimeter Animated Progress Bar Fill */}
                <motion.div
                  className="absolute inset-y-0 left-0 pointer-events-none rounded-3xl"
                  style={{ background: gradientBg }}
                  animate={{ width: `${barPercentage}%` }}
                  transition={{ type: 'spring', stiffness: 90, damping: 15 }}
                />

                {/* Main Card Content */}
                <div
                  onClick={() => setExpandedTeamId(isExpanded ? null : entry.teamId)}
                  className="relative z-10 p-3 sm:p-5 flex items-center justify-between cursor-pointer select-none gap-2 sm:gap-4"
                >
                  <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
                    {getRankBadge(rank, isTied)}

                    <div className="min-w-0 space-y-0.5 sm:space-y-1">
                      <div className="flex items-center gap-1.5 sm:gap-2.5 flex-wrap">
                        <span className="font-black text-base sm:text-xl text-slate-900 tracking-tight truncate">
                          {entry.teamName}
                        </span>

                        {/* Shared Tie Badge */}
                        {isTied && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-[#4285F4] border border-blue-200 text-[10px] sm:text-xs font-mono font-bold">
                            <Users2 className="w-3 h-3" /> Tied #{rank}
                          </span>
                        )}

                        {/* Prominent Movement Badges with Spring Transitions */}
                        {(stage === 'LEAPFROG' || stage === 'FINAL') && (
                          <>
                            {rankShift > 0 && (
                              <motion.span
                                initial={{ scale: 0.6, y: 8, opacity: 0 }}
                                animate={{ scale: 1, y: 0, opacity: 1 }}
                                transition={{ type: 'spring', stiffness: 220, damping: 14 }}
                                className="inline-flex items-center gap-1 px-2 sm:px-3 py-0.5 sm:py-1 rounded-full bg-gradient-to-r from-emerald-500 to-green-600 text-white font-mono font-black text-[10px] sm:text-xs shadow-md shadow-emerald-500/25 animate-pulse"
                              >
                                <TrendingUp className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[3]" />
                                <span>+{rankShift} {rankShift === 1 ? 'RANK' : 'RANKS'}</span>
                              </motion.span>
                            )}
                            {rankShift < 0 && (
                              <motion.span
                                initial={{ scale: 0.7, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                transition={{ type: 'spring', stiffness: 220, damping: 14 }}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[10px] sm:text-xs font-mono font-bold"
                              >
                                <TrendingDown className="w-3 h-3 text-[#EA4335]" /> -{Math.abs(rankShift)}
                              </motion.span>
                            )}
                          </>
                        )}
                      </div>

                      {/* Latest Round Points Delta Glow Pill */}
                      <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                        {entry.latestRoundPoints > 0 && (stage === 'DELTA_REVEAL' || stage === 'COUNTING_UP' || stage === 'LEAPFROG' || stage === 'FINAL') && (
                          <motion.span
                            initial={{ scale: 0.5, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md sm:rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-300 text-[10px] sm:text-xs font-mono font-extrabold shadow-sm"
                          >
                            <Flame className="w-3 h-3 text-[#EA4335] animate-bounce" />
                            +{entry.latestRoundPoints} PTS
                          </motion.span>
                        )}
                        <span className="text-[10px] sm:text-xs text-slate-400 font-mono">
                          {entry.roundsPlayed || 0} rounds
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Score Number Display */}
                  <div className="flex items-center gap-2 sm:gap-5 flex-shrink-0">
                    <div className="text-right">
                      <motion.div
                        key={displayScore}
                        className={`text-2xl sm:text-4xl font-black font-mono tracking-tight ${
                          rank === 1 ? 'text-amber-600' : 'text-[#4285F4]'
                        }`}
                      >
                        {displayScore}
                      </motion.div>
                      <span className="text-[8px] sm:text-[10px] uppercase font-mono tracking-widest text-slate-400 font-bold block">
                        TOTAL PTS
                      </span>
                    </div>

                    <button
                      type="button"
                      className="p-1.5 sm:p-2 rounded-xl bg-slate-100/80 hover:bg-slate-200 text-slate-500 hover:text-slate-900 transition-all"
                      title="Toggle Round History"
                    >
                      {isExpanded ? <ChevronUp className="w-4 h-4 sm:w-5 sm:h-5" /> : <ChevronDown className="w-4 h-4 sm:w-5 sm:h-5" />}
                    </button>
                  </div>
                </div>

                {/* Expandable Per-Round Breakdown */}
                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="relative z-10 border-t border-slate-200/80 bg-slate-50/90 p-5 space-y-3"
                    >
                      <div className="text-xs font-mono font-bold uppercase tracking-wider text-slate-500">
                        ROUND BY ROUND PERFORMANCE:
                      </div>

                      {entry.rounds && entry.rounds.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                          {entry.rounds.map((r, rIdx) => (
                            <div
                              key={rIdx}
                              className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center justify-between"
                            >
                              <div>
                                <span className="text-[10px] font-mono font-bold uppercase text-slate-400 block">
                                  ROUND {r.roundNumber}
                                </span>
                                <span className="text-sm font-extrabold text-slate-800 flex items-center gap-1.5">
                                  <Target className="w-4 h-4 text-[#4285F4]" /> {r.gameName || 'Challenge'}
                                </span>
                              </div>
                              <span className="text-sm font-black text-[#34A853] font-mono px-3 py-1 rounded-xl bg-emerald-50 border border-emerald-200">
                                +{r.points} PTS
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-sm text-slate-400 italic text-center py-2">
                          No round scores recorded yet.
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>

              </motion.div>
            );
          })
        )}
      </div>

    </div>
  );
};
