import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LeaderboardEntry } from '../../types';
import { Trophy, ChevronDown, ChevronUp, Sparkles, TrendingUp, TrendingDown, Minus, Crown, Award, Flame } from 'lucide-react';

interface LeaderboardTableProps {
  entries: LeaderboardEntry[];
  previousEntries?: LeaderboardEntry[];
  highlightNewLeader?: boolean;
}

// GDG Palette for team progress bar fills
const GDG_BAR_GRADIENTS = [
  'linear-gradient(90deg, rgba(66,133,244,0.15) 0%, rgba(66,133,244,0.3) 100%)', // Blue
  'linear-gradient(90deg, rgba(234,67,53,0.15) 0%, rgba(234,67,53,0.3) 100%)',  // Red
  'linear-gradient(90deg, rgba(251,188,4,0.18) 0%, rgba(251,188,4,0.35) 100%)', // Yellow
  'linear-gradient(90deg, rgba(52,168,83,0.15) 0%, rgba(52,168,83,0.3) 100%)',  // Green
];

export const LeaderboardTable: React.FC<LeaderboardTableProps> = ({
  entries,
  previousEntries = [],
  highlightNewLeader = false
}) => {
  const [expandedTeamId, setExpandedTeamId] = useState<number | null>(null);

  // Compute maximum score across all teams for proportional bar scaling
  const maxScore = Math.max(...entries.map(e => e.totalScore), 100);

  // Compute previous rank map
  const prevRankMap = new Map<number, number>();
  previousEntries.forEach((entry, idx) => {
    prevRankMap.set(entry.teamId, idx + 1);
  });

  const getRankBadge = (rank: number) => {
    if (rank === 1) {
      return (
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-400 to-yellow-300 text-slate-900 font-black flex items-center justify-center shadow-[0_4px_12px_rgba(251,188,4,0.4)] border border-amber-300">
          <Crown className="w-5 h-5 text-amber-950" />
        </div>
      );
    }
    if (rank === 2) {
      return (
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-slate-200 to-slate-100 text-slate-800 font-black flex items-center justify-center shadow-sm border border-slate-300 text-lg">
          🥈
        </div>
      );
    }
    if (rank === 3) {
      return (
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-600 to-amber-500 text-white font-black flex items-center justify-center shadow-sm border border-amber-400 text-lg">
          🥉
        </div>
      );
    }
    return (
      <div className="w-10 h-10 rounded-2xl bg-slate-100 border border-slate-200 text-slate-600 font-mono font-bold flex items-center justify-center text-sm shadow-sm">
        #{rank}
      </div>
    );
  };

  const getMovementIndicator = (teamId: number, currentRank: number) => {
    if (!prevRankMap.has(teamId)) return null;
    const prevRank = prevRankMap.get(teamId)!;
    const delta = prevRank - currentRank;

    if (delta > 0) {
      return (
        <motion.span
          initial={{ scale: 0.8, y: 5 }}
          animate={{ scale: 1, y: 0 }}
          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-mono font-black shadow-sm"
        >
          <TrendingUp className="w-3.5 h-3.5 text-[#34A853]" /> ↑ +{delta}
        </motion.span>
      );
    } else if (delta < 0) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-mono font-bold">
          <TrendingDown className="w-3.5 h-3.5 text-[#EA4335]" /> ↓ {Math.abs(delta)}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 text-slate-400 text-xs font-mono">
        <Minus className="w-3 h-3" />
      </span>
    );
  };

  const toggleExpand = (teamId: number) => {
    setExpandedTeamId(expandedTeamId === teamId ? null : teamId);
  };

  return (
    <div className="w-full space-y-4">
      
      {/* New Leader Celebration Banner */}
      {highlightNewLeader && entries.length > 0 && (
        <motion.div
          initial={{ scale: 0.85, opacity: 0, y: -20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="p-5 rounded-3xl bg-gradient-to-r from-amber-500/10 via-yellow-500/20 to-amber-500/10 border-2 border-amber-300 shadow-card-soft text-center relative overflow-hidden"
        >
          <div className="flex items-center justify-center gap-2 text-amber-800 font-extrabold text-sm tracking-widest uppercase">
            <Sparkles className="w-4 h-4 text-[#FBBC04] animate-spin-slow" />
            🏆 NEW LEADER ON THE BOARD! 🏆
            <Sparkles className="w-4 h-4 text-[#FBBC04] animate-spin-slow" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">
            {entries[0].teamName} — <span className="text-[#4285F4] font-mono">{entries[0].totalScore} PTS</span>
          </div>
        </motion.div>
      )}

      {/* Mentimeter-Style Animated Leaderboard List */}
      <div className="space-y-3">
        <AnimatePresence>
          {entries.map((entry, index) => {
            const rank = index + 1;
            const isExpanded = expandedTeamId === entry.teamId;
            const barPercentage = Math.min(Math.max((entry.totalScore / maxScore) * 100, 6), 100);
            const gradientBg = GDG_BAR_GRADIENTS[index % GDG_BAR_GRADIENTS.length];

            return (
              <motion.div
                key={entry.teamId}
                layout
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{
                  layout: { type: 'spring', stiffness: 260, damping: 24 },
                  opacity: { duration: 0.3 }
                }}
                className={`relative rounded-3xl bg-white border-2 transition-all duration-300 shadow-sm hover:shadow-md overflow-hidden ${
                  rank === 1
                    ? 'border-amber-300 ring-2 ring-amber-200/50'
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
                  initial={{ width: 0 }}
                  animate={{ width: `${barPercentage}%` }}
                  transition={{ type: 'spring', stiffness: 120, damping: 18, delay: index * 0.05 }}
                />

                {/* Main Row Content */}
                <div
                  onClick={() => toggleExpand(entry.teamId)}
                  className="relative z-10 p-5 flex items-center justify-between cursor-pointer select-none gap-4"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    {getRankBadge(rank)}

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-black text-xl text-slate-900 tracking-tight truncate">
                          {entry.teamName}
                        </span>
                        {getMovementIndicator(entry.teamId, rank)}
                      </div>
                      <span className="text-xs text-slate-500 font-mono font-bold block mt-0.5">
                        {entry.roundsPlayed || 0} rounds completed
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-5">
                    {/* Animated Score Display */}
                    <div className="text-right">
                      <motion.div
                        key={entry.totalScore}
                        initial={{ scale: 1.25, color: '#34A853' }}
                        animate={{ scale: 1, color: rank === 1 ? '#d97706' : '#4285F4' }}
                        transition={{ duration: 0.5 }}
                        className="text-3xl font-black font-mono tracking-tight"
                      >
                        {entry.totalScore}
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
                        ROUND BY ROUND SCORE PERFORMANCE:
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
                                  🎯 {r.gameName}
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
        </AnimatePresence>
      </div>

    </div>
  );
};
