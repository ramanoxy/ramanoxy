import { graphql } from './client.mjs';
import {
  USER_OVERVIEW_QUERY,
  YEAR_CONTRIBUTIONS_QUERY,
  USER_REPOS_QUERY,
} from './queries.mjs';

function resolveYears(createdAt, contributionYears) {
  const fromYears = Array.isArray(contributionYears)
    ? contributionYears.filter((year) => Number.isInteger(year) && year > 1970)
    : [];

  if (fromYears.length > 0) {
    return [...new Set(fromYears)].sort((a, b) => a - b);
  }

  const startYear = new Date(createdAt).getUTCFullYear();
  const currentYear = new Date().getUTCFullYear();
  if (!Number.isFinite(startYear) || startYear > currentYear) {
    return [currentYear];
  }

  const fallback = [];
  for (let y = startYear; y <= currentYear; y += 1) {
    fallback.push(y);
  }
  return fallback;
}

async function collectYearlyTotals(username, years, token, graphqlClient) {
  const yearlyTotals = [];
  let allTimeTotal = 0;

  for (const year of years) {
    const data = await graphqlClient(
      YEAR_CONTRIBUTIONS_QUERY,
      {
        login: username,
        from: `${year}-01-01T00:00:00Z`,
        to: `${year}-12-31T23:59:59Z`,
      },
      token,
    );

    const total = Math.max(
      0,
      Number(data?.user?.contributionsCollection?.contributionCalendar?.totalContributions ?? 0) || 0,
    );
    yearlyTotals.push({ year, total });
    allTimeTotal += total;
  }

  return { yearlyTotals, allTimeTotal };
}

async function collectRepoAggregates(username, token, graphqlClient) {
  let stars = 0;
  /** @type {Record<string, number>} */
  const languages = {};
  let after = null;
  let hasNextPage = true;

  while (hasNextPage) {
    const data = await graphqlClient(
      USER_REPOS_QUERY,
      { login: username, after },
      token,
    );

    const repositories = data?.user?.repositories;
    const nodes = Array.isArray(repositories?.nodes) ? repositories.nodes : [];

    for (const repo of nodes) {
      if (!repo) continue;
      stars += Math.max(0, Number(repo.stargazerCount ?? 0) || 0);

      const edges = Array.isArray(repo.languages?.edges) ? repo.languages.edges : [];
      for (const edge of edges) {
        const name = edge?.node?.name;
        const size = Number(edge?.size ?? 0);
        if (typeof name === 'string' && name.trim() !== '' && Number.isFinite(size) && size > 0) {
          languages[name] = (languages[name] ?? 0) + size;
        }
      }
    }

    hasNextPage = Boolean(repositories?.pageInfo?.hasNextPage);
    after = repositories?.pageInfo?.endCursor ?? null;
    if (hasNextPage && !after) {
      break;
    }
  }

  return { stars, languages };
}

/**
 * Collects public GitHub profile statistics into a JSON-serializable RawSnapshot.
 * @param {import('../stats/validate.mjs').ProfileConfig} profile
 * @param {string} [token]
 * @param {{ graphqlClient?: typeof graphql }} [options]
 * @returns {Promise<import('../stats/derive.mjs').RawSnapshot>}
 */
export async function collect(profile, token, { graphqlClient = graphql } = {}) {
  const username = typeof profile?.username === 'string' ? profile.username.trim() : '';
  if (!username) {
    throw new Error('Cannot collect GitHub stats: profile.username is required');
  }

  const overview = await graphqlClient(USER_OVERVIEW_QUERY, { login: username }, token);
  const user = overview?.user;
  if (!user) {
    throw new Error(`GitHub user "${username}" not found`);
  }

  const cc = user.contributionsCollection ?? {};
  const years = resolveYears(user.createdAt, cc.contributionYears);

  const { yearlyTotals, allTimeTotal } = await collectYearlyTotals(
    username,
    years,
    token,
    graphqlClient,
  );

  const { stars, languages } = await collectRepoAggregates(username, token, graphqlClient);

  return {
    username,
    fetchedAt: new Date().toISOString(),
    createdAt: user.createdAt ?? new Date().toISOString(),
    followers: Math.max(0, Number(user.followers?.totalCount ?? 0) || 0),
    stars,
    languages,
    contributions: {
      totalCommits: Math.max(0, Number(cc.totalCommitContributions ?? 0) || 0),
      totalPRs: Math.max(0, Number(cc.totalPullRequestContributions ?? 0) || 0),
      totalReviews: Math.max(0, Number(cc.totalPullRequestReviewContributions ?? 0) || 0),
      totalIssues: Math.max(0, Number(cc.totalIssueContributions ?? 0) || 0),
      restrictedContributions: Math.max(0, Number(cc.restrictedContributionsCount ?? 0) || 0),
      allTimeTotal,
      last12MonthsTotal: Math.max(0, Number(cc.contributionCalendar?.totalContributions ?? 0) || 0),
      yearlyTotals,
      weeks: Array.isArray(cc.contributionCalendar?.weeks) ? cc.contributionCalendar.weeks : [],
    },
  };
}
