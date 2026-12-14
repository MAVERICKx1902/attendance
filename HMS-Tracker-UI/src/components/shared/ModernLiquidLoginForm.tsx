// @ts-nocheck
import React, { useEffect, useRef, useState } from 'react';
import { getCurrentColorTheme, setColorTheme, applyThemeCSS } from '../../utils/themeManager';

export interface ModernLiquidLoginFormProps {
  loginForm?: { email: string; password: string };
  setLoginForm?: React.Dispatch<React.SetStateAction<{ email: string; password: string }>>;
  loginError?: string;
  setLoginError?: React.Dispatch<React.SetStateAction<string>>;
  handleLogin?: (creds?: { email?: string; password?: string }) => void;
  showPassword?: boolean;
  setShowPassword?: React.Dispatch<React.SetStateAction<boolean>>;
  isDark?: boolean;
  toggleTheme?: (val: boolean, origin?: { x: number; y: number }) => void;
  showToast?: (msg: any, type?: string) => void;
}

const EMBEDDED_CSS = `
:root {
      --accent-primary: #be123c;
      --accent-light: #f43f5e;
      --accent-dark: #1f050b;
      --accent-glow: rgba(190, 18, 60, 0.42);
      --accent-border: rgba(244, 63, 94, 0.55);
      --accent-shadow-light: rgba(114, 14, 34, 0.40);
      --bg-dark: #080608;
      --card-dark: #0f0a0d;
      --card-border-dark: #23181e;
      --input-dark: #160f13;
      --input-border-dark: #2b1d24;
      --bg-light: #f3eef0;
      --card-light: #ffffff;
      --card-border-light: #e4d8dd;
      --btn-light-top: #3a0916;
      --btn-light-bottom: #1d040b;
      --btn-light-hover-top: #520d20;
      --btn-light-hover-bottom: #2a0610;
      --link-dark: #fb7185;
      --link-light: #9e1b32;
      --panel-fallback-bg: radial-gradient(circle at 35% 30%, #9e1b32 0%, #4c0918 65%, #1d040a 100%);
    }

    * {
      box-sizing: border-box;
    }

    html,
    body {
      margin: 0;
      padding: 0;
      width: 100%;
      min-height: 100vh;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
      transition: background-color 1.8s cubic-bezier(0.16, 1, 0.3, 1), color 1.8s cubic-bezier(0.16, 1, 0.3, 1);
    }

    body.theme-dark,
    html.dark body {
      background-color: var(--bg-dark);
      color: #f8f2f4;
    }

    body.theme-light,
    html:not(.dark) body {
      background-color: var(--bg-light);
      color: #190d11;
    }

    /* Main Outer Split-Card */
    .login-card {
      transition: background-color 1.8s cubic-bezier(0.16, 1, 0.3, 1), border-color 1.8s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 1.8s cubic-bezier(0.16, 1, 0.3, 1);
    }

    body.theme-dark .login-card,
    html.dark .login-card {
      background-color: var(--card-dark);
      border: 1px solid var(--card-border-dark);
      box-shadow: 0 28px 70px -15px rgba(0, 0, 0, 0.78), 0 0 0 1px rgba(255, 255, 255, 0.02);
    }

    body.theme-light .login-card,
    html:not(.dark) .login-card {
      background-color: var(--card-light);
      border: 1px solid var(--card-border-light);
      box-shadow: 0 24px 60px -12px rgba(25, 28, 38, 0.11), 0 4px 20px rgba(25, 28, 38, 0.05);
    }

    /* Left Inset Water Basin Panel */
    .liquid-panel {
      position: relative;
      overflow: hidden;
      background: var(--panel-fallback-bg);
      box-shadow:
        inset 0 0 0 1px rgba(255, 225, 235, 0.22),
        inset 0 2px 18px rgba(255, 210, 225, 0.14),
        inset 0 -18px 36px rgba(10, 4, 12, 0.55);
      cursor: crosshair;
      touch-action: none;
    }

    .liquid-panel {
      position: relative;
      overflow: hidden;
      box-shadow:
        inset 0 0 0 1px rgba(255, 225, 235, 0.22),
        inset 0 2px 18px rgba(255, 210, 225, 0.14),
        inset 0 -18px 36px rgba(10, 4, 12, 0.55);
      cursor: crosshair;
      touch-action: none;
      transition: background 0.45s ease;
    }

    .liquid-panel canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      display: block;
    }

    #brandOverlay {
      position: relative;
      z-index: 10;
      display: flex;
      flex-direction: column;
      align-items: center;
      pointer-events: none;
      transition: transform 0.2s ease-out;
    }

    /* Subtle Meniscus Glass Rim Overlay */
    .liquid-panel::after {
      content: '';
      position: absolute;
      inset: 0;
      border-radius: inherit;
      pointer-events: none;
      box-shadow:
        inset 0 1px 1px rgba(255, 235, 242, 0.32),
        inset 0 -1px 2px rgba(14, 4, 12, 0.65);
      z-index: 5;
    }

    /* Frosted 'Welcome to' Pill */
    .welcome-pill {
      background: linear-gradient(135deg, rgba(255, 240, 245, 0.22) 0%, rgba(255, 220, 232, 0.11) 100%);
      border: 1px solid rgba(255, 234, 240, 0.34);
      backdrop-filter: blur(14px) saturate(135%);
      -webkit-backdrop-filter: blur(14px) saturate(135%);
      box-shadow:
        0 6px 20px rgba(15, 5, 12, 0.24),
        inset 0 1px 0 rgba(255, 255, 255, 0.35);
    }

    /* Brand Heading & Script Wordmark */
    .brand-heading {
      font-family: 'Plus Jakarta Sans', 'Inter', sans-serif;
      text-shadow:
        0 6px 28px rgba(15, 5, 12, 0.52),
        0 2px 6px rgba(10, 4, 10, 0.38),
        0 0 1px rgba(255, 240, 245, 0.25);
      letter-spacing: -0.025em;
      line-height: 1.08;
    }

    .brand-script {
      font-family: 'Dancing Script', 'Caveat', cursive;
      font-weight: 700;
      font-size: clamp(50px, 4.5vw, 62px);
      text-shadow:
        0 8px 30px rgba(15, 5, 12, 0.52),
        0 2px 10px rgba(255, 215, 230, 0.32);
      line-height: 1.12;
      letter-spacing: 0.01em;
    }

    /* Form Inputs */
    .attendo-input {
      height: 44px;
      border-radius: 10px;
      font-size: 13px;
      transition: background-color 1.6s cubic-bezier(0.16, 1, 0.3, 1), border-color 1.6s cubic-bezier(0.16, 1, 0.3, 1), color 1.6s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.25s ease;
    }

    body.theme-dark .attendo-input,
    html.dark .attendo-input {
      background-color: var(--input-dark);
      border: 1px solid var(--input-border-dark);
      color: #f3e8ec;
    }

    body.theme-dark .attendo-input::placeholder,
    html.dark .attendo-input::placeholder {
      color: #7d6d75;
    }

    body.theme-dark .attendo-input:focus,
    html.dark .attendo-input:focus {
      outline: none;
      border-color: var(--accent-light);
      box-shadow: 0 0 0 3px var(--accent-glow);
    }

    body.theme-light .attendo-input,
    html:not(.dark) .attendo-input {
      background-color: #ffffff;
      border: 1px solid var(--card-border-light);
      color: #1c1419;
    }

    body.theme-light .attendo-input::placeholder,
    html:not(.dark) .attendo-input::placeholder {
      color: #9e8f96;
    }

    body.theme-light .attendo-input:focus,
    html:not(.dark) .attendo-input:focus {
      outline: none;
      border-color: var(--accent-primary);
      box-shadow: 0 0 0 3px var(--accent-glow);
    }

    /* Password Dots Spacing */
    .password-masked {
      letter-spacing: 0.18em;
    }

    
    /* =========================================================================
       ULTRA-SMOOTH OPTICAL GLASS PILL SIGN-IN BUTTON
       ========================================================================= */
    .signin-btn {
      position: relative;
      height: 48px;
      border-radius: 9999px;
      font-size: 13.5px;
      font-weight: 600;
      letter-spacing: 0.025em;
      color: #ffffff;
      cursor: pointer;
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      backdrop-filter: blur(20px) saturate(190%);
      -webkit-backdrop-filter: blur(20px) saturate(190%);
      transition: transform 0.35s cubic-bezier(0.16, 1, 0.3, 1),
                  box-shadow 0.35s cubic-bezier(0.16, 1, 0.3, 1),
                  background 1.8s cubic-bezier(0.16, 1, 0.3, 1),
                  border-color 1.8s cubic-bezier(0.16, 1, 0.3, 1),
                  opacity 0.25s ease;
      will-change: transform, box-shadow;
    }

    /* Top Optical Specular Sheen (Curved Glass Reflection) */
    .signin-btn::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 50%;
      background: linear-gradient(180deg, rgba(255, 255, 255, 0.42) 0%, rgba(255, 255, 255, 0.08) 80%, transparent 100%);
      border-radius: 9999px 9999px 60px 60px;
      pointer-events: none;
      transition: opacity 0.35s ease;
    }

    /* Shimmering Dynamic Light Beam across the glass surface */
    .signin-btn::after {
      content: '';
      position: absolute;
      top: -50%;
      bottom: -50%;
      left: -60%;
      width: 45%;
      background: linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.38) 50%, transparent 100%);
      transform: skewX(-25deg);
      transition: transform 0.85s cubic-bezier(0.16, 1, 0.3, 1);
      pointer-events: none;
    }

    .signin-btn:hover::after {
      transform: translateX(380%) skewX(-25deg);
    }

    /* Dark Mode Glass Pill */
    body.theme-dark .signin-btn,
    html.dark .signin-btn {
      background: linear-gradient(135deg, rgba(var(--accent-rgb, 190, 18, 60), 0.45) 0%, rgba(var(--accent-rgb, 190, 18, 60), 0.18) 100%), var(--accent-dark);
      border: 1px solid var(--accent-border);
      box-shadow:
        0 10px 32px -4px var(--accent-glow),
        0 2px 8px rgba(0, 0, 0, 0.45),
        inset 0 1px 1.5px rgba(255, 255, 255, 0.45),
        inset 0 -1px 2px rgba(0, 0, 0, 0.35);
      text-shadow: 0 1px 4px rgba(0, 0, 0, 0.5);
    }

    body.theme-dark .signin-btn:hover,
    html.dark .signin-btn:hover {
      background: linear-gradient(135deg, rgba(var(--accent-rgb, 190, 18, 60), 0.65) 0%, rgba(var(--accent-rgb, 190, 18, 60), 0.32) 100%), var(--accent-dark);
      border-color: var(--accent-light);
      box-shadow:
        0 16px 44px -2px var(--accent-glow),
        0 0 24px var(--accent-light),
        inset 0 1.5px 2px rgba(255, 255, 255, 0.65),
        inset 0 -1px 3px rgba(0, 0, 0, 0.4);
      transform: translateY(-2px) scale(1.012);
    }

    /* Light Mode Glass Pill */
    body.theme-light .signin-btn,
    html:not(.dark) .signin-btn {
      background: linear-gradient(135deg, rgba(var(--accent-rgb, 190, 18, 60), 0.90) 0%, rgba(var(--accent-rgb, 190, 18, 60), 0.72) 100%);
      border: 1px solid var(--accent-border);
      box-shadow:
        0 12px 30px -4px var(--accent-shadow-light),
        0 4px 12px rgba(15, 10, 20, 0.16),
        inset 0 1px 1.5px rgba(255, 255, 255, 0.55),
        inset 0 -1px 2px rgba(0, 0, 0, 0.2);
      text-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
    }

    body.theme-light .signin-btn:hover,
    html:not(.dark) .signin-btn:hover {
      background: linear-gradient(135deg, rgba(var(--accent-rgb, 190, 18, 60), 1.0) 0%, rgba(var(--accent-rgb, 190, 18, 60), 0.85) 100%);
      border-color: var(--accent-light);
      box-shadow:
        0 18px 40px -3px var(--accent-shadow-light),
        0 6px 18px var(--accent-glow),
        inset 0 1.5px 2px rgba(255, 255, 255, 0.75),
        inset 0 -1px 3px rgba(0, 0, 0, 0.25);
      transform: translateY(-2px) scale(1.012);
    }

    .signin-btn:active {
      transform: translateY(1px) scale(0.985);
      box-shadow:
        0 4px 14px -2px var(--accent-glow),
        inset 0 1px 2px rgba(0, 0, 0, 0.35);
    }

    /* Popover Tab Buttons */
    .popover-tab {
      padding: 6px 12px;
      font-size: 11px;
      font-weight: 600;
      border-radius: 9999px;
      transition: all 0.2s ease;
      cursor: pointer;
    }
    .popover-tab.active {
      background: var(--accent-primary);
      color: #ffffff;
      box-shadow: 0 2px 10px var(--accent-glow);
    }
    .popover-tab:not(.active) {
      color: rgba(255, 255, 255, 0.6);
      background: transparent;
    }
    .popover-tab:not(.active):hover {
      color: #ffffff;
      background: rgba(255, 255, 255, 0.08);
    }
    body.theme-light .popover-tab:not(.active),
    html:not(.dark) .popover-tab:not(.active) {
      color: rgba(0, 0, 0, 0.6);
    }
    body.theme-light .popover-tab:not(.active):hover,
    html:not(.dark) .popover-tab:not(.active):hover {
      color: #000000;
      background: rgba(0, 0, 0, 0.05);
    }

    /* Profile Item Card */
    .profile-card-item {
      padding: 8px 10px;
      border-radius: 12px;
      border: 1px solid rgba(255, 255, 255, 0.06);
      background: rgba(255, 255, 255, 0.03);
      cursor: pointer;
      transition: all 0.18s ease;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .profile-card-item:hover {
      border-color: var(--accent-light);
      background: rgba(var(--accent-rgb, 190, 18, 60), 0.12);
      transform: translateX(2px);
    }
    body.theme-light .profile-card-item,
    html:not(.dark) .profile-card-item {
      border-color: rgba(0, 0, 0, 0.08);
      background: rgba(0, 0, 0, 0.02);
    }
    body.theme-light .profile-card-item:hover,
    html:not(.dark) .profile-card-item:hover {
      border-color: var(--accent-primary);
      background: rgba(var(--accent-rgb, 190, 18, 60), 0.06);
    }


    .forgot-link {
      color: var(--link-dark);
      transition: color 0.25s ease, opacity 0.25s ease;
    }

    body.theme-light .forgot-link,
    html:not(.dark) .forgot-link {
      color: var(--link-light);
    }

    .forgot-link:hover {
      opacity: 0.82;
    }

    /* Top-Right Pill Theme Switch (38px x 18px) */
    .theme-switch {
      width: 38px;
      height: 18px;
      border-radius: 9999px;
      position: absolute;
      top: 18px;
      right: 22px;
      z-index: 25;
      cursor: pointer;
      transition: background-color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease;
    }

    body.theme-dark .theme-switch,
    html.dark .theme-switch {
      background-color: #1f171c;
      border: 1px solid #382831;
      box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.65);
    }

    body.theme-light .theme-switch,
    html:not(.dark) .theme-switch {
      background-color: #e6dde2;
      border: 1px solid #d1c3ca;
      box-shadow: inset 0 1px 2px rgba(25, 16, 26, 0.14);
    }

    .theme-switch-thumb {
      width: 14px;
      height: 14px;
      border-radius: 9999px;
      position: absolute;
      top: 1px;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), background-color 0.3s ease, box-shadow 0.3s ease;
    }

    body.theme-dark .theme-switch-thumb,
    html.dark .theme-switch-thumb {
      transform: translateX(21px);
      background-color: #36252f;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.6);
    }

    body.theme-light .theme-switch-thumb,
    html:not(.dark) .theme-switch-thumb {
      transform: translateX(1px);
      background-color: #ffffff;
      box-shadow: 0 1px 3px rgba(25, 16, 26, 0.24);
    }

    /* Expanding Water Dye Ripple Pulse across UI */
    .water-dye-pulse {
      position: fixed;
      border-radius: 50%;
      pointer-events: none;
      z-index: 99;
      transform: translate(-50%, -50%) scale(0);
      animation: dyePulseExpand 4.2s cubic-bezier(0.10, 1, 0.24, 1) forwards;
      mix-blend-mode: screen;
    }

    body.theme-light .water-dye-pulse {
      mix-blend-mode: multiply;
    }

    @keyframes dyePulseExpand {
      0% {
        transform: translate(-50%, -50%) scale(0);
        opacity: 0.85;
        filter: blur(12px);
      }
      25% {
        opacity: 0.62;
        filter: blur(34px);
      }
      60% {
        opacity: 0.35;
        filter: blur(58px);
      }
      100% {
        transform: translate(-50%, -50%) scale(1.25);
        opacity: 0;
        filter: blur(80px);
      }
    }

    /* Bottom-Right Floating Gold Key Button */
    .floating-key-btn {
      width: 38px;
      height: 38px;
      border-radius: 9999px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      background-color: #151013;
      border: 1px solid #2c2026;
      box-shadow: 0 8px 22px rgba(0, 0, 0, 0.45);
      transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
    }

    .floating-key-btn:hover {
      transform: scale(1.06);
      border-color: rgba(212, 175, 55, 0.45);
      box-shadow: 0 10px 26px rgba(0, 0, 0, 0.55);
    }

    /* Color Customizer Popover */
    .palette-popover {
      transition: opacity 0.22s ease, transform 0.22s cubic-bezier(0.16, 1, 0.3, 1);
    }

    .palette-popover.hidden-popover {
      opacity: 0;
      pointer-events: none;
      transform: translateY(10px) scale(0.97);
    }

    /* Toast Notification */
    .status-toast {
      transition: opacity 0.25s ease, transform 0.25s ease;
    }

    .status-toast.toast-hidden {
      opacity: 0;
      pointer-events: none;
      transform: translate(-50%, -12px);
    }
`;

const EMBEDDED_HTML = `
<!-- Non-blocking Feedback Toast -->
  <div id="statusToast" class="status-toast toast-hidden fixed top-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full text-xs font-medium shadow-xl border backdrop-blur-md bg-stone-950/90 text-rose-50 border-rose-900/60 flex items-center gap-2">
    <span id="toastDot" class="w-2 h-2 rounded-full bg-rose-500"></span>
    <span id="toastMessage">Signed in successfully</span>
  </div>

  <!-- Main Asymmetric Rounded Card Container -->
  <main id="loginCard" class="login-card w-full max-w-[1120px] min-h-[560px] lg:h-[630px] rounded-[28px] p-2.5 sm:p-3.5 relative flex flex-col md:flex-row items-stretch">
    <!-- Top-Right Pill Theme Toggle -->
    <button
      id="themeToggleBtn"
      data-switch-id="modern-login-theme-switch"
      type="button"
      aria-label="Toggle Dark or Light Mode"
      title="Switch between Dark Mode and Light Mode"
      class="theme-switch absolute top-4 right-5 sm:top-5 sm:right-6 z-20 focus:outline-none"
    >
      <!-- Left Sun Hint -->
      <span class="absolute left-[4px] top-1/2 -translate-y-1/2 flex items-center justify-center pointer-events-none">
        <svg class="w-2.5 h-2.5 text-amber-500 dark:text-rose-400/50" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <circle cx="12" cy="12" r="4"></circle>
          <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41"></path>
        </svg>
      </span>
      <!-- Right Moon Hint -->
      <span class="absolute right-[4px] top-1/2 -translate-y-1/2 flex items-center justify-center pointer-events-none">
        <svg class="w-2.5 h-2.5 text-rose-200 dark:text-rose-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path>
        </svg>
      </span>
      <!-- Sliding Thumb -->
      <span class="theme-switch-thumb">
        <svg class="w-2.5 h-2.5 hidden dark:block text-rose-300" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path>
        </svg>
        <svg class="w-2.5 h-2.5 block dark:hidden text-amber-500" viewBox="0 0 24 24" fill="currentColor">
          <circle cx="12" cy="12" r="5"></circle>
        </svg>
      </span>
    </button>

    <!-- Left Inset Wine-Red Shallow Water Panel -->
    <section
      id="liquidPanel"
      aria-label="Interactive Wine Red Water Simulation"
      class="liquid-panel w-full md:w-[49.5%] h-[285px] sm:h-[340px] md:h-auto rounded-[20px] flex flex-col items-center justify-center text-center px-6 py-10 shrink-0"
    >
      <!-- WebGL Water Canvas -->
      <canvas id="liquidCanvas"></canvas>



      <!-- Centered Brand Content Overlay (Pointer-events-none so water reacts seamlessly) -->
      <div id="brandOverlay" class="relative z-10 flex flex-col items-center pointer-events-none transition-transform duration-200 ease-out">
        <!-- Frosted Translucent Pill -->
        <div class="welcome-pill px-4 py-1.5 rounded-full mb-4 sm:mb-5">
          <span class="text-white/95 text-[11px] sm:text-[12px] font-medium tracking-wide">
            Welcome to
          </span>
        </div>

        <!-- Bold Two-Line Brand Title -->
        <h1 class="brand-heading text-white font-bold text-[34px] sm:text-[42px] lg:text-[46px]">
          Autocrat<br />Engineers
        </h1>

        <!-- Flowing Script Wordmark -->
        <div class="brand-script text-white mt-1 sm:mt-1.5 select-none">
          Attendo
        </div>
      </div>
    </section>

    <!-- Right Login Form Column -->
    <section class="w-full md:w-[50.5%] flex flex-col items-center justify-center px-5 sm:px-10 lg:px-14 py-9 md:py-12">
      <form id="loginForm" class="w-full max-w-[360px] flex flex-col" novalidate>
        <!-- Email Address Field -->
        <div class="mb-4">
          <label
            for="emailInput"
            class="block text-[12px] font-medium mb-2 text-[#e8dce0] [.theme-light_&]:text-[#38232a] transition-colors"
          >
            Email address
          </label>
          <input
            id="emailInput"
            name="email"
            type="email"
            autocomplete="email"
            placeholder="workmail@gmail.com"
            class="attendo-input w-full px-3.5"
          />
        </div>

        <!-- Password Field with Forgot Password Link -->
        <div class="mb-6">
          <div class="flex items-center justify-between mb-2">
            <label
              for="passwordInput"
              class="text-[12px] font-medium text-[#e8dce0] [.theme-light_&]:text-[#38232a] transition-colors"
            >
              Password
            </label>
            <button
              type="button"
              id="forgotPasswordBtn"
              class="forgot-link text-[11.5px] font-medium focus:outline-none"
            >
              Forgot Password?
            </button>
          </div>

          <div class="relative">
            <input
              id="passwordInput"
              name="password"
              type="password"
              autocomplete="current-password"
              value="••••••••••••"
              placeholder="Enter your password"
              class="attendo-input password-masked w-full pl-3.5 pr-10"
            />
            <button
              type="button"
              id="togglePasswordBtn"
              aria-label="Toggle password visibility"
              class="absolute right-3 top-1/2 -translate-y-1/2 z-10 cursor-pointer text-[#8c737d] hover:text-[#e8dce0] [.theme-light_&]:text-[#8e7a82] [.theme-light_&]:hover:text-[#38232a] transition-colors focus:outline-none p-1"
            >
              <!-- Eye Open Icon -->
              <svg id="eyeIconOpen" xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              <!-- Eye Off Icon -->
              <svg id="eyeIconClosed" xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" />
                <path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" />
                <path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" />
                <path d="m2 2 20 20" />
              </svg>
            </button>
          </div>
        </div>

        <!-- Primary Sign In Pill Button -->
        <button type="submit" class="signin-btn w-full">
          Sign In
        </button>

        <!-- Copyright Footer -->
        <p class="text-center text-[11px] mt-7 text-[#6e5a62] [.theme-light_&]:text-[#9a868e] transition-colors">
          © 2026 Autocrat Engineers. All rights reserved.
        </p>
      </form>
    </section>
  </main>


  <!-- Bulletproof Cross-Browser WebGL1/WebGL2 Optical Water Simulation Engine -->
`;

export function ModernLiquidLoginForm(props: ModernLiquidLoginFormProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;

  // Synchronize incoming login errors from authentication
  useEffect(() => {
    if (props.loginError) {
      const toastMsg = document.getElementById('toastMessage');
      const toastEl = document.getElementById('statusToast');
      const toastDotEl = document.getElementById('toastDot');
      if (toastMsg && toastEl) {
        toastMsg.textContent = props.loginError;
        if (toastDotEl) toastDotEl.style.backgroundColor = '#ef4444';
        toastEl.style.borderColor = '#ef444488';
        toastEl.classList.remove('toast-hidden');
        setTimeout(() => toastEl.classList.add('toast-hidden'), 3500);
      }
    }
  }, [props.loginError]);

  // Synchronize when external props.isDark changes
  useEffect(() => {
    if (typeof props.isDark !== 'boolean') return;
    const body = document.body;
    const htmlEl = document.documentElement;
    if (props.isDark) {
      body.classList.remove('theme-light');
      body.classList.add('theme-dark');
      htmlEl.classList.add('dark');
    } else {
      body.classList.remove('theme-dark');
      body.classList.add('theme-light');
      htmlEl.classList.remove('dark');
    }
  }, [props.isDark]);

  useEffect(() => {
    let cleanupEngine: (() => void) | null = null;

    try {
      const body = document.body;
      const htmlEl = document.documentElement;

// =========================================================================
      // 1. THREE CURATED OPTICAL WATER THEMES (RED, BLUE, GREEN)
      // =========================================================================
      const PRESET_THEMES = [
        {
          id: 'red',
          name: 'Velvet Wine Red',
          hex: '#be123c',
          deep: [0.18, 0.02, 0.06],
          mid: [0.78, 0.10, 0.25],
          shallow: [0.98, 0.28, 0.42],
          highlight: [1.0, 0.92, 0.94],
          absorption: [0.42, 2.42, 2.02],
          accentLight: '#f43f5e',
          accentDark: '#16050a',
          bgDark: '#080608',
          cardDark: '#0f0a0d',
          cardBorderDark: '#23181e',
          inputDark: '#160f13',
          inputBorderDark: '#2b1d24',
          bgLight: '#f3eef0',
          cardLight: '#ffffff',
          cardBorderLight: '#e4d8dd',
          btnLightTop: '#3a0916',
          btnLightBottom: '#1d040b',
          btnLightHoverTop: '#520d20',
          btnLightHoverBottom: '#2a0610',
          linkDark: '#fb7185',
          linkLight: '#9e1b32',
          fallbackBg: 'radial-gradient(circle at 35% 30%, #9e1b32 0%, #4c0918 65%, #1d040a 100%)',
        },
        {
          id: 'blue',
          name: 'Royal Cobalt Blue',
          hex: '#1d63dc',
          deep: [0.024, 0.095, 0.265],
          mid: [0.114, 0.388, 0.863],
          shallow: [0.302, 0.639, 1.0],
          highlight: [0.918, 0.957, 1.0],
          absorption: [2.25, 1.15, 0.35],
          accentLight: '#3b82f6',
          accentDark: '#081229',
          bgDark: '#060913',
          cardDark: '#0b1120',
          cardBorderDark: '#182238',
          inputDark: '#10182b',
          inputBorderDark: '#1e2b47',
          bgLight: '#eef2f8',
          cardLight: '#ffffff',
          cardBorderLight: '#dce3ee',
          btnLightTop: '#0b1e45',
          btnLightBottom: '#061026',
          btnLightHoverTop: '#122c63',
          btnLightHoverBottom: '#091836',
          linkDark: '#60a5fa',
          linkLight: '#1d63dc',
          fallbackBg: 'radial-gradient(circle at 35% 30%, #2563eb 0%, #10327a 65%, #061436 100%)',
        },
        {
          id: 'green',
          name: 'Imperial Emerald',
          hex: '#059669',
          deep: [0.012, 0.122, 0.090],
          mid: [0.020, 0.588, 0.412],
          shallow: [0.204, 0.827, 0.600],
          highlight: [0.902, 1.0, 0.965],
          absorption: [2.15, 0.38, 1.25],
          accentLight: '#10b981',
          accentDark: '#051a13',
          bgDark: '#050a08',
          cardDark: '#091310',
          cardBorderDark: '#152922',
          inputDark: '#0e1c17',
          inputBorderDark: '#1b352c',
          bgLight: '#edf5f2',
          cardLight: '#ffffff',
          cardBorderLight: '#d6e6df',
          btnLightTop: '#063729',
          btnLightBottom: '#031d15',
          btnLightHoverTop: '#0a4d3a',
          btnLightHoverBottom: '#05291e',
          linkDark: '#34d399',
          linkLight: '#059669',
          fallbackBg: 'radial-gradient(circle at 35% 30%, #059669 0%, #064e3b 65%, #02241b 100%)',
        },
      ];

      let currentThemeColors = { ...PRESET_THEMES[0] };
      let prevThemeColors = { ...PRESET_THEMES[0] };
      let dyeAnimation = {
        active: false,
        startTime: 0,
        duration: 4200,
        origin: [0.5, 0.5]
      };
      const savedAppTheme = localStorage.getItem('app-theme');
      let isDarkMode = typeof props.isDark === 'boolean'
        ? props.isDark
        : (savedAppTheme ? savedAppTheme === 'dark' : (document.documentElement.classList.contains('dark') || window.matchMedia('(prefers-color-scheme: dark)').matches));

      // Apply initial theme classes immediately on engine mount
      if (isDarkMode) {
        body.classList.remove('theme-light');
        body.classList.add('theme-dark');
        htmlEl.classList.add('dark');
      } else {
        body.classList.remove('theme-dark');
        body.classList.add('theme-light');
        htmlEl.classList.remove('dark');
      }

      let waveDamping = 0.994;
      let ambienceMode = 'calm'; // 'calm' (Mirror Still) | 'breeze' | 'rain'

      function hexToRgbNormalized(hex) {
        const clean = hex.replace('#', '');
        const num = parseInt(clean, 16);
        if (Number.isNaN(num)) return [0.62, 0.105, 0.196];
        return [
          ((num >> 16) & 255) / 255,
          ((num >> 8) & 255) / 255,
          (num & 255) / 255,
        ];
      }

      function buildWaterPaletteFromHex(hex) {
        const [r, g, b] = hexToRgbNormalized(hex);
        return {
          id: 'custom',
          name: 'Custom Liquid Tint',
          hex,
          deep: [r * 0.20, g * 0.18, b * 0.20],
          mid: [Math.min(1, r * 0.96), Math.min(1, g * 0.92), Math.min(1, b * 0.94)],
          shallow: [
            Math.min(1, r * 1.18 + 0.14),
            Math.min(1, g * 1.14 + 0.12),
            Math.min(1, b * 1.16 + 0.14),
          ],
          highlight: [
            Math.min(1, r * 0.35 + 0.68),
            Math.min(1, g * 0.35 + 0.68),
            Math.min(1, b * 0.35 + 0.68),
          ],
          absorption: [
            2.4 - r * 1.95,
            2.4 - g * 1.95,
            2.4 - b * 1.95,
          ],
          accentLight: hex,
          accentDark: `rgb(${Math.round(r * 28)}, ${Math.round(g * 24)}, ${Math.round(b * 28)})`,
          bgDark: '#070709',
          cardDark: '#0d0d11',
          cardBorderDark: '#1f1f27',
          inputDark: '#14141a',
          inputBorderDark: '#262630',
          bgLight: '#f1f2f5',
          cardLight: '#ffffff',
          cardBorderLight: '#dfe2e8',
          btnLightTop: `rgb(${Math.round(r * 75)}, ${Math.round(g * 65)}, ${Math.round(b * 75)})`,
          btnLightBottom: `rgb(${Math.round(r * 38)}, ${Math.round(g * 32)}, ${Math.round(b * 38)})`,
          btnLightHoverTop: `rgb(${Math.round(r * 98)}, ${Math.round(g * 85)}, ${Math.round(b * 98)})`,
          btnLightHoverBottom: `rgb(${Math.round(r * 52)}, ${Math.round(g * 44)}, ${Math.round(b * 52)})`,
          linkDark: hex,
          linkLight: hex,
          fallbackBg: `radial-gradient(circle at 35% 30%, ${hex} 0%, #16161c 100%)`,
        };
      }

      function triggerUIDyeWash(palette, origin) {
        const oldPulses = document.querySelectorAll('.water-dye-pulse');
        oldPulses.forEach(el => el.remove());

        const pulse = document.createElement('div');
        pulse.className = 'water-dye-pulse';

        let screenX = window.innerWidth * 0.35;
        let screenY = window.innerHeight * 0.50;

        if (origin && typeof origin.x === 'number' && typeof origin.y === 'number') {
          screenX = origin.x;
          screenY = origin.y;
        }

        const maxDim = Math.max(window.innerWidth, window.innerHeight) * 1.6;
        pulse.style.left = `${screenX}px`;
        pulse.style.top = `${screenY}px`;
        pulse.style.width = `${maxDim}px`;
        pulse.style.height = `${maxDim}px`;
        pulse.style.background = `radial-gradient(circle, ${palette.hex}66 0%, ${palette.accentLight}40 28%, ${palette.hex}18 55%, transparent 75%)`;

        document.body.appendChild(pulse);
        setTimeout(() => {
          pulse.remove();
        }, 4400);
      }

      function applyColorPalette(palette, announce = false, origin = null) {
        if (announce && currentThemeColors.hex !== palette.hex) {
          prevThemeColors = { ...currentThemeColors };

          let dropX = 0.5;
          let dropY = 0.5;
          if (origin && typeof origin.x === 'number' && typeof origin.y === 'number') {
            const rect = liquidPanel ? liquidPanel.getBoundingClientRect() : null;
            if (rect) {
              dropX = Math.max(0.08, Math.min(0.92, (origin.x - rect.left) / rect.width));
              dropY = Math.max(0.08, Math.min(0.92, 1.0 - (origin.y - rect.top) / rect.height));
            }
          }

          dyeAnimation = {
            active: true,
            startTime: performance.now(),
            duration: 4200,
            origin: [dropX, dropY]
          };

          triggerCapillarySplash(dropX, dropY, 1.35);
          triggerUIDyeWash(palette, origin);
        } else {
          prevThemeColors = { ...palette };
        }

        currentThemeColors = palette;
        const root = document.documentElement;
        const [r, g, b] = hexToRgbNormalized(palette.hex);
        const r255 = Math.round(r * 255);
        const g255 = Math.round(g * 255);
        const b255 = Math.round(b * 255);

        root.style.setProperty('--accent-primary', palette.hex);
        root.style.setProperty('--accent-light', palette.accentLight);
        root.style.setProperty('--accent-dark', palette.accentDark);
        root.style.setProperty('--accent-glow', `rgba(${r255}, ${g255}, ${b255}, 0.42)`);
        root.style.setProperty('--accent-border', `rgba(${r255}, ${g255}, ${b255}, 0.55)`);
        root.style.setProperty('--accent-shadow-light', `rgba(${Math.round(r255 * 0.48)}, ${Math.round(g255 * 0.48)}, ${Math.round(b255 * 0.48)}, 0.40)`);
        root.style.setProperty('--accent-rgb', `${r255}, ${g255}, ${b255}`);

        root.style.setProperty('--bg-dark', palette.bgDark);
        root.style.setProperty('--card-dark', palette.cardDark);
        root.style.setProperty('--card-border-dark', palette.cardBorderDark);
        root.style.setProperty('--input-dark', palette.inputDark);
        root.style.setProperty('--input-border-dark', palette.inputBorderDark);
        root.style.setProperty('--bg-light', palette.bgLight);
        root.style.setProperty('--card-light', palette.cardLight);
        root.style.setProperty('--card-border-light', palette.cardBorderLight);
        root.style.setProperty('--btn-light-top', palette.btnLightTop);
        root.style.setProperty('--btn-light-bottom', palette.btnLightBottom);
        root.style.setProperty('--btn-light-hover-top', palette.btnLightHoverTop);
        root.style.setProperty('--btn-light-hover-bottom', palette.btnLightHoverBottom);
        root.style.setProperty('--link-dark', palette.linkDark);
        root.style.setProperty('--link-light', palette.linkLight);
        root.style.setProperty('--panel-fallback-bg', palette.fallbackBg);

        const cPickerVal = document.getElementById('customColorPicker');
        if (cPickerVal) cPickerVal.value = palette.hex;
        const hexLabel = document.getElementById('hexCodeLabel');
        if (hexLabel) hexLabel.textContent = palette.hex.toUpperCase();
        const activeName = document.getElementById('activePaletteName');
        if (activeName) activeName.textContent = palette.name;
        const toastDot = document.getElementById('toastDot');
        if (toastDot) toastDot.style.backgroundColor = palette.accentLight;

        // Dynamic Blue & Green theme enhancements
        const pName = document.getElementById('activePaletteName');
        if (pName) pName.style.color = palette.accentLight;
        const dSlider = document.getElementById('dampingSlider');
        if (dSlider) dSlider.style.accentColor = palette.accentLight;
        const aFill = document.getElementById('autofillBtn');
        if (aFill) aFill.style.backgroundColor = palette.hex;
        const pRip = document.getElementById('pulseRippleBtn');
        if (pRip) {
          pRip.style.backgroundColor = palette.accentDark;
          pRip.style.borderColor = palette.accentLight + '55';
        }
        const cPicker = document.getElementById('customColorPicker');
        if (cPicker) cPicker.style.borderColor = palette.accentLight + '60';

        // Update active ambience button styling
        const curAmbience = document.querySelector('.ambience-btn.active');
        if (curAmbience) {
          curAmbience.style.borderColor = palette.accentLight;
          curAmbience.style.backgroundColor = palette.hex;
          curAmbience.style.color = '#ffffff';
        }

        if (palette.id) {
          setColorTheme(palette.id);
        }

        if (announce) {
          showToast(`Theme switched to ${palette.name}`);
        }
      }

      const swatchGrid = document.getElementById('swatchGrid');
      if (swatchGrid) {
        PRESET_THEMES.forEach((preset) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.title = `${preset.name} (cheat code: ${preset.id})`;
          btn.className = 'w-7 h-7 rounded-full border border-white/30 shadow-sm transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-white/60';
          btn.style.background = `radial-gradient(circle at 30% 30%, ${preset.accentLight}, ${preset.hex})`;
          btn.addEventListener('click', (e) => applyColorPalette(preset, true, { x: e.clientX, y: e.clientY }));
          swatchGrid.appendChild(btn);
        });
      }

      // =========================================================================
      // 2. BULLETPROOF MULTI-TIER WEBGL SHALLOW-WATER WAVE ENGINE
      // =========================================================================
      const canvas = document.getElementById('liquidCanvas');
      const liquidPanel = document.getElementById('liquidPanel');
      const brandOverlay = document.getElementById('brandOverlay');
      const loginCard = document.getElementById('loginCard');

      const dropQueue = [];
      // Analytical ripple history ring-buffer for zero-FBO fallback mode
      const analyticalRipples = [];

      function enqueueWaterDrop(x, y, radius, strength) {
        const safeX = Math.min(0.98, Math.max(0.02, Number.isFinite(x) ? x : 0.5));
        const safeY = Math.min(0.98, Math.max(0.02, Number.isFinite(y) ? y : 0.5));
        const safeR = Math.min(0.16, Math.max(0.008, Number.isFinite(radius) ? radius : 0.04));
        const safeS = Math.min(0.80, Math.max(-0.80, Number.isFinite(strength) ? strength : -0.35));

        if (dropQueue.length > 28) dropQueue.shift();
        dropQueue.push({ x: safeX, y: safeY, radius: safeR, strength: safeS });

        if (analyticalRipples.length >= 16) analyticalRipples.shift();
        analyticalRipples.push({
          x: safeX,
          y: safeY,
          time: performance.now() * 0.001,
          amp: Math.abs(safeS),
        });
      }

      // Multi-ring capillary splash generator for realistic droplet impact
      function triggerCapillarySplash(x, y, intensity) {
        const scale = Math.min(1.4, Math.max(0.5, intensity || 1.0));
        // Primary cavity depression
        enqueueWaterDrop(x, y, 0.042 * scale, -0.52 * scale);
        // Secondary crown rebound & micro-capillary harmonic rings
        setTimeout(() => enqueueWaterDrop(x, y, 0.022 * scale, 0.30 * scale), 42);
        setTimeout(() => enqueueWaterDrop(x, y, 0.015 * scale, -0.18 * scale), 95);
      }

      let gl = null;
      let contextLost = false;
      let animationFrameId = null;
      let smoothCursorSpeed = 0.0;
      let cursorHeading = { x: 1.0, y: 0.0 };

      function initWebGLWaterEngine() {
        try {
          gl =
            canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' }) ||
            canvas.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'high-performance' }) ||
            canvas.getContext('experimental-webgl', { antialias: true, alpha: false });
        } catch (err) {
          console.warn('WebGL context creation warning:', err);
          gl = null;
        }

        if (!gl) {
          console.warn('WebGL unavailable; CSS radial fallback active.');
          return;
        }

        const isWebGL2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;

        if (isWebGL2) {
          gl.getExtension('EXT_color_buffer_float');
          gl.getExtension('EXT_color_buffer_half_float');
        } else {
          gl.getExtension('WEBGL_color_buffer_float');
          gl.getExtension('EXT_color_buffer_half_float');
        }

        const extFloat = isWebGL2 ? true : gl.getExtension('OES_texture_float');
        const extFloatLinear = gl.getExtension('OES_texture_float_linear');
        const extHalfFloat = isWebGL2 ? true : gl.getExtension('OES_texture_half_float');
        const extHalfFloatLinear = gl.getExtension('OES_texture_half_float_linear');

        // Higher grid resolution for crisp capillary wave interference
        const SIM_WIDTH = 320;
        const SIM_HEIGHT = 384;

        function probeRenderTargetConfig(internalFormat, format, type, hasLinearFilter) {
          try {
            const tex = gl.createTexture();
            gl.bindTexture(gl.TEXTURE_2D, tex);
            const filter = hasLinearFilter ? gl.LINEAR : gl.NEAREST;
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, 16, 16, 0, format, type, null);

            const fb = gl.createFramebuffer();
            gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);

            const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
            const glErr = gl.getError();

            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            gl.deleteFramebuffer(fb);
            gl.deleteTexture(tex);

            return status === gl.FRAMEBUFFER_COMPLETE && glErr === gl.NO_ERROR;
          } catch (e) {
            return false;
          }
        }

        // Determine highest-precision working FBO target
        let targetConfig = null;

        // Tier 1: Half-Float (16-bit per channel, fast and smooth on desktop & mobile)
        if (extHalfFloat) {
          const halfInternal = isWebGL2 ? gl.RGBA16F : gl.RGBA;
          const halfType = isWebGL2 ? gl.HALF_FLOAT : extHalfFloat.HALF_FLOAT_OES;
          if (probeRenderTargetConfig(halfInternal, gl.RGBA, halfType, Boolean(extHalfFloatLinear))) {
            targetConfig = {
              mode: 'float',
              internalFormat: halfInternal,
              format: gl.RGBA,
              type: halfType,
              linear: Boolean(extHalfFloatLinear),
            };
          }
        }

        // Tier 2: Full 32-bit Float
        if (!targetConfig && extFloat) {
          const floatInternal = isWebGL2 ? gl.RGBA32F : gl.RGBA;
          if (probeRenderTargetConfig(floatInternal, gl.RGBA, gl.FLOAT, Boolean(extFloatLinear))) {
            targetConfig = {
              mode: 'float',
              internalFormat: floatInternal,
              format: gl.RGBA,
              type: gl.FLOAT,
              linear: Boolean(extFloatLinear),
            };
          }
        }

        // Tier 3: Universal 16-bit fixed-point packed into RGBA8 (zero extensions needed, 100% compatible)
        if (!targetConfig && probeRenderTargetConfig(gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, false)) {
          targetConfig = {
            mode: 'packed8',
            internalFormat: gl.RGBA,
            format: gl.RGBA,
            type: gl.UNSIGNED_BYTE,
            linear: false,
          };
        }

        // Tier 4: Pure analytical water shader fallback if FBOs are blocked by environment
        const useFBO = Boolean(targetConfig);

        function createSimFBO() {
          const tex = gl.createTexture();
          gl.bindTexture(gl.TEXTURE_2D, tex);
          const filter = targetConfig.linear ? gl.LINEAR : gl.NEAREST;
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

          if (targetConfig.mode === 'float') {
            gl.texImage2D(
              gl.TEXTURE_2D,
              0,
              targetConfig.internalFormat,
              SIM_WIDTH,
              SIM_HEIGHT,
              0,
              targetConfig.format,
              targetConfig.type,
              null
            );
          } else {
            // 16-bit fixed-point zero height = 32768 -> hi=128, lo=0
            const initData = new Uint8Array(SIM_WIDTH * SIM_HEIGHT * 4);
            for (let i = 0; i < initData.length; i += 4) {
              initData[i] = 128;
              initData[i + 1] = 0;
              initData[i + 2] = 128;
              initData[i + 3] = 0;
            }
            gl.texImage2D(
              gl.TEXTURE_2D,
              0,
              gl.RGBA,
              SIM_WIDTH,
              SIM_HEIGHT,
              0,
              gl.RGBA,
              gl.UNSIGNED_BYTE,
              initData
            );
          }

          const fb = gl.createFramebuffer();
          gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
          return { tex, fb };
        }

        let fboA = null;
        let fboB = null;
        let readFBO = null;
        let writeFBO = null;

        if (useFBO) {
          fboA = createSimFBO();
          fboB = createSimFBO();
          readFBO = fboA;
          writeFBO = fboB;
        }

        const baseVertexShader = `
          attribute vec2 a_position;
          varying vec2 v_uv;
          void main() {
            v_uv = a_position * 0.5 + 0.5;
            gl_Position = vec4(a_position, 0.0, 1.0);
          }
        `;

        // Safe GLSL heightfield encoder/decoder + manual bilinear sampler (eliminates NEAREST blockiness)
        const heightCodecGLSL =
          targetConfig && targetConfig.mode === 'float'
            ? `
            vec2 readStatePoint(sampler2D tex, vec2 uv) {
              vec2 safeUV = clamp(uv, vec2(0.002), vec2(0.998));
              vec2 s = texture2D(tex, safeUV).rg;
              return clamp(s, vec2(-1.2), vec2(1.2));
            }
            vec4 writeState(float hCurr, float hPrev) {
              return vec4(clamp(hCurr, -1.2, 1.2), clamp(hPrev, -1.2, 1.2), 0.0, 1.0);
            }
          `
            : `
            float decode16(vec2 rg) {
              float raw = rg.x * 255.0 + rg.y;
              return clamp((raw - 128.0) / 64.0, -1.2, 1.2);
            }
            vec2 encode16(float h) {
              float clamped = clamp(h, -1.2, 1.2);
              float scaled = clamp(clamped * 64.0 + 128.0, 0.0, 255.992);
              float hi = floor(scaled);
              float lo = fract(scaled);
              return vec2(hi / 255.0, lo);
            }
            vec2 readStatePoint(sampler2D tex, vec2 uv) {
              vec2 safeUV = clamp(uv, vec2(0.002), vec2(0.998));
              vec4 c = texture2D(tex, safeUV);
              return vec2(decode16(c.rg), decode16(c.ba));
            }
            vec4 writeState(float hCurr, float hPrev) {
              return vec4(encode16(hCurr), encode16(hPrev));
            }
          `;

        // Manual bilinear height lookup so ripples look silky-smooth on ALL GPUs even when using NEAREST FBOs
        const bilinearHeightGLSL = `
          ${heightCodecGLSL}
          float sampleHeightBilinear(sampler2D tex, vec2 uv, vec2 texelSize) {
            vec2 safeUV = clamp(uv, texelSize * 1.5, 1.0 - texelSize * 1.5);
            vec2 grid = safeUV / max(texelSize, vec2(1e-5)) - 0.5;
            vec2 f = fract(grid);
            vec2 base = (floor(grid) + 0.5) * texelSize;

            float h00 = readStatePoint(tex, base).x;
            float h10 = readStatePoint(tex, base + vec2(texelSize.x, 0.0)).x;
            float h01 = readStatePoint(tex, base + vec2(0.0, texelSize.y)).x;
            float h11 = readStatePoint(tex, base + texelSize).x;

            return mix(mix(h00, h10, f.x), mix(h01, h11, f.x), f.y);
          }
        `;

        // 2A. Discrete 2D Shallow-Water Wave Equation Shader
        const waveStepFragmentShader = `
          precision highp float;
          varying vec2 v_uv;
          uniform sampler2D u_prevState;
          uniform vec2 u_texelSize;
          uniform float u_damping;

          ${heightCodecGLSL}

          void main() {
            vec2 center = readStatePoint(u_prevState, v_uv);
            float hCurr = center.x;
            float hPrev = center.y;

            // 8-neighbor isotropic Laplacian stencil
            float hL = readStatePoint(u_prevState, v_uv + vec2(-u_texelSize.x, 0.0)).x;
            float hR = readStatePoint(u_prevState, v_uv + vec2( u_texelSize.x, 0.0)).x;
            float hU = readStatePoint(u_prevState, v_uv + vec2(0.0,  u_texelSize.y)).x;
            float hD = readStatePoint(u_prevState, v_uv + vec2(0.0, -u_texelSize.y)).x;

            float hUL = readStatePoint(u_prevState, v_uv + vec2(-u_texelSize.x,  u_texelSize.y)).x;
            float hUR = readStatePoint(u_prevState, v_uv + vec2( u_texelSize.x,  u_texelSize.y)).x;
            float hDL = readStatePoint(u_prevState, v_uv + vec2(-u_texelSize.x, -u_texelSize.y)).x;
            float hDR = readStatePoint(u_prevState, v_uv + vec2( u_texelSize.x, -u_texelSize.y)).x;

            float avgNeighbors = ((hL + hR + hU + hD) * 0.20 + (hUL + hUR + hDL + hDR) * 0.05) * 2.0;
            float hNext = (avgNeighbors - hPrev) * u_damping;

            // Smooth boundary sponge to eliminate edge reflections/artifacts
            vec2 edgeDist = min(v_uv, 1.0 - v_uv);
            float edgeFade = smoothstep(0.0, 0.025, min(edgeDist.x, edgeDist.y));
            hNext *= mix(0.88, 1.0, edgeFade);

            gl_FragColor = writeState(hNext, hCurr);
          }
        `;

        // 2B. Water Droplet / Cursor Wake Impulse Shader
        const dropFragmentShader = `
          precision highp float;
          varying vec2 v_uv;
          uniform sampler2D u_prevState;
          uniform vec2 u_dropCenter;
          uniform vec2 u_dropDir;
          uniform float u_dropRadius;
          uniform float u_dropStrength;
          uniform float u_aspect;

          ${heightCodecGLSL}

          void main() {
            vec2 state = readStatePoint(u_prevState, v_uv);
            vec2 diff = (v_uv - u_dropCenter) * vec2(max(u_aspect, 0.1), 1.0);
            float dist = length(diff);
            float safeRadius = max(u_dropRadius, 0.005);

            if (dist < safeRadius) {
              float normDist = dist / safeRadius;
              float envelope = pow(cos(normDist * 1.5707963), 2.0);
              float dirLen = length(u_dropDir);

              if (dirLen > 0.001) {
                // Dragging stylus/finger through water: carves a central trough and pushes displaced water into side crests
                vec2 fwd = u_dropDir / dirLen;
                vec2 right = vec2(-fwd.y, fwd.x);
                float lateral = dot(diff, right) / safeRadius;
                float along = dot(diff, fwd) / safeRadius;

                // Mexican-hat profile: negative trough at center, positive displaced ridges on left/right sides, bow wave in front
                float furrow = (1.0 - 3.6 * lateral * lateral) * exp(-lateral * lateral * 3.2);
                float bowWave = smoothstep(-0.6, 0.7, along) * 0.35;
                float impulse = (furrow + bowWave * envelope) * envelope * abs(u_dropStrength);
                state.x = clamp(state.x - impulse, -1.15, 1.15);
              } else {
                // Stationary click/tap splash
                float phase = normDist * 3.14159265;
                float impulse = (0.5 + 0.5 * cos(phase)) * u_dropStrength;
                state.x = clamp(state.x + impulse, -1.15, 1.15);
              }
            }

            gl_FragColor = writeState(state.x, state.y);
          }
        `;

        // 2C. Ultra-Realistic Optical Water Surface & Refraction Shader
        const renderFragmentShader = `
          precision highp float;
          varying vec2 v_uv;

          uniform sampler2D u_waterState;
          uniform vec2 u_texelSize;
          uniform float u_aspect;
          uniform float u_time;
          uniform vec2 u_mouse;
          uniform vec2 u_mouseDir;
          uniform float u_mouseSpeed;
          uniform float u_ambience;
          uniform int u_useFBO;

          uniform vec3 u_colorDeep;
          uniform vec3 u_colorMid;
          uniform vec3 u_colorShallow;
          uniform vec3 u_colorHighlight;
          uniform vec3 u_absorptionCoeff;

          uniform vec3 u_prevColorDeep;
          uniform vec3 u_prevColorMid;
          uniform vec3 u_prevColorShallow;
          uniform vec3 u_prevColorHighlight;
          uniform vec3 u_prevAbsorptionCoeff;

          uniform vec2 u_dyeOrigin;
          uniform float u_dyeRadius;
          uniform float u_dyeProgress;
          uniform float u_dyeActive;

          ${bilinearHeightGLSL}

          // Smooth procedural noise for organic micro-swells & floor texture
          float hash21(vec2 p) {
            p = fract(p * vec2(123.34, 456.21));
            p += dot(p, p + 45.32);
            return fract(p.x * p.y);
          }

          float valueNoise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            float a = hash21(i);
            float b = hash21(i + vec2(1.0, 0.0));
            float c = hash21(i + vec2(0.0, 1.0));
            float d = hash21(i + vec2(1.0, 1.0));
            return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
          }

          // Multi-octave micro-capillary & directional Gerstner swells (zero when u_ambience == 0.0)
          float ambientCapillaryField(vec2 p, float t, float amp) {
            if (amp <= 0.0001) return 0.0;
            float w1 = sin(dot(p, vec2(6.2, 4.1)) + t * 1.15) * 0.0022;
            float w2 = sin(dot(p, vec2(-5.4, 7.3)) - t * 0.92) * 0.0018;
            float w3 = sin(dot(p, vec2(11.5, -8.8)) + t * 1.65) * 0.0010;
            float w4 = (valueNoise(p * 6.5 + vec2(t * 0.25, -t * 0.2)) - 0.5) * 0.0024;
            return (w1 + w2 + w3 + w4) * amp;
          }

          // GGX Microfacet Specular Distribution for crisp studio light reflections
          float distributionGGX(vec3 N, vec3 H, float roughness) {
            float a = roughness * roughness;
            float a2 = a * a;
            float NdotH = max(dot(N, H), 0.0);
            float NdotH2 = NdotH * NdotH;
            float denom = (NdotH2 * (a2 - 1.0) + 1.0);
            denom = 3.14159265 * denom * denom;
            return a2 / max(denom, 0.0001);
          }

          float evaluateSurfaceHeight(vec2 uv) {
            float h = 0.0;
            if (u_useFBO == 1) {
              h = sampleHeightBilinear(u_waterState, uv, u_texelSize);
            }
            vec2 aspectUV = vec2(uv.x * max(u_aspect, 0.1), uv.y);
            h += ambientCapillaryField(aspectUV, u_time, u_ambience);
            return h;
          }

          void main() {
            vec2 eps = vec2(max(u_texelSize.x, 0.0025), max(u_texelSize.y, 0.0025));

            float hC = evaluateSurfaceHeight(v_uv);
            float hL = evaluateSurfaceHeight(v_uv - vec2(eps.x, 0.0));
            float hR = evaluateSurfaceHeight(v_uv + vec2(eps.x, 0.0));
            float hD = evaluateSurfaceHeight(v_uv - vec2(0.0, eps.y));
            float hU = evaluateSurfaceHeight(v_uv + vec2(0.0, eps.y));

            float slopeScale = 4.65;
            float dx = (hR - hL) * slopeScale;
            float dy = (hU - hD) * slopeScale;
            vec3 normal = normalize(vec3(-dx, -dy, 1.0));

            // Second-derivative wave curvature for smooth light focusing
            float curvature = (hL + hR + hD + hU - 4.0 * hC);

            vec3 viewDir = vec3(0.0, 0.0, 1.0);

            // 1. RGB Chromatic Dispersion & Snell's Law Refraction
            float depth = clamp(0.46 - hC * 0.65, 0.10, 0.95);
            vec3 refractR = refract(-viewDir, normal, 0.758);
            vec3 refractG = refract(-viewDir, normal, 0.748);
            vec3 refractB = refract(-viewDir, normal, 0.738);

            vec2 floorUV_R = v_uv + refractR.xy * depth * 0.24;
            vec2 floorUV_G = v_uv + refractG.xy * depth * 0.24;
            vec2 floorUV_B = v_uv + refractB.xy * depth * 0.24;

            // Subtle silk-textured basin floor (no cellular grid lines)
            float grainR = valueNoise(floorUV_R * 16.0 + u_time * 0.04);
            float grainG = valueNoise(floorUV_G * 16.0 + u_time * 0.04);
            float grainB = valueNoise(floorUV_B * 16.0 + u_time * 0.04);

            // Smooth wave-curvature light focusing on ripples only
            float waveCaustic = pow(clamp(-curvature * 14.5 + 0.08, 0.0, 2.0), 2.2);

            // Water Dye Dynamic Color Interpolation with fluid turbulence
            vec3 curDeep = u_colorDeep;
            vec3 curMid = u_colorMid;
            vec3 curShallow = u_colorShallow;
            vec3 curHighlight = u_colorHighlight;
            vec3 curAbsorption = u_absorptionCoeff;

            if (u_dyeActive > 0.5) {
              vec2 dVec = vec2((v_uv.x - u_dyeOrigin.x) * max(u_aspect, 0.1), v_uv.y - u_dyeOrigin.y);
              float dist = length(dVec);

              // Slow-motion multi-octave fluid swirl: creates evolving watercolor filaments
              float n1 = valueNoise(v_uv * 5.5 + vec2(u_time * 0.07, -u_time * 0.05));
              float n2 = valueNoise(v_uv * 12.0 + vec2(-u_time * 0.05, u_time * 0.08));
              float fluidSwirl = (n1 * 0.65 + n2 * 0.35 - 0.5) * 0.26 * (1.0 - u_dyeProgress * 0.45);
              float wavePerturbation = hC * 0.60;
              float totalDist = dist + fluidSwirl - wavePerturbation;

              // Volumetric feather band: creates a soft, cloud-like watercolor bleed
              float feather = 0.38 + 0.28 * (1.0 - u_dyeProgress);
              float dyeMix = 1.0 - smoothstep(u_dyeRadius - feather, u_dyeRadius + feather * 0.75, totalDist);
              dyeMix = clamp(dyeMix, 0.0, 1.0);

              // Meniscus pigment line along the advancing plume front
              float edgeLine = exp(-pow((totalDist - u_dyeRadius) / (feather * 0.48), 2.0)) * (1.0 - u_dyeProgress) * 0.25;

              curDeep = mix(u_prevColorDeep, u_colorDeep, dyeMix);
              curMid = mix(u_prevColorMid, u_colorMid, dyeMix) + u_colorShallow * edgeLine;
              curShallow = mix(u_prevColorShallow, u_colorShallow, dyeMix);
              curHighlight = mix(u_prevColorHighlight, u_colorHighlight, dyeMix);
              curAbsorption = mix(u_prevAbsorptionCoeff, u_absorptionCoeff, dyeMix);
            }

            vec3 floorBase = mix(curDeep * 0.74, curMid * 0.94, vec3(grainR, grainG, grainB) * 0.45 + 0.30);
            vec3 causticLight = vec3(
              waveCaustic * 0.55,
              waveCaustic * 0.46,
              waveCaustic * 0.50
            ) * curShallow * 1.35;

            vec3 floorColor = floorBase + causticLight;

            // 2. Beer-Lambert Optical Depth Absorption
            vec3 transmittance = exp(-curAbsorption * depth * 1.32);
            vec3 waterBodyColor = floorColor * transmittance;

            // Backlit internal scatter & subsurface scattering (SSS) on wave crests
            float centerGlow = smoothstep(0.95, 0.05, length((v_uv - vec2(0.46, 0.50)) * vec2(0.95, 0.85)));
            float crestThickness = smoothstep(-0.02, 0.14, hC);
            vec3 sssGlow = mix(curMid, curShallow, 0.55 + 0.35 * crestThickness) * (0.36 + 0.48 * centerGlow + 0.32 * crestThickness);
            waterBodyColor += sssGlow * (1.0 - transmittance * 0.52);

            // 3. Schlick Fresnel & Smooth Studio Environment Reflection
            float NdotV = clamp(dot(normal, viewDir), 0.0, 1.0);
            float fresnel = 0.022 + 0.978 * pow(1.0 - NdotV, 5.0);

            vec3 reflDir = reflect(-viewDir, normal);
            float archLight = smoothstep(0.05, 0.88, reflDir.y * 0.65 + 0.45);
            vec3 envReflection = mix(curDeep * 0.45, curHighlight * 0.78, archLight * 0.68);

            // 4. Dual-Lobe GGX Specular Highlights
            vec3 keyLightDir = normalize(vec3(-0.36, 0.44, 0.82));
            vec3 H1 = normalize(keyLightDir + viewDir);
            float specBroad = distributionGGX(normal, H1, 0.24) * 0.075;
            float specSharp = distributionGGX(normal, H1, 0.055) * 0.18;

            vec3 rimLightDir = normalize(vec3(0.48, -0.34, 0.81));
            vec3 H2 = normalize(rimLightDir + viewDir);
            float rimSpec = distributionGGX(normal, H2, 0.14) * 0.085;

            // Interactive cursor-tracking specular spotlight
            vec2 cursorVec = vec2((u_mouse.x - v_uv.x) * max(u_aspect, 0.1), u_mouse.y - v_uv.y);
            vec3 cursorLightDir = normalize(vec3(cursorVec * 1.85, 0.62));
            vec3 H3 = normalize(cursorLightDir + viewDir);
            float cursorProximity = exp(-dot(cursorVec, cursorVec) * 4.5);
            float cursorSpec = distributionGGX(normal, H3, 0.11) * cursorProximity * 0.14;

            vec3 specularTotal = curHighlight * clamp(specBroad + specSharp + cursorSpec, 0.0, 1.8) +
                                 mix(curShallow, curHighlight, 0.65) * clamp(rimSpec, 0.0, 0.9);

            // Combine refracted liquid volume + Fresnel reflection + GGX highlights
            vec3 finalColor = mix(waterBodyColor, envReflection, clamp(fresnel * 0.86, 0.0, 0.92)) + specularTotal;

            // Delicate basin meniscus edge vignette
            vec2 edgeUV = v_uv * (1.0 - v_uv);
            float meniscus = pow(clamp(edgeUV.x * edgeUV.y * 18.0, 0.0, 1.0), 0.20);
            finalColor *= mix(0.68, 1.0, meniscus);

            // ACES-inspired filmic highlight compression
            finalColor = (finalColor * (2.51 * finalColor + 0.03)) / (finalColor * (2.43 * finalColor + 0.59) + 0.14);

            gl_FragColor = vec4(clamp(finalColor, 0.0, 1.0), 1.0);
          }
        `;

        function compileShader(type, source) {
          const shader = gl.createShader(type);
          gl.shaderSource(shader, source);
          gl.compileShader(shader);
          if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            console.warn('Shader compile warning:', gl.getShaderInfoLog(shader));
            gl.deleteShader(shader);
            return null;
          }
          return shader;
        }

        function createProgram(vsSource, fsSource) {
          const vs = compileShader(gl.VERTEX_SHADER, vsSource);
          const fs = compileShader(gl.FRAGMENT_SHADER, fsSource);
          if (!vs || !fs) return null;
          const program = gl.createProgram();
          gl.attachShader(program, vs);
          gl.attachShader(program, fs);
          gl.linkProgram(program);
          if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            console.warn('Program link warning:', gl.getProgramInfoLog(program));
            gl.deleteProgram(program);
            return null;
          }
          return program;
        }

        const stepProgram = useFBO ? createProgram(baseVertexShader, waveStepFragmentShader) : null;
        const dropProgram = useFBO ? createProgram(baseVertexShader, dropFragmentShader) : null;
        const renderProgram = createProgram(baseVertexShader, renderFragmentShader);

        if (!renderProgram) {
          console.warn('Render shader unavailable; CSS fallback active.');
          return;
        }

        const fboSimulationActive = Boolean(useFBO && stepProgram && dropProgram && readFBO && writeFBO);

        // Fullscreen Quad Geometry
        const quadBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
        gl.bufferData(
          gl.ARRAY_BUFFER,
          new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
          gl.STATIC_DRAW
        );

        function bindQuadToProgram(program) {
          const posLoc = gl.getAttribLocation(program, 'a_position');
          if (posLoc >= 0) {
            gl.enableVertexAttribArray(posLoc);
            gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
          }
        }

        function swapFBOs() {
          const temp = readFBO;
          readFBO = writeFBO;
          writeFBO = temp;
        }

        // Uniform Locations
        const stepUniforms = fboSimulationActive
          ? {
              prevState: gl.getUniformLocation(stepProgram, 'u_prevState'),
              texelSize: gl.getUniformLocation(stepProgram, 'u_texelSize'),
              damping: gl.getUniformLocation(stepProgram, 'u_damping'),
            }
          : null;

        const dropUniforms = fboSimulationActive
          ? {
              prevState: gl.getUniformLocation(dropProgram, 'u_prevState'),
              dropCenter: gl.getUniformLocation(dropProgram, 'u_dropCenter'),
              dropDir: gl.getUniformLocation(dropProgram, 'u_dropDir'),
              dropRadius: gl.getUniformLocation(dropProgram, 'u_dropRadius'),
              dropStrength: gl.getUniformLocation(dropProgram, 'u_dropStrength'),
              aspect: gl.getUniformLocation(dropProgram, 'u_aspect'),
            }
          : null;

        const renderUniforms = {
          waterState: gl.getUniformLocation(renderProgram, 'u_waterState'),
          texelSize: gl.getUniformLocation(renderProgram, 'u_texelSize'),
          aspect: gl.getUniformLocation(renderProgram, 'u_aspect'),
          time: gl.getUniformLocation(renderProgram, 'u_time'),
          mouse: gl.getUniformLocation(renderProgram, 'u_mouse'),
          mouseDir: gl.getUniformLocation(renderProgram, 'u_mouseDir'),
          mouseSpeed: gl.getUniformLocation(renderProgram, 'u_mouseSpeed'),
          ambience: gl.getUniformLocation(renderProgram, 'u_ambience'),
          useFBO: gl.getUniformLocation(renderProgram, 'u_useFBO'),
          colorDeep: gl.getUniformLocation(renderProgram, 'u_colorDeep'),
          colorMid: gl.getUniformLocation(renderProgram, 'u_colorMid'),
          colorShallow: gl.getUniformLocation(renderProgram, 'u_colorShallow'),
          colorHighlight: gl.getUniformLocation(renderProgram, 'u_colorHighlight'),
          absorptionCoeff: gl.getUniformLocation(renderProgram, 'u_absorptionCoeff'),
          prevColorDeep: gl.getUniformLocation(renderProgram, 'u_prevColorDeep'),
          prevColorMid: gl.getUniformLocation(renderProgram, 'u_prevColorMid'),
          prevColorShallow: gl.getUniformLocation(renderProgram, 'u_prevColorShallow'),
          prevColorHighlight: gl.getUniformLocation(renderProgram, 'u_prevColorHighlight'),
          prevAbsorptionCoeff: gl.getUniformLocation(renderProgram, 'u_prevAbsorptionCoeff'),
          dyeOrigin: gl.getUniformLocation(renderProgram, 'u_dyeOrigin'),
          dyeRadius: gl.getUniformLocation(renderProgram, 'u_dyeRadius'),
          dyeProgress: gl.getUniformLocation(renderProgram, 'u_dyeProgress'),
          dyeActive: gl.getUniformLocation(renderProgram, 'u_dyeActive'),
        };

        // Responsive Canvas Sizing
        function resizeCanvas() {
          const rect = liquidPanel.getBoundingClientRect();
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const targetW = Math.max(1, Math.floor(rect.width * dpr));
          const targetH = Math.max(1, Math.floor(rect.height * dpr));
          if (canvas.width !== targetW || canvas.height !== targetH) {
            canvas.width = targetW;
            canvas.height = targetH;
          }
        }

        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);

        // Pointer & Touch Water Interaction
        const mouse = { x: 0.5, y: 0.5 };
        let lastMouse = null;
        let isPointerDown = false;

        function updatePointerCoords(clientX, clientY, isClick) {
          const rect = liquidPanel.getBoundingClientRect();
          if (rect.width <= 0 || rect.height <= 0) return;

          const nx = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
          const ny = Math.min(1, Math.max(0, 1.0 - (clientY - rect.top) / rect.height));

          mouse.x = nx;
          mouse.y = ny;

          const offsetX = (nx - 0.5) * -7;
          const offsetY = (0.5 - ny) * -7;
          brandOverlay.style.transform = `translate3d(${offsetX.toFixed(2)}px, ${offsetY.toFixed(2)}px, 0)`;

          if (isClick) {
            triggerCapillarySplash(nx, ny, 1.15);
          } else if (lastMouse) {
            const dx = nx - lastMouse.x;
            const dy = ny - lastMouse.y;
            const speed = Math.hypot(dx, dy);
            if (speed > 0.0012) {
              cursorHeading.x = cursorHeading.x * 0.55 + (dx / speed) * 0.45;
              cursorHeading.y = cursorHeading.y * 0.55 + (dy / speed) * 0.45;
              smoothCursorSpeed = Math.min(1.0, smoothCursorSpeed + speed * 8.5);

              const steps = Math.min(12, Math.ceil(speed / 0.005));
              const wakeStrength = isPointerDown
                ? -Math.min(0.62, 0.25 + speed * 5.8)
                : -Math.min(0.45, 0.16 + speed * 4.4);
              const wakeRadius = isPointerDown ? 0.052 : 0.042;

              for (let s = 1; s <= steps; s++) {
                const t = s / steps;
                if (dropQueue.length > 36) dropQueue.shift();
                dropQueue.push({
                  x: lastMouse.x + dx * t,
                  y: lastMouse.y + dy * t,
                  dirX: cursorHeading.x,
                  dirY: cursorHeading.y,
                  radius: wakeRadius,
                  strength: wakeStrength / Math.pow(steps, 0.65),
                });
              }
            }
          }

          lastMouse = { x: nx, y: ny };
        }

        liquidPanel.addEventListener('pointerdown', (e) => {
          isPointerDown = true;
          lastMouse = null;
          updatePointerCoords(e.clientX, e.clientY, true);
        });

        window.addEventListener('pointerup', () => {
          isPointerDown = false;
        });

        liquidPanel.addEventListener('pointermove', (e) => {
          updatePointerCoords(e.clientX, e.clientY, false);
        });

        liquidPanel.addEventListener('pointerleave', () => {
          lastMouse = null;
          brandOverlay.style.transform = 'translate3d(0px, 0px, 0)';
        });

        // Main 60fps Shallow-Water Physics & Optical Render Loop
        let lastRainTime = 0;

        function renderWaterSimulation(nowMs) {
          if (contextLost) return;

          const nowSec = nowMs * 0.001;
          const aspect = canvas.width / Math.max(1, canvas.height);

          // Smoothly decay cursor Kelvin wake energy
          smoothCursorSpeed *= 0.90;

          // Ambience Mode Raindrops (Calm = Mirror Still, Breeze = 0.45, Rain = 0.95)
          const ambienceScalar = ambienceMode === 'calm' ? 0.0 : ambienceMode === 'breeze' ? 0.45 : 0.95;

          if (ambienceMode === 'rain' && nowSec - lastRainTime > 0.36) {
            lastRainTime = nowSec;
            triggerCapillarySplash(
              0.12 + Math.random() * 0.76,
              0.12 + Math.random() * 0.76,
              0.55 + Math.random() * 0.45
            );
          } else if (ambienceMode === 'breeze' && nowSec - lastRainTime > 2.6) {
            lastRainTime = nowSec;
            enqueueWaterDrop(
              0.18 + Math.random() * 0.64,
              0.18 + Math.random() * 0.64,
              0.032,
              -0.14
            );
          }

          if (fboSimulationActive && readFBO && writeFBO) {
            gl.viewport(0, 0, SIM_WIDTH, SIM_HEIGHT);
            gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);

            // Step 1: Inject queued splashes / hydrodynamic cursor wakes
            if (dropQueue.length > 0) {
              gl.useProgram(dropProgram);
              bindQuadToProgram(dropProgram);
              gl.uniform1f(dropUniforms.aspect, aspect);

              while (dropQueue.length > 0) {
                const drop = dropQueue.shift();
                gl.bindFramebuffer(gl.FRAMEBUFFER, writeFBO.fb);
                gl.activeTexture(gl.TEXTURE0);
                gl.bindTexture(gl.TEXTURE_2D, readFBO.tex);
                gl.uniform1i(dropUniforms.prevState, 0);
                gl.uniform2f(dropUniforms.dropCenter, drop.x, drop.y);
                gl.uniform2f(dropUniforms.dropDir, drop.dirX || 0.0, drop.dirY || 0.0);
                gl.uniform1f(dropUniforms.dropRadius, drop.radius);
                gl.uniform1f(dropUniforms.dropStrength, drop.strength);
                gl.drawArrays(gl.TRIANGLES, 0, 6);
                swapFBOs();
              }
            }

            // Step 2: Advance 2D Shallow-Water Wave Equation (2 sub-steps for crisp wave propagation)
            gl.useProgram(stepProgram);
            bindQuadToProgram(stepProgram);
            gl.uniform2f(stepUniforms.texelSize, 1.0 / SIM_WIDTH, 1.0 / SIM_HEIGHT);
            gl.uniform1f(stepUniforms.damping, waveDamping);

            for (let i = 0; i < 2; i++) {
              gl.bindFramebuffer(gl.FRAMEBUFFER, writeFBO.fb);
              gl.activeTexture(gl.TEXTURE0);
              gl.bindTexture(gl.TEXTURE_2D, readFBO.tex);
              gl.uniform1i(stepUniforms.prevState, 0);
              gl.drawArrays(gl.TRIANGLES, 0, 6);
              swapFBOs();
            }
          }

          // Step 3: Render Optical Water Surface to Main Screen
          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
          gl.viewport(0, 0, canvas.width, canvas.height);
          gl.useProgram(renderProgram);
          gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
          bindQuadToProgram(renderProgram);

          if (fboSimulationActive && readFBO) {
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, readFBO.tex);
            gl.uniform1i(renderUniforms.waterState, 0);
            gl.uniform1i(renderUniforms.useFBO, 1);
          } else {
            gl.uniform1i(renderUniforms.useFBO, 0);
          }

          gl.uniform2f(renderUniforms.texelSize, 1.0 / SIM_WIDTH, 1.0 / SIM_HEIGHT);
          gl.uniform1f(renderUniforms.aspect, aspect);
          gl.uniform1f(renderUniforms.time, nowSec);
          gl.uniform2f(renderUniforms.mouse, mouse.x, mouse.y);
          gl.uniform2f(renderUniforms.mouseDir, cursorHeading.x, cursorHeading.y);
          gl.uniform1f(renderUniforms.mouseSpeed, smoothCursorSpeed);
          gl.uniform1f(renderUniforms.ambience, ambienceScalar);

          let dyeProgress = 1.0;
          let dyeRadius = 2.0;
          let isDyeActive = 0.0;

          if (dyeAnimation.active) {
            const elapsed = performance.now() - dyeAnimation.startTime;
            dyeProgress = Math.min(1.0, elapsed / dyeAnimation.duration);
            const easeProgress = 1.0 - Math.pow(1.0 - dyeProgress, 3.2);
            dyeRadius = easeProgress * 2.25;
            isDyeActive = 1.0;

            if (dyeProgress >= 1.0) {
              dyeAnimation.active = false;
              isDyeActive = 0.0;
            }
          }

          gl.uniform1f(renderUniforms.dyeActive, isDyeActive);
          gl.uniform2f(renderUniforms.dyeOrigin, dyeAnimation.origin[0], dyeAnimation.origin[1]);
          gl.uniform1f(renderUniforms.dyeRadius, dyeRadius);
          gl.uniform1f(renderUniforms.dyeProgress, dyeProgress);

          gl.uniform3fv(renderUniforms.prevColorDeep, prevThemeColors.deep);
          gl.uniform3fv(renderUniforms.prevColorMid, prevThemeColors.mid);
          gl.uniform3fv(renderUniforms.prevColorShallow, prevThemeColors.shallow);
          gl.uniform3fv(renderUniforms.prevColorHighlight, prevThemeColors.highlight);
          gl.uniform3fv(renderUniforms.prevAbsorptionCoeff, prevThemeColors.absorption);

          gl.uniform3fv(renderUniforms.colorDeep, currentThemeColors.deep);
          gl.uniform3fv(renderUniforms.colorMid, currentThemeColors.mid);
          gl.uniform3fv(renderUniforms.colorShallow, currentThemeColors.shallow);
          gl.uniform3fv(renderUniforms.colorHighlight, currentThemeColors.highlight);
          gl.uniform3fv(renderUniforms.absorptionCoeff, currentThemeColors.absorption);

          gl.drawArrays(gl.TRIANGLES, 0, 6);

          animationFrameId = requestAnimationFrame(renderWaterSimulation);
        }

        // Handle WebGL Context Loss/Restore Gracefully
        canvas.addEventListener('webglcontextlost', (e) => {
          e.preventDefault();
          contextLost = true;
          if (animationFrameId) cancelAnimationFrame(animationFrameId);
        });

        canvas.addEventListener('webglcontextrestored', () => {
          contextLost = false;
          initWebGLWaterEngine();
        });

        // Start mirror-still liquid glass surface at rest
        animationFrameId = requestAnimationFrame(renderWaterSimulation);
      }



      // =========================================================================
      // 3. KEYBOARD CHEAT-CODE LISTENER ('red', 'blue', 'green')
      // =========================================================================
      let cheatBuffer = '';

      window.addEventListener('keydown', (e) => {
        const activeTag = document.activeElement ? document.activeElement.tagName.toLowerCase() : '';
        const isTypingInInput = activeTag === 'input' || activeTag === 'textarea';
        if (isTypingInInput) return;

        if (e.key && e.key.length === 1 && /[a-zA-Z0-9]/.test(e.key)) {
          cheatBuffer = (cheatBuffer + e.key.toLowerCase()).slice(-16);

          if (cheatBuffer.endsWith('blue')) {
            applyColorPalette(PRESET_THEMES[1], true);
            cheatBuffer = '';
          } else if (cheatBuffer.endsWith('red') || cheatBuffer.endsWith('wine')) {
            applyColorPalette(PRESET_THEMES[0], true);
            cheatBuffer = '';
          } else if (cheatBuffer.endsWith('green') || cheatBuffer.endsWith('emerald')) {
            applyColorPalette(PRESET_THEMES[2], true);
            cheatBuffer = '';
          }
        }
      });

      // =========================================================================
      // 5. UI CONTROLS, DARK/LIGHT THEME & CUSTOMIZER WIRING
      // =========================================================================
      const themeToggleBtn = document.getElementById('themeToggleBtn');
      const passwordInput = document.getElementById('passwordInput');
      const togglePasswordBtn = document.getElementById('togglePasswordBtn');
      const eyeIconOpen = document.getElementById('eyeIconOpen');
      const eyeIconClosed = document.getElementById('eyeIconClosed');
      const loginForm = document.getElementById('loginForm');
      const emailInput = document.getElementById('emailInput');
      const forgotPasswordBtn = document.getElementById('forgotPasswordBtn');


      const statusToast = document.getElementById('statusToast');
      const toastMessage = document.getElementById('toastMessage');

      let toastTimeout = null;
      function showToast(message) {
        toastMessage.textContent = message;
        statusToast.classList.remove('toast-hidden');
        clearTimeout(toastTimeout);
        toastTimeout = setTimeout(() => {
          statusToast.classList.add('toast-hidden');
        }, 2800);
      }

      // Dark / Light Theme Toggle
      if (themeToggleBtn) {
        themeToggleBtn.onclick = () => {
          isDarkMode = !isDarkMode;
          if (isDarkMode) {
            body.classList.remove('theme-light');
            body.classList.add('theme-dark');
            htmlEl.classList.add('dark');
            showToast(`Dark Mode (${currentThemeColors.name})`);
          } else {
            body.classList.remove('theme-dark');
            body.classList.add('theme-light');
            htmlEl.classList.remove('dark');
            showToast(`Light Mode (${currentThemeColors.name})`);
          }
          if (propsRef.current.toggleTheme) {
            const rect = themeToggleBtn.getBoundingClientRect();
            propsRef.current.toggleTheme(isDarkMode, {
              x: rect.left + rect.width / 2,
              y: rect.top + rect.height / 2,
              element: themeToggleBtn,
              track: themeToggleBtn,
              thumb: themeToggleBtn.querySelector('.theme-switch-thumb') as HTMLElement | null
            });
          }
          triggerCapillarySplash(0.5, 0.5, 0.9);
        };
      }

      // Show / Hide Password Toggle
      if (togglePasswordBtn && passwordInput) {
        togglePasswordBtn.addEventListener('click', () => {
          const isPassword = passwordInput.type === 'password';
          passwordInput.type = isPassword ? 'text' : 'password';
          if (isPassword) {
            passwordInput.classList.remove('password-masked');
            if (eyeIconOpen) eyeIconOpen.classList.add('hidden');
            if (eyeIconClosed) eyeIconClosed.classList.remove('hidden');
            if (passwordInput.value === '••••••••••••') {
              passwordInput.value = '12345';
              if (propsRef.current.setLoginForm) {
                propsRef.current.setLoginForm(prev => ({ ...prev, password: '12345' }));
              }
            }
          } else {
            passwordInput.classList.add('password-masked');
            if (eyeIconOpen) eyeIconOpen.classList.remove('hidden');
            if (eyeIconClosed) eyeIconClosed.classList.add('hidden');
          }
        });
      }

      // Forgot Password Action
      if (forgotPasswordBtn) {
        forgotPasswordBtn.addEventListener('click', () => {
          const email = emailInput ? (emailInput.value.trim() || 'workmail@gmail.com') : 'workmail@gmail.com';
          showToast(`Password reset link sent to ${email}`);
        });
      }

      // Synchronize input fields into React props state
      if (emailInput) {
        emailInput.addEventListener('input', (e) => {
          if (propsRef.current.setLoginForm) {
            propsRef.current.setLoginForm(prev => ({ ...prev, email: (e.target as HTMLInputElement).value }));
          }
        });
      }

      if (passwordInput) {
        passwordInput.addEventListener('input', (e) => {
          if (propsRef.current.setLoginForm) {
            propsRef.current.setLoginForm(prev => ({ ...prev, password: (e.target as HTMLInputElement).value }));
          }
        });
      }

      // Real Sign In Button Authentication Execution
      const executeLogin = () => {
        const email = emailInput ? emailInput.value.trim() : '';
        let password = passwordInput ? passwordInput.value.trim() : '';
        if (password === '••••••••••••') {
          password = '12345';
        }

        if (!email || !password) {
          showToast('Please enter your work email / ID and password.');
          return;
        }

        triggerCapillarySplash(0.5, 0.5, 1.25);

        if (propsRef.current.setLoginForm) {
          propsRef.current.setLoginForm({ email, password });
        }

        if (propsRef.current.handleLogin) {
          propsRef.current.handleLogin({ email, password });
        } else {
          showToast(`Welcome back to Attendo, ${email}`);
        }
      };

      if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
          e.preventDefault();
          executeLogin();
        });
      }



      // Initialize theme from themeManager / localStorage ('red', 'blue', 'green')
      const savedThemeId = getCurrentColorTheme();
      let initialPreset = PRESET_THEMES[0];
      if (savedThemeId === 'cobalt-blue' || savedThemeId === 'blue') initialPreset = PRESET_THEMES[1];
      else if (savedThemeId === 'imperial-emerald' || savedThemeId === 'green') initialPreset = PRESET_THEMES[2];

      applyColorPalette(initialPreset, false);
      initWebGLWaterEngine();

      // Expose helpers for React Popover Controls
      window.__triggerCapillarySplash = triggerCapillarySplash;
      window.__applyCanvasTheme = (themeId, origin = null) => {
        const t = PRESET_THEMES.find(p => p.id === themeId);
        if (t) applyColorPalette(t, true, origin);
      };
      window.__applyCustomTint = (hex, origin = null) => {
        applyColorPalette(buildWaterPaletteFromHex(hex), true, origin);
      };
      window.__showCanvasToast = showToast;
      window.__setWaterAmbience = (mode) => {
        ambienceMode = mode;
        if (mode !== 'calm') triggerCapillarySplash(0.5, 0.5, 0.95);
      };

      cleanupEngine = () => {
        if (animationFrameId) cancelAnimationFrame(animationFrameId);
        applyThemeCSS();
        delete window.__triggerCapillarySplash;
        delete window.__applyCanvasTheme;
        delete window.__applyCustomTint;
        delete window.__showCanvasToast;
        delete window.__setWaterAmbience;
      };
    } catch (err) {
      console.error('Canvas Login Engine initialization error:', err);
    }

    return () => {
      if (cleanupEngine) cleanupEngine();
    };
  }, []);

  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'profiles' | 'themes'>('profiles');
  const [activeTheme, setActiveTheme] = useState<'red' | 'blue' | 'green'>(() => {
    const cur = getCurrentColorTheme();
    if (cur === 'cobalt-blue') return 'blue';
    if (cur === 'imperial-emerald') return 'green';
    return 'red';
  });
  const [activeAmbience, setActiveAmbience] = useState<'calm' | 'breeze' | 'rain'>('calm');
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const keyBtnRef = useRef<HTMLButtonElement | null>(null);

  // Close popover when clicking outside
  useEffect(() => {
    if (!isPopoverOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        popoverRef.current &&
        !popoverRef.current.contains(target) &&
        keyBtnRef.current &&
        !keyBtnRef.current.contains(target)
      ) {
        setIsPopoverOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isPopoverOpen]);

  const DEMO_PROFILES = [
    { name: 'Swathi A (Admin)', email: 'swathi@autocratengineers.in', role: 'SUPERUSER', badgeClass: 'bg-purple-900/60 text-purple-200 border-purple-700/50' },
    { name: 'Bala (Admin / HR)', email: 'bala@autocratengineers.in', role: 'SUPERUSER', badgeClass: 'bg-purple-900/60 text-purple-200 border-purple-700/50' },
    { name: 'Priyadarshini (HR)', email: 'priyadarshini@autocratengineers.in', role: 'HR', badgeClass: 'bg-indigo-900/60 text-indigo-200 border-indigo-700/50' },
    { name: 'Abhishek Gowda (HOD CNC)', email: 'abhishek@autocratengineers.in', role: 'HOD CNC', badgeClass: 'bg-sky-900/60 text-sky-200 border-sky-700/50' },
    { name: 'Selvadurai (Head of Ops/IT)', email: 'selva@autocratengineers.in', role: 'HEAD OPS/IT', badgeClass: 'bg-sky-900/60 text-sky-200 border-sky-700/50' },
    { name: 'Bharath (HOD Accounts)', email: 'bharath@autocratengineers.in', role: 'HOD ACCTS', badgeClass: 'bg-sky-900/60 text-sky-200 border-sky-700/50' },
    { name: 'Mary Basilica (HOD Logistics)', email: 'mary@autocratengineers.in', role: 'HOD LOGIS', badgeClass: 'bg-sky-900/60 text-sky-200 border-sky-700/50' },
    { name: 'Mervin Ezekiel V (Admin ID 2011)', email: '2011', role: 'ADMIN ID', badgeClass: 'bg-amber-900/60 text-amber-200 border-amber-700/50' },
    { name: 'Nikhil Ambaji Hanchate (ID 212230028)', email: 'nikhil@autocratengineers.in', role: 'EMPLOYEE', badgeClass: 'bg-emerald-900/60 text-emerald-200 border-emerald-700/50' },
    { name: 'C G Shashanth (ID 212230027)', email: '212230027', role: 'EMPLOYEE', badgeClass: 'bg-emerald-900/60 text-emerald-200 border-emerald-700/50' },
  ];

  const handleSelectProfile = (profile: typeof DEMO_PROFILES[0]) => {
    const emailInput = document.getElementById('emailInput') as HTMLInputElement | null;
    const passInput = document.getElementById('passwordInput') as HTMLInputElement | null;
    if (emailInput) emailInput.value = profile.email;
    if (passInput) {
      passInput.value = '12345';
      passInput.classList.remove('password-masked');
    }
    props.setLoginForm?.({ email: profile.email, password: '12345' });
    props.setLoginError?.('');

    if (window.__triggerCapillarySplash) {
      window.__triggerCapillarySplash(0.5, 0.5, 1.15);
    }
    if (window.__showCanvasToast) {
      window.__showCanvasToast(`Profile selected: ${profile.name}. Click Sign In to enter!`);
    }
    setIsPopoverOpen(false);
  };

  const handleSwitchTheme = (themeId: 'red' | 'blue' | 'green', e?: React.MouseEvent) => {
    setActiveTheme(themeId);
    setColorTheme(themeId);
    if (window.__applyCanvasTheme) {
      window.__applyCanvasTheme(themeId, e ? { x: e.clientX, y: e.clientY } : null);
    }
  };

  const handleSwitchAmbience = (mode: 'calm' | 'breeze' | 'rain') => {
    setActiveAmbience(mode);
    if (window.__setWaterAmbience) {
      window.__setWaterAmbience(mode);
    }
  };

  return (
    <div
      ref={containerRef}
      className="w-full min-h-screen flex items-center justify-center p-3 sm:p-6 md:p-8 select-none transition-colors duration-350 relative"
      style={{ minHeight: '100vh', width: '100%' }}
    >
      <style dangerouslySetInnerHTML={{ __html: EMBEDDED_CSS }} />
      <div
        className="w-full flex items-center justify-center"
        dangerouslySetInnerHTML={{ __html: EMBEDDED_HTML }}
      />

      {/* Floating Key Trigger & Profiles / Themes Center (React Managed) */}
      <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-[100] flex flex-col items-end">
        {/* Animated Popover */}
        {isPopoverOpen && (
          <div
            ref={popoverRef}
            className="mb-3 w-80 max-h-[min(520px,calc(100vh-100px))] flex flex-col rounded-2xl p-4 shadow-2xl border backdrop-blur-2xl bg-[#140c10]/95 border-[#2d1c24] text-rose-50 [.theme-light_&]:bg-white/95 [.theme-light_&]:border-[#e4d8dd] [.theme-light_&]:text-stone-800 transition-all duration-200"
            style={{
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.6), 0 0 30px var(--accent-glow, rgba(190, 18, 60, 0.15))'
            }}
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-white/10 [.theme-light_&]:border-black/10">
              <div>
                <h3 className="text-xs font-bold tracking-tight">Roles & Theme Center</h3>
                <p className="text-[10px] opacity-65">Switch profile or customize water theme</p>
              </div>
              <button
                type="button"
                onClick={() => setIsPopoverOpen(false)}
                className="opacity-60 hover:opacity-100 p-1 rounded-lg transition-opacity hover:bg-white/10 [.theme-light_&]:hover:bg-black/5"
                aria-label="Close"
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Tab Switcher */}
            <div className="flex items-center gap-1.5 p-1 rounded-full mb-3 border border-white/10 [.theme-light_&]:border-black/10 bg-black/30 [.theme-light_&]:bg-black/5">
              <button
                type="button"
                onClick={() => setActiveTab('profiles')}
                className={`popover-tab flex-1 flex items-center justify-center gap-1.5 ${activeTab === 'profiles' ? 'active' : ''}`}
              >
                <svg className="w-3.5 h-3.5 text-amber-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="7.5" cy="15.5" r="4.5" />
                  <path d="m21 2-9.6 9.6" />
                  <path d="m15.5 7.5 3 3L22 7l-3-3" />
                </svg>
                <span>Profiles</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('themes')}
                className={`popover-tab flex-1 flex items-center justify-center gap-1.5 ${activeTab === 'themes' ? 'active' : ''}`}
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
                  <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
                  <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
                  <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
                  <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" />
                </svg>
                <span>Themes</span>
              </button>
            </div>

            {/* TAB 1: PROFILES VIEW */}
            {activeTab === 'profiles' ? (
              <div className="flex flex-col gap-1.5 overflow-y-auto pr-1 flex-1 max-h-[360px]">
                <div className="flex items-center justify-between pb-1 text-[10px] font-semibold text-white/50 [.theme-light_&]:text-black/50">
                  <span>SELECT PROFILE TO AUTOFILL</span>
                  <span className="font-mono text-amber-400">11 ROLES</span>
                </div>
                {DEMO_PROFILES.map((p) => (
                  <button
                    key={p.email}
                    type="button"
                    onClick={() => handleSelectProfile(p)}
                    className="profile-card-item text-left w-full group"
                  >
                    <div>
                      <div className="font-semibold text-[11px] text-white/90 group-hover:text-white [.theme-light_&]:text-stone-800">
                        {p.name}
                      </div>
                      <div className="text-[9px] opacity-60 font-mono">
                        {p.email.includes('@') ? p.email : `Employee ID: ${p.email}`}
                      </div>
                    </div>
                    <span className={`font-mono text-[8px] px-1.5 py-0.5 rounded font-bold border ${p.badgeClass}`}>
                      {p.role}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              /* TAB 2: THEMES VIEW */
              <div className="flex flex-col gap-3 overflow-y-auto pr-1 flex-1 max-h-[360px]">
                {/* Preset Themes */}
                <div>
                  <div className="flex items-center justify-between text-[11px] font-medium mb-1.5 opacity-80">
                    <span>Cheat-Code Palettes</span>
                    <span className="text-[10px] font-semibold text-rose-300 [.theme-light_&]:text-rose-700 capitalize">
                      {activeTheme === 'red' ? 'Velvet Wine Red' : activeTheme === 'blue' ? 'Royal Cobalt Blue' : 'Imperial Emerald'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => handleSwitchTheme('red', e)}
                      className={`flex-1 py-1.5 rounded-lg text-[10px] font-semibold border transition-all ${
                        activeTheme === 'red'
                          ? 'border-rose-400 bg-rose-950/80 text-white shadow-[0_0_12px_rgba(225,29,72,0.4)]'
                          : 'border-white/10 bg-white/5 opacity-70 hover:opacity-100'
                      }`}
                    >
                      🍷 Velvet Red
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleSwitchTheme('blue', e)}
                      className={`flex-1 py-1.5 rounded-lg text-[10px] font-semibold border transition-all ${
                        activeTheme === 'blue'
                          ? 'border-sky-400 bg-sky-950/80 text-white shadow-[0_0_12px_rgba(14,165,233,0.4)]'
                          : 'border-white/10 bg-white/5 opacity-70 hover:opacity-100'
                      }`}
                    >
                      🌊 Cobalt Blue
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleSwitchTheme('green', e)}
                      className={`flex-1 py-1.5 rounded-lg text-[10px] font-semibold border transition-all ${
                        activeTheme === 'green'
                          ? 'border-emerald-400 bg-emerald-950/80 text-white shadow-[0_0_12px_rgba(16,185,129,0.4)]'
                          : 'border-white/10 bg-white/5 opacity-70 hover:opacity-100'
                      }`}
                    >
                      🍃 Emerald
                    </button>
                  </div>
                </div>

                {/* Custom Liquid Tint */}
                <div className="pt-2 border-t border-white/10 [.theme-light_&]:border-black/10">
                  <label className="flex items-center justify-between text-[11px] font-medium mb-1.5 opacity-80">
                    <span>Custom Liquid Tint</span>
                    <span className="font-mono text-[10px] text-rose-300">Picker</span>
                  </label>
                  <input
                    type="color"
                    defaultValue="#be123c"
                    onChange={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      window.__applyCustomTint?.(e.target.value, { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
                    }}
                    className="w-full h-8 rounded-lg cursor-pointer bg-transparent border border-white/10 [.theme-light_&]:border-black/10"
                  />
                </div>

                {/* Surface Ambience */}
                <div className="pt-2 border-t border-white/10 [.theme-light_&]:border-black/10">
                  <div className="flex items-center justify-between text-[11px] font-medium mb-1.5 opacity-80">
                    <span>Surface Ambience</span>
                    <span className="text-[10px] opacity-70 capitalize">{activeAmbience}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['calm', 'breeze', 'rain'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => handleSwitchAmbience(m)}
                        className={`text-[10.5px] font-semibold py-1.5 px-2 rounded-lg border transition-all ${
                          activeAmbience === m
                            ? 'border-amber-400/80 bg-amber-400/20 text-white'
                            : 'border-white/10 bg-white/5 opacity-60 hover:opacity-100'
                        }`}
                      >
                        {m === 'calm' ? 'Still' : m === 'breeze' ? 'Breeze' : 'Rain'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Liquid Water Interactive Actions */}
                <div className="pt-2 border-t border-white/10 [.theme-light_&]:border-black/10">
                  <div className="text-[10.5px] font-medium mb-1.5 opacity-80">
                    Water Surface Ripple
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      window.__triggerCapillarySplash?.(0.5, 0.5, 1.3);
                      window.__showCanvasToast?.('Raindrop dropped onto liquid mirror');
                    }}
                    className="w-full py-2 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium text-xs transition-colors flex items-center justify-center gap-2"
                  >
                    <span>💧</span>
                    <span>Drop Ambient Raindrop</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Circular Gold Key Trigger Button */}
        <button
          ref={keyBtnRef}
          type="button"
          onClick={() => setIsPopoverOpen((prev) => !prev)}
          id="floatingKeyBtn"
          aria-label="Open Profiles & Theme Customizer"
          title="Switch Company Profiles or Customize Themes"
          className="w-10 h-10 rounded-full flex items-center justify-center cursor-pointer bg-[#151013] border border-[#2c2026] hover:border-[#d4af37]/60 shadow-[0_8px_24px_rgba(0,0,0,0.55)] hover:scale-110 active:scale-95 transition-all focus:outline-none"
        >
          <svg
            className="w-4 h-4 text-[#d4a024] pointer-events-none transition-transform duration-200"
            style={{ transform: isPopoverOpen ? 'rotate(45deg)' : 'none' }}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="7.5" cy="15.5" r="4.5" />
            <path d="m21 2-9.6 9.6" />
            <path d="m15.5 7.5 3 3L22 7l-3-3" />
          </svg>
        </button>
      </div>
    </div>
  );
}
