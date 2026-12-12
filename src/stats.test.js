import assert from 'node:assert/strict';
import { addDays, isValidDate, leaderboard, streaks, todayStr, weekStart } from './stats.js';

// dates
assert.equal(addDays('2026-12-31', 1), '2027-01-01');
assert.equal(addDays('2026-03-01', -1), '2026-02-28');
assert.equal(weekStart('2026-12-11'), '2026-12-07'); // Fri -> Mon
assert.equal(weekStart('2026-12-13'), '2026-12-07'); // Sun -> Mon
assert.equal(weekStart('2026-12-07'), '2026-12-07'); // Mon -> Mon
assert.ok(isValidDate('2026-12-11'));
assert.ok(!isValidDate('2026-02-30'));
assert.ok(!isValidDate('12/11/2026'));

// timezone: 2026-12-12 03:00 UTC is still Dec 11 in Los Angeles
assert.equal(todayStr('America/Los_Angeles', new Date('2026-12-12T03:00:00Z')), '2026-12-11');
assert.equal(todayStr('UTC', new Date('2026-12-12T03:00:00Z')), '2026-12-12');

// streaks
assert.deepEqual(streaks([], '2026-12-11'), { current: 0, best: 0 });
assert.deepEqual(streaks(['2026-12-09', '2026-12-10', '2026-12-11'], '2026-12-11'), { current: 3, best: 3 });
// not logged yet today: streak stays alive through yesterday
assert.deepEqual(streaks(['2026-12-09', '2026-12-10'], '2026-12-11'), { current: 2, best: 2 });
// missed yesterday: current resets, best remembers
assert.deepEqual(streaks(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-11'], '2026-12-11'), {
  current: 1,
  best: 3,
});

// leaderboard
const guild = {
  a: {
    '2026-12-07': { depth: 10, rarest: null },
    '2026-12-10': { depth: 30, rarest: 'x' },
    '2026-12-11': { depth: 20, rarest: 'y' },
  },
  b: { '2026-12-11': { depth: 70, rarest: null }, '2026-11-01': { depth: 5, rarest: null } },
  c: { '2026-11-15': { depth: 99, rarest: null } },
};
const today = '2026-12-11';

const week = leaderboard(guild, 'week', today);
assert.deepEqual(week.map((r) => [r.userId, r.total]), [['b', 70], ['a', 60]]);
assert.equal(week[1].days, 3);
assert.equal(week[1].average, 20);

const day = leaderboard(guild, 'today', today);
assert.deepEqual(day.map((r) => r.userId), ['b', 'a']);
assert.equal(day[1].todayEntry.rarest, 'y');

const all = leaderboard(guild, 'all', today);
assert.deepEqual(all.map((r) => [r.userId, r.total]), [['c', 99], ['b', 75], ['a', 60]]);

assert.deepEqual(leaderboard({}, 'week', today), []);

console.log('All stats tests passed.');
