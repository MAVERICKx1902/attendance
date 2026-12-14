import React, { useState, useEffect, useRef } from 'react';

interface MinimalBottomLoaderProps {
  label?: string;
  onComplete?: () => void;
}

export const MinimalBottomLoader: React.FC<MinimalBottomLoaderProps> = ({
  label = "Loading Application",
  onComplete
}) => {
  const [progress, setProgress] = useState(0);
  const [isFading, setIsFading] = useState(false);
  const isCompletedRef = useRef(false);

  useEffect(() => {
    let current = 0;
    // Smooth natural increments completing in ~600-750ms
    const interval = setInterval(() => {
      const increment = Math.floor(Math.random() * 5) + 3;
      current = Math.min(100, current + increment);
      setProgress(current);

      if (current >= 100) {
        clearInterval(interval);
        if (!isCompletedRef.current) {
          isCompletedRef.current = true;
          // Hold briefly at 100%, then initiate smooth fade out
          setTimeout(() => {
            setIsFading(true);
            setTimeout(() => {
              if (onComplete) {
                onComplete();
              }
            }, 300);
          }, 150);
        }
      }
    }, 24);

    return () => clearInterval(interval);
  }, [onComplete]);

  return (
    <div
      className={`fixed inset-0 z-[99999] flex flex-col justify-between bg-[#e8edf5] dark:bg-[#0b0f19] text-slate-800 dark:text-slate-200 select-none pointer-events-auto transition-opacity duration-300 ${
        isFading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{ willChange: "opacity", transform: "translateZ(0)" }}
    >
      {/* Centered Minimal Label matching login screen font & color */}
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tracking-widest uppercase font-medium">
            {label}
          </span>
        </div>
      </div>

      {/* Bottom Loading Bar matching Login theme colors & sapphire blue */}
      <div className="w-full bg-white/80 dark:bg-[#111726]/85 backdrop-blur-md border-t border-slate-200/80 dark:border-white/10 px-6 py-4 flex items-center justify-between gap-6 shadow-sm">
        {/* Full-width loading track */}
        <div className="flex-1 h-[3px] bg-slate-200/90 dark:bg-slate-800/90 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-150 ease-out"
            style={{
              width: `${progress}%`,
              background: 'var(--theme-loader-gradient, linear-gradient(90deg, #304FFE 0%, #3b5bfd 100%))',
              boxShadow: '0 0 10px var(--theme-accent-glow, rgba(48, 79, 254, 0.45))'
            }}
          />
        </div>
        {/* Percentage counter */}
        <div className="font-mono text-xs font-semibold text-slate-600 dark:text-slate-300 w-10 text-right">
          <span>{progress}%</span>
        </div>
      </div>
    </div>
  );
};

export default MinimalBottomLoader;

