import { FONT_STACKS } from '../render/theme.mjs';
import { esc } from '../render/svg.mjs';

const W = 880;
const H = 185;
const BAR_X = 28;
const BAR_Y = 108;
const BAR_W = 824;
const BAR_H = 22;

function getMonochromeFills(theme) {
  return [
    { base: theme.ink, pattern: null },
    { base: theme.track, pattern: 'url(#hatch-45)' },
    { base: theme.secondary, pattern: null },
    { base: theme.track, pattern: 'url(#dots-dense)' },
    { base: theme.track, pattern: 'url(#hatch-neg45)' },
    { base: theme.muted, pattern: null },
  ];
}

function truncateLabel(str, maxLen = 13) {
  const s = String(str);
  return s.length > maxLen ? `${s.slice(0, maxLen - 1)}…` : s;
}

/**
 * Builds the Languages card TileDef (880x185).
 * @param {{ profile: any, stats: any }} ctx
 */
export function languagesTile({ profile, stats }) {
  const username = String(profile?.username ?? '');
  const href = `https://github.com/${encodeURIComponent(username)}?tab=repositories`;
  const rawLanguages = Array.isArray(stats?.languages) ? stats.languages : [];
  const languages = rawLanguages
    .filter((entry) => entry && Number(entry.pct) > 0 && String(entry.name ?? '').trim() !== '')
    .slice(0, 6);

  return {
    key: 'languages',
    group: 'main',
    w: W,
    h: H,
    href,
    alt:
      languages.length > 0
        ? `Top Languages — ${languages[0].name} ${languages[0].pct}%`
        : 'Top Languages — No public language data yet',
    widthAttr: '100%',
    draw(theme) {
      const header = [
        `<text x="28" y="30" class="f-mono" font-size="10" font-weight="700" letter-spacing="1.2" fill="${theme.muted}">04 // LANGUAGES<tspan font-family="${FONT_STACKS.jp}" font-weight="400"> · 言語</tspan></text>`,
        `<text x="852" y="30" text-anchor="end" class="f-mono" font-size="9.5" font-weight="500" letter-spacing="1" fill="${theme.muted}">TOP LANGUAGE · PUBLIC REPOS</text>`,
        `<line x1="28" y1="42" x2="852" y2="42" stroke="${theme.divider}" stroke-width="1"/>`,
      ].join('');

      if (languages.length === 0) {
        const body = [
          header,
          `<text x="28" y="88" class="f-display" font-size="24" font-weight="700" fill="${theme.secondary}">No public language data yet</text>`,
          `<rect x="${BAR_X}" y="${BAR_Y}" width="${BAR_W}" height="${BAR_H}" rx="4" fill="${theme.track}" stroke="${theme.divider}" stroke-width="1" stroke-dasharray="4 4"/>`,
          `<text x="28" y="156" class="f-mono" font-size="10" font-weight="500" letter-spacing="1" fill="${theme.muted}">PUSH PUBLIC REPOSITORIES TO POPULATE LANGUAGE DISTRIBUTION</text>`,
        ].join('');

        return {
          w: W,
          h: H,
          title: `Top Languages — ${username}`,
          body,
        };
      }

      const fills = getMonochromeFills(theme);
      const top = languages[0];
      const totalPct = languages.reduce((sum, entry) => sum + Number(entry.pct), 0);

      let cursorX = BAR_X;
      const segments = [];
      const separators = [];

      languages.forEach((entry, idx) => {
        const isLast = idx === languages.length - 1;
        const segW = isLast
          ? Math.max(0, BAR_X + BAR_W - cursorX)
          : Math.max(0, (Number(entry.pct) / totalPct) * BAR_W);

        if (segW > 0) {
          const style = fills[idx % fills.length];
          segments.push(
            `<rect x="${cursorX.toFixed(2)}" y="${BAR_Y}" width="${segW.toFixed(2)}" height="${BAR_H}" fill="${style.base}"/>`,
          );
          if (style.pattern) {
            segments.push(
              `<rect x="${cursorX.toFixed(2)}" y="${BAR_Y}" width="${segW.toFixed(2)}" height="${BAR_H}" fill="${style.pattern}"/>`,
            );
          }
          if (idx > 0) {
            separators.push(
              `<line x1="${cursorX.toFixed(2)}" y1="${BAR_Y}" x2="${cursorX.toFixed(2)}" y2="${BAR_Y + BAR_H}" stroke="${theme.surface}" stroke-width="2"/>`,
            );
          }
          cursorX += segW;
        }
      });

      const slotW = BAR_W / Math.max(1, languages.length);
      const legendMarkup = languages
        .map((entry, idx) => {
          const lx = BAR_X + idx * slotW;
          const style = fills[idx % fills.length];
          const label = truncateLabel(entry.name);
          return [
            `<rect x="${lx.toFixed(1)}" y="148" width="10" height="10" rx="2" fill="${style.base}" stroke="${theme.divider}" stroke-width="0.75"/>`,
            style.pattern
              ? `<rect x="${lx.toFixed(1)}" y="148" width="10" height="10" rx="2" fill="${style.pattern}"/>`
              : '',
            `<text x="${(lx + 16).toFixed(1)}" y="157" class="f-body" font-size="11.5" font-weight="600" fill="${theme.ink}">${esc(label)}<tspan class="f-mono" font-size="10.5" font-weight="500" fill="${theme.muted}"> ${entry.pct}%</tspan></text>`,
          ].join('');
        })
        .join('');

      const defs = `<clipPath id="lang-bar-clip"><rect x="${BAR_X}" y="${BAR_Y}" width="${BAR_W}" height="${BAR_H}" rx="4"/></clipPath>`;

      const body = [
        header,
        `<text x="28" y="88" class="f-display" font-size="32" font-weight="700" letter-spacing="-0.8" fill="${theme.ink}">${esc(top.name)}</text>`,
        `<text x="852" y="88" text-anchor="end" class="f-display" font-size="32" font-weight="700" letter-spacing="-0.8" fill="${theme.ink}">${top.pct}%</text>`,
        `<g clip-path="url(#lang-bar-clip)">${segments.join('')}${separators.join('')}</g>`,
        `<rect x="${BAR_X}" y="${BAR_Y}" width="${BAR_W}" height="${BAR_H}" rx="4" fill="none" stroke="${theme.divider}" stroke-width="1"/>`,
        legendMarkup,
      ].join('');

      return {
        w: W,
        h: H,
        title: `Top Languages — ${username}`,
        defs,
        body,
      };
    },
  };
}
