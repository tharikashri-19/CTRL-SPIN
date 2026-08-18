import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LeaderboardEntry } from '../../types';
import { Trophy, ChevronDown, ChevronUp, Sparkles, TrendingUp, TrendingDown, Minus, Crown, Award } from 'lucide-react';
import { soundFx } from '../../services/sound';

interface LeaderboardTableProps {
  entries: LeaderboardEntry[];
  previousEntries?: LeaderboardEntry[];
  highlightNewLeader?: boolean;
}

export const LeaderboardTable: React.FC<LeaderboardTableProps> = ({
  entries,
  previousEntries = [],
  highlightNewLeader = false
}) => {
  const [expandedTeamId, setExpandedTeamId] = useState<number | null>(null);

  // Compute previous rank map
  const prevRankMap = new Map<number, number>();
  previousEntries.forEach((entry, idx) => {
    prevRankMap.set(entry.teamId, idx + 1);
  });

  const getRankBadge = (rank: number) => {
    if (rank === 1) {
      return (
        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-400 to-yellow-200 text-slate-950 font-black flex items-center justify-center shadow-[0_0_15px_rgba(255,215,0,0.6)]">
          <Crown className="w-5 h-5" />
        </div>
      );
    }
    if (rank === 2) {
      return (
        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-slate-300 to-slate-100 text-slate-950 font-black flex items-center justify-center shadow-[0_0_10px_rgba(255,255,255,0.4)]">
          🥈
        </div>
      );
    }
    if (rank === 3) {
      return (
        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-700 to-amber-500 text-white font-black flex items-center justify-center shadow-[0_0_10px_rgba(217,119,6,0.4)]">
          🥉
        </div>
      );
    }
    return (
      <div className="w-9 h-9 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 font-bold flex items-center justify-center text-sm">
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
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-bold animate-pulse">
          <TrendingUp className="w-3 h-3" /> ↑ {delta}
        </span>
      );
    } else if (delta < 0) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-bold">
          <TrendingDown className="w-3 h-3" /> ↓ {Math.abs(delta)}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-slate-800 text-slate-500 text-xs">
        <Minus className="w-3 h-3" />
      </span>
    );
  };

  const toggleExpand = (teamId: number) => {
    setExpandedTeamId(expandedTeamId === teamId ? null : teamId);
  };

  return (
    <div className="w-full space-y-3">
      {/* New Leader Celebration Banner */}
      {highlightNewLeader && entries.length > 0 && (
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/20 via-yellow-500/30 to-amber-500/20 border border-amber-400/50 shadow-[0_0_30px_rgba(255,215,0,0.3)] text-center relative overflow-hidden"
        >
          <div className="flex items-center justify-center gap-2 text-amber-300 font-extrabold text-lg tracking-wider text-glow-gold">
            <Sparkles className="w-5 h-5 animate-spin-slow" />
            🏆 NEW LEADER IN THE HOUSE! 🏆
            <Sparkles className="w-5 h-5 animate-spin-slow" />
          </div>
          <div className="text-2xl font-black text-white mt-1">
            {entries[0].teamName} — {entries[0].totalScore} PTS
          </div>
        </motion.div>
      )}

      {/* Leaderboard Table List */}
      <div className="space-y-2.5">
        <AnimatePresence>
          {entries.map((entry, index) => {
            const rank = index + 1;
            const isExpanded = expandedTeamId === entry.teamId;

            return (
              <motion.div
                key={entry.teamId}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ type: 'spring', stiffness: 350, damping: 25 }}
                className={`rounded-2xl border transition-all duration-300 overflow-hidden ${
                  rank === 1
                    ? 'bg-gradient-to-r from-slate-900 via-amber-950/20 to-slate-900 border-amber-400/40 shadow-[0_0_20px_rgba(255,215,0,0.15)]'
                    : 'glass-panel hover:border-cyan-500/40'
                }`}
              >
                {/* Main Row */}
                <div
                  onClick={() => toggleExpand(entry.teamId)}
                  className="p-4 flex items-center justify-between cursor-pointer select-none gap-4"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    {getRankBadge(rank)}
                    
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-lg text-white truncate">
                          {entry.teamName}
                        </span>
                        {getMovementIndicator(entry.teamId, rank)}
                      </div>
                      <span className="text-xs text-slate-400 font-mono">
                        {entry.roundsPlayed || 0} rounds played
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-6">
                    {/* Animated Score Display */}
                    <div className="text-right">
                      <div className={`text-2xl font-black font-mono tracking-tight ${
                        rank === 1 ? 'text-amber-300 text-glow-gold' : 'text-cyan-400 text-glow-cyan'
                      }`}>
                        {entry.totalScore}
                      </div>
                      <span className="text-[10px] uppercase font-mono tracking-widest text-slate-500 block">
                        TOTAL POINTS
                      </span>
                    </div>

                    <button className="p-1.5 rounded-lg bg-slate-800/80 text-slate-400 hover:text-white">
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
                      className="border-t border-slate-800/80 bg-slate-950/60 p-4"
                    >
                      <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 font-mono">
                        Round History & Game Performance
                      </div>

                      {entry.rounds && entry.rounds.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                          {entry.rounds.map((r, rIdx) => (
                            <div
                              key={rIdx}
                              className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between"
                            >
                              <div>
                                <span className="text-[10px] font-mono uppercase text-slate-500 block">
                                  Round {r.roundNumber}
                                </span>
                                <span className="text-sm font-semibold text-white">
                                  {r.gameName}
                                </span>
                              </div>
                              <span className="text-sm font-extrabold text-cyan-400 font-mono px-2 py-1 rounded bg-cyan-500/10 border border-cyan-500/20">
                                +{r.points}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-sm text-slate-500 italic">No completed round scores recorded yet.</div>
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
