import React, { useState, useEffect } from 'react';
import { Navbar } from '../components/common/Navbar';
import { AnimatedSvgLoader } from '../components/common/AnimatedSvgLoader';
import { LeaderboardTable } from '../components/leaderboard/LeaderboardTable';
import { WinnerCeremony } from '../components/leaderboard/WinnerCeremony';
import { api } from '../services/api';
import { getSocket } from '../services/socket';
import { supabase } from '../services/supabase';
import { LeaderboardEntry } from '../types';
import { Trophy, Sparkles, Activity, RefreshCw, Flame, BarChart3 } from 'lucide-react';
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
      if (data.event) setEventData(data.event);

      if (data.leaderboard) {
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
      }
    } catch (err) {
      console.error('Failed to load leaderboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard();

    // 1. Socket.IO Realtime Listeners
    const socket = getSocket();
    
    const handleLeaderboardPayload = (payload: any) => {
      if (payload?.leaderboard) {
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
    };

    socket.on('ROUND_SUBMITTED', handleLeaderboardPayload);
    socket.on('LEADERBOARD_UPDATED', handleLeaderboardPayload);
    socket.on('SCORE_SAVED', handleLeaderboardPayload);
    socket.on('ROUND_STARTED', fetchLeaderboard);
    socket.on('ROUND_STOPPED', fetchLeaderboard);
    socket.on('EVENT_ENDED', fetchLeaderboard);
    socket.on('EVENT_RESET', fetchLeaderboard);
    socket.on('EVENT_UPDATED', fetchLeaderboard);
    socket.on('TEAMS_UPDATED', fetchLeaderboard);
    socket.on('TEAM_SPUN', fetchLeaderboard);

    // 2. Supabase Realtime Channel (instant database updates across mobile & web clients)
    const channel = supabase
      .channel('live-leaderboard-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'scores' }, () => {
        fetchLeaderboard();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rounds' }, () => {
        fetchLeaderboard();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'events' }, () => {
        fetchLeaderboard();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'teams' }, () => {
        fetchLeaderboard();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'assignments' }, () => {
        fetchLeaderboard();
      })
      .subscribe();

    // 3. Cross-Tab Synchronization (BroadcastChannel)
    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel('ctrl_spin_realtime');
      bc.onmessage = () => {
        fetchLeaderboard();
      };
    } catch (e) {
      // Ignored if unsupported
    }

    // 4. Reliable Mobile Heartbeat Polling (every 2.5s)
    const intervalId = setInterval(() => {
      fetchLeaderboard();
    }, 2500);

    return () => {
      socket.off('ROUND_SUBMITTED', handleLeaderboardPayload);
      socket.off('LEADERBOARD_UPDATED', handleLeaderboardPayload);
      socket.off('SCORE_SAVED', handleLeaderboardPayload);
      socket.off('ROUND_STARTED', fetchLeaderboard);
      socket.off('ROUND_STOPPED', fetchLeaderboard);
      socket.off('EVENT_ENDED', fetchLeaderboard);
      socket.off('EVENT_RESET', fetchLeaderboard);
      socket.off('EVENT_UPDATED', fetchLeaderboard);
      socket.off('TEAMS_UPDATED', fetchLeaderboard);
      socket.off('TEAM_SPUN', fetchLeaderboard);

      supabase.removeChannel(channel);
      if (bc) bc.close();
      clearInterval(intervalId);
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-transparent text-slate-900">
        <Navbar eventStatus={eventData?.status} />
        <main className="flex-1 flex items-center justify-center p-4">
          <AnimatedSvgLoader
            message="FETCHING LIVE LEADERBOARD..."
            subMessage="Synchronizing real-time team points, rankings and live bar race standings..."
            fullScreen={true}
          />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-slate-900">
      <Navbar eventStatus={eventData?.status} />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8 space-y-8">
        
        {/* If Event Ended -> Render Grand Winner Ceremony */}
        {eventData?.status === 'EVENT_ENDED' ? (
          <WinnerCeremony leaderboard={leaderboard} />
        ) : (
          <>
            {/* Header Title */}
            <div className="text-center space-y-3">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-mono font-bold uppercase tracking-widest shadow-sm">
                <Trophy className="w-3.5 h-3.5 text-[#FBBC04]" /> LIVE STANDINGS & BAR RACE
              </div>
              <h1 className="text-4xl sm:text-5xl md:text-6xl font-black text-slate-900 tracking-tight">
                COMPETITION LEADERBOARD
              </h1>
              <p className="text-slate-500 text-sm sm:text-base font-sans max-w-md mx-auto">
                Real-time Mentimeter-style animated leaderboard. Progress bars expand and ranks reorder dynamically as scores are entered.
              </p>
            </div>

            {/* Leaderboard Table Component with Mentimeter Animations */}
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
