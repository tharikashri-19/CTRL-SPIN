import React, { useState, useEffect } from 'react';
import { Navbar } from '../components/common/Navbar';
import { LeaderboardTable } from '../components/leaderboard/LeaderboardTable';
import { WinnerCeremony } from '../components/leaderboard/WinnerCeremony';
import { api } from '../services/api';
import { getSocket } from '../services/socket';
import { LeaderboardEntry } from '../types';
import { Trophy, Sparkles, Activity, RefreshCw } from 'lucide-react';
import { soundFx } from '../services/sound';

export const LiveLeaderboardPage: React.FC = () => {
  const [eventData, setEventData] = useState<any>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [previousLeaderboard, setPreviousLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [highlightNewLeader, setHighlightNewLeader] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchLeaderboard = async () => {
    try {
      const data = await api.getLeaderboard();
      setEventData(data.event);

      setLeaderboard((prev) => {
        if (prev.length > 0) {
          setPreviousLeaderboard(prev);
          // Check if rank 1 changed
          if (data.leaderboard.length > 0 && prev.length > 0 && data.leaderboard[0].teamId !== prev[0].teamId) {
            setHighlightNewLeader(true);
            soundFx.playFanfare();
            setTimeout(() => setHighlightNewLeader(false), 8000);
          }
        }
        return data.leaderboard;
      });
    } catch (err) {
      console.error('Failed to load leaderboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard();

    const socket = getSocket();
    
    socket.on('ROUND_SUBMITTED', (payload: any) => {
      if (payload.leaderboard) {
        setLeaderboard((prev) => {
          setPreviousLeaderboard(prev);
          if (prev.length > 0 && payload.leaderboard.length > 0 && prev[0].teamId !== payload.leaderboard[0].teamId) {
            setHighlightNewLeader(true);
            soundFx.playFanfare();
            setTimeout(() => setHighlightNewLeader(false), 8000);
          }
          return payload.leaderboard;
        });
      } else {
        fetchLeaderboard();
      }
    });

    socket.on('EVENT_ENDED', fetchLeaderboard);
    socket.on('EVENT_RESET', fetchLeaderboard);
    socket.on('EVENT_UPDATED', fetchLeaderboard);

    return () => {
      socket.off('ROUND_SUBMITTED');
      socket.off('EVENT_ENDED', fetchLeaderboard);
      socket.off('EVENT_RESET', fetchLeaderboard);
      socket.off('EVENT_UPDATED', fetchLeaderboard);
    };
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#080c14] text-slate-100">
      <Navbar eventStatus={eventData?.status} />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8 space-y-8">
        
        {/* If Event Ended -> Render Grand Winner Ceremony */}
        {eventData?.status === 'EVENT_ENDED' ? (
          <WinnerCeremony leaderboard={leaderboard} />
        ) : (
          <>
            {/* Header Title */}
            <div className="text-center space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-mono font-bold uppercase tracking-widest">
                <Trophy className="w-3.5 h-3.5" /> LIVE EVENT STANDINGS
              </div>
              <h1 className="text-4xl sm:text-5xl font-black text-white">
                LEADERBOARD
              </h1>
              <p className="text-slate-400 text-sm font-mono">
                Real-time scores update automatically as rounds complete.
              </p>
            </div>

            {/* Leaderboard Table Component */}
            <LeaderboardTable
              entries={leaderboard}
              previousEntries={previousLeaderboard}
              highlightNewLeader={highlightNewLeader}
            />
          </>
        )}

      </main>
    </div>
  );
};
