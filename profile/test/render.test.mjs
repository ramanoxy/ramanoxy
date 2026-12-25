import test from 'node:test';
import assert from 'node:assert/strict';
import { THEMES, FONT_STACKS, monoPatterns } from '../src/render/theme.mjs';
import { loadFonts } from '../src/render/fonts.mjs';
import { esc, svgCard, SIZE_BUDGET } from '../src/render/svg.mjs';

test('esc escapes XML special characters', () => {
  assert.equal(
    esc(`Web & AI <Engineer> "Alif" 'dev'`),
    'Web &amp; AI &lt;Engineer&gt; &quot;Alif&quot; &#39;dev&#39;',
  );
  assert.equal(esc(42), '42');
  assert.equal(esc(null), '');
  assert.equal(esc(undefined), '');
});

test('THEMES defines exact monochrome light and dark palettes', () => {
  assert.equal(THEMES.light.name, 'light');
  assert.equal(THEMES.light.surface, '#F7F6F2');
  assert.equal(THEMES.light.tile, '#FFFFFF');
  assert.equal(THEMES.light.ink, '#111111');
  assert.equal(THEMES.light.secondary, '#4A4A48');
  assert.equal(THEMES.light.muted, '#7A7A76');
  assert.equal(THEMES.light.frame, '#111111');
  assert.equal(THEMES.light.divider, '#DCDAD3');
  assert.equal(THEMES.light.track, '#E5E3DC');
  assert.equal(THEMES.light.badgeBg, '#111111');
  assert.equal(THEMES.light.badgeFg, '#F7F6F2');
  assert.deepEqual(THEMES.light.heat, ['#E5E3DC', '#B8B6AE', '#6E6D68', '#111111']);

  assert.equal(THEMES.dark.name, 'dark');
  assert.equal(THEMES.dark.surface, '#000000');
  assert.equal(THEMES.dark.tile, '#0A0A0A');
  assert.equal(THEMES.dark.ink, '#FFFFFF');
  assert.equal(THEMES.dark.secondary, '#B8B8B8');
  assert.equal(THEMES.dark.muted, '#7A7A7A');
  assert.equal(THEMES.dark.frame, '#262626');
  assert.equal(THEMES.dark.divider, '#1F1F1F');
  assert.equal(THEMES.dark.track, '#181818');
  assert.equal(THEMES.dark.badgeBg, '#FFFFFF');
  assert.equal(THEMES.dark.badgeFg, '#000000');
  assert.deepEqual(THEMES.dark.heat, ['#161616', '#4A4A4A', '#9A9A9A', '#FFFFFF']);

  assert.ok(FONT_STACKS.display.includes('Space Grotesk'));
  assert.ok(FONT_STACKS.body.includes('Inter'));
  assert.ok(FONT_STACKS.mono.includes('JetBrains Mono'));
  assert.ok(FONT_STACKS.jp.includes('Noto Sans JP'));

  const patterns = monoPatterns(THEMES.light);
  for (const id of ['halftone', 'hatch-45', 'hatch-neg45', 'dots-dense', 'grid-fine']) {
    assert.ok(patterns.includes(`id="${id}"`), `expected pattern id="${id}"`);
  }
});

test('svgCard produces well-formed SVG with embedded fonts, monoPatterns, and title', async () => {
  assert.equal(SIZE_BUDGET, 153600);

  const svg = await svgCard({
    w: 960,
    h: 320,
    title: 'Alif — Web & AI Engineer',
    theme: THEMES.light,
    body: '<text x="24" y="48">Hello</text>',
  });

  assert.ok(svg.startsWith('<svg '));
  assert.ok(svg.includes('xmlns="http://www.w3.org/2000/svg"'));
  assert.ok(svg.includes('viewBox="0 0 960 320"'));
  assert.ok(svg.includes('width="960"'));
  assert.ok(svg.includes('height="320"'));
  assert.ok(svg.includes('role="img"'));
  assert.ok(svg.includes('<title>Alif — Web &amp; AI Engineer</title>'));
  assert.ok(svg.includes('@font-face'));
  assert.ok(svg.includes('id="halftone"'));
  assert.ok(svg.includes('rx="10"'));
  assert.ok(svg.includes('@keyframes fadeUp'));
  assert.ok(!svg.includes('text{fill:'), 'CSS must not set text{fill:...} or it overrides per-element fill attributes');
  assert.ok(svg.includes('<text x="24" y="48">Hello</text>'));
  assert.ok(svg.trimEnd().endsWith('</svg>'));
  assert.ok(Buffer.byteLength(svg, 'utf8') <= SIZE_BUDGET);

  // Verify loadFonts caches and includes all three font families
  const fontsCss = await loadFonts();
  assert.ok(fontsCss.includes("'Space Grotesk'"));
  assert.ok(fontsCss.includes("'Inter'"));
  assert.ok(fontsCss.includes("'JetBrains Mono'"));
  assert.equal(await loadFonts(), fontsCss);
});

test('svgCard throws when output exceeds SIZE_BUDGET', async () => {
  const oversizedBody = `<text>${'A'.repeat(160 * 1024)}</text>`;
  await assert.rejects(
    () =>
      svgCard({
        w: 960,
        h: 320,
        title: 'Oversized',
        theme: THEMES.dark,
        body: oversizedBody,
      }),
    /size budget/i,
  );
});


