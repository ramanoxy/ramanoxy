const MONTH_LABELS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
const MONTH_SHORT_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MAX_HEATMAP_WEEKS = 52;
const MAX_LANGUAGES = 6;

/**
 * @typedef {Object} ContributionDay
 * @property {string} date
 * @property {number} contributionCount
 * @property {number} [weekday]
 */

/**
 * @typedef {Object} RawSnapshot
 * @property {string} username
 * @property {string} fetchedAt
 * @property {string} createdAt
 * @property {number} followers
 * @property {number} stars
 * @property {Record<string, number>} languages
 * @property {Object} contributions
 * @property {number} contributions.totalCommits
 * @property {number} contributions.totalPRs
 * @property {number} contributions.totalReviews
 * @property {number} contributions.totalIssues
 * @property {number} [contributions.restrictedContributions]
 * @property {number} contributions.allTimeTotal
 * @property {number} contributions.last12MonthsTotal
 * @property {Array<{ year: number, total: number }>} [contributions.yearlyTotals]
 * @property {Array<{ contributionDays: ContributionDay[] }>} contributions.weeks
 */

/**
 * @typedef {Object} DerivedStats
 * @property {number} sinceYear
 * @property {number} allTimeContributions
 * @property {number} last12MonthsContributions
 * @property {Array<{ label: string, count: number }>} monthlyTotals
 * @property {{ commits: number, prs: number, reviews: number, issues: number, stars: number, followers: number }} metrics
 * @property {number} longestStreak
 * @property {number} currentStreak
 * @property {number} activeDays
 * @property {number} totalDays
 * @property {number} activePct
 * @property {string} personality
 * @property {number[][]} heatmapWeeks
 * @property {Array<{ label: string, count: number }>} weekdayTotals
 * @property {Array<{ name: string, bytes: number, pct: number }>} languages
 */

function nonNegInt(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) {
    return 0;
  }
  return Math.round(num);
}

function resolveWeekday(day) {
  if (Number.isInteger(day?.weekday) && day.weekday >= 0 && day.weekday <= 6) {
    return day.weekday;
  }
  if (typeof day?.date === 'string' && /^\d{4}-\d{2}-\d{2}/.test(day.date)) {
    const parsed = new Date(`${day.date.slice(0, 10)}T00:00:00Z`).getUTCDay();
    if (Number.isInteger(parsed) && parsed >= 0 && parsed <= 6) {
      return parsed;
    }
  }
  return 0;
}

function deriveMonthlyTotals(sortedDays) {
  let latestYear = null;
  let latestMonth = null;

  for (let i = sortedDays.length - 1; i >= 0; i -= 1) {
    const dateStr = sortedDays[i].date;
    if (typeof dateStr === 'string' && /^\d{4}-\d{2}-\d{2}/.test(dateStr)) {
      const year = Number.parseInt(dateStr.slice(0, 4), 10);
      const month = Number.parseInt(dateStr.slice(5, 7), 10) - 1;
      if (Number.isFinite(year) && month >= 0 && month <= 11) {
        latestYear = year;
        latestMonth = month;
        break;
      }
    }
  }

  if (latestYear === null || latestMonth === null) {
    return MONTH_LABELS.map((label) => ({ label, count: 0 }));
  }

  const buckets = [];
  const bucketByYearMonth = new Map();

  for (let offset = 11; offset >= 0; offset -= 1) {
    const totalMonths = latestYear * 12 + latestMonth - offset;
    const year = Math.floor(totalMonths / 12);
    const month = totalMonths - year * 12;
    const key = `${String(year).padStart(4, '0')}-${String(month + 1).padStart(2, '0')}`;
    const entry = { label: MONTH_LABELS[month], count: 0 };
    buckets.push(entry);
    bucketByYearMonth.set(key, entry);
  }

  for (const day of sortedDays) {
    if (typeof day.date === 'string' && /^\d{4}-\d{2}-\d{2}/.test(day.date)) {
      const bucket = bucketByYearMonth.get(day.date.slice(0, 7));
      if (bucket) {
        bucket.count += day.count;
      }
    }
  }

  return buckets;
}

function resolveSinceYear(snapshot) {
  if (typeof snapshot?.createdAt === 'string') {
    const year = new Date(snapshot.createdAt).getUTCFullYear();
    if (Number.isFinite(year) && year > 1970) {
      return year;
    }
  }
  const years = (snapshot?.contributions?.yearlyTotals ?? [])
    .map((entry) => Number(entry?.year))
    .filter((year) => Number.isFinite(year) && year > 1970);
  if (years.length > 0) {
    return Math.min(...years);
  }
  return new Date().getUTCFullYear();
}

function flattenDays(weeks) {
  const days = [];
  for (const week of weeks) {
    for (const day of week?.contributionDays ?? []) {
      days.push({
        date: typeof day?.date === 'string' ? day.date : '',
        count: nonNegInt(day?.contributionCount),
        weekday: resolveWeekday(day),
      });
    }
  }
  days.sort((a, b) => a.date.localeCompare(b.date));
  return days;
}

function computeStreaks(sortedDays) {
  let longestStreak = 0;
  let running = 0;

  for (const day of sortedDays) {
    if (day.count > 0) {
      running += 1;
      if (running > longestStreak) {
        longestStreak = running;
      }
    } else {
      running = 0;
    }
  }

  // Allow today (last day) to have 0 contributions so 00:00 UTC cron runs
  // do not prematurely zero out an ongoing streak from yesterday.
  let idx = sortedDays.length - 1;
  if (idx >= 1 && sortedDays[idx].count === 0 && sortedDays[idx - 1].count > 0) {
    idx -= 1;
  }

  let currentStreak = 0;
  while (idx >= 0 && sortedDays[idx].count > 0) {
    currentStreak += 1;
    idx -= 1;
  }

  return { longestStreak, currentStreak };
}

function derivePersonality({ activeDays, totalDays, activePct, longestStreak, weekdayTotals }) {
  if (activeDays === 0 || totalDays === 0 || (activeDays < 5 && longestStreak < 3)) {
    return 'Getting Started';
  }
  if (activePct >= 65 || (longestStreak >= 45 && activePct >= 50)) {
    return 'Always Shipping';
  }

  const totalWeekdayCount = weekdayTotals.reduce((sum, entry) => sum + entry.count, 0);
  const weekendCount = weekdayTotals[0].count + weekdayTotals[6].count;
  if (totalWeekdayCount > 0 && weekendCount / totalWeekdayCount >= 0.5) {
    return 'Weekend Crafter';
  }

  if (activePct >= 30) {
    return 'Steady Builder';
  }
  return 'Sprint Mode';
}

function deriveHeatmapWeeks(weeks) {
  const recentWeeks = weeks.slice(-MAX_HEATMAP_WEEKS);
  const positiveCounts = [];

  for (const week of recentWeeks) {
    for (const day of week?.contributionDays ?? []) {
      const count = nonNegInt(day?.contributionCount);
      if (count > 0) {
        positiveCounts.push(count);
      }
    }
  }

  positiveCounts.sort((a, b) => a - b);
  const p33 =
    positiveCounts.length > 0
      ? positiveCounts[Math.floor((positiveCounts.length - 1) * 0.33)]
      : 0;
  const p66 =
    positiveCounts.length > 0
      ? positiveCounts[Math.floor((positiveCounts.length - 1) * 0.66)]
      : 0;

  return recentWeeks.map((week) => {
    const row = [0, 0, 0, 0, 0, 0, 0];
    for (const day of week?.contributionDays ?? []) {
      const count = nonNegInt(day?.contributionCount);
      const weekday = resolveWeekday(day);
      if (count <= 0) {
        row[weekday] = 0;
      } else if (count <= p33) {
        row[weekday] = 1;
      } else if (count <= p66) {
        row[weekday] = 2;
      } else {
        row[weekday] = 3;
      }
    }
    return row;
  });
}

function deriveHeatmapWeeks5(weeks) {
  const recentWeeks = weeks.slice(-MAX_HEATMAP_WEEKS);
  const positiveCounts = [];

  for (const week of recentWeeks) {
    for (const day of week?.contributionDays ?? []) {
      const count = nonNegInt(day?.contributionCount);
      if (count > 0) {
        positiveCounts.push(count);
      }
    }
  }

  positiveCounts.sort((a, b) => a - b);
  const q = (p) =>
    positiveCounts.length > 0
      ? positiveCounts[Math.floor((positiveCounts.length - 1) * p)]
      : 0;
  const p25 = q(0.25);
  const p50 = q(0.5);
  const p75 = q(0.75);

  return recentWeeks.map((week) => {
    const row = [0, 0, 0, 0, 0, 0, 0];
    for (const day of week?.contributionDays ?? []) {
      const count = nonNegInt(day?.contributionCount);
      const weekday = resolveWeekday(day);
      if (count <= 0) {
        row[weekday] = 0;
      } else if (count <= p25) {
        row[weekday] = 1;
      } else if (count <= p50) {
        row[weekday] = 2;
      } else if (count <= p75) {
        row[weekday] = 3;
      } else {
        row[weekday] = 4;
      }
    }
    return row;
  });
}

function deriveHeatmapMonths(weeks) {
  const recentWeeks = weeks.slice(-MAX_HEATMAP_WEEKS);
  const padOffset = Math.max(0, MAX_HEATMAP_WEEKS - recentWeeks.length);
  const labels = [];
  let prevMonth = -1;
  let lastCol = -4;

  for (let i = 0; i < recentWeeks.length; i += 1) {
    const days = recentWeeks[i]?.contributionDays ?? [];
    const firstDate = days.find((d) => typeof d?.date === 'string' && /^\d{4}-\d{2}-\d{2}/.test(d.date))?.date;
    if (!firstDate) continue;
    const monthIdx = Number.parseInt(firstDate.slice(5, 7), 10) - 1;
    if (monthIdx < 0 || monthIdx > 11) continue;
    const col = padOffset + i;
    if (monthIdx !== prevMonth) {
      if (col - lastCol >= 3) {
        labels.push({ label: MONTH_SHORT_LABELS[monthIdx], col });
        lastCol = col;
      }
      prevMonth = monthIdx;
    }
  }

  return labels;
}

function deriveYearlyTotals(snapshot) {
  const raw = Array.isArray(snapshot?.contributions?.yearlyTotals)
    ? snapshot.contributions.yearlyTotals
    : [];
  return raw
    .map((entry) => ({ year: Number(entry?.year), total: nonNegInt(entry?.total) }))
    .filter((entry) => Number.isFinite(entry.year) && entry.year > 1970)
    .sort((a, b) => a.year - b.year);
}

function deriveLanguages(rawLanguages) {
  if (!rawLanguages || typeof rawLanguages !== 'object') {
    return [];
  }

  const valid = Object.entries(rawLanguages)
    .map(([name, bytes]) => ({ name: String(name).trim(), bytes: nonNegInt(bytes) }))
    .filter((entry) => entry.name !== '' && entry.bytes > 0)
    .sort((a, b) => b.bytes - a.bytes || a.name.localeCompare(b.name))
    .slice(0, MAX_LANGUAGES);

  if (valid.length === 0) {
    return [];
  }

  const totalBytes = valid.reduce((sum, entry) => sum + entry.bytes, 0);
  if (totalBytes <= 0) {
    return [];
  }

  // Hamilton (largest remainder) apportionment guarantees integer pcts sum to 100.
  const exactShares = valid.map((entry, index) => {
    const exact = (entry.bytes / totalBytes) * 100;
    const floored = Math.floor(exact);
    return {
      index,
      floored,
      fraction: exact - floored,
    };
  });

  let remaining = 100 - exactShares.reduce((sum, item) => sum + item.floored, 0);
  const byRemainder = [...exactShares].sort(
    (a, b) => b.fraction - a.fraction || a.index - b.index,
  );
  for (let i = 0; i < remaining; i += 1) {
    exactShares[byRemainder[i].index].floored += 1;
  }

  return valid.map((entry, index) => ({
    name: entry.name,
    bytes: entry.bytes,
    pct: exactShares[index].floored,
  }));
}

/**
 * Derives display-ready profile metrics from a raw GitHub GraphQL snapshot.
 * @param {RawSnapshot} snapshot
 * @returns {DerivedStats}
 */
export function derive(snapshot) {
  const contributions = snapshot?.contributions ?? {};
  const weeks = Array.isArray(contributions.weeks) ? contributions.weeks : [];
  const sortedDays = flattenDays(weeks);

  const monthlyTotals = deriveMonthlyTotals(sortedDays);
  const weekdayTotals = WEEKDAY_LABELS.map((label) => ({ label, count: 0 }));

  let activeDays = 0;
  let daysContributionSum = 0;

  for (const day of sortedDays) {
    if (day.count > 0) {
      activeDays += 1;
    }
    daysContributionSum += day.count;
    weekdayTotals[day.weekday].count += day.count;
  }

  const totalDays = sortedDays.length;
  const activePct = totalDays > 0 ? Math.round((activeDays / totalDays) * 100) : 0;
  const { longestStreak, currentStreak } = computeStreaks(sortedDays);

  const last12MonthsContributions =
    contributions.last12MonthsTotal !== undefined && contributions.last12MonthsTotal !== null
      ? nonNegInt(contributions.last12MonthsTotal)
      : daysContributionSum;

  const yearlySum = Array.isArray(contributions.yearlyTotals)
    ? contributions.yearlyTotals.reduce((sum, entry) => sum + nonNegInt(entry?.total), 0)
    : 0;

  const allTimeContributions =
    contributions.allTimeTotal !== undefined && contributions.allTimeTotal !== null
      ? nonNegInt(contributions.allTimeTotal)
      : Math.max(yearlySum, last12MonthsContributions);

  const personality = derivePersonality({
    activeDays,
    totalDays,
    activePct,
    longestStreak,
    weekdayTotals,
  });

  return {
    sinceYear: resolveSinceYear(snapshot),
    allTimeContributions,
    last12MonthsContributions,
    monthlyTotals,
    metrics: {
      commits: nonNegInt(contributions.totalCommits),
      prs: nonNegInt(contributions.totalPRs),
      reviews: nonNegInt(contributions.totalReviews),
      issues: nonNegInt(contributions.totalIssues),
      stars: nonNegInt(snapshot?.stars),
      followers: nonNegInt(snapshot?.followers),
    },
    longestStreak,
    currentStreak,
    activeDays,
    totalDays,
    activePct,
    personality,
    heatmapWeeks: deriveHeatmapWeeks(weeks),
    heatmapWeeks5: deriveHeatmapWeeks5(weeks),
    heatmapMonths: deriveHeatmapMonths(weeks),
    yearlyTotals: deriveYearlyTotals(snapshot),
    weekdayTotals,
    languages: deriveLanguages(snapshot?.languages),
  };
}
