import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Navbar } from '../components/common/Navbar';
import { api } from '../services/api';
import { getSocket } from '../services/socket';
import { supabase } from '../services/supabase';
import { DisplayMessage } from '../types';
import { Disc, Megaphone, Clock, Radio, Sparkles, MessageSquareOff, Volume2 } from 'lucide-react';

export const PresentationPage: React.FC = () => {
  const [messages, setMessages] = useState<DisplayMessage[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMessages = async (initial = false) => {
    try {
      if (initial) setLoading(true);
      const data = await api.getDisplayMessages();
      setMessages(data || []);
    } catch (e) {
      console.error('Failed to load display board messages:', e);
    } finally {
      if (initial) setLoading(false);
    }
  };

  useEffect(() => {
    fetchMessages(true);

    const socket = getSocket();

    const handleMessagesUpdate = (payload: any) => {
      if (payload?.messages) {
        setMessages(payload.messages);
      } else if (payload?.message) {
        setMessages(prev => [payload.message, ...prev.filter(m => m.id !== payload.message.id)]);
      } else {
        fetchMessages(false);
      }
    };

    const handleMessagesCleared = () => {
      setMessages([]);
    };

    socket.on('DISPLAY_MESSAGE_UPDATED', handleMessagesUpdate);
    socket.on('DISPLAY_MESSAGE_CLEARED', handleMessagesCleared);

    // Supabase Realtime Channel
    const channel = supabase
      .channel('display-board-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'display_messages' }, () => {
        fetchMessages(false);
      })
      .subscribe();

    // Cross-tab Broadcast Channel
    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel('ctrl_spin_realtime');
      bc.onmessage = () => fetchMessages(false);
    } catch (e) {}

    // Polling heartbeat every 3 seconds for consistency
    const intervalId = setInterval(() => fetchMessages(false), 3000);

    return () => {
      socket.off('DISPLAY_MESSAGE_UPDATED', handleMessagesUpdate);
      socket.off('DISPLAY_MESSAGE_CLEARED', handleMessagesCleared);
      supabase.removeChannel(channel);
      if (bc) bc.close();
      clearInterval(intervalId);
    };
  }, []);

  const formatTiming = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      });
    } catch (e) {
      return '';
    }
  };

  const formatDate = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleDateString([], {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    } catch (e) {
      return '';
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-slate-900 select-none">
      <Navbar />

      {/* Main Display Board Container */}
      <div className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-6 flex flex-col justify-between">
        
        {/* Presentation Top Header Bar */}
        <header className="flex items-center justify-between border-b border-slate-200 pb-4 w-full">
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="w-11 h-11 sm:w-13 sm:h-13 rounded-2xl bg-gradient-to-tr from-[#4285F4] via-[#EA4335] to-[#FBBC04] p-[2px] shadow-sm flex-shrink-0">
              <div className="w-full h-full bg-white rounded-[13px] sm:rounded-[15px] flex items-center justify-center">
                <Disc className="w-6 h-6 sm:w-7 sm:h-7 text-[#4285F4] animate-spin-slow" />
              </div>
            </div>
            <div>
              <h1 className="text-xl sm:text-3xl font-black tracking-tight text-slate-900 font-sans">
                GDG <span className="text-[#4285F4]">CTRL</span><span className="text-[#EA4335]">+</span><span className="text-[#FBBC04]">SPIN</span>
              </h1>
              <span className="text-[10px] sm:text-xs uppercase font-mono tracking-widest text-slate-400 font-bold block">
                OFFICIAL DISPLAY BOARD & LIVE ANNOUNCEMENTS
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3.5 py-1.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-sm">
              <Radio className="w-3.5 h-3.5 text-[#EA4335] animate-pulse" />
              LIVE DISPLAY
            </span>
          </div>
        </header>

        {/* Main Display Board Content Area */}
        <main className="flex-1 my-8 flex flex-col items-center justify-center max-w-4xl w-full mx-auto">
          {loading ? (
            <div className="text-center space-y-3 py-12">
              <div className="w-12 h-12 border-4 border-[#4285F4]/30 border-t-[#4285F4] rounded-full animate-spin mx-auto" />
              <p className="text-sm font-mono text-slate-400 uppercase tracking-widest font-bold">
                Connecting to Display Board...
              </p>
            </div>
          ) : messages.length === 0 ? (
            /* NO MESSAGES STATE */
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
              className="text-center space-y-4 max-w-lg p-10 rounded-3xl bg-white/80 border-2 border-slate-200 shadow-sm backdrop-blur-sm"
            >
              <div className="w-20 h-20 mx-auto rounded-3xl bg-slate-100 border border-slate-200 text-slate-400 flex items-center justify-center">
                <MessageSquareOff className="w-10 h-10 stroke-[1.5]" />
              </div>
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-500 font-mono font-bold text-xs uppercase tracking-widest">
                  DISPLAY BOARD STATUS
                </span>
                <h2 className="text-3xl sm:text-4xl font-black text-slate-800 tracking-tight">
                  NO MESSAGES
                </h2>
              </div>
              <p className="text-slate-500 text-sm font-sans max-w-md mx-auto">
                There are currently no active announcements or broadcast messages. Stay tuned for live updates from Round Control.
              </p>
            </motion.div>
          ) : (
            /* ACTIVE BROADCAST MESSAGES DISPLAY (WELL ALIGNED & WITH TIMING) */
            <div className="w-full space-y-6">
              <div className="text-center">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#EA4335]/10 border border-[#EA4335]/30 text-[#EA4335] text-xs font-mono font-black uppercase tracking-widest shadow-sm">
                  <Megaphone className="w-4 h-4 text-[#EA4335] animate-bounce" />
                  LIVE ANNOUNCEMENT{messages.length > 1 ? 'S' : ''}
                </div>
              </div>

              <div className="space-y-5">
                <AnimatePresence>
                  {messages.map((msg, index) => (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 30, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -20, scale: 0.95 }}
                      transition={{ duration: 0.4, delay: index * 0.08 }}
                      className={`relative rounded-3xl p-6 sm:p-10 border-2 shadow-card-soft text-center overflow-hidden transition-all duration-300 ${
                        index === 0
                          ? 'bg-gradient-to-b from-white via-white to-blue-50/40 border-[#4285F4] ring-4 ring-[#4285F4]/10'
                          : 'bg-white border-slate-200'
                      }`}
                    >
                      {/* Top Timing Badge */}
                      <div className="flex items-center justify-center gap-3 mb-4 flex-wrap">
                        <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-700 text-xs font-mono font-bold tracking-wider">
                          <Clock className="w-3.5 h-3.5 text-[#4285F4]" />
                          TIMING: {formatTiming(msg.created_at)}
                        </div>
                        <span className="text-slate-300 font-mono text-xs">•</span>
                        <div className="text-xs font-mono text-slate-400 font-semibold">
                          {formatDate(msg.created_at)}
                        </div>
                      </div>

                      {/* Prominent Message Body */}
                      <div className="max-w-3xl mx-auto py-2">
                        <p className={`font-black tracking-tight leading-relaxed ${
                          index === 0
                            ? 'text-2xl sm:text-4xl text-slate-900'
                            : 'text-xl sm:text-2xl text-slate-800'
                        }`}>
                          {msg.message}
                        </p>
                      </div>

                      {/* Google Colors Decorative Bottom Stripe */}
                      {index === 0 && (
                        <div className="absolute bottom-0 inset-x-0 h-1.5 bg-gradient-to-r from-[#4285F4] via-[#EA4335] via-[#FBBC04] to-[#34A853]" />
                      )}
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          )}
        </main>

        {/* Footer */}
        <footer className="text-center text-xs font-mono text-slate-400 border-t border-slate-200 pt-4 flex items-center justify-between">
          <span>GDG CTRL+SPIN CHAMPIONSHIP</span>
          <span className="flex items-center gap-1 text-slate-500 font-bold">
            <Sparkles className="w-3.5 h-3.5 text-[#FBBC04]" /> REALTIME DISPLAY SYNCHRONIZED
          </span>
        </footer>

      </div>
    </div>
  );
};

