import React from 'react';
import { PreviewEntry } from '../../types';
import { TrendingUp, TrendingDown, Minus, CheckCircle, ArrowRight, X } from 'lucide-react';

interface LeaderboardPreviewModalProps {
  data: {
    roundNumber: number;
    preview: PreviewEntry[];
  };
  onClose: () => void;
  onConfirm: () => void;
}

export const LeaderboardPreviewModal: React.FC<LeaderboardPreviewModalProps> = ({
  data,
  onClose,
  onConfirm
}) => {
  const { roundNumber, preview } = data;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
      <div className="w-full max-w-3xl bg-white border border-slate-200 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Modal Header */}
        <div className="p-6 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <span className="text-xs font-mono uppercase tracking-widest text-[#4285F4] font-bold">
              PREVIEW SCORE IMPACT
            </span>
            <h2 className="text-2xl font-black text-slate-900">
              Round {roundNumber} Leaderboard Preview
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-slate-200 text-slate-400 hover:text-slate-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content / Rank Comparison Table */}
        <div className="p-6 overflow-y-auto space-y-3 flex-1">
          <div className="grid grid-cols-12 text-xs font-mono uppercase font-bold text-slate-400 pb-2 border-b border-slate-200 px-3">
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
              className="grid grid-cols-12 items-center p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm"
            >
              <div className="col-span-1 font-mono font-bold text-slate-400">
                #{item.currentRank}
              </div>

              <div className="col-span-1 flex items-center gap-1 font-mono font-extrabold text-[#4285F4]">
                #{item.newRank}
                {item.rankDelta > 0 && (
                  <span className="text-[#34A853] text-xs flex items-center">
                    <TrendingUp className="w-3.5 h-3.5" />+{item.rankDelta}
                  </span>
                )}
                {item.rankDelta < 0 && (
                  <span className="text-[#EA4335] text-xs flex items-center">
                    <TrendingDown className="w-3.5 h-3.5" />{item.rankDelta}
                  </span>
                )}
              </div>

              <div className="col-span-4 font-bold text-slate-900">
                {item.teamName}
              </div>

              <div className="col-span-2 text-right font-mono text-slate-500">
                {item.currentTotal}
              </div>

              <div className="col-span-2 text-right font-mono text-[#34A853] font-bold">
                +{item.currentRoundPoints}
              </div>

              <div className="col-span-2 text-right font-mono font-extrabold text-[#4285F4]">
                {item.newTotal}
              </div>
            </div>
          ))}
        </div>

        {/* Modal Action Footer */}
        <div className="p-6 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 font-bold hover:bg-slate-100 transition-all text-sm"
          >
            ← Back to Scores
          </button>

          <button
            onClick={onConfirm}
            className="btn-gdg-blue flex items-center gap-2 text-sm"
          >
            <CheckCircle className="w-4 h-4" />
            Submit Round Scores
          </button>
        </div>

      </div>
    </div>
  );
};
