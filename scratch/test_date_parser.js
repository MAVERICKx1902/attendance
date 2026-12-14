function parseDateStrict(val) {
    if (!val) return null;
    if (val instanceof Date) {
        if (!isNaN(val.getTime())) {
            const y = val.getFullYear();
            const m = String(val.getMonth() + 1).padStart(2, '0');
            const day = String(val.getDate()).padStart(2, '0');
            return `${y}-${m}-${day}`;
        }
        return null;
    }
    const num = Number(val);
    if (!isNaN(num) && num > 30000 && num < 60000) {
        const d = new Date(Math.round((num - 25569) * 86400 * 1000));
        if (!isNaN(d.getTime())) {
            return d.toISOString().slice(0, 10);
        }
    }
    const str = String(val).trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
    const dmMatch = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
    if (dmMatch) {
        const d = dmMatch[1].padStart(2, '0');
        const m = dmMatch[2].padStart(2, '0');
        const y = dmMatch[3];
        return `${y}-${m}-${d}`;
    }
    const d = new Date(val);
    if (!isNaN(d.getTime())) {
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    }
    return null;
}

console.log('46283:', parseDateStrict(46283));
console.log('"46283":', parseDateStrict("46283"));
console.log('"2026-09-18 00:00:00":', parseDateStrict("2026-09-18 00:00:00"));
console.log('"18-09-2026":', parseDateStrict("18-09-2026"));
console.log('"18/09/2026":', parseDateStrict("18/09/2026"));
console.log('new Date(2026, 8, 18):', parseDateStrict(new Date(2026, 8, 18)));
