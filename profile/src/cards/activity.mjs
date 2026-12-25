import { FONT_STACKS } from '../render/theme.mjs';
import { esc } from '../render/svg.mjs';

const W = 432;
const H = 420;
const HEATMAP_WEEKS = 52;

/**
 * Builds the Activity & Streak card TileDef (432x420).
 * @param {{ profile: any, stats: any }} ctx
 */
export function activityTile({ profile, stats }) {
  const username = String(profile?.username ?? '');
  const href = `https://github.com/${encodeURIComponent(username)}`;

  const longestStreak = Math.max(0, Number(stats?.longestStreak) || 0);
  const currentStreak = Math.max(0, Number(stats?.currentStreak) || 0);
  const activeDays = Math.max(0, Number(stats?.activeDays) || 0);
  const totalDays = Math.max(0, Number(stats?.totalDays) || 0);
  const activePct = Math.max(0, Math.min(100, Number(stats?.activePct) || 0));
  const personality = String(stats?.personality ?? 'Getting Started');
  const rawWeeks = Array.isArray(stats?.heatmapWeeks) ? stats.heatmapWeeks : [];
  const weekdays = Array.isArray(stats?.weekdayTotals) ? stats.weekdayTotals.slice(0, 7) : [];

  return {
    key: 'activity',
    group: 'main',
    w: W,
    h: H,
    href,
    alt: `GitHub Activity — ${longestStreak} day longest streak, ${activePct}% days active`,
    widthAttr: '50%',
    draw(theme) {
      // Circular progress ring
      const cx = 368;
      const cy = 94;
      const r = 33;
      const circumference = 2 * Math.PI * r;
      const dashOffset = circumference * (1 - activePct / 100);

      // Personality pill
      const personalityUpper = personality.toUpperCase();
      const badgeW = Math.min(200, Math.max(96, Math.round(personalityUpper.length * 7.2 + 24)));

      // Pad heatmap to 52 columns from the left so layout stays uniform
      const padCount = Math.max(0, HEATMAP_WEEKS - rawWeeks.length);
      const paddedWeeks = [
        ...Array.from({ length: padCount }, () => [0, 0, 0, 0, 0, 0, 0]),
        ...rawWeeks.slice(-HEATMAP_WEEKS),
      ];

      const heatmapCells = [];
      for (let w = 0; w < HEATMAP_WEEKS; w += 1) {
        const col = Array.isArray(paddedWeeks[w]) ? paddedWeeks[w] : [0, 0, 0, 0, 0, 0, 0];
        for (let d = 0; d < 7; d += 1) {
          const level = Math.max(0, Math.min(3, Number(col[d]) || 0));
          const x = 35 + w * 7;
          const y = 199 + d * 8;
          heatmapCells.push(
            `<rect x="${x}" y="${y}" width="5" height="5" rx="1.2" fill="${theme.heat[level]}"/>`,
          );
        }
      }

      // Day-of-week bar chart
      const maxDay = weekdays.reduce((m, entry) => Math.max(m, Number(entry?.count) || 0), 0);
      const peakEntry = maxDay > 0 ? weekdays.find((e) => (Number(e?.count) || 0) === maxDay) : null;
      const chartStartX = 38;
      const slotW = 50.8;
      const barW = 26;
      const baselineY = 374;
      const maxBarH = 62;

      const dayBarsMarkup = weekdays
        .map((entry, i) => {
          const count = Math.max(0, Number(entry?.count) || 0);
          const isPeak = maxDay > 0 && count === maxDay;
          const barH = maxDay > 0 && count > 0 ? Math.max(6, Math.round((count / maxDay) * maxBarH)) : 3;
          const x = (chartStartX + i * slotW + (slotW - barW) / 2).toFixed(1);
          const y = baselineY - barH;
          const labelX = (chartStartX + i * slotW + slotW / 2).toFixed(1);

          const barShape = isPeak
            ? `<rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="2.5" fill="${theme.ink}"/>`
            : count > 0
              ? [
                  `<rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="2.5" fill="${theme.track}"/>`,
                  `<rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="2.5" fill="url(#hatch-45)" stroke="${theme.secondary}" stroke-width="0.75"/>`,
                ].join('')
              : `<rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="1.5" fill="${theme.track}"/>`;

          const labelEl = `<text x="${labelX}" y="390" text-anchor="middle" class="f-mono" font-size="9.5" font-weight="${isPeak ? '700' : '500'}" fill="${isPeak ? theme.ink : theme.muted}">${esc(entry?.label ?? '')}</text>`;
          return `${barShape}${labelEl}`;
        })
        .join('');

      const body = [
        // Header
        `<text x="24" y="30" class="f-mono" font-size="10" font-weight="700" letter-spacing="1.2" fill="${theme.muted}">03 // ACTIVITY<tspan font-family="${FONT_STACKS.jp}" font-weight="400"> · 活動</tspan></text>`,
        `<text x="408" y="30" text-anchor="end" class="f-mono" font-size="9.5" font-weight="500" letter-spacing="0.9" fill="${theme.muted}">STREAK · LAST 12 MONTHS</text>`,
        `<line x1="24" y1="42" x2="408" y2="42" stroke="${theme.divider}" stroke-width="1"/>`,
        // Left streak hero
        `<text x="24" y="96" class="f-display" font-size="48" font-weight="700" letter-spacing="-1.5" fill="${theme.ink}">${longestStreak}</text>`,
        `<text x="24" y="116" class="f-body" font-size="12.5" font-weight="600" fill="${theme.secondary}">days in a row.</text>`,
        `<text x="24" y="133" class="f-mono" font-size="9.5" font-weight="500" fill="${theme.muted}">CURRENT STREAK · ${currentStreak}D</text>`,
        // Right circular progress ring
        `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${theme.track}" stroke-width="5.5"/>`,
        activePct > 0
          ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${theme.ink}" stroke-width="5.5" stroke-linecap="round" stroke-dasharray="${circumference.toFixed(2)}" stroke-dashoffset="${dashOffset.toFixed(2)}" transform="rotate(-90 ${cx} ${cy})"/>`
          : '',
        `<text x="${cx}" y="${cy + 3}" text-anchor="middle" class="f-display" font-size="16" font-weight="700" fill="${theme.ink}">${activePct}%</text>`,
        `<text x="${cx}" y="${cy + 15}" text-anchor="middle" class="f-mono" font-size="7" font-weight="700" letter-spacing="0.7" fill="${theme.muted}">ACTIVE</text>`,
        `<text x="${cx}" y="140" text-anchor="middle" class="f-mono" font-size="8" font-weight="700" letter-spacing="0.9" fill="${theme.muted}">DAYS ACTIVE</text>`,
        // Personality row
        `<rect x="24" y="152" width="${badgeW}" height="24" rx="4" fill="${theme.badgeBg}"/>`,
        `<text x="${24 + badgeW / 2}" y="167.5" text-anchor="middle" class="f-mono" font-size="9.5" font-weight="700" letter-spacing="0.7" fill="${theme.badgeFg}">${esc(personalityUpper)}</text>`,
        `<text x="408" y="168" text-anchor="end" class="f-body" font-size="11" font-weight="400" fill="${theme.secondary}">active on ${activeDays} of ${totalDays} days</text>`,
        // 52-week heatmap container
        `<rect x="24" y="190" width="384" height="72" rx="6" fill="${theme.tile}" stroke="${theme.divider}" stroke-width="1"/>`,
        heatmapCells.join(''),
        // Day-of-week bar chart container
        `<rect x="24" y="276" width="384" height="122" rx="6" fill="${theme.tile}" stroke="${theme.divider}" stroke-width="1"/>`,
        `<text x="36" y="294" class="f-mono" font-size="8.5" font-weight="700" letter-spacing="1.1" fill="${theme.muted}">BY DAY OF WEEK</text>`,
        `<text x="396" y="294" text-anchor="end" class="f-mono" font-size="8.5" font-weight="500" fill="${theme.muted}">${peakEntry ? `PEAK ${esc(String(peakEntry.label).toUpperCase())}` : 'NO ACTIVITY YET'}</text>`,
        dayBarsMarkup,
      ].join('');

      return {
        w: W,
        h: H,
        title: `GitHub Activity — ${username}`,
        body,
      };
    },
  };
}
