import React from 'react';
import { PreviewEntry } from '../../types';
import { TrendingUp, TrendingDown, Minus, CheckCircle, ArrowRight, X } from 'lucide-react';

interface LeaderboardPreviewModalProps {
  roundNumber: number;
  preview: PreviewEntry[];
  isOpen: boolean;
  onClose: () => void;
  onSubmit: () => void;
  isSubmitting: boolean;
}

export const LeaderboardPreviewModal: React.FC<LeaderboardPreviewModalProps> = ({
  roundNumber,
  preview,
  isOpen,
  onClose,
  onSubmit,
  isSubmitting
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <div className="w-full max-w-3xl glass-panel border border-cyan-500/40 rounded-3xl shadow-[0_0_50px_rgba(0,240,255,0.2)] overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Modal Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-900/60">
          <div>
            <span className="text-xs font-mono uppercase tracking-widest text-cyan-400 font-bold">
              PREVIEW SCORE IMPACT
            </span>
            <h2 className="text-2xl font-black text-white">
              Round {roundNumber} Leaderboard Preview
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content / Rank Comparison Table */}
        <div className="p-6 overflow-y-auto space-y-3 flex-1">
          <div className="grid grid-cols-12 text-xs font-mono uppercase font-bold text-slate-400 pb-2 border-b border-slate-800 px-3">
            <div className="col-span-1">CURRENT</div>
            <div className="col-span-1">NEW</div>
            <div className="col-span-4">TEAM</div>
            <div className="col-span-2 text-right">PREV TOTAL</div>
            <div className="col-span-2 text-right">ROUND PTS</div>
            <div className="col-span-2 text-right">NEW TOTAL</div>
          </div>

          {preview.map((item) => (
            <div
              key={item.teamId}
              className="grid grid-cols-12 items-center p-3 rounded-xl bg-slate-900/80 border border-slate-800/80 hover:border-cyan-500/30 text-sm"
            >
              <div className="col-span-1 font-mono font-bold text-slate-400">
                #{item.currentRank}
              </div>

              <div className="col-span-1 flex items-center gap-1 font-mono font-extrabold text-cyan-400">
                #{item.newRank}
                {item.rankDelta > 0 && (
                  <span className="text-emerald-400 text-xs flex items-center">
                    <TrendingUp className="w-3.5 h-3.5" />+{item.rankDelta}
                  </span>
                )}
                {item.rankDelta < 0 && (
                  <span className="text-rose-400 text-xs flex items-center">
                    <TrendingDown className="w-3.5 h-3.5" />{item.rankDelta}
                  </span>
                )}
              </div>

              <div className="col-span-4 font-bold text-white">
                {item.teamName}
              </div>

              <div className="col-span-2 text-right font-mono text-slate-400">
                {item.currentTotal}
              </div>

              <div className="col-span-2 text-right font-mono text-emerald-400 font-bold">
                +{item.currentRoundPoints}
              </div>

              <div className="col-span-2 text-right font-mono font-extrabold text-cyan-400">
                {item.newTotal}
              </div>
            </div>
          ))}
        </div>

        {/* Modal Action Footer */}
        <div className="p-6 border-t border-slate-800 bg-slate-950 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl border border-slate-700 bg-slate-900 text-slate-300 font-bold hover:bg-slate-800 transition-all text-sm"
          >
            ← BACK TO SCORES
          </button>

          <button
            onClick={onSubmit}
            disabled={isSubmitting}
            className="btn-neon-cyan flex items-center gap-2 text-sm"
          >
            <CheckCircle className="w-4 h-4" />
            {isSubmitting ? 'SUBMITTING SCORES...' : 'SUBMIT ROUND SCORES'}
          </button>
        </div>

      </div>
    </div>
  );
};
