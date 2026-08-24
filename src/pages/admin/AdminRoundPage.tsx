import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../../components/common/Navbar';
import { AdminSidebar } from '../../components/admin/AdminSidebar';
import { GDGLoadingAnimation } from '../../components/common/GDGLoadingAnimation';
import { api } from '../../services/api';
import { getSocket } from '../../services/socket';
import {
  PlayCircle,
  StopCircle,
  CheckCircle,
  Disc,
  Users,
  AlertCircle,
  ArrowRight,
  Trophy,
  Flame,
  Lock,
  PauseCircle,
  Edit3,
  Settings,
  Plus,
  Minus,
  Save,
  Shield,
  KeyRound,
  Eye,
  EyeOff,
  Unlock,
  Target,
  Rocket,
  Check,
  Download,
  FileText,
  Megaphone,
  Send,
  Trash2,
  Clock,
  Radio,
  Gamepad2,
  Loader2,
  Sparkles
} from 'lucide-react';
import { downloadLeaderboardTxt } from '../../utils/exportTxt';
import { DisplayMessage } from '../../types';

const ROUND_CONTROL_PIN = 'nammathan';

export const AdminRoundPage: React.FC = () => {
  const [isAuthorized, setIsAuthorized] = useState<boolean>(false);
  const [pinInput, setPinInput] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);

  const [currentRoundData, setCurrentRoundData] = useState<any>(null);
  const [eventData, setEventData] = useState<any>(null);
  const [games, setGames] = useState<any[]>([]);
  const [totalRounds, setTotalRounds] = useState<number>(() => {
    const saved = localStorage.getItem('ctrl_spin_total_rounds');
    return saved ? parseInt(saved, 10) : 3;
  });
  const [totalRoundsInput, setTotalRoundsInput] = useState<number>(3);

  // Manual Game Assignment State
  const [selectedManualTeamId, setSelectedManualTeamId] = useState<number | ''>('');
  const [selectedManualGameId, setSelectedManualGameId] = useState<number | ''>('');
  const [isManualAssigning, setIsManualAssigning] = useState<boolean>(false);
  const [inlineAssigningTeamId, setInlineAssigningTeamId] = useState<number | null>(null);
  const [inlineSelectedGames, setInlineSelectedGames] = useState<Record<number, number>>({});

  // Display Board Announcement Messages State
  const [displayMessages, setDisplayMessages] = useState<DisplayMessage[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const [isSendingMessage, setIsSendingMessage] = useState(false);

  const [loading, setLoading] = useState(true);
  const [showNewRoundModal, setShowNewRoundModal] = useState(false);
  const [showEndEventModal, setShowEndEventModal] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const fetchMessages = async () => {
    try {
      const msgs = await api.getDisplayMessages();
      setDisplayMessages(msgs || []);
    } catch (e) {
      console.warn('Failed to load display messages:', e);
    }
  };

  const fetchRoundData = async () => {
    try {
      setLoading(true);
      const [roundRes, eventRes, msgsRes, gamesRes] = await Promise.all([
        api.getCurrentRound(),
        api.getEventStatus(),
        api.getDisplayMessages().catch(() => []),
        api.getGames().catch(() => [])
      ]);
      setCurrentRoundData(roundRes);
      setEventData(eventRes.event);
      setDisplayMessages(msgsRes || []);
      setGames(gamesRes || []);

      if (roundRes?.assignments) {
        const map: Record<number, number> = {};
        for (const a of roundRes.assignments) {
          if (a.team_id && a.game_id) {
            map[a.team_id] = a.game_id;
          }
        }
        setInlineSelectedGames(prev => ({ ...map, ...prev }));
      }

      const serverRounds = eventRes.event?.total_rounds || (localStorage.getItem('ctrl_spin_total_rounds') ? parseInt(localStorage.getItem('ctrl_spin_total_rounds')!, 10) : 3);
      setTotalRounds(serverRounds);
      setTotalRoundsInput(serverRounds);
    } catch (e) {
      console.error('Failed to load round data:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoundData();

    const socket = getSocket();
    const handleUpdate = (payload: any) => {
      if (payload?.totalRounds) {
        setTotalRounds(payload.totalRounds);
        setTotalRoundsInput(payload.totalRounds);
        localStorage.setItem('ctrl_spin_total_rounds', String(payload.totalRounds));
      }
      fetchRoundData();
    };

    const handleMessagesUpdate = (payload: any) => {
      if (payload?.messages) {
        setDisplayMessages(payload.messages);
      } else {
        fetchMessages();
      }
    };

    const handleMessagesCleared = () => {
      setDisplayMessages([]);
    };

    socket.on('EVENT_UPDATED', handleUpdate);
    socket.on('ROUND_STARTED', fetchRoundData);
    socket.on('ROUND_STOPPED', fetchRoundData);
    socket.on('ROUND_SUBMITTED', fetchRoundData);
    socket.on('EVENT_ENDED', fetchRoundData);
    socket.on('DISPLAY_MESSAGE_UPDATED', handleMessagesUpdate);
    socket.on('DISPLAY_MESSAGE_CLEARED', handleMessagesCleared);

    return () => {
      socket.off('EVENT_UPDATED', handleUpdate);
      socket.off('ROUND_STARTED', fetchRoundData);
      socket.off('ROUND_STOPPED', fetchRoundData);
      socket.off('ROUND_SUBMITTED', fetchRoundData);
      socket.off('EVENT_ENDED', fetchRoundData);
      socket.off('DISPLAY_MESSAGE_UPDATED', handleMessagesUpdate);
      socket.off('DISPLAY_MESSAGE_CLEARED', handleMessagesCleared);
    };
  }, []);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim()) return;

    try {
      setIsSendingMessage(true);
      setErrorMsg(null);
      await api.postDisplayMessage(messageInput.trim());
      setMessageInput('');
      setSuccessMsg('Announcement successfully broadcast to Display Board!');
      setTimeout(() => setSuccessMsg(null), 4000);
      fetchMessages();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to broadcast message to Display Board.');
    } finally {
      setIsSendingMessage(false);
    }
  };

  const handleDeleteAllMessages = async () => {
    if (!window.confirm('Are you sure you want to remove ALL announcements from the Display Board?')) {
      return;
    }
    try {
      setErrorMsg(null);
      await api.deleteAllDisplayMessages();
      setDisplayMessages([]);
      setSuccessMsg('All announcements removed from Display Board.');
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to remove messages.');
    }
  };

  const handleDeleteMessage = async (id: number) => {
    try {
      setErrorMsg(null);
      await api.deleteDisplayMessage(id);
      setDisplayMessages(prev => prev.filter(m => m.id !== id));
      setSuccessMsg('Announcement removed.');
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to delete message.');
    }
  };

  const handleVerifyPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === ROUND_CONTROL_PIN) {
      sessionStorage.setItem('round_control_unlocked', 'true');
      setIsAuthorized(true);
      setPinError(null);
    } else {
      setPinError('Invalid Round Control Password. Access denied.');
    }
  };

  const handleLockPage = () => {
    sessionStorage.removeItem('round_control_unlocked');
    setIsAuthorized(false);
    setPinInput('');
  };

  const activeRound = currentRoundData?.activeRound;
  const eventStatus = currentRoundData?.eventStatus || eventData?.status;
  const allTeams = currentRoundData?.allTeams || [];
  const assignments = currentRoundData?.assignments || [];
  const scores = currentRoundData?.scores || [];

  const assignedTeamIds = new Set(assignments.map((a: any) => a.team_id));
  const scoredTeamIds = new Set(scores.map((s: any) => s.team_id));

  // Validation: All teams must have marks entered before starting next round
  const allTeamsScored = allTeams.length > 0 && scores.length >= allTeams.length;

  const handleStartEvent = async () => {
    try {
      setErrorMsg(null);
      await api.startEvent();
      setSuccessMsg('Event is now LIVE! You can now start Round 1.');
      setTimeout(() => setSuccessMsg(null), 4000);
      fetchRoundData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to start event.');
    }
  };

  const handleStartRound = async () => {
    try {
      setErrorMsg(null);
      if (eventStatus === 'READY') {
        await api.startEvent();
      }
      await api.startNewRound();
      setShowNewRoundModal(false);
      setSuccessMsg('Round initialized and started successfully!');
      setTimeout(() => setSuccessMsg(null), 4000);
      fetchRoundData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to start round.');
    }
  };

  const handleStopRound = async () => {
    if (!activeRound) return;
    try {
      setErrorMsg(null);
      await api.stopRound(activeRound.id);
      setSuccessMsg(`Round ${activeRound.round_number} stopped. You can now enter marks for all teams!`);
      setTimeout(() => setSuccessMsg(null), 4000);
      fetchRoundData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to stop round.');
    }
  };

  const handleEndEvent = async () => {
    try {
      setErrorMsg(null);
      await api.endEvent();
      setShowEndEventModal(false);
      setSuccessMsg('Event concluded! Final standings published & leaderboard .txt downloaded.');

      // Automatically generate and download the final leaderboard .txt file
      try {
        const res = await api.getLeaderboard();
        const lb = res?.leaderboard || [];
        if (lb.length > 0) {
          downloadLeaderboardTxt(lb, 'CTRL_SPIN_FINAL_LEADERBOARD.txt');
        }
      } catch (dlErr) {
        console.error('Failed to auto-download final leaderboard txt:', dlErr);
      }

      fetchRoundData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to end event.');
    }
  };

  const handleSaveTotalRounds = async () => {
    try {
      setErrorMsg(null);
      localStorage.setItem('ctrl_spin_total_rounds', String(totalRoundsInput));
      setTotalRounds(totalRoundsInput);

      await api.updateSettings({ totalRounds: totalRoundsInput });
      setSuccessMsg(`Total planned rounds successfully updated to ${totalRoundsInput} rounds.`);
      setTimeout(() => setSuccessMsg(null), 3000);
      fetchRoundData();
    } catch (err: any) {
      // Local fallback saved
      setTotalRounds(totalRoundsInput);
      setSuccessMsg(`Total planned rounds set to ${totalRoundsInput}.`);
      setTimeout(() => setSuccessMsg(null), 3000);
    }
  };

  const handleAssignGame = async (teamId: number, gameId: number) => {
    if (!activeRound) {
      setErrorMsg('No active round found. Please start a round first to assign games.');
      return;
    }
    if (!teamId || !gameId) {
      setErrorMsg('Please select both a team and a game challenge.');
      return;
    }

    try {
      setErrorMsg(null);
      setInlineAssigningTeamId(teamId);
      setIsManualAssigning(true);

      const teamObj = allTeams.find((t: any) => t.id === teamId);
      const gameObj = games.find((g: any) => g.id === gameId);

      await api.assignTeamGame(activeRound.id, teamId, gameId);
      
      setSuccessMsg(`Successfully allocated "${gameObj?.game_name || 'Game'}" to ${teamObj?.team_name || 'Team'}!`);
      setTimeout(() => setSuccessMsg(null), 4000);
      
      setInlineSelectedGames(prev => ({ ...prev, [teamId]: gameId }));
      await fetchRoundData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to manually assign game to team.');
    } finally {
      setInlineAssigningTeamId(null);
      setIsManualAssigning(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-transparent text-slate-900">
        <Navbar />
        <div className="flex-1 max-w-7xl w-full mx-auto flex flex-col lg:flex-row">
          <AdminSidebar />
          <main className="flex-1 p-4 sm:p-6 flex items-center justify-center">
            <GDGLoadingAnimation
              message="SYNCHRONIZING ROUND CONTROL..."
              subMessage="Loading live round challenges, allocation wheels & timer status..."
              fullScreen={false}
              size={130}
            />
          </main>
        </div>
      </div>
    );
  }

  // If Not Authorized -> Show Dedicated Round Control Security Gate
  if (!isAuthorized) {
    return (
      <div className="min-h-screen flex flex-col bg-transparent text-slate-900">
        <Navbar />

        <div className="flex-1 max-w-7xl w-full mx-auto flex flex-col lg:flex-row">
          <AdminSidebar />

          <main className="flex-1 p-4 sm:p-6 flex items-center justify-center">
            <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-8 shadow-xl space-y-6 text-center">
              
              {/* Security Shield Icon */}
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#34A853] via-[#4285F4] to-[#EA4335] p-[2px] mx-auto shadow-md">
                <div className="w-full h-full bg-white rounded-[14px] flex items-center justify-center">
                  <KeyRound className="w-8 h-8 text-[#34A853]" />
                </div>
              </div>

              <div>
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-mono font-bold uppercase tracking-widest mb-2">
                  <Shield className="w-3.5 h-3.5" /> SECURITY LEVEL 2: ROUND ACCESS
                </span>
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                  ROUND CONTROL AUTHORIZATION
                </h2>
                <p className="text-xs text-slate-500 font-sans mt-1">
                  Enter the dedicated Round Control Password to manage rounds, timers, and schedules.
                </p>
              </div>

              {pinError && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{pinError}</span>
                </div>
              )}

              <form onSubmit={handleVerifyPin} className="space-y-4">
                <div className="text-left">
                  <label className="block text-[11px] font-mono font-bold uppercase text-slate-500 mb-1.5 tracking-wider">
                    ROUND CONTROL PASSWORD
                  </label>
                  <div className="relative">
                    <input
                      type={showPin ? 'text' : 'password'}
                      value={pinInput}
                      onChange={(e) => setPinInput(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full pl-4 pr-11 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-mono text-sm focus:border-[#34A853] focus:ring-2 focus:ring-[#34A853]/20 focus:outline-none transition-all"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => setShowPin(!showPin)}
                      className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-700 focus:outline-none"
                    >
                      {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-[#34A853] hover:bg-[#2d9248] text-white font-extrabold py-3.5 rounded-xl flex items-center justify-center gap-2 text-sm shadow-[0_4px_16px_rgba(52,168,83,0.35)] transition-all hover:scale-[1.02] active:scale-[0.98]"
                >
                  <Unlock className="w-4 h-4" />
                  Authorize Round Access
                </button>
              </form>

            </div>
          </main>
        </div>
      </div>
    );
  }

  // Full Authorized Round Control View
  return (
    <div className="min-h-screen flex flex-col bg-transparent text-slate-900">
      <Navbar />

      <div className="flex-1 max-w-7xl w-full mx-auto flex flex-col lg:flex-row">
        <AdminSidebar />

        <main className="flex-1 p-3 sm:p-6 space-y-4 sm:space-y-6">
          
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-3 sm:pb-4 gap-3 sm:gap-4">
            <div>
              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                <span className="text-[10px] sm:text-xs font-mono uppercase tracking-widest text-[#4285F4] font-bold">
                  ROUND CONTROL CENTER
                </span>
                <span className={`px-2 sm:px-2.5 py-0.5 rounded-full border text-[10px] sm:text-xs font-mono font-black ${
                  eventStatus === 'READY'
                    ? 'bg-slate-100 text-slate-700 border-slate-300'
                    : 'bg-blue-50 text-[#4285F4] border-blue-200'
                }`}>
                  {eventStatus === 'READY' ? 'PRE-EVENT (READY)' : activeRound ? `Round ${activeRound.round_number} of ${totalRounds}` : `Round 0 of ${totalRounds}`}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-1">
                {eventStatus === 'READY'
                  ? `EVENT READY (${totalRounds} ROUNDS)`
                  : activeRound
                  ? `ROUND ${activeRound.round_number} OF ${totalRounds}`
                  : `ROUND CONTROL (${totalRounds} ROUNDS)`}
              </h1>
            </div>

            {/* Main Action Buttons */}
            {eventStatus !== 'EVENT_ENDED' && (
              <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap">
                {/* Pre-Event State: Start Event button */}
                {eventStatus === 'READY' && (
                  <button
                    onClick={handleStartEvent}
                    className="bg-[#34A853] hover:bg-[#2d9448] text-white font-black text-xs py-2.5 px-4 rounded-xl flex items-center gap-2 shadow-md hover:scale-105 active:scale-95 transition-all"
                  >
                    <PlayCircle className="w-4 h-4" />
                    START EVENT
                  </button>
                )}

                {/* 1. Stop Round & Enter Marks button */}
                {activeRound && eventStatus === 'ROUND_ACTIVE' && (
                  <button
                    onClick={handleStopRound}
                    className="bg-[#EA4335] hover:bg-[#d93025] text-white font-bold text-xs py-2.5 px-4 rounded-xl flex items-center gap-1.5 shadow-sm transition-all"
                  >
                    <PauseCircle className="w-4 h-4" />
                    STOP ROUND {activeRound.round_number} & ENTER MARKS
                  </button>
                )}

                {/* 2. When All Planned Rounds are Completed (e.g. 3 of 3 scored) -> Show Completed Badge & End Event Action */}
                {eventStatus !== 'READY' && activeRound && activeRound.round_number >= totalRounds && allTeamsScored && (
                  <div className="flex items-center gap-2">
                    <span className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 font-black text-xs font-mono flex items-center gap-1.5 shadow-sm">
                      <CheckCircle className="w-4 h-4 text-[#34A853]" />
                      ALL {totalRounds} OF {totalRounds} ROUNDS COMPLETED
                    </span>
                    <button
                      onClick={() => setShowEndEventModal(true)}
                      className="bg-[#EA4335] hover:bg-[#d93025] text-white font-black text-xs py-2.5 px-5 rounded-xl flex items-center gap-2 shadow-md hover:scale-105 active:scale-95 transition-all animate-pulse"
                    >
                      <Trophy className="w-4 h-4 text-yellow-300" />
                      FINALIZE & END EVENT
                    </button>
                  </div>
                )}

                {/* 3. Start Next Round button (Only shown if there are remaining planned rounds) */}
                {eventStatus !== 'READY' && (!activeRound || (activeRound.round_number < totalRounds)) && (
                  <button
                    onClick={() => {
                      if (!activeRound) {
                        setShowNewRoundModal(true);
                        return;
                      }
                      if (!allTeamsScored) {
                        setErrorMsg(`Cannot start next round! Marks must be entered for all ${allTeams.length} teams first (${scores.length} of ${allTeams.length} scored).`);
                        return;
                      }
                      setShowNewRoundModal(true);
                    }}
                    disabled={!!activeRound && !allTeamsScored}
                    className={`flex items-center gap-2 text-xs py-2.5 px-4 rounded-xl font-bold transition-all shadow-sm ${
                      !activeRound || allTeamsScored
                        ? 'btn-gdg-blue hover:scale-105'
                        : 'bg-slate-200 text-slate-400 cursor-not-allowed border border-slate-300'
                    }`}
                    title={!activeRound || allTeamsScored ? 'Start next round' : 'Enter marks for all teams first to unlock next round'}
                  >
                    {activeRound && !allTeamsScored ? <Lock className="w-4 h-4" /> : <PlayCircle className="w-4 h-4" />}
                    {activeRound ? `START ROUND ${activeRound.round_number + 1} OF ${totalRounds}` : 'START ROUND 1'}
                  </button>
                )}

                {/* 4. End Event (Shown before all rounds complete if admin wants to finish early) */}
                {eventStatus !== 'READY' && (!activeRound || activeRound.round_number < totalRounds || !allTeamsScored) && (
                  <button
                    onClick={() => setShowEndEventModal(true)}
                    className="btn-gdg-red text-xs py-2.5 px-4 flex items-center gap-1.5"
                  >
                    <StopCircle className="w-4 h-4" />
                    END EVENT
                  </button>
                )}

                {/* Lock Round Control Button */}
                <button
                  onClick={handleLockPage}
                  className="p-2.5 rounded-xl border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50 text-xs font-bold flex items-center gap-1"
                  title="Lock Round Control Access"
                >
                  <Lock className="w-3.5 h-3.5" /> Lock
                </button>
              </div>
            )}
          </div>

          {/* Alerts */}
          {errorMsg && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-2.5 font-bold animate-fadeIn">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-sm flex items-center gap-2.5 font-bold shadow-sm animate-fadeIn">
              <CheckCircle className="w-5 h-5 text-[#34A853] flex-shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Pre-Event Notice when Competition is Reset / Ready */}
          {eventStatus === 'READY' && (
            <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-100 text-[#4285F4] flex items-center justify-center font-bold">
                  <Rocket className="w-5 h-5 text-[#4285F4]" />
                </div>
                <div>
                  <h4 className="font-extrabold text-slate-900 text-sm">
                    Competition In Pre-Event (READY) State
                  </h4>
                  <p className="text-xs text-slate-600 font-sans">
                    The competition is ready. Click <strong>START EVENT</strong> to begin the live event.
                  </p>
                </div>
              </div>
              <button
                onClick={handleStartEvent}
                className="bg-[#34A853] hover:bg-[#2d9448] text-white font-bold text-xs py-2.5 px-4 rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition-all whitespace-nowrap"
              >
                <PlayCircle className="w-4 h-4" /> START EVENT NOW
              </button>
            </div>
          )}

          {/* Event Ended Banner with Download Text File Action */}
          {eventStatus === 'EVENT_ENDED' && (
            <div className="p-5 rounded-2xl bg-amber-50 border-2 border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-amber-100 border border-amber-300 text-amber-700 flex items-center justify-center font-bold flex-shrink-0">
                  <Trophy className="w-6 h-6 text-amber-600" />
                </div>
                <div>
                  <h4 className="font-black text-slate-900 text-base flex items-center gap-2">
                    EVENT CONCLUDED · WINNERS CROWNED
                  </h4>
                  <p className="text-xs text-slate-600 font-sans mt-0.5">
                    The competition is completed. Standings are locked and published to the live board.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 flex-wrap">
                <button
                  onClick={async () => {
                    try {
                      const res = await api.getLeaderboard();
                      const lb = res?.leaderboard || [];
                      downloadLeaderboardTxt(lb, 'CTRL_SPIN_FINAL_LEADERBOARD.txt');
                    } catch (e) {
                      setErrorMsg('Failed to download leaderboard file.');
                    }
                  }}
                  className="bg-white border-2 border-amber-400 hover:bg-amber-100/50 text-slate-900 font-mono font-bold text-xs py-2.5 px-4 rounded-xl flex items-center gap-2 shadow-sm transition-all active:scale-95"
                >
                  <FileText className="w-4 h-4 text-[#4285F4]" />
                  <span>Download Results (.txt)</span>
                  <Download className="w-4 h-4 text-slate-500" />
                </button>
                <Link
                  to="/leaderboard"
                  className="btn-gdg-blue text-xs py-2.5 px-4 flex items-center gap-1.5 font-bold"
                >
                  <Trophy className="w-4 h-4 text-yellow-300" /> View Live Podium
                </Link>
              </div>
            </div>
          )}

          {/* Total Planned Rounds Config Card (Immediate Real-Time Update) */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-blue-50 text-[#4285F4] flex items-center justify-center">
                <Target className="w-6 h-6 text-[#4285F4]" />
              </div>
              <div>
                <h4 className="font-extrabold text-slate-900 text-base">
                  Competition Round Schedule ({totalRounds} Planned Rounds)
                </h4>
                <p className="text-xs text-slate-500 font-sans">
                  Change the total number of competition rounds at any time based on available schedule/time.
                </p>
              </div>
            </div>

            {/* Interactive Rounds Selector / Stepper */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold text-slate-500 uppercase">
                Planned Rounds:
              </span>
              <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl p-1">
                <button
                  type="button"
                  onClick={() => setTotalRoundsInput(Math.max(1, totalRoundsInput - 1))}
                  className="w-8 h-8 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center font-bold text-slate-700 shadow-sm"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>

                <input
                  type="number"
                  min="1"
                  max="20"
                  value={totalRoundsInput}
                  onChange={(e) => setTotalRoundsInput(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-12 text-center bg-transparent font-black font-mono text-base text-slate-900 focus:outline-none"
                />

                <button
                  type="button"
                  onClick={() => setTotalRoundsInput(totalRoundsInput + 1)}
                  className="w-8 h-8 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center font-bold text-slate-700 shadow-sm"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              {totalRoundsInput !== totalRounds && (
                <button
                  onClick={handleSaveTotalRounds}
                  className="btn-gdg-blue text-xs py-2 px-3.5 flex items-center gap-1.5 shadow-sm"
                >
                  <Save className="w-3.5 h-3.5" /> Update Schedule
                </button>
              )}
            </div>
          </div>

          {/* Round Status Summary Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
              <span className="text-xs font-mono uppercase font-bold text-slate-400">ACTIVE ROUND</span>
              <div className="text-2xl font-black text-slate-900 font-mono mt-1">
                {activeRound ? `ROUND ${activeRound.round_number} OF ${totalRounds}` : `ROUND 0 OF ${totalRounds}`}
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
              <span className="text-xs font-mono uppercase font-bold text-slate-400">WHEEL ALLOCATIONS</span>
              <div className="text-2xl font-black text-[#4285F4] font-mono mt-1">
                {assignments.length} / {allTeams.length} TEAMS
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase font-bold text-slate-400">MARKS ENTERED</span>
                {allTeamsScored ? (
                  <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                    <Check className="w-3 h-3 text-[#34A853]" /> All Scored
                  </span>
                ) : (
                  <span className="text-[10px] font-mono font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 text-amber-700" /> {allTeams.length - scores.length} Pending
                  </span>
                )}
              </div>
              <div className="text-2xl font-black text-[#34A853] font-mono mt-1">
                {scores.length} / {allTeams.length} SCORES
              </div>
            </div>
          </div>

          {/* Validation Status Notice */}
          {activeRound && !allTeamsScored && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Lock className="w-5 h-5 text-[#FBBC04] flex-shrink-0" />
                <div>
                  <span className="font-extrabold text-amber-900 text-sm block">
                    Next Round Locked: Marks Required for All Teams
                  </span>
                  <span className="text-xs text-amber-800">
                    Before starting Round {activeRound.round_number + 1}, enter and lock marks for the remaining {allTeams.length - scores.length} teams.
                  </span>
                </div>
              </div>

              <Link
                to="/admin/scores"
                className="btn-gdg-blue text-xs py-2 px-4 whitespace-nowrap flex items-center justify-center gap-1.5"
              >
                <Edit3 className="w-3.5 h-3.5" /> ENTER REMAINING MARKS
              </Link>
            </div>
          )}

          {/* DISPLAY BOARD LIVE ANNOUNCEMENT & MESSAGE CONTROL */}
          <div className="p-5 sm:p-6 rounded-3xl bg-white border-2 border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-3 gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-[#EA4335]/10 text-[#EA4335] flex items-center justify-center flex-shrink-0">
                  <Megaphone className="w-5 h-5 text-[#EA4335]" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
                    DISPLAY BOARD BROADCAST & ANNOUNCEMENTS
                    <span className="w-2 h-2 rounded-full bg-[#EA4335] animate-ping" />
                  </h3>
                  <p className="text-xs text-slate-500 font-sans">
                    Type and submit custom messages or alerts to display live on the Display Board screen for all participants.
                  </p>
                </div>
              </div>

              {displayMessages.length > 0 && (
                <button
                  type="button"
                  onClick={handleDeleteAllMessages}
                  className="px-3.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-mono font-bold flex items-center gap-1.5 transition-all self-start sm:self-auto shadow-sm"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                  REMOVE ALL MESSAGES ({displayMessages.length})
                </button>
              )}
            </div>

            {/* Message Input Form */}
            <form onSubmit={handleSendMessage} className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <input
                    type="text"
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    placeholder="Type message to display on the User Display Board (e.g. 'Round 2 starting in 2 minutes!')..."
                    className="w-full py-3 px-4 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 font-medium text-sm focus:outline-none focus:ring-2 focus:ring-[#4285F4] focus:bg-white transition-all shadow-inner"
                    disabled={isSendingMessage}
                  />
                  {messageInput && (
                    <button
                      type="button"
                      onClick={() => setMessageInput('')}
                      className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 text-xs font-mono font-bold"
                    >
                      CLEAR
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={!messageInput.trim() || isSendingMessage}
                  className={`px-5 py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-sm whitespace-nowrap ${
                    messageInput.trim() && !isSendingMessage
                      ? 'btn-gdg-blue hover:scale-105 active:scale-95'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed border border-slate-300'
                  }`}
                >
                  <Send className="w-4 h-4" />
                  {isSendingMessage ? 'BROADCASTING...' : 'SUBMIT MESSAGE'}
                </button>
              </div>
            </form>

            {/* Active Messages Feed on Display Board */}
            <div className="space-y-2 pt-1">
              <span className="block text-[11px] font-mono uppercase font-bold text-slate-400">
                ACTIVE DISPLAY BOARD MESSAGES:
              </span>

              {displayMessages.length === 0 ? (
                <div className="p-4 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center text-slate-400 text-xs font-mono">
                  No active messages. Type a message above and press Submit to broadcast it live.
                </div>
              ) : (
                <div className="space-y-2">
                  {displayMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className="p-3.5 rounded-2xl bg-gradient-to-r from-blue-50/70 via-white to-slate-50 border border-blue-200 shadow-sm flex items-center justify-between gap-3"
                    >
                      <div className="space-y-1 flex-1">
                        <div className="flex items-center gap-2 text-[10px] font-mono text-slate-400">
                          <span className="px-2 py-0.5 rounded-md bg-[#4285F4]/10 text-[#4285F4] font-bold uppercase tracking-wider flex items-center gap-1">
                            <Radio className="w-3 h-3 text-[#4285F4]" /> LIVE ON DISPLAY BOARD
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3 text-slate-400" />
                            {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-slate-900 font-bold text-sm sm:text-base tracking-tight">
                          {msg.message}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteMessage(msg.id)}
                        className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        title="Remove this message"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* All Rounds Completed Celebration Notice */}
          {activeRound && allTeamsScored && activeRound.round_number >= totalRounds && (
            <div className="p-5 rounded-2xl bg-emerald-50 border-2 border-emerald-300 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-[#34A853] flex items-center justify-center flex-shrink-0">
                  <Trophy className="w-6 h-6 text-[#34A853]" />
                </div>
                <div>
                  <span className="font-black text-emerald-950 text-base block">
                    All {totalRounds} Planned Rounds Successfully Completed!
                  </span>
                  <span className="text-xs text-emerald-800">
                    All teams have completed their challenges and marks are permanently locked. Click <strong>FINALIZE & END EVENT</strong> to crown the champions on the live leaderboard.
                  </span>
                </div>
              </div>

              <button
                onClick={() => setShowEndEventModal(true)}
                className="bg-[#EA4335] hover:bg-[#d93025] text-white font-black text-xs py-3 px-6 rounded-xl flex items-center justify-center gap-2 shadow-md hover:scale-105 transition-all whitespace-nowrap"
              >
                <Trophy className="w-4 h-4 text-yellow-300" /> FINALIZE & END EVENT
              </button>
            </div>
          )}

          {/* MANUAL GAME ASSIGNMENT (DROPDOWN OVERRIDE / ERROR RECOVERY TOOL) */}
          <div className="p-5 sm:p-6 rounded-3xl bg-white border-2 border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-3 gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-[#4285F4]/10 text-[#4285F4] flex items-center justify-center flex-shrink-0">
                  <Gamepad2 className="w-5 h-5 text-[#4285F4]" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                      MANUAL GAME ALLOCATION (DROPDOWN)
                    </h3>
                    <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#4285F4] text-[10px] font-mono font-bold border border-blue-200">
                      ROUND CONTROL ONLY
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 font-sans">
                    Manually assign or override game challenges for any team using dropdown selection if a spin error occurred or manual allocation is needed.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              {/* Select Team */}
              <div>
                <label className="block text-[11px] font-mono font-bold uppercase text-slate-500 mb-1.5 tracking-wider">
                  1. Select Team:
                </label>
                <select
                  value={selectedManualTeamId}
                  onChange={(e) => {
                    const tId = e.target.value ? Number(e.target.value) : '';
                    setSelectedManualTeamId(tId);
                    if (tId) {
                      const currentAssignment = assignments.find((a: any) => a.team_id === tId);
                      if (currentAssignment?.game_id) {
                        setSelectedManualGameId(currentAssignment.game_id);
                      }
                    }
                  }}
                  className="w-full py-2.5 px-3 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-[#4285F4] focus:bg-white transition-all"
                >
                  <option value="">-- Choose Team ({allTeams.length} teams) --</option>
                  {allTeams.map((team: any) => {
                    const currentAssignment = assignments.find((a: any) => a.team_id === team.id);
                    return (
                      <option key={team.id} value={team.id}>
                        {team.team_name} {currentAssignment ? `(Current: ${currentAssignment.game_name})` : '(Unallocated)'}
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Select Game */}
              <div>
                <label className="block text-[11px] font-mono font-bold uppercase text-slate-500 mb-1.5 tracking-wider">
                  2. Select Game Challenge:
                </label>
                <select
                  value={selectedManualGameId}
                  onChange={(e) => setSelectedManualGameId(e.target.value ? Number(e.target.value) : '')}
                  className="w-full py-2.5 px-3 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-[#4285F4] focus:bg-white transition-all"
                >
                  <option value="">-- Choose Game ({games.length} games) --</option>
                  {games.map((game: any) => (
                    <option key={game.id} value={game.id}>
                      {game.game_name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Assign Button */}
              <div>
                <button
                  type="button"
                  onClick={() => {
                    if (selectedManualTeamId && selectedManualGameId) {
                      handleAssignGame(Number(selectedManualTeamId), Number(selectedManualGameId));
                    }
                  }}
                  disabled={!selectedManualTeamId || !selectedManualGameId || !activeRound || isManualAssigning}
                  className={`w-full py-2.5 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-sm ${
                    selectedManualTeamId && selectedManualGameId && activeRound && !isManualAssigning
                      ? 'btn-gdg-blue hover:scale-105 active:scale-95'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed border border-slate-300'
                  }`}
                >
                  {isManualAssigning ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      ASSIGNING...
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      ASSIGN GAME TO TEAM
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Team Progress Checklist */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black text-slate-900 font-sans flex items-center gap-2">
                <Users className="w-5 h-5 text-[#4285F4]" />
                TEAM ROUND ALLOCATION & SCORE CHECKLIST
              </h2>
              <div className="flex gap-2">
                <Link to="/admin/spin" className="btn-gdg-outline text-xs flex items-center gap-1.5 py-1.5 px-3 font-bold">
                  <Disc className="w-3.5 h-3.5 text-[#EA4335]" /> Wheel Spinner
                </Link>
                <Link to="/admin/scores" className="btn-gdg-blue text-xs flex items-center gap-1.5 py-1.5 px-3">
                  <Edit3 className="w-3.5 h-3.5" /> Score Entry
                </Link>
              </div>
            </div>

            <div className="space-y-2">
              {allTeams.map((team: any) => {
                const hasAssigned = assignedTeamIds.has(team.id);
                const hasScored = scoredTeamIds.has(team.id);
                const assignment = assignments.find((a: any) => a.team_id === team.id);
                const score = scores.find((s: any) => s.team_id === team.id);
                const currentSelectedGameId = inlineSelectedGames[team.id] ?? assignment?.game_id ?? '';

                return (
                  <div
                    key={team.id}
                    className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:border-slate-300 transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-[#4285F4]/10 text-[#4285F4] flex items-center justify-center font-bold text-sm flex-shrink-0">
                        {team.team_name.charAt(0)}
                      </div>
                      <div>
                        <h4 className="font-extrabold text-base text-slate-900">{team.team_name}</h4>
                        <div className="flex items-center gap-2.5 text-xs font-mono text-slate-400 flex-wrap">
                          <span className="flex items-center gap-1">
                            Game: {assignment ? <><Target className="w-3.5 h-3.5 text-[#4285F4]" /> <strong className="text-slate-800">{assignment.game_name}</strong></> : <span className="text-amber-600 font-bold flex items-center gap-1"><AlertCircle className="w-3 h-3 text-amber-600" /> Unassigned</span>}
                          </span>
                          <span>·</span>
                          <span className="flex items-center gap-1">
                            Marks: {score ? <strong className="text-[#34A853]">+{score.points} PTS (Locked)</strong> : <span className="text-amber-600 font-bold flex items-center gap-1"><AlertCircle className="w-3 h-3 text-amber-600" /> Pending</span>}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                      {/* Inline Manual Dropdown Selector */}
                      <div className="flex items-center gap-1.5 bg-slate-50 p-1.5 rounded-xl border border-slate-200">
                        <select
                          value={currentSelectedGameId}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setInlineSelectedGames(prev => ({ ...prev, [team.id]: val }));
                          }}
                          className="text-xs font-semibold py-1 px-2 rounded-lg bg-white border border-slate-200 text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#4285F4]"
                          title="Choose game to assign manually"
                        >
                          <option value="" disabled>-- Select Game --</option>
                          {games.map((g: any) => (
                            <option key={g.id} value={g.id}>
                              {g.game_name}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() => {
                            if (currentSelectedGameId) {
                              handleAssignGame(team.id, Number(currentSelectedGameId));
                            }
                          }}
                          disabled={inlineAssigningTeamId === team.id || !activeRound || !currentSelectedGameId}
                          className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-[#4285F4] text-white text-xs font-mono font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1 shadow-sm"
                          title="Save / assign selected game to this team"
                        >
                          {inlineAssigningTeamId === team.id ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Check className="w-3 h-3" />
                          )}
                          {hasAssigned ? 'Update' : 'Assign'}
                        </button>
                      </div>

                      {/* Spin button or Allocated badge */}
                      {!hasAssigned ? (
                        <Link
                          to="/admin/spin"
                          className="btn-gdg-outline text-xs flex items-center gap-1 py-1.5 px-3 font-bold"
                          title="Spin on Wheel"
                        >
                          <Disc className="w-3.5 h-3.5 text-[#EA4335]" /> SPIN
                        </Link>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full bg-blue-50 text-[#4285F4] border border-blue-200 text-xs font-bold font-mono flex items-center gap-1 whitespace-nowrap">
                          <Check className="w-3 h-3 text-[#4285F4]" /> Allocated
                        </span>
                      )}

                      {/* Marks button */}
                      {!hasScored ? (
                        hasAssigned ? (
                          <Link
                            to="/admin/scores"
                            className="btn-gdg-blue text-xs flex items-center gap-1.5 py-1.5 px-3 whitespace-nowrap"
                          >
                            <Edit3 className="w-3.5 h-3.5" /> ENTER MARKS
                          </Link>
                        ) : (
                          <Link
                            to="/admin/spin"
                            className="btn-gdg-outline text-xs flex items-center gap-1.5 py-1.5 px-3 font-bold whitespace-nowrap"
                          >
                            <Disc className="w-3.5 h-3.5 text-[#EA4335]" /> SPIN FIRST
                          </Link>
                        )
                      ) : (
                        <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold font-mono flex items-center gap-1 whitespace-nowrap">
                          <Lock className="w-3 h-3 text-[#34A853]" /> +{score.points} PTS
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Start New Round Modal */}
          {showNewRoundModal && (
            <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 space-y-4 shadow-xl text-center">
                <div className="w-14 h-14 rounded-2xl bg-blue-50 text-[#4285F4] mx-auto flex items-center justify-center">
                  <PlayCircle className="w-7 h-7" />
                </div>
                <h3 className="text-2xl font-black text-slate-900">
                  {activeRound ? `START ROUND ${activeRound.round_number + 1}?` : 'START ROUND 1?'}
                </h3>
                <p className="text-slate-500 text-sm">
                  {activeRound
                    ? `This will complete Round ${activeRound.round_number} and increment the competition to Round ${activeRound.round_number + 1} of ${totalRounds}.`
                    : `This will initialize and start Round 1 of ${totalRounds}.`}
                </p>
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setShowNewRoundModal(false)}
                    className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleStartRound}
                    className="flex-1 btn-gdg-blue py-2.5 rounded-xl"
                  >
                    Confirm & Start
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* End Event Modal */}
          {showEndEventModal && (
            <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 space-y-4 shadow-xl text-center">
                <div className="w-14 h-14 rounded-2xl bg-rose-50 text-[#EA4335] mx-auto flex items-center justify-center">
                  <StopCircle className="w-7 h-7" />
                </div>
                <h3 className="text-2xl font-black text-slate-900">
                  END EVENT PERMANENTLY?
                </h3>
                <p className="text-slate-500 text-sm">
                  This will finalize all rounds, crown the winner on the live board, and disable new rounds.
                </p>
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setShowEndEventModal(false)}
                    className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleEndEvent}
                    className="flex-1 btn-gdg-red py-2.5 rounded-xl"
                  >
                    End Event
                  </button>
                </div>
              </div>
            </div>
          )}

        </main>
      </div>
    </div>
  );
};
