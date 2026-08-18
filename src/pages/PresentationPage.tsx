import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { getSocket } from '../services/socket';
import { LeaderboardEntry } from '../types';
import { Disc, Trophy, Crown, Sparkles, Activity } from 'lucide-react';
import confetti from 'canvas-confetti';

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
      confetti({ particleCount: 50, spread: 80, origin: { y: 0.5 } });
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

  return (
    <div className="min-h-screen bg-[#050810] text-slate-100 p-8 flex flex-col justify-between select-none">
      
      {/* Presentation Top Header */}
      <header className="flex items-center justify-between border-b border-slate-800/80 pb-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-cyan-500 via-purple-500 to-pink-500 p-[2px] shadow-[0_0_30px_rgba(0,240,255,0.6)]">
            <div className="w-full h-full bg-[#050810] rounded-[14px] flex items-center justify-center">
              <Disc className="w-8 h-8 text-cyan-400 animate-spin-slow" />
            </div>
          </div>
          <div>
            <h1 className="text-4xl font-extrabold tracking-wider text-white">
              CTRL<span className="text-cyan-400">+</span>SPIN
            </h1>
            <span className="text-xs uppercase font-mono tracking-widest text-slate-400">
              CHAMPIONSHIP PRESENTATION BOARD
            </span>
          </div>
        </div>

        {/* Round Badge */}
        <div className="flex items-center gap-3">
          <span className="px-6 py-2 rounded-2xl bg-cyan-500/10 border border-cyan-500/40 text-cyan-400 text-xl font-extrabold font-mono tracking-wider shadow-[0_0_20px_rgba(0,240,255,0.2)]">
            ROUND {stats.currentRoundNumber}
          </span>
        </div>
      </header>

      {/* Main Display Body */}
      <main className="flex-1 my-8 flex flex-col items-center justify-center">
        {eventData?.status === 'EVENT_ENDED' && winner ? (
          /* Final Winner View for Projector */
          <div className="text-center space-y-6 max-w-4xl">
            <div className="inline-flex items-center gap-2 px-6 py-2 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300 text-sm font-extrabold tracking-widest uppercase shadow-[0_0_30px_rgba(255,215,0,0.4)]">
              🏆 ULTIMATE CHAMPION ANNOUNCEMENT 🏆
            </div>
            <h2 className="text-6xl sm:text-8xl font-black text-white tracking-tight text-glow-gold">
              {winner.teamName}
            </h2>
            <div className="text-4xl font-black font-mono text-amber-300">
              TOTAL SCORE: {winner.totalScore} POINTS
            </div>
          </div>
        ) : (
          /* Live Leaderboard Display Cards */
          <div className="w-full max-w-5xl space-y-4">
            <div className="text-center mb-6">
              <span className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold">
                LIVE SCOREBOARD STANDINGS
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {leaderboard.slice(0, 5).map((team, idx) => (
                <div
                  key={team.teamId}
                  className={`p-5 rounded-2xl border flex items-center justify-between transition-all ${
                    idx === 0
                      ? 'bg-gradient-to-r from-slate-900 via-amber-950/30 to-slate-900 border-amber-400/60 shadow-[0_0_30px_rgba(255,215,0,0.2)] scale-102'
                      : 'glass-panel border-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-5">
                    <span className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl font-black font-mono ${
                      idx === 0 ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-300'
                    }`}>
                      #{idx + 1}
                    </span>
                    <span className="text-2xl font-extrabold text-white">
                      {team.teamName}
                    </span>
                  </div>

                  <span className={`text-3xl font-black font-mono ${
                    idx === 0 ? 'text-amber-300 text-glow-gold' : 'text-cyan-400 text-glow-cyan'
                  }`}>
                    {team.totalScore} PTS
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Presentation Footer Ticker */}
      <footer className="border-t border-slate-800/80 pt-4 flex items-center justify-between text-xs font-mono text-slate-400">
        <div>CTRL+SPIN DISPLAY SYSTEM</div>
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
          REALTIME SOCKET SYNCED
        </div>
      </footer>

    </div>
  );
};
