import test from 'node:test';
import assert from 'node:assert/strict';
import { derive } from '../src/stats/derive.mjs';

/**
 * Builds a 365-day RawSnapshot starting at 2025-12-26 through 2026-12-25.
 * @param {(dayIndex: number, dateStr: string, weekday: number) => number} countFn
 * @param {Record<string, number>} [languages]
 * @param {Partial<import('../src/stats/derive.mjs').RawSnapshot>} [overrides]
 */
function make365Snapshot(countFn, languages = {}, overrides = {}) {
  const start = new Date(Date.UTC(2025, 11, 26)); // 2025-12-26 (365 days ending 2026-12-25)
  const weeks = [];
  let currentWeek = [];
  let totalFromDays = 0;

  for (let i = 0; i < 365; i++) {
    const d = new Date(start.getTime() + i * 86_400_000);
    const date = d.toISOString().slice(0, 10);
    const weekday = d.getUTCDay();
    const contributionCount = countFn(i, date, weekday);
    totalFromDays += contributionCount;

    if (weekday === 0 && currentWeek.length > 0) {
      weeks.push({ contributionDays: currentWeek });
      currentWeek = [];
    }
    currentWeek.push({ date, contributionCount, weekday });
  }
  if (currentWeek.length > 0) {
    weeks.push({ contributionDays: currentWeek });
  }

  return {
    username: 'ramanoxy',
    fetchedAt: '2026-12-25T00:00:00.000Z',
    createdAt: '2025-06-15T00:00:00.000Z',
    followers: 42,
    stars: 18,
    languages,
    contributions: {
      totalCommits: totalFromDays,
      totalPRs: 12,
      totalReviews: 7,
      totalIssues: 5,
      restrictedContributions: 0,
      allTimeTotal: totalFromDays + 100,
      last12MonthsTotal: totalFromDays,
      yearlyTotals: [
        { year: 2025, total: 100 },
        { year: 2026, total: totalFromDays },
      ],
      weeks,
    },
    ...overrides,
  };
}

function assertNoBadNumbers(value, path = 'root') {
  if (typeof value === 'number') {
    assert.ok(Number.isFinite(value), `Expected finite number at ${path}, got ${value}`);
    assert.ok(value >= 0, `Expected non-negative number at ${path}, got ${value}`);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, idx) => assertNoBadNumbers(item, `${path}[${idx}]`));
    return;
  }
  if (value && typeof value === 'object') {
    for (const [key, val] of Object.entries(value)) {
      assertNoBadNumbers(val, `${path}.${key}`);
    }
  }
}

test('computes streak, activePct, weekdayTotals, and monthlyTotals accurately', () => {
  // Active on days 10..29 (20-day streak, Jan 2026) and days 355..364 (10-day current streak)
  // Plus a heavy burst in July (month index 6) of 10 contributions on 5 days (days 190..194)
  const snapshot = make365Snapshot((i, date) => {
    if (i >= 10 && i <= 29) return 2;
    if (i >= 190 && i <= 194) return 20; // July peak: 100 contributions
    if (i >= 355 && i <= 364) return 3;
    return 0;
  });

  const stats = derive(snapshot);

  assert.equal(stats.sinceYear, 2025);
  assert.equal(stats.activeDays, 35); // 20 + 5 + 10
  assert.equal(stats.totalDays, 365);
  assert.equal(stats.activePct, Math.round((35 / 365) * 100)); // 10
  assert.equal(stats.longestStreak, 20);
  assert.equal(stats.currentStreak, 10);
  assert.equal(stats.last12MonthsContributions, 170); // 20*2 + 5*20 + 10*3
  assert.equal(stats.allTimeContributions, 270);

  assert.equal(stats.monthlyTotals.length, 12);
  assert.deepEqual(
    stats.monthlyTotals.map((m) => m.label),
    ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'],
  );
  const peakMonth = stats.monthlyTotals.reduce((best, cur) =>
    cur.count > best.count ? cur : best,
  );
  assert.equal(peakMonth.label, 'J'); // July (index 6)
  assert.equal(peakMonth.count, 100);
  assert.equal(stats.monthlyTotals[6].count, 100);

  assert.equal(stats.weekdayTotals.length, 7);
  assert.deepEqual(
    stats.weekdayTotals.map((w) => w.label),
    ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  );
  const weekdaySum = stats.weekdayTotals.reduce((acc, w) => acc + w.count, 0);
  assert.equal(weekdaySum, 170);

  assert.deepEqual(stats.metrics, {
    commits: 170,
    prs: 12,
    reviews: 7,
    issues: 5,
    stars: 18,
    followers: 42,
  });

  assert.ok(stats.heatmapWeeks.length <= 52);
  for (const week of stats.heatmapWeeks) {
    assert.equal(week.length, 7);
    for (const level of week) {
      assert.ok(level >= 0 && level <= 3 && Number.isInteger(level));
    }
  }
});

test('computes top 6 languages with percentages summing to 100', () => {
  const snapshot = make365Snapshot(() => 1, {
    TypeScript: 42000,
    Vue: 25000,
    Python: 15000,
    JavaScript: 8000,
    CSS: 5000,
    HTML: 3000,
    Shell: 1500,
    Dockerfile: 500,
  });

  const stats = derive(snapshot);

  assert.equal(stats.languages.length, 6);
  assert.deepEqual(
    stats.languages.map((l) => l.name),
    ['TypeScript', 'Vue', 'Python', 'JavaScript', 'CSS', 'HTML'],
  );

  const pctSum = stats.languages.reduce((acc, l) => acc + l.pct, 0);
  assert.equal(pctSum, 100);
  for (const lang of stats.languages) {
    assert.ok(Number.isInteger(lang.pct));
    assert.ok(lang.pct > 0);
  }
});

test('handles zero-contribution and zero-language snapshot without NaN or Infinity', () => {
  const snapshot = make365Snapshot(() => 0, {}, {
    followers: 0,
    stars: 0,
    contributions: {
      totalCommits: 0,
      totalPRs: 0,
      totalReviews: 0,
      totalIssues: 0,
      restrictedContributions: 0,
      allTimeTotal: 0,
      last12MonthsTotal: 0,
      yearlyTotals: [{ year: 2026, total: 0 }],
      weeks: make365Snapshot(() => 0).contributions.weeks,
    },
  });

  const stats = derive(snapshot);

  assert.equal(stats.activePct, 0);
  assert.equal(stats.activeDays, 0);
  assert.equal(stats.longestStreak, 0);
  assert.equal(stats.currentStreak, 0);
  assert.equal(stats.allTimeContributions, 0);
  assert.equal(stats.last12MonthsContributions, 0);
  assert.deepEqual(stats.languages, []);
  assert.equal(stats.personality, 'Getting Started');
  assertNoBadNumbers(stats);
});

test('derives coding personality purely from daily/weekday rhythm', () => {
  const alwaysShipping = derive(make365Snapshot((i) => (i % 4 !== 0 ? 3 : 0))); // 75% active
  assert.equal(alwaysShipping.personality, 'Always Shipping');

  const weekendCrafter = derive(
    make365Snapshot((_i, _date, weekday) => (weekday === 0 || weekday === 6 ? 5 : 0)),
  );
  assert.equal(weekendCrafter.personality, 'Weekend Crafter');

  const steadyBuilder = derive(
    make365Snapshot((_i, _date, weekday) => (weekday >= 1 && weekday <= 3 ? 2 : 0)), // ~43% active, weekdays
  );
  assert.equal(steadyBuilder.personality, 'Steady Builder');

  const sprintMode = derive(
    make365Snapshot((i) => ((i >= 50 && i < 64) || (i >= 200 && i < 214) ? 4 : 0)), // 28 days (~8% active)
  );
  assert.equal(sprintMode.personality, 'Sprint Mode');
});

test('does not double-count 13th-month days from a 53-week rolling calendar into monthlyTotals', () => {
  // make365Snapshot spans 2025-12-26..2026-12-25 (53 weeks touching both Dec 2025 and Dec 2026).
  // Put heavy contributions in Dec 2025 (2025-12-26..2025-12-31) and distinct contributions in Dec 2026.
  const snapshot = make365Snapshot((_i, date) => {
    if (date.startsWith('2025-12-')) return 50; // 6 days * 50 = 300 in older 13th month
    if (date >= '2026-12-01' && date <= '2026-12-05') return 2; // 5 days * 2 = 10 in Dec 2026
    return 0;
  });

  const stats = derive(snapshot);

  assert.equal(stats.monthlyTotals.length, 12);
  assert.deepEqual(
    stats.monthlyTotals.map((m) => m.label),
    ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'],
  );
  assert.equal(stats.monthlyTotals[11].label, 'D');
  assert.equal(
    stats.monthlyTotals[11].count,
    10,
    'Dec 2025 days must not be double-counted into Dec 2026',
  );
});
