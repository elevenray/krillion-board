// Pure helpers: dates, streaks, and leaderboard math. No Discord or disk access here,
// so everything in this file is easy to test.

export function todayStr(timeZone, now = new Date()) {
  // en-CA formats as YYYY-MM-DD
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

export function isValidDate(str) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const d = new Date(`${str}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === str;
}

export function addDays(dateStr, n) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// Monday of the week containing dateStr.
export function weekStart(dateStr) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  const dow = d.getUTCDay(); // 0 = Sunday
  const back = (dow + 6) % 7;
  return addDays(dateStr, -back);
}

// dates: array of YYYY-MM-DD strings (any order). today: YYYY-MM-DD.
// current streak counts back from today, or from yesterday if today isn't logged yet,
// so a streak doesn't read as broken before the day is over.
export function streaks(dates, today) {
  const set = new Set(dates);
  if (set.size === 0) return { current: 0, best: 0 };

  let current = 0;
  let cursor = set.has(today) ? today : addDays(today, -1);
  while (set.has(cursor)) {
    current += 1;
    cursor = addDays(cursor, -1);
  }

  const sorted = [...set].sort();
  let best = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i += 1) {
    run = addDays(sorted[i - 1], 1) === sorted[i] ? run + 1 : 1;
    if (run > best) best = run;
  }
  return { current, best: Math.max(best, current) };
}

// guildEntries: { [userId]: { [date]: { depth, rarest } } }
// period: 'today' | 'week' | 'all'
export function leaderboard(guildEntries, period, today) {
  const start = period === 'week' ? weekStart(today) : period === 'today' ? today : '0000-00-00';
  const end = period === 'all' ? '9999-99-99' : period === 'today' ? today : addDays(weekStart(today), 6);

  const rows = [];
  for (const [userId, days] of Object.entries(guildEntries || {})) {
    const inRange = Object.entries(days).filter(([date]) => date >= start && date <= end);
    if (inRange.length === 0) continue;

    const depths = inRange.map(([, e]) => e.depth);
    const total = depths.reduce((a, b) => a + b, 0);
    const { current, best } = streaks(Object.keys(days), today);
    const todayEntry = days[today] || null;

    rows.push({
      userId,
      total,
      days: inRange.length,
      average: total / inRange.length,
      bestDay: Math.max(...depths),
      currentStreak: current,
      bestStreak: best,
      todayEntry,
    });
  }

  rows.sort((a, b) => b.total - a.total || b.days - a.days || a.userId.localeCompare(b.userId));
  return rows;
}

export function formatNumber(n) {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}
