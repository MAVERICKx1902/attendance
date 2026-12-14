import React, {
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  useMemo,
  useCallback,
} from 'react';
import { createPortal, flushSync } from 'react-dom';
import {
  Calculator,
  X,
  Copy,
  Check,
  RotateCcw,
  Clock,
  Calendar,
  Briefcase,
  Sparkles,
} from 'lucide-react';
import {
  AttendanceDayInput,
  CurrencyCode,
  SalaryFormula,
  computeSalaryBreakdown,
  formatCurrency,
  buildPayrollSummaryText,
} from '../../utils/salaryCalculator';

type BubblePhase = 'closed' | 'opening' | 'open' | 'closing';

interface GhostState {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface StoredPrefs {
  currency: CurrencyCode;
  grossINR: number;
  grossUSD: number;
  deductionsINR: number;
  deductionsUSD: number;
  bonusINR: number;
  bonusUSD: number;
  formula: SalaryFormula;
  payHolidays: boolean;
  payWeekOffs: boolean;
}

const DEFAULT_PREFS: StoredPrefs = {
  currency: 'INR',
  grossINR: 45000,
  grossUSD: 2500,
  deductionsINR: 2400,
  deductionsUSD: 150,
  bonusINR: 0,
  bonusUSD: 0,
  formula: 'calendar_30',
  payHolidays: true,
  payWeekOffs: true,
};

const FORMULA_OPTIONS: Array<{
  id: SalaryFormula;
  title: string;
  subtitle: string;
  badge: string;
  icon: 'calendar' | 'briefcase' | 'clock';
}> = [
  {
    id: 'calendar_30',
    title: '30-Day Calendar Standard',
    subtitle: 'Gross / 30 per day across calendar days',
    badge: 'Gross ÷ 30',
    icon: 'calendar',
  },
  {
    id: 'working_26',
    title: '26-Day Working Standard',
    subtitle: 'Gross / 26 per day across working days',
    badge: 'Gross ÷ 26',
    icon: 'briefcase',
  },
  {
    id: 'biometric_hours',
    title: 'Biometric Punch Hours',
    subtitle: 'Pro-rata logged punch hours vs. 8h shift',
    badge: '8h / day',
    icon: 'clock',
  },
];

export interface SalaryCalculatorBubbleProps {
  days: AttendanceDayInput[];
  monthLabel: string;
  empName: string;
  empId: string;
  simulatedCount?: number;
  onResetSimulation?: () => void;
  showToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

function loadPrefs(storageKey: string): StoredPrefs {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<StoredPrefs>;
    return {
      ...DEFAULT_PREFS,
      ...parsed,
      currency: parsed.currency === 'USD' ? 'USD' : 'INR',
      formula:
        parsed.formula === 'working_26' || parsed.formula === 'biometric_hours'
          ? parsed.formula
          : 'calendar_30',
      payHolidays: typeof parsed.payHolidays === 'boolean' ? parsed.payHolidays : true,
      payWeekOffs: typeof parsed.payWeekOffs === 'boolean' ? parsed.payWeekOffs : true,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function SalaryCalculatorBubble({
  days,
  monthLabel,
  empName,
  empId,
  simulatedCount = 0,
  onResetSimulation,
  showToast,
}: SalaryCalculatorBubbleProps) {
  const storageKey = `attendo_salary_calc_prefs_${empId || 'emp'}`;
  const [prefs, setPrefs] = useState<StoredPrefs>(() => loadPrefs(storageKey));

  // Reload browser-local preferences when employee changes (read-only, zero DB writes)
  useEffect(() => {
    setPrefs(loadPrefs(storageKey));
  }, [storageKey]);

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota errors
    }
  }, [prefs, storageKey]);

  const [phase, setPhase] = useState<BubblePhase>('closed');
  const [pillVisible, setPillVisible] = useState(true);
  const [pillSettling, setPillSettling] = useState(false);
  const [ghostRect, setGhostRect] = useState<GhostState | null>(null);
  const [copied, setCopied] = useState(false);
  const [openCycleId, setOpenCycleId] = useState(0);

  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    const rowEnterClass = phase === 'open' ? 'gs-row-enter' : '';

  return () => mq.removeEventListener('change', onChange);
  }, []);

  const pillRef = useRef<HTMLButtonElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const windowRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const ghostRef = useRef<HTMLDivElement | null>(null);

  // Sliding selection highlight refs for formula cards
  const formulaListRef = useRef<HTMLDivElement | null>(null);
  const formulaCardRefs = useRef<Record<SalaryFormula, HTMLButtonElement | null>>({
    calendar_30: null,
    working_26: null,
    biometric_hours: null,
  });
  const [hlStyle, setHlStyle] = useState<{ top: number; height: number; ready: boolean }>({
    top: 0,
    height: 0,
    ready: false,
  });

  const activeAnimationsRef = useRef<Animation[]>([]);
  const timersRef = useRef<number[]>([]);

  const clearTimersAndAnimations = useCallback(() => {
    for (const anim of activeAnimationsRef.current) {
      try {
        anim.cancel();
      } catch {
        // ignore
      }
    }
    activeAnimationsRef.current = [];
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  useEffect(() => {
    const rowEnterClass = phase === 'open' ? 'gs-row-enter' : '';

  return () => clearTimersAndAnimations();
  }, [clearTimersAndAnimations]);

  // Active currency-specific values
  const grossSalary = prefs.currency === 'INR' ? prefs.grossINR : prefs.grossUSD;
  const deductions = prefs.currency === 'INR' ? prefs.deductionsINR : prefs.deductionsUSD;
  const bonus = prefs.currency === 'INR' ? prefs.bonusINR : prefs.bonusUSD;

  const breakdown = useMemo(
    () =>
      computeSalaryBreakdown({
        days,
        grossSalary,
        deductions,
        bonus,
        formula: prefs.formula,
        payHolidays: prefs.payHolidays,
        payWeekOffs: prefs.payWeekOffs,
      }),
    [days, grossSalary, deductions, bonus, prefs.formula, prefs.payHolidays, prefs.payWeekOffs]
  );

  // Badge pop tick when Net Pay changes
  const [badgePopKey, setBadgePopKey] = useState(0);
  const prevNetRef = useRef<number>(breakdown.netSalary);
  useEffect(() => {
    if (prevNetRef.current !== breakdown.netSalary) {
      prevNetRef.current = breakdown.netSalary;
      setBadgePopKey((k) => k + 1);
    }
  }, [breakdown.netSalary]);

  // Measure sliding selection highlight for active formula card
  const measureSelectionHighlight = useCallback(() => {
    const activeBtn = formulaCardRefs.current[prefs.formula];
    if (!activeBtn) return;
    setHlStyle({
      top: activeBtn.offsetTop,
      height: activeBtn.offsetHeight,
      ready: true,
    });
  }, [prefs.formula]);

  useLayoutEffect(() => {
    if (phase === 'closed') return;
    measureSelectionHighlight();
  }, [phase, prefs.formula, measureSelectionHighlight]);

  useEffect(() => {
    if (phase === 'closed') return;
    const onResize = () => measureSelectionHighlight();
    window.addEventListener('resize', onResize);
    const rowEnterClass = phase === 'open' ? 'gs-row-enter' : '';

  return () => window.removeEventListener('resize', onResize);
  }, [phase, measureSelectionHighlight]);

  const handleOpen = useCallback(() => {
    if (phase === 'opening' || phase === 'open') return;
    clearTimersAndAnimations();
    setGhostRect(null);
    setPillSettling(false);
    setOpenCycleId((id) => id + 1);

    const pillEl = pillRef.current;
    const pillRect = pillEl ? pillEl.getBoundingClientRect() : null;

    flushSync(() => {
      setPillVisible(false);
      setPhase('opening');
    });

    const backdropEl = backdropRef.current;
    const winEl = windowRef.current;
    const innerEl = contentRef.current;

    if (!winEl || !backdropEl) {
      setPhase('open');
      return;
    }

    if (reducedMotion || !pillRect || typeof winEl.animate !== 'function') {
      backdropEl.style.opacity = '1';
      winEl.style.clipPath = 'none';
      winEl.style.opacity = '1';
      if (innerEl) {
        innerEl.style.opacity = '1';
        innerEl.style.transform = 'translateY(0)';
      }
      setPhase('open');
      return;
    }

    const winRect = winEl.getBoundingClientRect();
    const insetTop = Math.max(0, pillRect.top - winRect.top);
    const insetRight = Math.max(0, winRect.right - pillRect.right);
    const insetBottom = Math.max(0, winRect.bottom - pillRect.bottom);
    const insetLeft = Math.max(0, pillRect.left - winRect.left);

    const startClip = `inset(${insetTop}px ${insetRight}px ${insetBottom}px ${insetLeft}px round 999px)`;
    const endClip = 'inset(0px 0px 0px 0px round 28px)';

    if (innerEl) {
      innerEl.style.opacity = '0';
      innerEl.style.transform = 'translateY(-6px)';
    }

    const backdropAnim = backdropEl.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 240,
      easing: 'ease-out',
      fill: 'forwards',
    });

    const clipAnim = winEl.animate(
      [{ clipPath: startClip }, { clipPath: endClip }],
      {
        duration: 460,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
        fill: 'forwards',
      }
    );

    activeAnimationsRef.current.push(backdropAnim, clipAnim);

    clipAnim.onfinish = () => {
      winEl.style.clipPath = 'none';
      const isDarkMode = document.documentElement.classList.contains('dark');
      const bloomFrom = isDarkMode
        ? '0 16px 40px -12px rgba(0, 0, 0, 0.65), inset 0 1.5px 1px rgba(255, 255, 255, 0.2)'
        : '0 12px 32px -12px rgba(15, 23, 42, 0.16), inset 0 1.5px 1px rgba(255, 255, 255, 0.98)';
      const bloomTo = isDarkMode
        ? '0 32px 80px -14px rgba(0, 0, 0, 0.85), 0 8px 32px -8px rgba(37, 99, 235, 0.28), inset 0 1.5px 1px rgba(255, 255, 255, 0.24)'
        : '0 28px 72px -14px rgba(15, 23, 42, 0.24), 0 8px 28px -8px rgba(48, 79, 254, 0.16), inset 0 1.5px 1px rgba(255, 255, 255, 0.98)';

      const shadowAnim = winEl.animate(
        [{ boxShadow: bloomFrom }, { boxShadow: bloomTo }],
        {
          duration: 300,
          easing: 'ease-out',
          fill: 'forwards',
        }
      );
      activeAnimationsRef.current.push(shadowAnim);

      if (innerEl) {
        const innerAnim = innerEl.animate(
          [
            { opacity: 0, transform: 'translateY(-6px)' },
            { opacity: 1, transform: 'translateY(0px)' },
          ],
          {
            duration: 240,
            delay: 80,
            easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
            fill: 'forwards',
          }
        );
        activeAnimationsRef.current.push(innerAnim);
      }

      setPhase('open');
    };
  }, [phase, reducedMotion, clearTimersAndAnimations]);

  const handleClose = useCallback(() => {
    if (phase === 'closed' || phase === 'closing') return;
    clearTimersAndAnimations();

    const winEl = windowRef.current;
    const backdropEl = backdropRef.current;
    const pillEl = pillRef.current;

    const winRect = winEl ? winEl.getBoundingClientRect() : null;
    const pillRect = pillEl ? pillEl.getBoundingClientRect() : null;

    if (
      reducedMotion ||
      !winEl ||
      !winRect ||
      !pillRect ||
      winRect.width === 0 ||
      typeof winEl.animate !== 'function'
    ) {
      setGhostRect(null);
      setPillVisible(true);
      setPhase('closed');
      return;
    }

    flushSync(() => {
      setPhase('closing');
      setGhostRect({
        left: winRect.left,
        top: winRect.top,
        width: winRect.width,
        height: winRect.height,
      });
    });

    // Fade out window & backdrop cleanly over 220ms
    const winFade = winEl.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 220,
      easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
      fill: 'forwards',
    });
    activeAnimationsRef.current.push(winFade);
    winFade.onfinish = () => {
      if (windowRef.current) {
        windowRef.current.style.visibility = 'hidden';
      }
    };

    if (backdropEl) {
      const bdFade = backdropEl.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 220,
        easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
        fill: 'forwards',
      });
      activeAnimationsRef.current.push(bdFade);
    }

    const ghostEl = ghostRef.current;
    if (!ghostEl) {
      setGhostRect(null);
      setPillVisible(true);
      setPhase('closed');
      return;
    }

    // Build 40 WAAPI keyframes with quartic ease-out (1 - Math.pow(1 - p, 4))
    const FRAMES = 40;
    const targetSx = Math.max(0.05, pillRect.width / winRect.width);
    const targetSy = Math.max(0.05, pillRect.height / winRect.height);
    const dxTotal = pillRect.left - winRect.left;
    const dyTotal = pillRect.top - winRect.top;
    const startRadius = 28;
    const endRadius = pillRect.height / 2;

    const keyframes: Keyframe[] = [];
    for (let i = 0; i < FRAMES; i++) {
      const p = i / (FRAMES - 1);
      const e = 1 - Math.pow(1 - p, 4);
      const tx = dxTotal * e;
      const ty = dyTotal * e;
      const sx = 1 + (targetSx - 1) * e;
      const sy = 1 + (targetSy - 1) * e;
      const r = startRadius + (endRadius - startRadius) * e;
      const rx = (r / sx).toFixed(2);
      const ry = (r / sy).toFixed(2);
      const opacity = p < 0.72 ? 1 : Math.max(0, 1 - (p - 0.72) / 0.28);

      keyframes.push({
        transform: `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`,
        borderRadius: `${rx}px / ${ry}px`,
        opacity,
      });
    }

    const ghostAnim = ghostEl.animate(keyframes, {
      duration: 700,
      easing: 'linear',
      fill: 'forwards',
    });
    activeAnimationsRef.current.push(ghostAnim);

    // Reveal pill at 74% (~518ms) with 450ms settle pulse
    const revealTimer = window.setTimeout(() => {
      setPillVisible(true);
      setPillSettling(true);
      const settleClearTimer = window.setTimeout(() => {
        setPillSettling(false);
      }, 450);
      timersRef.current.push(settleClearTimer);
    }, Math.round(700 * 0.74));
    timersRef.current.push(revealTimer);

    ghostAnim.onfinish = () => {
      setGhostRect(null);
      setPillVisible(true);
      setPhase('closed');
    };
  }, [phase, reducedMotion, clearTimersAndAnimations]);

  // Global keyboard shortcuts: Cmd/Ctrl + K toggles, Escape closes
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const isModK = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k';
      if (isModK) {
        e.preventDefault();
        if (phase === 'closed' || phase === 'closing') {
          handleOpen();
        } else {
          handleClose();
        }
        return;
      }

      if (e.key === 'Escape' && (phase === 'open' || phase === 'opening')) {
        e.preventDefault();
        handleClose();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    const rowEnterClass = phase === 'open' ? 'gs-row-enter' : '';

  return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, handleOpen, handleClose]);

  const updateNumericField = (
    field: 'gross' | 'deductions' | 'bonus',
    rawValue: string
  ) => {
    const cleaned = rawValue.replace(/[^\d.]/g, '');
    const numeric = cleaned === '' ? 0 : Math.max(0, parseFloat(cleaned) || 0);
    setPrefs((prev) => {
      const isINR = prev.currency === 'INR';
      if (field === 'gross') {
        return isINR ? { ...prev, grossINR: numeric } : { ...prev, grossUSD: numeric };
      }
      if (field === 'deductions') {
        return isINR
          ? { ...prev, deductionsINR: numeric }
          : { ...prev, deductionsUSD: numeric };
      }
      return isINR ? { ...prev, bonusINR: numeric } : { ...prev, bonusUSD: numeric };
    });
  };

  const handleCopySummary = async () => {
    const summary = buildPayrollSummaryText({
      empName,
      empId,
      monthLabel,
      formula: prefs.formula,
      currency: prefs.currency,
      grossSalary,
      deductions,
      bonus,
      payHolidays: prefs.payHolidays,
      payWeekOffs: prefs.payWeekOffs,
      simulatedCount,
      breakdown,
    });

    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      showToast?.('Payroll summary copied to clipboard', 'success');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast?.('Could not access clipboard', 'error');
    }
  };

  const formattedNetCompact = formatCurrency(breakdown.netSalary, prefs.currency, true);
  const formattedNetFull = formatCurrency(breakdown.netSalary, prefs.currency);
  const isModalMounted = phase !== 'closed';

  const rowEnterClass = phase === 'open' ? 'gs-row-enter' : '';

  return (
    <>
      {/* Centered Header Trigger Pill (.gs-pill) */}
      <button
        ref={pillRef}
        type="button"
        onClick={handleOpen}
        aria-label="Open Salary Calculator Bubble (Command K)"
        aria-expanded={phase === 'open' || phase === 'opening'}
        style={{
          opacity: pillVisible ? 1 : 0,
          pointerEvents: pillVisible ? 'auto' : 'none',
        }}
        className={`gs-pill px-3 sm:px-3.5 py-1.5 text-slate-800 dark:text-slate-100 cursor-pointer select-none outline-none focus-visible:ring-2 focus-visible:ring-[#304FFE] ${
          pillSettling ? 'gs-pill--settling' : ''
        }`}
      >
        <span className="w-6 h-6 rounded-full bg-gradient-to-br from-[#304FFE] to-[#2563EB] text-white flex items-center justify-center shadow-sm shrink-0">
          <Calculator className="w-3.5 h-3.5" />
        </span>

        <span className="hidden md:inline text-xs font-bold tracking-tight text-slate-700 dark:text-slate-200">
          Salary
        </span>

        <span
          key={badgePopKey}
          className="gs-ask-pop px-2 py-0.5 rounded-full text-[11px] font-extrabold font-mono bg-[#304FFE]/10 dark:bg-blue-500/20 text-[#304FFE] dark:text-blue-300 border border-[#304FFE]/20 dark:border-blue-400/25 tabular-nums"
        >
          {formattedNetCompact}
        </span>

        {simulatedCount > 0 && (
          <span
            className="w-2 h-2 rounded-full bg-cyan-500 shadow-[0_0_8px_rgba(6,182,212,0.8)] shrink-0"
            title={`${simulatedCount} simulated day(s)`}
          />
        )}

        <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400 bg-slate-900/5 dark:bg-white/10 border border-slate-900/10 dark:border-white/10">
          ⌘K
        </kbd>
      </button>

      {/* Modal Portal */}
      {isModalMounted &&
        createPortal(
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-5">
            {/* Blurred Backdrop */}
            <div
              ref={backdropRef}
              onClick={handleClose}
              className="gs-backdrop fixed inset-0 cursor-pointer"
              aria-hidden="true"
            />

            {/* Centered Glassmorphic Window */}
            <div
              ref={windowRef}
              role="dialog"
              aria-modal="true"
              aria-label="Apple-Style Glassmorphic Salary Calculator"
              onClick={(e) => e.stopPropagation()}
              className="gs-window relative z-10 w-full max-w-[560px] max-h-[88vh] overflow-y-auto text-slate-900 dark:text-slate-100"
            >
              <div ref={contentRef} key={openCycleId} className="p-4 sm:p-6 space-y-4">
                {/* Modal Header */}
                <div
                  className={`${rowEnterClass} flex items-start justify-between gap-3 border-b border-slate-200/70 dark:border-white/10 pb-3.5`}
                  style={{ '--gs-delay': '0ms' } as React.CSSProperties}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-[#304FFE] to-[#1D4ED8] text-white flex items-center justify-center shadow-md shrink-0">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-sm sm:text-[15px] font-extrabold tracking-tight text-slate-900 dark:text-white">
                          Salary Calculator
                        </h2>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold font-mono bg-slate-900/5 dark:bg-white/10 text-slate-600 dark:text-slate-300">
                          {monthLabel}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        Read-only calendar sync · {empName} ({empId})
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {/* Currency Toggle */}
                    <div className="inline-flex p-0.5 rounded-full bg-slate-200/70 dark:bg-white/10 border border-slate-300/60 dark:border-white/10">
                      {(['INR', 'USD'] as CurrencyCode[]).map((cur) => {
                        const active = prefs.currency === cur;
                        const rowEnterClass = phase === 'open' ? 'gs-row-enter' : '';

  return (
                          <button
                            key={cur}
                            type="button"
                            onClick={() => setPrefs((p) => ({ ...p, currency: cur }))}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                              active
                                ? 'bg-white dark:bg-[#304FFE] text-[#304FFE] dark:text-white shadow-xs'
                                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            {cur === 'INR' ? '₹ INR' : '$ USD'}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={handleClose}
                      aria-label="Close Salary Calculator"
                      className="w-8 h-8 rounded-full bg-slate-200/70 dark:bg-white/10 hover:bg-slate-300/80 dark:hover:bg-white/20 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Net Payable Salary Hero Card */}
                <div
                  className={`${rowEnterClass} rounded-2xl p-4 bg-gradient-to-br from-[#06123a] via-[#0c2678] to-[#224ce0] text-white shadow-lg border border-white/15 relative overflow-hidden`}
                  style={{ '--gs-delay': '22ms' } as React.CSSProperties}
                >
                  <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-200/90">
                        Estimated Net Payable Salary
                      </div>
                      <div className="text-2xl sm:text-3xl font-black font-mono tracking-tight tabular-nums mt-0.5">
                        {formattedNetFull}
                      </div>
                      <div className="text-[11px] text-blue-100/90 mt-1 flex items-center gap-2 flex-wrap">
                        <span>
                          Daily Rate:{' '}
                          <strong className="text-white font-mono">
                            {formatCurrency(breakdown.dailyRate, prefs.currency)}
                          </strong>
                        </span>
                        <span>•</span>
                        <span>
                          LOP:{' '}
                          <strong className="text-rose-200 font-mono">
                            -{formatCurrency(breakdown.lopAmount, prefs.currency)}
                          </strong>
                        </span>
                      </div>
                    </div>

                    {simulatedCount > 0 && onResetSimulation && (
                      <button
                        type="button"
                        onClick={onResetSimulation}
                        className="self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold bg-white/15 hover:bg-white/25 border border-white/25 text-white transition-colors cursor-pointer shrink-0"
                        title="Reset simulated calendar changes to actual attendance"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reset {simulatedCount} Sim</span>
                      </button>
                    )}
                  </div>

                  {/* Payable Days Progress Bar */}
                  <div className="relative z-10 mt-3.5 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-medium text-blue-100">
                      <span>
                        {prefs.formula === 'biometric_hours'
                          ? `Effective Hours: ${breakdown.effectiveHours}h / ${breakdown.requiredShiftHours}h`
                          : `Payable Days: ${breakdown.payableDays} / ${breakdown.targetDays} days`}
                      </span>
                      <span className="font-mono font-bold text-white">
                        {breakdown.progressPercent}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-white/15 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan-300 via-emerald-300 to-emerald-400 transition-all duration-300"
                        style={{ width: `${breakdown.progressPercent}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Salary Inputs */}
                <div
                  className={`${rowEnterClass} grid grid-cols-1 sm:grid-cols-3 gap-2.5`}
                  style={{ '--gs-delay': '44ms' } as React.CSSProperties}
                >
                  <label className="block rounded-2xl p-2.5 bg-white/75 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Monthly Gross ({prefs.currency === 'INR' ? '₹' : '$'})
                    </span>
                    <input
                      type="number"
                      min={0}
                      step={prefs.currency === 'INR' ? 500 : 50}
                      value={grossSalary || ''}
                      onChange={(e) => updateNumericField('gross', e.target.value)}
                      placeholder="0"
                      className="mt-1 w-full bg-transparent font-mono font-bold text-sm text-slate-900 dark:text-white outline-none"
                    />
                  </label>

                  <label className="block rounded-2xl p-2.5 bg-white/75 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Deductions (PF/PT/TDS)
                    </span>
                    <input
                      type="number"
                      min={0}
                      step={100}
                      value={deductions || ''}
                      onChange={(e) => updateNumericField('deductions', e.target.value)}
                      placeholder="0"
                      className="mt-1 w-full bg-transparent font-mono font-bold text-sm text-rose-600 dark:text-rose-400 outline-none"
                    />
                  </label>

                  <label className="block rounded-2xl p-2.5 bg-white/75 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Bonus / Incentives
                    </span>
                    <input
                      type="number"
                      min={0}
                      step={100}
                      value={bonus || ''}
                      onChange={(e) => updateNumericField('bonus', e.target.value)}
                      placeholder="0"
                      className="mt-1 w-full bg-transparent font-mono font-bold text-sm text-emerald-600 dark:text-emerald-400 outline-none"
                    />
                  </label>
                </div>

                {/* Formula Selector with Sliding Selection Highlight (.gs-selection-hl) */}
                <div
                  className={`${rowEnterClass} space-y-2`}
                  style={{ '--gs-delay': '66ms' } as React.CSSProperties}
                >
                  <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-0.5">
                    Payroll Formula
                  </div>

                  <div
                    ref={formulaListRef}
                    className="relative space-y-1.5 p-1 rounded-2xl bg-slate-100/75 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/10"
                  >
                    {hlStyle.ready && (
                      <div
                        className="gs-selection-hl"
                        style={{
                          transform: `translate3d(0, ${hlStyle.top}px, 0)`,
                          height: `${hlStyle.height}px`,
                          left: '4px',
                          right: '4px',
                        }}
                      />
                    )}

                    {FORMULA_OPTIONS.map((opt) => {
                      const isSelected = prefs.formula === opt.id;
                      const rowEnterClass = phase === 'open' ? 'gs-row-enter' : '';

  return (
                        <button
                          key={opt.id}
                          ref={(el) => {
                            formulaCardRefs.current[opt.id] = el;
                          }}
                          type="button"
                          onClick={() => setPrefs((p) => ({ ...p, formula: opt.id }))}
                          className="relative z-10 w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-2xl text-left cursor-pointer outline-none"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                                isSelected
                                  ? 'bg-[#304FFE] text-white shadow-xs'
                                  : 'bg-white/80 dark:bg-white/10 text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {opt.icon === 'calendar' ? (
                                <Calendar className="w-3.5 h-3.5" />
                              ) : opt.icon === 'briefcase' ? (
                                <Briefcase className="w-3.5 h-3.5" />
                              ) : (
                                <Clock className="w-3.5 h-3.5" />
                              )}
                            </span>
                            <div className="min-w-0">
                              <div
                                className={`text-xs font-bold truncate ${
                                  isSelected
                                    ? 'text-[#304FFE] dark:text-blue-300'
                                    : 'text-slate-800 dark:text-slate-200'
                                }`}
                              >
                                {opt.title}
                              </div>
                              <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                                {opt.subtitle}
                              </div>
                            </div>
                          </div>

                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold shrink-0 ${
                              isSelected
                                ? 'bg-[#304FFE]/15 dark:bg-blue-500/25 text-[#304FFE] dark:text-blue-200'
                                : 'bg-slate-200/70 dark:bg-white/10 text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            {opt.badge}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Payable Policy Toggles */}
                <div
                  className={`${rowEnterClass} grid grid-cols-1 sm:grid-cols-2 gap-2`}
                  style={{ '--gs-delay': '88ms' } as React.CSSProperties}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setPrefs((p) => ({ ...p, payHolidays: !p.payHolidays }))
                    }
                    className={`flex items-center justify-between px-3 py-2.5 rounded-2xl border text-left transition-colors cursor-pointer ${
                      prefs.payHolidays
                        ? 'bg-blue-50/80 dark:bg-blue-500/15 border-blue-300/80 dark:border-blue-500/35'
                        : 'bg-white/60 dark:bg-white/[0.03] border-slate-200/80 dark:border-white/10'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                        Holidays (H) Paid
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        {breakdown.tally.holiday} day(s) this month
                      </div>
                    </div>
                    <span
                      className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center ${
                        prefs.payHolidays
                          ? 'bg-[#304FFE] justify-end'
                          : 'bg-slate-300 dark:bg-slate-700 justify-start'
                      }`}
                    >
                      <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setPrefs((p) => ({ ...p, payWeekOffs: !p.payWeekOffs }))
                    }
                    className={`flex items-center justify-between px-3 py-2.5 rounded-2xl border text-left transition-colors cursor-pointer ${
                      prefs.payWeekOffs
                        ? 'bg-indigo-50/80 dark:bg-indigo-500/15 border-indigo-300/80 dark:border-indigo-500/35'
                        : 'bg-white/60 dark:bg-white/[0.03] border-slate-200/80 dark:border-white/10'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                        Week Offs (WO) Paid
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        {breakdown.tally.weekOff} day(s) this month
                      </div>
                    </div>
                    <span
                      className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center ${
                        prefs.payWeekOffs
                          ? 'bg-[#304FFE] justify-end'
                          : 'bg-slate-300 dark:bg-slate-700 justify-start'
                      }`}
                    >
                      <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
                    </span>
                  </button>
                </div>

                {/* Attendance Tally Chips */}
                <div
                  className={`${rowEnterClass} space-y-2`}
                  style={{ '--gs-delay': '110ms' } as React.CSSProperties}
                >
                  <div className="flex items-center justify-between text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-0.5">
                    <span>Attendance Breakdown</span>
                    <span className="font-mono normal-case text-slate-600 dark:text-slate-300">
                      {breakdown.actualWorkedHours}h punched · LOP {breakdown.lopDays}d
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-500/30">
                      P: {breakdown.tally.present}
                    </span>
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-orange-50 dark:bg-orange-500/15 text-orange-700 dark:text-orange-300 border border-orange-200/80 dark:border-orange-500/30">
                      ¾P: {breakdown.tally.threeQuarter}
                    </span>
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-yellow-50 dark:bg-yellow-500/15 text-yellow-800 dark:text-yellow-300 border border-yellow-200/80 dark:border-yellow-500/30">
                      ½P: {breakdown.tally.half}
                    </span>
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-500/30">
                      A: {breakdown.tally.absent}
                    </span>
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-500/30">
                      H: {breakdown.tally.holiday}
                    </span>
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-500/30">
                      WO: {breakdown.tally.weekOff}
                    </span>
                    {breakdown.tally.paidLeaveDays > 0 && (
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-purple-50 dark:bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-200/80 dark:border-purple-500/30">
                        Leave: {breakdown.tally.paidLeaveDays}
                      </span>
                    )}
                  </div>
                </div>

                {/* Footer Actions */}
                <div
                  className={`${rowEnterClass} flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-white/10`}
                  style={{ '--gs-delay': '132ms' } as React.CSSProperties}
                >
                  <span className="text-[10.5px] text-slate-500 dark:text-slate-400">
                    Click any calendar date to simulate status · Read-only
                  </span>

                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold bg-[#304FFE] hover:bg-[#253dc5] text-white shadow-md transition-all active:scale-95 cursor-pointer shrink-0"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Payroll Summary</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* 40-Keyframe Close Retraction Ghost Overlay (.gs-ghost) */}
            {ghostRect && (
              <div
                ref={ghostRef}
                className="gs-ghost z-[130]"
                style={{
                  left: `${ghostRect.left}px`,
                  top: `${ghostRect.top}px`,
                  width: `${ghostRect.width}px`,
                  height: `${ghostRect.height}px`,
                }}
                aria-hidden="true"
              />
            )}
          </div>,
          document.body
        )}
    </>
  );
}
