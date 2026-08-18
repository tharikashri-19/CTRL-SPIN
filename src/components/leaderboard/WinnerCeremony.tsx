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

    // Celebratory confetti sequence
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
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="space-y-3"
      >
        <div className="inline-flex items-center gap-2 px-5 py-1.5 rounded-full bg-amber-50 border border-amber-300 text-amber-800 font-extrabold text-sm tracking-widest uppercase shadow-sm">
          <Sparkles className="w-4 h-4 text-[#FBBC04] animate-spin-slow" />
          OFFICIAL CHAMPIONSHIP FINALE
          <Sparkles className="w-4 h-4 text-[#FBBC04] animate-spin-slow" />
        </div>
        <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-slate-900 font-sans">
          🏆 CTRL+SPIN CHAMPIONS 🏆
        </h1>
        <p className="text-slate-500 text-base font-sans">
          The competition has officially concluded! Congratulations to all participants.
        </p>
      </motion.div>

      {/* Champion Highlight Box */}
      {winner && (
        <motion.div
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.6 }}
          className="w-full max-w-2xl p-8 rounded-3xl bg-white border-2 border-amber-300 shadow-xl relative overflow-hidden flex flex-col items-center"
        >
          <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-amber-400 via-yellow-300 to-amber-500 p-[3px] shadow-lg mb-3">
            <div className="w-full h-full bg-white rounded-[21px] flex items-center justify-center text-amber-600">
              <Crown className="w-10 h-10 text-amber-500" />
            </div>
          </div>

          <span className="text-xs font-mono uppercase tracking-widest text-amber-600 font-extrabold block mb-1">
            ULTIMATE WINNER · 1ST PLACE
          </span>

          <h2 className="text-4xl sm:text-5xl font-black text-slate-900 tracking-tight mb-2">
            {winner.teamName}
          </h2>

          <div className="inline-block px-8 py-2.5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 text-3xl font-black font-mono tracking-tight shadow-sm">
            {winner.totalScore} POINTS
          </div>
        </motion.div>
      )}

      {/* Top 3 Podium Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full max-w-4xl pt-2">
        {/* Silver #2 */}
        {runnerUp && (
          <motion.div
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm flex flex-col items-center justify-between"
          >
            <span className="text-3xl mb-1">🥈</span>
            <span className="text-xs font-bold text-slate-400 uppercase font-mono">2nd Place</span>
            <h3 className="text-xl font-black text-slate-900 mt-1 mb-2">{runnerUp.teamName}</h3>
            <span className="text-xl font-black text-[#4285F4] font-mono">{runnerUp.totalScore} PTS</span>
          </motion.div>
        )}

        {/* Gold #1 */}
        {winner && (
          <motion.div
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="p-6 rounded-3xl bg-white border-2 border-amber-300 shadow-md flex flex-col items-center justify-between sm:-translate-y-2"
          >
            <span className="text-4xl mb-1">🥇</span>
            <span className="text-xs font-bold text-amber-600 uppercase font-mono">1st Champion</span>
            <h3 className="text-2xl font-black text-slate-900 mt-1 mb-2">{winner.teamName}</h3>
            <span className="text-2xl font-black text-amber-600 font-mono">{winner.totalScore} PTS</span>
          </motion.div>
        )}

        {/* Bronze #3 */}
        {thirdPlace && (
          <motion.div
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="p-6 rounded-3xl bg-white border border-amber-200 shadow-sm flex flex-col items-center justify-between"
          >
            <span className="text-3xl mb-1">🥉</span>
            <span className="text-xs font-bold text-amber-700 uppercase font-mono">3rd Place</span>
            <h3 className="text-xl font-black text-slate-900 mt-1 mb-2">{thirdPlace.teamName}</h3>
            <span className="text-xl font-black text-[#34A853] font-mono">{thirdPlace.totalScore} PTS</span>
          </motion.div>
        )}
      </div>

    </div>
  );
};
