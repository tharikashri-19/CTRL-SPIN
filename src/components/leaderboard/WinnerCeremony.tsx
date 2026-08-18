import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { LeaderboardEntry } from '../../types';
import { Trophy, Crown, Sparkles, Award, Star } from 'lucide-react';
import confetti from 'canvas-confetti';
import { soundFx } from '../../services/sound';

interface WinnerCeremonyProps {
  leaderboard: LeaderboardEntry[];
}

export const WinnerCeremony: React.FC<WinnerCeremonyProps> = ({ leaderboard }) => {
  const winner = leaderboard[0];
  const runnerUp = leaderboard[1];
  const thirdPlace = leaderboard[2];

  useEffect(() => {
    soundFx.playFanfare();

    // Launch celebratory confetti burst sequence
    const duration = 4000;
    const end = Date.now() + duration;

    const frame = () => {
      confetti({
        particleCount: 5,
        angle: 60,
        spread: 55,
        origin: { x: 0 }
      });
      confetti({
        particleCount: 5,
        angle: 120,
        spread: 55,
        origin: { x: 1 }
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    };
    frame();
  }, []);

  return (
    <div className="w-full max-w-5xl mx-auto p-6 space-y-8 flex flex-col items-center text-center">
      
      {/* Header Banner */}
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.6 }}
        className="space-y-2"
      >
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-amber-500/20 via-yellow-500/40 to-amber-500/20 border border-amber-400/50 text-amber-300 font-extrabold text-sm tracking-widest uppercase shadow-[0_0_20px_rgba(255,215,0,0.3)]">
          <Sparkles className="w-4 h-4 animate-spin-slow" />
          OFFICIAL CHAMPIONSHIP FINALE
          <Sparkles className="w-4 h-4 animate-spin-slow" />
        </div>
        <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-white font-sans text-glow-gold">
          🏆 CTRL+SPIN CHAMPIONS 🏆
        </h1>
        <p className="text-slate-400 text-lg font-mono">
          The competition has officially concluded!
        </p>
      </motion.div>

      {/* Champion Highlight Box */}
      {winner && (
        <motion.div
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.6 }}
          className="w-full max-w-2xl p-8 rounded-3xl bg-gradient-to-b from-amber-950/40 via-slate-900 to-slate-950 border-2 border-amber-400/60 shadow-[0_0_60px_rgba(255,215,0,0.3)] relative overflow-hidden flex flex-col items-center"
        >
          <div className="absolute top-0 right-0 p-8 opacity-10">
            <Trophy className="w-64 h-64 text-amber-400" />
          </div>

          <div className="w-24 h-24 rounded-3xl bg-gradient-to-tr from-amber-400 via-yellow-200 to-amber-500 p-[3px] shadow-[0_0_30px_rgba(255,215,0,0.8)] animate-pulse mb-4">
            <div className="w-full h-full bg-slate-950 rounded-[21px] flex items-center justify-center text-amber-400">
              <Crown className="w-12 h-12" />
            </div>
          </div>

          <span className="text-xs font-mono uppercase tracking-widest text-amber-400 font-bold block mb-1">
            ULTIMATE WINNER
          </span>

          <h2 className="text-3xl sm:text-5xl font-black text-white tracking-wider mb-2">
            {winner.teamName}
          </h2>

          <div className="inline-block px-6 py-2 rounded-2xl bg-amber-500/20 border border-amber-400/40 text-amber-300 text-3xl font-black font-mono tracking-tight shadow-[0_0_15px_rgba(255,215,0,0.3)]">
            {winner.totalScore} POINTS
          </div>
        </motion.div>
      )}

      {/* Top 3 Podium Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full max-w-4xl pt-4">
        {/* Silver #2 */}
        {runnerUp && (
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="p-5 rounded-2xl glass-panel border-slate-300/30 flex flex-col items-center justify-between"
          >
            <span className="text-2xl mb-1">🥈</span>
            <span className="text-xs font-bold text-slate-400 uppercase font-mono">2nd Place</span>
            <h3 className="text-xl font-bold text-white mt-1 mb-2">{runnerUp.teamName}</h3>
            <span className="text-lg font-extrabold text-cyan-400 font-mono">{runnerUp.totalScore} PTS</span>
          </motion.div>
        )}

        {/* Gold #1 */}
        {winner && (
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="p-6 rounded-2xl bg-slate-900 border-2 border-amber-400/60 shadow-[0_0_20px_rgba(255,215,0,0.2)] flex flex-col items-center justify-between scale-105"
          >
            <span className="text-3xl mb-1">🥇</span>
            <span className="text-xs font-bold text-amber-400 uppercase font-mono">1st Champion</span>
            <h3 className="text-2xl font-black text-white mt-1 mb-2">{winner.teamName}</h3>
            <span className="text-xl font-black text-amber-300 font-mono">{winner.totalScore} PTS</span>
          </motion.div>
        )}

        {/* Bronze #3 */}
        {thirdPlace && (
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="p-5 rounded-2xl glass-panel border-amber-700/30 flex flex-col items-center justify-between"
          >
            <span className="text-2xl mb-1">🥉</span>
            <span className="text-xs font-bold text-amber-600 uppercase font-mono">3rd Place</span>
            <h3 className="text-xl font-bold text-white mt-1 mb-2">{thirdPlace.teamName}</h3>
            <span className="text-lg font-extrabold text-cyan-400 font-mono">{thirdPlace.totalScore} PTS</span>
          </motion.div>
        )}
      </div>

      {/* Complete Final Standings Table */}
      <div className="w-full max-w-4xl pt-6">
        <h3 className="text-left font-bold text-sm font-mono text-slate-400 uppercase mb-3">
          Complete Final Standings
        </h3>
        <div className="space-y-2">
          {leaderboard.map((team, idx) => (
            <div
              key={team.teamId}
              className="p-3.5 rounded-xl glass-panel flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <span className="w-7 h-7 rounded-lg bg-slate-800 text-slate-300 font-bold text-xs flex items-center justify-center font-mono">
                  #{idx + 1}
                </span>
                <span className="font-bold text-white">{team.teamName}</span>
              </div>
              <span className="font-extrabold text-cyan-400 font-mono">{team.totalScore} PTS</span>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};
