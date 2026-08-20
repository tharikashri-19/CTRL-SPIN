import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { LeaderboardEntry } from '../../types';
import { Trophy, Crown, Sparkles, Award, Star, Users2, Medal, Download, FileText } from 'lucide-react';
import confetti from 'canvas-confetti';
import { soundFx } from '../../services/sound';
import { downloadLeaderboardTxt } from '../../utils/exportTxt';

interface WinnerCeremonyProps {
  leaderboard: LeaderboardEntry[];
}

export const WinnerCeremony: React.FC<WinnerCeremonyProps> = ({ leaderboard }) => {
  const topScore = leaderboard.length > 0 ? leaderboard[0].totalScore : 0;
  const winners = leaderboard.filter(t => t.totalScore === topScore);
  const isTiedWinner = winners.length > 1;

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
    <div className="w-full max-w-5xl mx-auto p-3 sm:p-6 space-y-5 sm:space-y-8 flex flex-col items-center text-center">
      
      {/* Header Banner */}
      <motion.div
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="space-y-2 sm:space-y-3"
      >
        <div className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-5 py-1 sm:py-1.5 rounded-full bg-amber-50 border border-amber-300 text-amber-800 font-extrabold text-xs sm:text-sm tracking-widest uppercase shadow-sm">
          <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#FBBC04] animate-spin-slow" />
          OFFICIAL CHAMPIONSHIP FINALE
          <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#FBBC04] animate-spin-slow" />
        </div>
        <h1 className="text-3xl sm:text-6xl font-black tracking-tight text-slate-900 font-sans flex items-center justify-center gap-2 sm:gap-3">
          <Trophy className="w-7 h-7 sm:w-12 sm:h-12 text-[#FBBC04]" />
          CTRL+SPIN CHAMPIONS
          <Trophy className="w-7 h-7 sm:w-12 sm:h-12 text-[#FBBC04]" />
        </h1>
        <p className="text-slate-500 text-xs sm:text-base font-sans px-2">
          The competition has officially concluded! Congratulations to all participants.
        </p>

        {/* Download Final Leaderboard .txt button */}
        <div className="pt-2">
          <button
            onClick={() => downloadLeaderboardTxt(leaderboard, 'CTRL_SPIN_FINAL_LEADERBOARD.txt')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-white border-2 border-slate-300 hover:border-[#4285F4] text-slate-800 hover:text-[#4285F4] font-mono font-bold text-xs sm:text-sm shadow-md hover:shadow-lg transition-all active:scale-95"
          >
            <FileText className="w-4 h-4 text-[#4285F4]" />
            <span>Download Final Standings (.txt)</span>
            <Download className="w-4 h-4 text-slate-400" />
          </button>
        </div>
      </motion.div>

      {/* Champion Highlight Box */}
      {winners.length > 0 && (
        <motion.div
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.6 }}
          className="w-full max-w-2xl p-5 sm:p-8 rounded-2xl sm:rounded-3xl bg-white border-2 border-amber-300 shadow-xl relative overflow-hidden flex flex-col items-center"
        >
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl sm:rounded-3xl bg-gradient-to-tr from-amber-400 via-yellow-300 to-amber-500 p-[3px] shadow-lg mb-2 sm:mb-3">
            <div className="w-full h-full bg-white rounded-[13px] sm:rounded-[21px] flex items-center justify-center text-amber-600">
              <Crown className="w-8 h-8 sm:w-10 sm:h-10 text-amber-500" />
            </div>
          </div>

          <span className="text-[10px] sm:text-xs font-mono uppercase tracking-widest text-amber-600 font-extrabold block mb-1">
            {isTiedWinner ? `CO-CHAMPIONS · TIED 1ST PLACE (${winners.length} TEAMS)` : 'ULTIMATE WINNER · 1ST PLACE'}
          </span>

          <h2 className="text-2xl sm:text-5xl font-black text-slate-900 tracking-tight mb-2">
            {winners.map(w => w.teamName).join(' & ')}
          </h2>

          <div className="inline-block px-6 sm:px-8 py-2 sm:py-2.5 rounded-xl sm:rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 text-2xl sm:text-3xl font-black font-mono tracking-tight shadow-sm">
            {topScore} POINTS
          </div>
        </motion.div>
      )}

      {/* Podium Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full max-w-4xl pt-2">
        {leaderboard.slice(0, 3).map((team, idx) => {
          const isFirst = team.totalScore === topScore;
          return (
            <motion.div
              key={team.teamId}
              initial={{ y: 30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3 + idx * 0.1 }}
              className={`p-6 rounded-3xl bg-white border-2 shadow-sm flex flex-col items-center justify-between ${
                isFirst ? 'border-amber-300 ring-2 ring-amber-200/50 shadow-md sm:-translate-y-2' : 'border-slate-200'
              }`}
            >
              <div className="mb-2">
                {isFirst ? (
                  <Crown className="w-10 h-10 text-amber-500" />
                ) : idx === 1 ? (
                  <Medal className="w-10 h-10 text-slate-400" />
                ) : (
                  <Medal className="w-10 h-10 text-amber-700" />
                )}
              </div>
              <span className="text-xs font-bold text-slate-400 uppercase font-mono">
                {isFirst ? '1st Place Champion' : idx === 1 ? '2nd Place' : '3rd Place'}
              </span>
              <h3 className="text-2xl font-black text-slate-900 mt-1 mb-2">{team.teamName}</h3>
              <span className="text-2xl font-black font-mono text-[#4285F4]">{team.totalScore} PTS</span>
            </motion.div>
          );
        })}
      </div>

    </div>
  );
};
