import React, { useState, useEffect, useRef, useCallback } from 'react';

export interface DayNightSwitchProps {
  checked: boolean;
  onChange: (checked: boolean, origin?: {
    x: number;
    y: number;
    element?: HTMLElement | null;
    track?: HTMLElement | null;
    thumb?: HTMLElement | null;
  }) => void;
  id?: string;
  className?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

/**
 * Uiverse.io Neumorphic 3D Dual-Indicator Toggle Switch
 * Converted to a reactive, accessible, and responsive component.
 * Features tactile recessed lighting, metallic dual-surface button, and full theme integration.
 */
export const DayNightSwitch = React.memo(function DayNightSwitch({
  checked,
  onChange,
  id = "theme-toggle-switch",
  className = "",
  size = "sm"
}: DayNightSwitchProps) {
  const switchRef = useRef<HTMLLabelElement | null>(null);
  const buttonRef = useRef<HTMLDivElement | null>(null);

  const triggerToggle = useCallback((nextVal: boolean) => {
    let origin: {
      x: number;
      y: number;
      element?: HTMLElement | null;
      track?: HTMLElement | null;
      thumb?: HTMLElement | null;
    } = {
      x: window.innerWidth / 2,
      y: window.innerHeight / 2,
      element: switchRef.current,
      track: switchRef.current,
      thumb: buttonRef.current
    };

    if (buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      origin.x = rect.left + rect.width / 2;
      origin.y = rect.top + rect.height / 2;
    } else if (switchRef.current) {
      const rect = switchRef.current.getBoundingClientRect();
      origin.x = rect.left + rect.width / 2;
      origin.y = rect.top + rect.height / 2;
    }

    onChange(nextVal, origin);
  }, [onChange]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    triggerToggle(e.target.checked);
  };

  return (
    <div className={`neumorphic-container size-${size} ${className}`}>
      <label
        ref={switchRef}
        htmlFor={id}
        className="neumorphic-switch switch-track"
        tabIndex={0}
        role="switch"
        aria-checked={checked}
        title={checked ? "Switch to Day Mode" : "Switch to Night Mode"}
        onKeyDown={(e) => {
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            triggerToggle(!checked);
          }
        }}
      >
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={handleChange}
          className="neumorphic-togglesw"
          tabIndex={-1}
        />
        <div className="neumorphic-indicator left" />
        <div className="neumorphic-indicator right" />
        <div ref={buttonRef} className="neumorphic-button switch-thumb" />
      </label>
    </div>
  );
});

export default DayNightSwitch;
