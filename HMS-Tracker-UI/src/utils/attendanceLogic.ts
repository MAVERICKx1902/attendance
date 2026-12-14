export function normalizeToDateString(val: any): string | null {
  if (!val) return null;
  if (val instanceof Date) {
    if (isNaN(val.getTime())) return null;
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  const s = String(val).trim();
  if (!s || s === 'null' || s === 'undefined' || s === '-' || s.toLowerCase() === 'nan') return null;

  // Match YYYY-MM-DD
  const matchIso = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (matchIso) {
    const y = matchIso[1];
    const m = String(matchIso[2]).padStart(2, '0');
    const d = String(matchIso[3]).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  // Match DD-MM-YYYY or DD/MM/YYYY
  const matchDmy = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (matchDmy) {
    const d = String(matchDmy[1]).padStart(2, '0');
    const m = String(matchDmy[2]).padStart(2, '0');
    const y = matchDmy[3];
    return `${y}-${m}-${d}`;
  }

  // Fallback to Date parser
  const parsed = new Date(s);
  if (!isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  return null;
}

export function resolveAttendanceStatus(
  detailedCode: string | undefined | null,
  punchDateStr: string,         // "YYYY-MM-DD"
  employeeDojStr: any,          // "YYYY-MM-DD" or Date object or any date string
  durationStr?: string | null,   // "HH:MM"
  cutoffDateStr?: any           // "YYYY-MM-DD" or Date object
): 'P' | '3/4P' | '1/2P' | 'WO' | 'H' | 'PL' | 'CL' | 'SL' | '½CL' | '½SL' | '½PL' | '¾CL' | '¾SL' | '¾PL' | 'A' | '-' {
  const normPunch = normalizeToDateString(punchDateStr) || punchDateStr;
  const normDoj = normalizeToDateString(employeeDojStr);

  // Universal Pre-DOJ Guard: If punch is before DOJ, strictly return '-'
  if (normDoj && normPunch < normDoj) {
    return '-'; 
  }

  // Future / Cutoff Guard: If punch is after data collection cutoff, strictly return '-'
  const normCutoff = normalizeToDateString(cutoffDateStr);
  if (normCutoff && normPunch > normCutoff) {
    return '-';
  }

  const code = String(detailedCode || '').trim().toUpperCase();

  // Explicit unrecorded check: If status is already unrecorded or dash, strictly return '-'
  if (code === '-' || code === 'UNRECORDED') return '-';

  // Rule: If there isn't any data about 17th and 18th of September, make sure that it is a '-'
  const isSep17or18 = normPunch.endsWith('-09-17') || normPunch.endsWith('-09-18');
  if (isSep17or18) {
    const hasPunches = durationStr && durationStr !== '0' && durationStr !== '00:00' && durationStr !== '00:00:00' && durationStr !== 'nan';
    const isApprovedLeaveOrPresent = ['P', 'WO', 'HO', 'H', 'CL', 'SL', 'PL'].some(s => code.includes(s)) && !code.includes('ABSENT') && !code.includes('ALD') && code !== 'A';
    if (!detailedCode || code === '' || code === 'UNRECORDED' || code === '-' || (!hasPunches && !isApprovedLeaveOrPresent)) {
      return '-';
    }
  }

  // If it's a specified leave or recognized public holiday, respect it immediately
  if (code === 'WOA') return 'WOA';
  if (code === 'WO' || code.includes('WEEKLYOFF')) return 'WO';
  if (code === 'HO' || code === 'HOA' || code.includes('HOLIDAY') || normPunch === '2026-09-14') return 'H';

  // Casual Leave (CL) checks - distinguish half-day & partial leaves from full-day
  if (code.includes('CL')) {
    if (code.includes('½') || code.includes('1/2') || code.includes('0.5') || code.startsWith('½P') || code.includes('HD')) return '½CL';
    if (code.includes('¾') || code.includes('3/4') || code.includes('¼') || code.includes('0.75')) return '¾CL';
    return 'CL';
  }

  // Sick Leave (SL) checks - distinguish half-day & partial leaves from full-day
  if (code.includes('SL')) {
    if (code.includes('½') || code.includes('1/2') || code.includes('0.5') || code.startsWith('½P') || code.includes('HD')) return '½SL';
    if (code.includes('¾') || code.includes('3/4') || code.includes('¼') || code.includes('0.75')) return '¾SL';
    return 'SL';
  }

  // Privilege Leave (PL) checks (explicit PL leaves, ignoring plain PLD)
  if (code.includes('PL') && !code.includes('PLD')) {
    if (code.includes('½') || code.includes('1/2') || code.includes('0.5') || code.startsWith('½P') || code.includes('HD')) return '½PL';
    if (code.includes('¾') || code.includes('3/4') || code.includes('¼') || code.includes('0.75')) return '¾PL';
    return 'PL';
  }

  // Fractional Present Days (e.g. ¾PLD, ½PLD)
  if (code.includes('¾') || code.includes('3/4') || code.includes('¼') || code === '¾PLD') return '3/4P';
  if (code.includes('½') || code.includes('1/2') || code.startsWith('½P') || code.startsWith('½PLD') || code === 'HD') return '1/2P';

  // If we have duration, verify the half-day / 3/4 day / full day logic
  if (durationStr && durationStr !== 'nan') {
    let hours = 0;
    if (durationStr.includes(':')) {
      const parts = durationStr.split(':');
      hours = parseInt(parts[0] || '0') + parseInt(parts[1] || '0') / 60;
    } else {
      hours = parseFloat(durationStr) || 0;
    }

    if (hours >= 8.5) return 'P';
    if (hours >= 5.5) return '3/4P';
    if (hours >= 4.5) return '1/2P';
    if (hours > 0) return 'A'; // Anything less than 4.5 is absent
  }

  // Fallbacks if no duration is provided or duration is 0
  if (code === 'P' || code.includes('PRESENT')) return 'P';
  
  // If it's a Sunday and they didn't explicitly work (duration is 0), it's a Weekly Off
  if (new Date(punchDateStr + 'T00:00:00').getDay() === 0) return 'WO';

  if (code === 'A' || code === 'ALD' || code.includes('ABSENT')) return 'A';

  return 'A';
}

