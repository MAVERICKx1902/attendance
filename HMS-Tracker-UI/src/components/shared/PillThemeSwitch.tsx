import React from 'react';
import { Sun, Moon } from 'lucide-react';

export interface PillThemeSwitchProps {
  checked: boolean; // true = dark mode, false = light mode
  onChange: (toDark: boolean, origin?: { x: number; y: number; element?: HTMLElement | null }) => void;
  id?: string;
  className?: string;
}

export const PillThemeSwitch: React.FC<PillThemeSwitchProps> = ({
  checked,
  onChange,
  id = 'modern-login-theme-switch',
  className = ''
}) => {
  const switchRef = React.useRef<HTMLButtonElement | null>(null);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    const nextVal = !checked;
    let origin: { x: number; y: number; element?: HTMLElement | null } | undefined;
    if (switchRef.current) {
      const rect = switchRef.current.getBoundingClientRect();
      origin = {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
        element: switchRef.current
      };
    }
    onChange(nextVal, origin);
  };

  return (
    <button
      ref={switchRef}
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      title={checked ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      onClick={handleClick}
      className={`relative inline-flex items-center w-[38px] h-[18px] rounded-full transition-colors duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 select-none cursor-pointer p-[2px] ${
        checked
          ? 'bg-[#1e1b2e] border border-white/20 shadow-inner'
          : 'bg-[#e2e8f0] border border-slate-300 shadow-inner'
      } ${className}`}
    >
      {/* Sliding Thumb */}
      <span
        className={`pointer-events-none flex items-center justify-center w-[14px] h-[14px] rounded-full shadow-md transform transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
          checked
            ? 'translate-x-[20px] bg-[#2d2847] text-amber-200 border border-white/10'
            : 'translate-x-0 bg-white text-amber-500 border border-black/5'
        }`}
      >
        {checked ? (
          <Moon className="w-[8px] h-[8px] fill-current" />
        ) : (
          <Sun className="w-[8px] h-[8px] fill-current" />
        )}
      </span>
    </button>
  );
};

export default PillThemeSwitch;
