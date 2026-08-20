import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Navbar } from '../components/common/Navbar';
import { api } from '../services/api';
import { getSocket } from '../services/socket';
import { LeaderboardEntry } from '../types';
import { Disc, Trophy, Crown, Sparkles, Activity, TrendingUp, TrendingDown, Minus, Medal } from 'lucide-react';
import confetti from 'canvas-confetti';

const GDG_BAR_GRADIENTS = [
  'linear-gradient(90deg, rgba(66,133,244,0.2) 0%, rgba(66,133,244,0.4) 100%)',
  'linear-gradient(90deg, rgba(234,67,53,0.2) 0%, rgba(234,67,53,0.4) 100%)',
  'linear-gradient(90deg, rgba(251,188,4,0.25) 0%, rgba(251,188,4,0.45) 100%)',
  'linear-gradient(90deg, rgba(52,168,83,0.2) 0%, rgba(52,168,83,0.4) 100%)',
];

export const PresentationPage: React.FC = () => {
  const [eventData, setEventData] = useState<any>(null);
  const [stats, setStats] = useState<any>({ currentRoundNumber: 1 });
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

  const fetchPresentationData = async () => {
    try {
      const [statusRes, lbRes] = await Promise.all([
        api.getEventStatus(),
        api.getLeaderboard()
      ]);
      setEventData(statusRes.event);
      setStats(statusRes.stats);
      setLeaderboard(lbRes.leaderboard);
    } catch (e) {
      console.error('Failed to load presentation data:', e);
    }
  };

  useEffect(() => {
    fetchPresentationData();

    const socket = getSocket();
    socket.on('ROUND_SUBMITTED', (payload: any) => {
      fetchPresentationData();
      confetti({ particleCount: 80, spread: 90, origin: { y: 0.5 } });
    });
    socket.on('EVENT_ENDED', fetchPresentationData);
    socket.on('EVENT_RESET', fetchPresentationData);
    socket.on('EVENT_UPDATED', fetchPresentationData);

    return () => {
      socket.off('ROUND_SUBMITTED');
      socket.off('EVENT_ENDED');
      socket.off('EVENT_RESET');
      socket.off('EVENT_UPDATED');
    };
  }, []);

  const winner = leaderboard[0];
  const maxScore = Math.max(...leaderboard.map(e => e.totalScore), 100);

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-slate-900 select-none">
      <Navbar eventStatus={eventData?.status} currentRoundNumber={stats.currentRoundNumber} />
      
      {/* Main Presentation Container */}
      <div className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-6 flex flex-col justify-between">
        
        {/* Presentation Top Header Bar */}
        <header className="flex items-center justify-between border-b border-slate-200 pb-4 w-full">
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-tr from-[#4285F4] via-[#EA4335] to-[#FBBC04] p-[2px] shadow-sm flex-shrink-0">
              <div className="w-full h-full bg-white rounded-[12px] sm:rounded-[14px] flex items-center justify-center">
                <Disc className="w-5 h-5 sm:w-6 sm:h-6 text-[#4285F4] animate-spin-slow" />
              </div>
            </div>
            <div>
              <h1 className="text-xl sm:text-3xl font-black tracking-tight text-slate-900 font-sans">
                GDG <span className="text-[#4285F4]">CTRL</span><span className="text-[#EA4335]">+</span><span className="text-[#FBBC04]">SPIN</span>
              </h1>
              <span className="text-[10px] sm:text-xs uppercase font-mono tracking-widest text-slate-400 font-bold block">
                LIVE PRESENTATION & DISPLAY BOARD
              </span>
            </div>
          </div>

          {/* Round Badge */}
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="px-3 sm:px-5 py-1.5 sm:py-2 rounded-2xl bg-white border border-slate-200 text-[#4285F4] text-sm sm:text-lg font-black font-mono shadow-sm">
              ROUND {stats.currentRoundNumber}
            </span>
          </div>
        </header>

      {/* Main Display Body */}
      <main className="flex-1 my-6 flex flex-col items-center justify-center max-w-5xl w-full mx-auto">
        {eventData?.status === 'EVENT_ENDED' && winner ? (
          /* Final Winner View for Projector */
          <div className="text-center space-y-6 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-6 py-2 rounded-full bg-amber-50 border border-amber-300 text-amber-800 text-sm font-extrabold tracking-widest uppercase shadow-sm">
              <Trophy className="w-4 h-4 text-[#FBBC04]" /> ULTIMATE CHAMPION ANNOUNCEMENT <Trophy className="w-4 h-4 text-[#FBBC04]" />
            </div>
            <h2 className="text-6xl sm:text-8xl font-black text-slate-900 tracking-tight">
              {winner.teamName}
            </h2>
            <div className="text-4xl font-black font-mono text-[#4285F4]">
              TOTAL SCORE: {winner.totalScore} POINTS
            </div>
          </div>
        ) : (
          /* Mentimeter Animated Bars on Presentation Board */
          <div className="w-full space-y-3">
            <div className="text-center mb-4">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-mono font-bold uppercase tracking-widest shadow-sm">
                <Trophy className="w-3.5 h-3.5 text-[#FBBC04]" /> LIVE STANDINGS & BAR RACE
              </div>
            </div>

            <div className="space-y-3">
              <AnimatePresence>
                {leaderboard.map((entry, index) => {
                  const rank = index + 1;
                  const barPercentage = Math.min(Math.max((entry.totalScore / maxScore) * 100, 6), 100);
                  const gradientBg = GDG_BAR_GRADIENTS[index % GDG_BAR_GRADIENTS.length];

                  return (
                    <motion.div
                      key={entry.teamId}
                      layout
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{
                        layout: { type: 'spring', stiffness: 260, damping: 24 }
                      }}
                      className="relative rounded-3xl bg-white border-2 border-slate-200 shadow-sm overflow-hidden p-5 flex items-center justify-between"
                    >
                      {/* Animated Progress Bar Fill */}
                      <motion.div
                        className="absolute inset-y-0 left-0 pointer-events-none rounded-3xl"
                        style={{ background: gradientBg }}
                        initial={{ width: 0 }}
                        animate={{ width: `${barPercentage}%` }}
                        transition={{ type: 'spring', stiffness: 120, damping: 18, delay: index * 0.04 }}
                      />

                      <div className="relative z-10 flex items-center gap-4">
                        <span className={`w-10 h-10 rounded-2xl flex items-center justify-center font-black text-lg ${
                          rank === 1 ? 'bg-amber-100 text-amber-800 border border-amber-300' : 'bg-slate-100 text-slate-700'
                        }`}>
                          {rank === 1 ? (
                            <Crown className="w-5 h-5 text-amber-600" />
                          ) : rank === 2 ? (
                            <Medal className="w-5 h-5 text-slate-600" />
                          ) : rank === 3 ? (
                            <Medal className="w-5 h-5 text-amber-700" />
                          ) : (
                            `#${rank}`
                          )}
                        </span>
                        <span className="font-black text-2xl text-slate-900 tracking-tight">
                          {entry.teamName}
                        </span>
                      </div>

                      <div className="relative z-10 flex items-center gap-2">
                        <span className="text-3xl font-black font-mono text-[#4285F4]">
                          {entry.totalScore}
                        </span>
                        <span className="text-xs font-mono uppercase text-slate-400 font-bold">
                          PTS
                        </span>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          </div>
        )}
        </main>
      </div>

    </div>
  );
};
