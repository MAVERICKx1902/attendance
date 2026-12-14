export type SalaryFormula = 'calendar_30' | 'working_26' | 'biometric_hours';
export type CurrencyCode = 'INR' | 'USD';

export const STATUS_CYCLE = ['P', '3/4P', '1/2P', 'A', 'H', 'WO'] as const;
export type CycledStatus = (typeof STATUS_CYCLE)[number];

export interface AttendanceDayInput {
  date: string;
  status: string;
  workedHours: number;
  isSimulated?: boolean;
}

export interface SalaryCalculationInput {
  days: AttendanceDayInput[];
  grossSalary: number;
  deductions: number;
  bonus: number;
  formula: SalaryFormula;
  payHolidays: boolean;
  payWeekOffs: boolean;
}

export interface AttendanceTally {
  present: number;
  threeQuarter: number;
  half: number;
  absent: number;
  holiday: number;
  weekOff: number;
  paidLeaveDays: number;
  paidLeaveUnits: number;
  unrecorded: number;
  totalDays: number;
  recordedDays: number;
}

export interface SalaryBreakdown {
  tally: AttendanceTally;
  payableDays: number;
  targetDays: number;
  lopDays: number;
  dailyRate: number;
  earnedGross: number;
  lopAmount: number;
  netSalary: number;
  actualWorkedHours: number;
  effectiveHours: number;
  requiredShiftHours: number;
  progressPercent: number;
}

export function round2(val: number): number {
  return Math.round((Number.isFinite(val) ? val : 0) * 100) / 100;
}

export function cycleAttendanceStatus(currentStatus: string): CycledStatus {
  const normalized = currentStatus === 'HD' ? '1/2P' : currentStatus;
  const idx = STATUS_CYCLE.indexOf(normalized as CycledStatus);
  if (idx === -1) return 'P';
  return STATUS_CYCLE[(idx + 1) % STATUS_CYCLE.length];
}

export function getSimulatedHoursForStatus(status: string): number {
  switch (status) {
    case 'P':
      return 8.5;
    case '3/4P':
      return 6.5;
    case '1/2P':
    case 'HD':
      return 4.5;
    default:
      return 0;
  }
}

export function parsePunchDurationHours(dayLog: {
  work_hours?: number | null;
  duration?: string | number | null;
  first_punch?: string | null;
  last_punch?: string | null;
  in_time?: string | null;
  out_time?: string | null;
} | null | undefined): number {
  if (!dayLog) return 0;

  if (typeof dayLog.work_hours === 'number' && dayLog.work_hours > 0) {
    return round2(dayLog.work_hours);
  }

  if (dayLog.duration !== null && dayLog.duration !== undefined) {
    const durStr = String(dayLog.duration).trim();
    if (durStr && durStr !== 'nan' && durStr !== '00:00' && durStr !== '00:00:00') {
      if (durStr.includes(':')) {
        const parts = durStr.split(':').map((p) => parseInt(p, 10) || 0);
        const hrs = parts[0] + parts[1] / 60 + (parts[2] || 0) / 3600;
        if (hrs > 0) return round2(hrs);
      } else {
        const parsed = parseFloat(durStr);
        if (Number.isFinite(parsed) && parsed > 0) return round2(parsed);
      }
    }
  }

  const first =
    dayLog.first_punch && dayLog.first_punch !== '00:00:00'
      ? dayLog.first_punch
      : dayLog.in_time && dayLog.in_time !== '00:00:00'
        ? dayLog.in_time
        : null;
  const last =
    dayLog.last_punch && dayLog.last_punch !== '00:00:00' && dayLog.last_punch !== first
      ? dayLog.last_punch
      : dayLog.out_time && dayLog.out_time !== '00:00:00' && dayLog.out_time !== first
        ? dayLog.out_time
        : null;

  if (first && last) {
    const [inH, inM] = first.split(':').map((n) => parseInt(n, 10) || 0);
    const [outH, outM] = last.split(':').map((n) => parseInt(n, 10) || 0);
    let diffMins = outH * 60 + outM - (inH * 60 + inM);
    if (diffMins < 0) diffMins += 24 * 60;
    if (diffMins > 0 && diffMins <= 24 * 60) {
      return round2(diffMins / 60);
    }
  }

  return 0;
}

function getPaidLeaveWeight(status: string): number {
  switch (status) {
    case 'PL':
    case 'CL':
    case 'SL':
      return 1;
    case '¾PL':
    case '¾CL':
    case '¾SL':
      return 0.75;
    case '½PL':
    case '½CL':
    case '½SL':
      return 0.5;
    default:
      return 0;
  }
}

export function computeSalaryBreakdown(input: SalaryCalculationInput): SalaryBreakdown {
  const gross = Math.max(0, Number.isFinite(input.grossSalary) ? input.grossSalary : 0);
  const deductions = Math.max(0, Number.isFinite(input.deductions) ? input.deductions : 0);
  const bonus = Math.max(0, Number.isFinite(input.bonus) ? input.bonus : 0);

  const tally: AttendanceTally = {
    present: 0,
    threeQuarter: 0,
    half: 0,
    absent: 0,
    holiday: 0,
    weekOff: 0,
    paidLeaveDays: 0,
    paidLeaveUnits: 0,
    unrecorded: 0,
    totalDays: input.days.length,
    recordedDays: 0,
  };

  let actualWorkedHours = 0;

  for (const day of input.days) {
    const st = String(day.status || '-').trim();
    const leaveWeight = getPaidLeaveWeight(st);

    if (st === '-') {
      tally.unrecorded += 1;
      continue;
    }

    tally.recordedDays += 1;

    if (st === 'P') {
      tally.present += 1;
    } else if (st === '3/4P') {
      tally.threeQuarter += 1;
    } else if (st === '1/2P' || st === 'HD') {
      tally.half += 1;
    } else if (st === 'A') {
      tally.absent += 1;
    } else if (st === 'H') {
      tally.holiday += 1;
    } else if (st === 'WO') {
      tally.weekOff += 1;
    } else if (leaveWeight > 0) {
      tally.paidLeaveDays += 1;
      tally.paidLeaveUnits += leaveWeight;
    } else {
      tally.absent += 1;
    }

    if (day.workedHours > 0) {
      actualWorkedHours += day.workedHours;
    }
  }

  actualWorkedHours = round2(actualWorkedHours);

  const presentUnits =
    tally.present * 1 +
    tally.threeQuarter * 0.75 +
    tally.half * 0.5 +
    tally.paidLeaveUnits;

  const policyPaidDays =
    (input.payHolidays ? tally.holiday : 0) +
    (input.payWeekOffs ? tally.weekOff : 0);

  const rawPayableDays = round2(presentUnits + policyPaidDays);

  let payableDays = 0;
  let targetDays = 30;
  let lopDays = 0;
  let dailyRate = 0;
  let earnedGross = 0;
  let effectiveHours = actualWorkedHours;
  const STANDARD_SHIFT_HOURS = 8.5;
  let requiredShiftHours = Math.max(STANDARD_SHIFT_HOURS, (tally.recordedDays || input.days.length || 30) * STANDARD_SHIFT_HOURS);

  if (input.formula === 'calendar_30') {
    targetDays = 30;
    dailyRate = gross / 30;
    payableDays = Math.min(30, rawPayableDays);
    lopDays = round2(Math.max(0, 30 - payableDays));
    earnedGross = Math.min(gross, payableDays * dailyRate);
  } else if (input.formula === 'working_26') {
    targetDays = 26;
    dailyRate = gross / 26;
    payableDays = Math.min(26, rawPayableDays);
    lopDays = round2(Math.max(0, 26 - payableDays));
    earnedGross = Math.min(gross, payableDays * dailyRate);
  } else {
    // biometric_hours: 8.5h standard shift per recorded calendar day, crediting policy-paid H/WO and paid leaves
    const baseDays = tally.recordedDays > 0 ? tally.recordedDays : input.days.length || 30;
    targetDays = baseDays;
    requiredShiftHours = round2(baseDays * STANDARD_SHIFT_HOURS);
    const policyHours =
      (input.payHolidays ? tally.holiday * STANDARD_SHIFT_HOURS : 0) +
      (input.payWeekOffs ? tally.weekOff * STANDARD_SHIFT_HOURS : 0) +
      tally.paidLeaveUnits * STANDARD_SHIFT_HOURS;
    effectiveHours = round2(actualWorkedHours + policyHours);
    const ratio = requiredShiftHours > 0 ? Math.min(1, effectiveHours / requiredShiftHours) : 0;
    earnedGross = gross * ratio;
    dailyRate = gross / Math.max(1, baseDays);
    payableDays = round2(Math.min(baseDays, effectiveHours / STANDARD_SHIFT_HOURS));
    lopDays = round2(Math.max(0, baseDays - payableDays));
  }

  earnedGross = round2(earnedGross);
  const lopAmount = round2(Math.max(0, gross - earnedGross));
  const netSalary = round2(Math.max(0, earnedGross + bonus - deductions));
  const progressPercent = targetDays > 0 ? Math.min(100, Math.max(0, round2((payableDays / targetDays) * 100))) : 0;

  return {
    tally,
    payableDays: round2(payableDays),
    targetDays,
    lopDays,
    dailyRate: round2(dailyRate),
    earnedGross,
    lopAmount,
    netSalary,
    actualWorkedHours,
    effectiveHours,
    requiredShiftHours,
    progressPercent,
  };
}

export function formatCurrency(amount: number, currency: CurrencyCode, compact = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: compact ? 0 : 2,
    minimumFractionDigits: compact ? 0 : safe % 1 === 0 ? 0 : 2,
  }).format(safe);
}

export function buildPayrollSummaryText(params: {
  empName: string;
  empId: string;
  monthLabel: string;
  formula: SalaryFormula;
  currency: CurrencyCode;
  grossSalary: number;
  deductions: number;
  bonus: number;
  payHolidays: boolean;
  payWeekOffs: boolean;
  simulatedCount: number;
  breakdown: SalaryBreakdown;
}): string {
  const formulaLabel =
    params.formula === 'calendar_30'
      ? '30-Day Calendar Standard (Gross / 30)'
      : params.formula === 'working_26'
        ? '26-Day Working Standard (Gross / 26)'
        : 'Biometric Punch Hours (8.5h/day pro-rata)';

  const fmt = (n: number) => formatCurrency(n, params.currency);
  const { tally } = params.breakdown;

  return [
    `Autocrat Engineers — Attendo Payroll Estimate`,
    `Employee: ${params.empName} (${params.empId})`,
    `Period: ${params.monthLabel}${params.simulatedCount > 0 ? ` [Simulated: ${params.simulatedCount} day(s) modified]` : ''}`,
    `Formula: ${formulaLabel}`,
    `Policy: Holidays Paid=${params.payHolidays ? 'Yes' : 'No'} | Week Offs Paid=${params.payWeekOffs ? 'Yes' : 'No'}`,
    `Attendance: P=${tally.present}, ¾P=${tally.threeQuarter}, ½P=${tally.half}, A=${tally.absent}, H=${tally.holiday}, WO=${tally.weekOff}${tally.paidLeaveDays > 0 ? `, Leave=${tally.paidLeaveDays}` : ''}`,
    `Payable Days: ${params.breakdown.payableDays} / ${params.breakdown.targetDays} (LOP: ${params.breakdown.lopDays} days)`,
    params.formula === 'biometric_hours'
      ? `Biometric Hours: ${params.breakdown.effectiveHours}h effective (${params.breakdown.actualWorkedHours}h punched) / ${params.breakdown.requiredShiftHours}h required`
      : `Effective Daily Rate: ${fmt(params.breakdown.dailyRate)}/day`,
    `Monthly Gross: ${fmt(params.grossSalary)}`,
    `Earned Gross: ${fmt(params.breakdown.earnedGross)} (LOP Deduction: -${fmt(params.breakdown.lopAmount)})`,
    `Bonus / Incentives: +${fmt(params.bonus)}`,
    `Deductions (PF/PT/TDS): -${fmt(params.deductions)}`,
    `Net Payable Salary: ${fmt(params.breakdown.netSalary)}`,
  ].join('\n');
}
