import React from 'react';

interface GDGLoadingAnimationProps {
  message?: string;
  subMessage?: string;
  fullScreen?: boolean;
  size?: number;
}

export const GDGLoadingAnimation: React.FC<GDGLoadingAnimationProps> = ({
  message = 'CONNECTING TO GDG CTRL+SPIN...',
  subMessage = 'Loading live data, challenges & rankings...',
  fullScreen = true,
  size = 160
}) => {
  return (
    <div
      className={`flex flex-col items-center justify-center select-none ${
        fullScreen
          ? 'min-h-[65vh] w-full px-4 py-12'
          : 'w-full py-8'
      }`}
    >
      {/* GDG Sticker GIF Container */}
      <div className="relative flex items-center justify-center">
        <div 
          className="relative flex items-center justify-center"
          style={{ width: size, height: size }}
        >
          <img
            src="/GDG-Sticker.gif"
            alt="GDG Loading Animation"
            className="w-full h-full object-contain select-none pointer-events-none"
            loading="eager"
          />
        </div>
      </div>

      {/* Loading Information & Animated Indicator */}
      {(message || subMessage) && (
        <div className="text-center space-y-2 max-w-md mx-auto mt-6">
          {message && (
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#4285F4]/10 border border-[#4285F4]/30 text-[#4285F4] text-xs font-mono font-black uppercase tracking-widest shadow-sm">
              <span className="w-2 h-2 rounded-full bg-[#4285F4] animate-ping" />
              {message}
            </div>
          )}

          {subMessage && (
            <p className="text-slate-500 text-xs sm:text-sm font-sans px-2">
              {subMessage}
            </p>
          )}

          {/* Animated 4-Color GDG Progress Bar */}
          <div className="w-48 sm:w-56 h-1.5 bg-slate-200 rounded-full mx-auto overflow-hidden relative mt-3">
            <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-[#4285F4] via-[#EA4335] via-[#FBBC04] to-[#34A853] animate-pulse rounded-full" />
          </div>
        </div>
      )}
    </div>
  );
};

export default GDGLoadingAnimation;
