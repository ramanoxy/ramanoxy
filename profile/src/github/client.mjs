export const GITHUB_GRAPHQL_ENDPOINT = 'https://api.github.com/graphql';

function resolveToken(token) {
  const candidate = [token, process.env.GH_TOKEN, process.env.GITHUB_TOKEN].find(
    (value) => typeof value === 'string' && value.trim() !== '',
  );
  if (!candidate) {
    throw new Error('Missing GitHub token: pass token argument or set GH_TOKEN / GITHUB_TOKEN');
  }
  return candidate.trim();
}

/**
 * Executes a GitHub GraphQL API v4 query using native fetch.
 * @param {string} query
 * @param {Record<string, unknown>} [variables]
 * @param {string} [token]
 * @param {{ fetchImpl?: typeof fetch }} [options]
 * @returns {Promise<any>}
 */
export async function graphql(query, variables = {}, token, { fetchImpl = fetch } = {}) {
  if (typeof query !== 'string' || query.trim() === '') {
    throw new Error('GraphQL query must be a non-empty string');
  }

  const resolvedToken = resolveToken(token);
  const response = await fetchImpl(GITHUB_GRAPHQL_ENDPOINT, {
    method: 'POST',
    signal: AbortSignal.timeout(15000),
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/vnd.github+json',
      Authorization: `bearer ${resolvedToken}`,
      'User-Agent': 'ramanoxy-profile-generator',
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!response.ok) {
    const bodyText = await response.text().catch(() => '');
    throw new Error(`GitHub GraphQL HTTP ${response.status}: ${bodyText.slice(0, 300)}`);
  }

  const payload = await response.json();
  if (Array.isArray(payload?.errors) && payload.errors.length > 0) {
    const message = payload.errors
      .map((err) => (typeof err?.message === 'string' ? err.message : JSON.stringify(err)))
      .join('; ');
    throw new Error(`GitHub GraphQL error: ${message}`);
  }

  if (!payload?.data) {
    throw new Error('GitHub GraphQL response missing data');
  }

  return payload.data;
}
