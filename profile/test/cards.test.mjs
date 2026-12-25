import test from 'node:test';
import assert from 'node:assert/strict';
import { THEMES } from '../src/render/theme.mjs';
import { loadHeroArt } from '../src/render/fonts.mjs';
import { svgCard, SIZE_BUDGET } from '../src/render/svg.mjs';
import { allTiles } from '../src/cards/index.mjs';

const FIXTURE_PROFILE = {
  username: 'ramanoxy',
  name: 'Alif',
  role: 'Web & AI Engineer',
  tagline: 'Building crisp web apps & practical AI systems.',
  status: 'OPEN TO COLLABORATION',
  pills: ['Web Engineering', 'AI Engineering'],
  location: 'Indonesia',
  heroUrl: 'https://github.com/ramanoxy',
  socials: [
    { key: 'github', label: 'GitHub', handle: '@ramanoxy', url: 'https://github.com/ramanoxy' },
    { key: 'linkedin', label: 'LinkedIn', handle: 'in/ramanoxy', url: 'https://linkedin.com/in/ramanoxy' },
    { key: 'website', label: 'Website', handle: 'ramanoxy.dev', url: 'https://ramanoxy.dev' },
    { key: 'instagram', label: 'Instagram', handle: '@ramanoxy', url: 'https://instagram.com/ramanoxy' },
    { key: 'email', label: 'Email', handle: 'alif@ramanoxy.dev', url: 'mailto:alif@ramanoxy.dev' },
  ],
};

function makeHeatmapWeeks() {
  return Array.from({ length: 52 }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => (w + d) % 4),
  );
}

const FIXTURE_STATS = {
  sinceYear: 2021,
  allTimeContributions: 2480,
  last12MonthsContributions: 842,
  monthlyTotals: [
    { label: 'J', count: 48 },
    { label: 'F', count: 62 },
    { label: 'M', count: 95 },
    { label: 'A', count: 74 },
    { label: 'M', count: 112 },
    { label: 'J', count: 81 },
    { label: 'J', count: 69 },
    { label: 'A', count: 55 },
    { label: 'S', count: 88 },
    { label: 'O', count: 72 },
    { label: 'N', count: 49 },
    { label: 'D', count: 37 },
  ],
  metrics: {
    commits: 684,
    prs: 87,
    reviews: 41,
    issues: 30,
    stars: 128,
    followers: 64,
  },
  longestStreak: 27,
  currentStreak: 9,
  activeDays: 194,
  totalDays: 365,
  activePct: 53,
  personality: 'Steady Builder',
  heatmapWeeks: makeHeatmapWeeks(),
  weekdayTotals: [
    { label: 'Sun', count: 68 },
    { label: 'Mon', count: 142 },
    { label: 'Tue', count: 165 },
    { label: 'Wed', count: 158 },
    { label: 'Thu', count: 134 },
    { label: 'Fri', count: 112 },
    { label: 'Sat', count: 63 },
  ],
  languages: [
    { name: 'TypeScript', bytes: 520000, pct: 46 },
    { name: 'Python', bytes: 270000, pct: 24 },
    { name: 'JavaScript', bytes: 145000, pct: 13 },
    { name: 'CSS', bytes: 90000, pct: 8 },
    { name: 'HTML', bytes: 60000, pct: 5 },
    { name: 'Shell', bytes: 45000, pct: 4 },
  ],
};

test('allTiles registers hero, stats, activity, languages, and one tile per configured social', async () => {
  const heroArt = await loadHeroArt();
  const tiles = allTiles({ profile: FIXTURE_PROFILE, stats: FIXTURE_STATS, heroArt });

  const keys = tiles.map((t) => t.key);
  assert.deepEqual(keys, [
    'hero',
    'stats',
    'activity',
    'languages',
    'social-github',
    'social-linkedin',
    'social-website',
    'social-instagram',
    'social-email',
  ]);

  const byKey = Object.fromEntries(tiles.map((t) => [t.key, t]));

  assert.equal(byKey.hero.group, 'hero');
  assert.equal(byKey.hero.widthAttr, '100%');
  assert.equal(byKey.hero.href, FIXTURE_PROFILE.heroUrl);
  assert.ok(byKey.hero.alt.length > 0);

  assert.equal(byKey.stats.group, 'main');
  assert.equal(byKey.stats.widthAttr, '50%');
  assert.equal(byKey.activity.group, 'main');
  assert.equal(byKey.activity.widthAttr, '50%');
  assert.equal(byKey.languages.group, 'main');
  assert.equal(byKey.languages.widthAttr, '100%');

  for (const social of FIXTURE_PROFILE.socials) {
    const tile = byKey[`social-${social.key}`];
    assert.equal(tile.group, 'socials');
    assert.equal(tile.href, social.url);
    assert.ok(tile.alt.length > 0);
    assert.equal(tile.widthAttr, '20%');
  }
});

test('every tile renders valid light and dark SVGs under SIZE_BUDGET', async () => {
  const heroArt = await loadHeroArt();
  const tiles = allTiles({ profile: FIXTURE_PROFILE, stats: FIXTURE_STATS, heroArt });

  for (const tile of tiles) {
    for (const theme of [THEMES.light, THEMES.dark]) {
      const spec = tile.draw(theme);
      assert.equal(spec.w, tile.w);
      assert.equal(spec.h, tile.h);

      const svg = await svgCard({ ...spec, theme });
      const byteLength = Buffer.byteLength(svg, 'utf8');

      assert.ok(svg.startsWith('<svg '), `${tile.key} (${theme.name}) must start with <svg`);
      assert.ok(svg.trimEnd().endsWith('</svg>'), `${tile.key} (${theme.name}) must end with </svg>`);
      assert.ok(
        byteLength <= SIZE_BUDGET,
        `${tile.key} (${theme.name}) is ${byteLength} bytes, exceeds SIZE_BUDGET (${SIZE_BUDGET})`,
      );
      assert.ok(!svg.includes('NaN'), `${tile.key} (${theme.name}) must not contain NaN`);

      if (tile.key === 'hero') {
        assert.ok(
          svg.includes('data:image/png;base64,'),
          `hero (${theme.name}) must embed base64 PNG artwork`,
        );
        assert.ok(
          svg.includes('Web &amp; AI Engineer'),
          `hero (${theme.name}) must XML-escape & as &amp;`,
        );
        assert.ok(
          !svg.includes('Web & AI Engineer'),
          `hero (${theme.name}) must not contain unescaped &`,
        );
      }
    }
  }
});

test('languages card renders gracefully when languages array is empty', async () => {
  const heroArt = await loadHeroArt();
  const emptyStats = { ...FIXTURE_STATS, languages: [] };
  const tiles = allTiles({ profile: FIXTURE_PROFILE, stats: emptyStats, heroArt });
  const langTile = tiles.find((t) => t.key === 'languages');

  for (const theme of [THEMES.light, THEMES.dark]) {
    const svg = await svgCard({ ...langTile.draw(theme), theme });
    assert.ok(!svg.includes('NaN'), 'empty languages SVG must not contain NaN');
    assert.ok(
      svg.includes('No public language data yet'),
      'empty languages SVG must render fallback text',
    );
  }
});

test('socials tiles compute valid equal width percentages for 1, 4, and 5 socials', async () => {
  const heroArt = await loadHeroArt();

  for (const [count, expectedWidth] of [
    [1, '100%'],
    [4, '25%'],
    [5, '20%'],
  ]) {
    const profile = {
      ...FIXTURE_PROFILE,
      socials: FIXTURE_PROFILE.socials.slice(0, count),
    };
    const tiles = allTiles({ profile, stats: FIXTURE_STATS, heroArt });
    const socialTiles = tiles.filter((t) => t.group === 'socials');

    assert.equal(socialTiles.length, count);
    for (const tile of socialTiles) {
      assert.equal(tile.widthAttr, expectedWidth);
      assert.ok(count * Number.parseInt(tile.widthAttr, 10) <= 100);
    }
  }
});

test('stats and activity cards render gracefully with zero contributions', async () => {
  const heroArt = await loadHeroArt();
  const zeroStats = {
    sinceYear: 2026,
    allTimeContributions: 0,
    last12MonthsContributions: 0,
    monthlyTotals: ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'].map((label) => ({
      label,
      count: 0,
    })),
    metrics: { commits: 0, prs: 0, reviews: 0, issues: 0, stars: 0, followers: 0 },
    longestStreak: 0,
    currentStreak: 0,
    activeDays: 0,
    totalDays: 0,
    activePct: 0,
    personality: 'Getting Started',
    heatmapWeeks: [],
    weekdayTotals: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((label) => ({
      label,
      count: 0,
    })),
    languages: [],
  };

  const tiles = allTiles({ profile: FIXTURE_PROFILE, stats: zeroStats, heroArt });
  for (const key of ['stats', 'activity', 'languages']) {
    const tile = tiles.find((t) => t.key === key);
    for (const theme of [THEMES.light, THEMES.dark]) {
      const svg = await svgCard({ ...tile.draw(theme), theme });
      assert.ok(!svg.includes('NaN'), `${key} (${theme.name}) must not contain NaN`);
      assert.ok(!svg.includes('Infinity'), `${key} (${theme.name}) must not contain Infinity`);
    }
  }
});
