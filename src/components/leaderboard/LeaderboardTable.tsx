import React, { useState, useEffect, useRef } from 'react';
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
  Minus,
  Crown,
  Flame,
  RotateCcw,
  FastForward,
  Volume2,
  VolumeX,
  Users2
} from 'lucide-react';
import { soundFx, isSoundEnabled, toggleSound } from '../../services/sound';

interface LeaderboardTableProps {
  entries: LeaderboardEntry[];
  previousEntries?: LeaderboardEntry[];
  highlightNewLeader?: boolean;
}

const GDG_BAR_GRADIENTS = [
  'linear-gradient(90deg, rgba(66,133,244,0.22) 0%, rgba(66,133,244,0.5) 100%)', // Blue
  'linear-gradient(90deg, rgba(234,67,53,0.22) 0%, rgba(234,67,53,0.5) 100%)',  // Red
  'linear-gradient(90deg, rgba(251,188,4,0.25) 0%, rgba(251,188,4,0.55) 100%)', // Yellow
  'linear-gradient(90deg, rgba(52,168,83,0.22) 0%, rgba(52,168,83,0.5) 100%)',  // Green
];

type AnimationStage = 'BEFORE' | 'DELTA_REVEAL' | 'COUNTING_UP' | 'LEAPFROG' | 'FINAL';

export const LeaderboardTable: React.FC<LeaderboardTableProps> = ({
  entries,
  previousEntries = [],
  highlightNewLeader = false
}) => {
  const [expandedTeamId, setExpandedTeamId] = useState<number | null>(null);
  const [soundOn, setSoundOn] = useState(isSoundEnabled());
  const [stage, setStage] = useState<AnimationStage>('FINAL');
  const [animatedScores, setAnimatedScores] = useState<{ [teamId: number]: number }>({});
  const [isReplaying, setIsReplaying] = useState(false);
  const timeoutsRef = useRef<NodeJS.Timeout[]>([]);

  // Compute maximum score across all teams
  const maxScore = Math.max(...entries.map(e => e.totalScore), 100);

  // Compute previous scores (before the latest round) for each team
  const teamScoreData = entries.map(entry => {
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
  const prevRanked = assignCompetitionRanks(teamScoreData, t => t.prevScore);
  const prevRankMap = new Map<number, number>();
  prevRanked.forEach(item => {
    prevRankMap.set(item.teamId, item.rank);
  });

  // Calculate current list and ranks depending on animation stage
  const isPreReorder = stage === 'BEFORE' || stage === 'DELTA_REVEAL' || stage === 'COUNTING_UP';
  const currentDisplayList = isPreReorder
    ? assignCompetitionRanks(teamScoreData, t => (animatedScores[t.teamId] ?? t.prevScore))
    : assignCompetitionRanks(teamScoreData, t => (stage === 'FINAL' ? t.finalScore : (animatedScores[t.teamId] ?? t.prevScore)));

  const clearAllTimeouts = () => {
    timeoutsRef.current.forEach(t => clearTimeout(t));
    timeoutsRef.current = [];
  };

  const startAnimationSequence = () => {
    clearAllTimeouts();
    setIsReplaying(true);

    // Initial state: previous round scores and order
    const initialScores: { [teamId: number]: number } = {};
    teamScoreData.forEach(t => {
      initialScores[t.teamId] = t.prevScore;
    });
    setAnimatedScores(initialScores);
    setStage('BEFORE');

    // Stage 1: Reveal Delta Badges (+XX PTS in Round X) after 1000ms
    const t1 = setTimeout(() => {
      setStage('DELTA_REVEAL');
      soundFx.playTick();
    }, 1000);

    // Stage 2: Numbers tick up and progress bars stretch across the cards after 2400ms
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
          if (Math.random() < 0.3) soundFx.playCountUpTick(progress);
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
    }, 2400);

    // Stage 3: Leapfrog / Physical position slide animation after 4700ms
    const t3 = setTimeout(() => {
      setStage('LEAPFROG');
      soundFx.playLeapfrog();
    }, 4700);

    // Stage 4: Finale & Confetti blast after 6500ms
    const t4 = setTimeout(() => {
      setStage('FINAL');
      setIsReplaying(false);
      soundFx.playWin();

      try {
        confetti({
          particleCount: 80,
          spread: 85,
          origin: { y: 0.6 }
        });
      } catch (e) {}
    }, 6500);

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
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-400 via-yellow-300 to-amber-200 text-slate-900 font-black flex flex-col items-center justify-center shadow-[0_4px_16px_rgba(251,188,4,0.5)] border border-amber-300">
          <Crown className="w-6 h-6 text-amber-950 animate-bounce" />
          {isTied && <span className="text-[8px] font-mono font-black text-amber-950 uppercase -mt-1">TIE #1</span>}
        </div>
      );
    }
    if (rank === 2) {
      return (
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-slate-200 to-slate-100 text-slate-800 font-black flex flex-col items-center justify-center shadow-sm border border-slate-300">
          <span className="text-lg">🥈</span>
          {isTied && <span className="text-[8px] font-mono font-black text-slate-600 uppercase -mt-1">TIE #2</span>}
        </div>
      );
    }
    if (rank === 3) {
      return (
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-600 to-amber-500 text-white font-black flex flex-col items-center justify-center shadow-sm border border-amber-400">
          <span className="text-lg">🥉</span>
          {isTied && <span className="text-[8px] font-mono font-black text-amber-100 uppercase -mt-1">TIE #3</span>}
        </div>
      );
    }
    return (
      <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 text-slate-600 font-mono font-bold flex flex-col items-center justify-center shadow-sm">
        <span className="text-sm font-black">#{rank}</span>
        {isTied && <span className="text-[8px] font-mono font-bold text-slate-400 uppercase -mt-0.5">TIE</span>}
      </div>
    );
  };

  return (
    <div className="w-full space-y-4">

      {/* Animation Control Bar */}
      <div className="p-4 rounded-3xl bg-white border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Status Indicator */}
        <div className="flex items-center gap-2.5">
          <span className="w-3 h-3 rounded-full bg-[#4285F4] animate-ping" />
          <span className="text-xs font-mono font-bold text-slate-700">
            {stage === 'BEFORE' && '⏳ Step 1: Loading previous standings baseline...'}
            {stage === 'DELTA_REVEAL' && '🎯 Step 2: Revealing newly scored round points!'}
            {stage === 'COUNTING_UP' && '⚡ Step 3: Counting up scores & stretching progress bars...'}
            {stage === 'LEAPFROG' && '🚀 Step 4: Watch teams physically swap positions & leapfrog!'}
            {stage === 'FINAL' && '🏆 Standings finalized! Round results published.'}
          </span>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={startAnimationSequence}
            disabled={isReplaying}
            className="btn-gdg-blue text-xs py-2 px-3.5 flex items-center gap-1.5 shadow-sm disabled:opacity-50"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${isReplaying ? 'animate-spin' : ''}`} />
            {isReplaying ? 'Animating...' : '✨ Replay Movement'}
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
            className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50 text-xs"
            title={soundOn ? 'Mute sound' : 'Enable sound'}
          >
            {soundOn ? <Volume2 className="w-4 h-4 text-[#34A853]" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
          </button>
        </div>
      </div>

      {/* Leaderboard Moving List with Tied-Rank Display & Spring Layout Animations */}
      <div className="space-y-3 relative">
        {currentDisplayList.map((entry, index) => {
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
              transition={{
                layout: {
                  type: 'spring',
                  stiffness: 120,
                  damping: 16,
                  mass: 1.1
                }
              }}
              style={{
                zIndex: isClimbing ? 30 : isFalling ? 10 : 20
              }}
              className={`relative rounded-3xl bg-white border-2 transition-all duration-500 shadow-sm hover:shadow-md overflow-hidden ${
                rank === 1 && (stage === 'FINAL' || stage === 'LEAPFROG')
                  ? 'border-amber-400 ring-4 ring-amber-200/70 shadow-[0_12px_32px_rgba(251,188,4,0.3)]'
                  : isClimbing
                  ? 'border-emerald-400 ring-2 ring-emerald-200 shadow-lg scale-[1.01]'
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
                className="relative z-10 p-5 flex items-center justify-between cursor-pointer select-none gap-4"
              >
                <div className="flex items-center gap-4 min-w-0">
                  {getRankBadge(rank, isTied)}

                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-black text-xl text-slate-900 tracking-tight truncate">
                        {entry.teamName}
                      </span>

                      {/* Shared Tie Badge */}
                      {isTied && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 text-[#4285F4] border border-blue-200 text-xs font-mono font-bold">
                          <Users2 className="w-3 h-3" /> Tied Rank #{rank} ({entry.tieCount} Teams)
                        </span>
                      )}

                      {/* Prominent Leapfrog Movement Badges */}
                      {(stage === 'LEAPFROG' || stage === 'FINAL') && (
                        <>
                          {rankShift > 0 && (
                            <motion.span
                              initial={{ scale: 0.6, y: 10 }}
                              animate={{ scale: 1, y: 0 }}
                              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border-2 border-emerald-300 text-xs font-mono font-black shadow-md animate-pulse"
                            >
                              <TrendingUp className="w-4 h-4 text-[#34A853]" /> ▲ MOVED UP +{rankShift} {rankShift === 1 ? 'RANK' : 'RANKS'}!
                            </motion.span>
                          )}
                          {rankShift < 0 && (
                            <motion.span
                              initial={{ scale: 0.8 }}
                              animate={{ scale: 1 }}
                              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-mono font-bold"
                            >
                              <TrendingDown className="w-3.5 h-3.5 text-[#EA4335]" /> ▼ {Math.abs(rankShift)}
                            </motion.span>
                          )}
                        </>
                      )}
                    </div>

                    {/* Latest Round Points Delta Glow Pill */}
                    <div className="flex items-center gap-2 mt-1">
                      {entry.latestRoundPoints > 0 && (stage === 'DELTA_REVEAL' || stage === 'COUNTING_UP' || stage === 'LEAPFROG' || stage === 'FINAL') && (
                        <motion.span
                          initial={{ scale: 0.5, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-300 text-xs font-mono font-extrabold shadow-sm"
                        >
                          <Flame className="w-3.5 h-3.5 text-[#EA4335] animate-bounce" />
                          +{entry.latestRoundPoints} PTS (Round {entry.latestRoundNumber})
                        </motion.span>
                      )}
                      <span className="text-xs text-slate-400 font-mono">
                        {entry.roundsPlayed || 0} rounds completed
                      </span>
                    </div>
                  </div>
                </div>

                {/* Score Number Display */}
                <div className="flex items-center gap-5">
                  <div className="text-right">
                    <motion.div
                      key={displayScore}
                      className={`text-3xl sm:text-4xl font-black font-mono tracking-tight ${
                        rank === 1 ? 'text-amber-600' : 'text-[#4285F4]'
                      }`}
                    >
                      {displayScore}
                    </motion.div>
                    <span className="text-[10px] uppercase font-mono tracking-widest text-slate-400 font-bold block">
                      TOTAL PTS
                    </span>
                  </div>

                  <button
                    className="p-2 rounded-xl bg-slate-100/80 hover:bg-slate-200 text-slate-500 hover:text-slate-900 transition-all"
                    title="Toggle Round History"
                  >
                    {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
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
                              <span className="text-sm font-extrabold text-slate-800">
                                🎯 {r.gameName || 'Challenge'}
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
        })}
      </div>

    </div>
  );
};
