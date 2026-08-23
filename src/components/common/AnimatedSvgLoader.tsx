import React from 'react';

interface AnimatedSvgLoaderProps {
  message?: string;
  subMessage?: string;
  fullScreen?: boolean;
  size?: number;
}

export const AnimatedSvgLoader: React.FC<AnimatedSvgLoaderProps> = ({
  message = 'CONNECTING TO GDG CTRL+SPIN...',
  subMessage = 'Loading your team challenges, round allocation & live standing...',
  fullScreen = true,
  size = 120
}) => {
  return (
    <div
      className={`flex flex-col items-center justify-center select-none ${
        fullScreen
          ? 'min-h-[65vh] w-full px-4 py-12'
          : 'w-full py-8'
      }`}
    >
      {/* Animated SVG Graphic */}
      <div 
        className="relative flex items-center justify-center p-4 rounded-3xl bg-white/60 backdrop-blur-md border border-slate-200/80 shadow-card-soft filter drop-shadow-[0_10px_25px_rgba(66,133,244,0.15)]"
        style={{ width: size + 40, height: size + 40 }}
      >
        <svg
          viewBox="0 0 100 100"
          width={size}
          height={size}
          xmlns="http://www.w3.org/2000/svg"
          className="overflow-visible"
        >
          <style>{`
            .svg-loader-segment {
              transform-origin: 50px 50px;
              animation: gdg-spin 2s cubic-bezier(0.5, 0, 0.5, 1) infinite;
            }
            .svg-loader-blue { fill: #4285F4; animation-delay: 0s; }
            .svg-loader-red { fill: #EA4335; animation-delay: 0.1s; }
            .svg-loader-yellow { fill: #FBBC04; animation-delay: 0.2s; }
            .svg-loader-green { fill: #34A853; animation-delay: 0.3s; }
            
            @keyframes gdg-spin {
              0% { transform: rotate(0deg) scale(1); opacity: 1; }
              50% { transform: rotate(180deg) scale(0.8); opacity: 0.7; }
              100% { transform: rotate(360deg) scale(1); opacity: 1; }
            }
            
            .svg-loader-container {
              animation: gdg-rotate-all 4s linear infinite;
              transform-origin: 50px 50px;
            }
            
            @keyframes gdg-rotate-all {
              from { transform: rotate(0deg); }
              to { transform: rotate(360deg); }
            }
          `}</style>
          <g className="svg-loader-container">
            <path className="svg-loader-segment svg-loader-blue" d="M50 50 L50 10 A40 40 0 0 1 90 50 Z" />
            <path className="svg-loader-segment svg-loader-red" d="M50 50 L90 50 A40 40 0 0 1 50 90 Z" />
            <path className="svg-loader-segment svg-loader-yellow" d="M50 50 L50 90 A40 40 0 0 1 10 50 Z" />
            <path className="svg-loader-segment svg-loader-green" d="M50 50 L10 50 A40 40 0 0 1 50 10 Z" />
          </g>
          <circle cx="50" cy="50" fill="white" r="9" className="shadow-sm" />
          <circle cx="50" cy="50" fill="#202124" r="3" />
        </svg>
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

          {/* Animated 4-Color Progress Bar */}
          <div className="w-48 sm:w-56 h-1.5 bg-slate-200 rounded-full mx-auto overflow-hidden relative mt-3">
            <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-[#4285F4] via-[#EA4335] via-[#FBBC04] to-[#34A853] animate-pulse rounded-full" />
          </div>
        </div>
      )}
    </div>
  );
};

export default AnimatedSvgLoader;
