import test from 'node:test';
import assert from 'node:assert/strict';
import { graphql, GITHUB_GRAPHQL_ENDPOINT } from '../src/github/client.mjs';
import { collect } from '../src/github/collect.mjs';
import { derive } from '../src/stats/derive.mjs';

test('graphql throws clearly when token is missing', async () => {
  const prevGh = process.env.GH_TOKEN;
  const prevGithub = process.env.GITHUB_TOKEN;
  delete process.env.GH_TOKEN;
  delete process.env.GITHUB_TOKEN;

  try {
    await assert.rejects(
      () => graphql('query { viewer { login } }', {}, undefined),
      /missing github token/i,
    );
  } finally {
    if (prevGh !== undefined) process.env.GH_TOKEN = prevGh;
    if (prevGithub !== undefined) process.env.GITHUB_TOKEN = prevGithub;
  }
});

test('graphql throws on HTTP errors and GraphQL errors, and returns data on success', async () => {
  await assert.rejects(
    () =>
      graphql('query { viewer { login } }', {}, 'tok_123', {
        fetchImpl: async () => ({
          ok: false,
          status: 401,
          text: async () => 'Bad credentials',
        }),
      }),
    /401/,
  );

  await assert.rejects(
    () =>
      graphql('query { viewer { login } }', {}, 'tok_123', {
        fetchImpl: async () => ({
          ok: true,
          json: async () => ({ errors: [{ message: 'Could not resolve to a User' }] }),
        }),
      }),
    /Could not resolve to a User/,
  );

  let capturedUrl = '';
  let capturedInit = null;
  const data = await graphql(
    'query Test($login: String!) { user(login: $login) { login } }',
    { login: 'ramanoxy' },
    'tok_abc',
    {
      fetchImpl: async (url, init) => {
        capturedUrl = url;
        capturedInit = init;
        return {
          ok: true,
          json: async () => ({ data: { user: { login: 'ramanoxy' } } }),
        };
      },
    },
  );

  assert.equal(capturedUrl, GITHUB_GRAPHQL_ENDPOINT);
  assert.equal(capturedInit.method, 'POST');
  assert.equal(capturedInit.headers.Authorization, 'bearer tok_abc');
  assert.deepEqual(data, { user: { login: 'ramanoxy' } });
});

test('collect assembles RawSnapshot across years and paginated repos and feeds derive()', async () => {
  const calls = [];
  const mockClient = async (query, variables) => {
    calls.push({ query, variables });

    if (query.includes('UserOverview')) {
      return {
        user: {
          createdAt: '2025-06-15T00:00:00Z',
          followers: { totalCount: 19 },
          contributionsCollection: {
            totalCommitContributions: 210,
            totalPullRequestContributions: 14,
            totalPullRequestReviewContributions: 6,
            totalIssueContributions: 8,
            restrictedContributionsCount: 0,
            contributionYears: [2026, 2025],
            contributionCalendar: {
              totalContributions: 238,
              weeks: [
                {
                  contributionDays: [
                    { date: '2026-12-20', contributionCount: 3, weekday: 0 },
                    { date: '2026-12-21', contributionCount: 5, weekday: 1 },
                  ],
                },
              ],
            },
          },
        },
      };
    }

    if (query.includes('YearContributions')) {
      const year = Number(variables.from.slice(0, 4));
      return {
        user: {
          contributionsCollection: {
            contributionCalendar: {
              totalContributions: year === 2025 ? 120 : 238,
            },
          },
        },
      };
    }

    if (query.includes('UserRepos')) {
      if (!variables.after) {
        return {
          user: {
            repositories: {
              pageInfo: { hasNextPage: true, endCursor: 'cursor_1' },
              nodes: [
                {
                  stargazerCount: 10,
                  languages: {
                    edges: [
                      { size: 6000, node: { name: 'TypeScript' } },
                      { size: 4000, node: { name: 'Vue' } },
                    ],
                  },
                },
              ],
            },
          },
        };
      }
      return {
        user: {
          repositories: {
            pageInfo: { hasNextPage: false, endCursor: null },
            nodes: [
              {
                stargazerCount: 5,
                languages: {
                  edges: [{ size: 2000, node: { name: 'TypeScript' } }],
                },
              },
            ],
          },
        },
      };
    }

    throw new Error(`Unexpected query: ${query}`);
  };

  const snapshot = await collect({ username: 'ramanoxy' }, 'tok_test', {
    graphqlClient: mockClient,
  });

  assert.equal(snapshot.username, 'ramanoxy');
  assert.equal(snapshot.followers, 19);
  assert.equal(snapshot.stars, 15);
  assert.equal(snapshot.contributions.allTimeTotal, 358);
  assert.equal(snapshot.contributions.last12MonthsTotal, 238);
  assert.deepEqual(snapshot.contributions.yearlyTotals, [
    { year: 2025, total: 120 },
    { year: 2026, total: 238 },
  ]);
  assert.deepEqual(snapshot.languages, {
    TypeScript: 8000,
    Vue: 4000,
  });
  assert.equal(calls.length, 5); // 1 overview + 2 years + 2 repo pages

  // Verify JSON-serializability and compatibility with derive()
  const roundTripped = JSON.parse(JSON.stringify(snapshot));
  const derived = derive(roundTripped);
  assert.equal(derived.sinceYear, 2025);
  assert.equal(derived.allTimeContributions, 358);
  assert.equal(derived.metrics.stars, 15);
  assert.equal(derived.languages[0].name, 'TypeScript');
  assert.equal(derived.languages[0].pct, 67);
  assert.equal(derived.languages[1].pct, 33);
});
