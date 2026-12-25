import { FONT_STACKS } from '../render/theme.mjs';
import { esc } from '../render/svg.mjs';

const W = 432;
const H = 420;

function formatNum(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0';
  return Math.round(num).toLocaleString('en-US');
}

/**
 * Builds the Stats card TileDef (432x420).
 * @param {{ profile: any, stats: any }} ctx
 */
export function statsTile({ profile, stats }) {
  const username = String(profile?.username ?? '');
  const href = `https://github.com/${encodeURIComponent(username)}`;
  const months = Array.isArray(stats?.monthlyTotals) ? stats.monthlyTotals.slice(0, 12) : [];
  const metrics = stats?.metrics ?? {};

  const metricCells = [
    { idx: '01', label: 'COMMITS', value: metrics.commits ?? 0 },
    { idx: '02', label: 'PULL REQUESTS', value: metrics.prs ?? 0 },
    { idx: '03', label: 'CODE REVIEWS', value: metrics.reviews ?? 0 },
    { idx: '04', label: 'ISSUES', value: metrics.issues ?? 0 },
    { idx: '05', label: 'STARS EARNED', value: metrics.stars ?? 0 },
    { idx: '06', label: 'FOLLOWERS', value: metrics.followers ?? 0 },
  ];

  return {
    key: 'stats',
    group: 'main',
    w: W,
    h: H,
    href,
    alt: `GitHub Stats — ${formatNum(stats?.allTimeContributions)} all-time contributions`,
    widthAttr: '50%',
    draw(theme) {
      const maxMonth = months.reduce((m, entry) => Math.max(m, Number(entry?.count) || 0), 0);
      const baselineY = 200;
      const maxBarH = 42;
      const startX = 36;
      const slotW = 30;
      const barW = 18;

      const barsMarkup = months
        .map((entry, i) => {
          const count = Math.max(0, Number(entry?.count) || 0);
          const isPeak = maxMonth > 0 && count === maxMonth;
          const barH = maxMonth > 0 && count > 0 ? Math.max(5, Math.round((count / maxMonth) * maxBarH)) : 3;
          const x = startX + i * slotW + (slotW - barW) / 2;
          const y = baselineY - barH;
          const labelX = startX + i * slotW + slotW / 2;

          const barShape = isPeak
            ? `<rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="2" fill="${theme.ink}"/>`
            : count > 0
              ? [
                  `<rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="2" fill="${theme.track}"/>`,
                  `<rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="2" fill="url(#hatch-45)" stroke="${theme.secondary}" stroke-width="0.75"/>`,
                ].join('')
              : `<rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="1.5" fill="${theme.track}"/>`;

          const labelEl = `<text x="${labelX}" y="213" text-anchor="middle" class="f-mono" font-size="9" font-weight="${isPeak ? '700' : '500'}" fill="${isPeak ? theme.ink : theme.muted}">${esc(entry?.label ?? '')}</text>`;
          return `${barShape}${labelEl}`;
        })
        .join('');

      const tileW = 187;
      const tileH = 48;
      const gapX = 10;
      const gapY = 10;
      const gridStartY = 234;

      const gridMarkup = metricCells
        .map((cell, i) => {
          const col = i % 2;
          const row = Math.floor(i / 2);
          const tx = 24 + col * (tileW + gapX);
          const ty = gridStartY + row * (tileH + gapY);
          return [
            `<rect x="${tx}" y="${ty}" width="${tileW}" height="${tileH}" rx="6" fill="${theme.tile}" stroke="${theme.divider}" stroke-width="1"/>`,
            `<text x="${tx + 14}" y="${ty + 17}" class="f-mono" font-size="8.5" font-weight="700" letter-spacing="1" fill="${theme.muted}">${esc(cell.label)}</text>`,
            `<text x="${tx + tileW - 12}" y="${ty + 17}" text-anchor="end" class="f-mono" font-size="8" font-weight="500" fill="${theme.muted}" opacity="0.65">${cell.idx}</text>`,
            `<text x="${tx + 14}" y="${ty + 39}" class="f-display" font-size="19" font-weight="700" fill="${theme.ink}">${formatNum(cell.value)}</text>`,
          ].join('');
        })
        .join('');

      const body = [
        // Header
        `<text x="24" y="30" class="f-mono" font-size="10" font-weight="700" letter-spacing="1.2" fill="${theme.muted}">02 // STATS<tspan font-family="${FONT_STACKS.jp}" font-weight="400"> · 統計</tspan></text>`,
        `<text x="408" y="30" text-anchor="end" class="f-mono" font-size="9.5" font-weight="500" letter-spacing="0.9" fill="${theme.muted}">GITHUB · SINCE ${esc(stats?.sinceYear ?? '')}</text>`,
        `<line x1="24" y1="42" x2="408" y2="42" stroke="${theme.divider}" stroke-width="1"/>`,
        // Hero number + last 12 months callout
        `<text x="24" y="92" class="f-display" font-size="44" font-weight="700" letter-spacing="-1.5" fill="${theme.ink}">${formatNum(stats?.allTimeContributions)}</text>`,
        `<text x="24" y="112" class="f-body" font-size="12" font-weight="600" fill="${theme.secondary}">contributions, all time</text>`,
        `<text x="408" y="84" text-anchor="end" class="f-mono" font-size="14" font-weight="700" fill="${theme.ink}">+${formatNum(stats?.last12MonthsContributions)}</text>`,
        `<text x="408" y="100" text-anchor="end" class="f-body" font-size="10.5" font-weight="400" fill="${theme.muted}">in the last 12 months</text>`,
        // 12-month sparkline container
        `<rect x="24" y="130" width="384" height="90" rx="6" fill="${theme.tile}" stroke="${theme.divider}" stroke-width="1"/>`,
        `<text x="36" y="146" class="f-mono" font-size="8.5" font-weight="700" letter-spacing="1.1" fill="${theme.muted}">MONTHLY OUTPUT</text>`,
        `<text x="396" y="146" text-anchor="end" class="f-mono" font-size="8.5" font-weight="500" fill="${theme.muted}">${maxMonth > 0 ? `PEAK ${formatNum(maxMonth)}` : 'NO ACTIVITY YET'}</text>`,
        barsMarkup,
        // 2x3 metric grid
        gridMarkup,
      ].join('');

      return {
        w: W,
        h: H,
        title: `GitHub Stats — ${username}`,
        body,
      };
    },
  };
}
