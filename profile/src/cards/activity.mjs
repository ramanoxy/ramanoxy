import { FONT_STACKS } from '../render/theme.mjs';
import { esc } from '../render/svg.mjs';

const W = 440;
const H = 432;
const HEATMAP_WEEKS = 52;

/**
 * Builds the Activity & Streak card TileDef (440x432).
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
      const cx = 372;
      const cy = 100;
      const r = 33;
      const circumference = 2 * Math.PI * r;
      const dashOffset = circumference * (1 - activePct / 100);

      const css = [
        `.ring-anim{stroke-dashoffset:${circumference.toFixed(2)};animation:ringDraw 1s cubic-bezier(.22,1,.36,1) .2s forwards;}`,
        `@keyframes ringDraw{to{stroke-dashoffset:${dashOffset.toFixed(2)};}}`,
      ].join('');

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
          const x = 39 + w * 7;
          const y = 205 + d * 8;
          heatmapCells.push(
            `<rect x="${x}" y="${y}" width="5" height="5" rx="1.2" fill="${theme.heat[level]}"/>`,
          );
        }
      }

      // Day-of-week bar chart
      const maxDay = weekdays.reduce((m, entry) => Math.max(m, Number(entry?.count) || 0), 0);
      const peakEntry = maxDay > 0 ? weekdays.find((e) => (Number(e?.count) || 0) === maxDay) : null;
      const chartStartX = 42;
      const slotW = 50.8;
      const barW = 26;
      const baselineY = 380;
      const maxBarH = 62;

      const dayBarsMarkup = weekdays
        .map((entry, i) => {
          const count = Math.max(0, Number(entry?.count) || 0);
          const isPeak = maxDay > 0 && count === maxDay;
          const barH = maxDay > 0 && count > 0 ? Math.max(6, Math.round((count / maxDay) * maxBarH)) : 3;
          const x = (chartStartX + i * slotW + (slotW - barW) / 2).toFixed(1);
          const y = baselineY - barH;
          const labelX = (chartStartX + i * slotW + slotW / 2).toFixed(1);
          const delay = (0.18 + i * 0.055).toFixed(3);

          const barShape = isPeak
            ? `<rect class="anim-bar" style="animation-delay:${delay}s" x="${x}" y="${y}" width="${barW}" height="${barH}" rx="2.5" fill="${theme.ink}"/>`
            : count > 0
              ? [
                  `<g class="anim-bar" style="animation-delay:${delay}s">`,
                  `<rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="2.5" fill="${theme.track}"/>`,
                  `<rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="2.5" fill="url(#hatch-45)" stroke="${theme.secondary}" stroke-width="0.75"/>`,
                  `</g>`,
                ].join('')
              : `<rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="1.5" fill="${theme.track}"/>`;

          const labelEl = `<text x="${labelX}" y="396" text-anchor="middle" class="f-mono" font-size="9.5" font-weight="${isPeak ? '700' : '500'}" fill="${isPeak ? theme.ink : theme.muted}">${esc(entry?.label ?? '')}</text>`;
          return `${barShape}${labelEl}`;
        })
        .join('');

      const body = [
        // Header
        `<g class="anim-fade anim-d1">`,
        `<text x="28" y="36" class="f-mono" font-size="10" font-weight="700" letter-spacing="1.2" fill="${theme.muted}">03 // ACTIVITY<tspan font-family="${FONT_STACKS.jp}" font-weight="400"> · 活動</tspan></text>`,
        `<text x="412" y="36" text-anchor="end" class="f-mono" font-size="9.5" font-weight="500" letter-spacing="0.9" fill="${theme.muted}">STREAK · LAST 12 MONTHS</text>`,
        `<line x1="28" y1="48" x2="412" y2="48" stroke="${theme.divider}" stroke-width="1"/>`,
        `</g>`,
        // Left streak hero
        `<g class="anim-fade anim-d2">`,
        `<text x="28" y="102" class="f-display" font-size="48" font-weight="700" letter-spacing="-1.5" fill="${theme.ink}">${longestStreak}</text>`,
        `<text x="28" y="122" class="f-body" font-size="12.5" font-weight="600" fill="${theme.secondary}">days in a row.</text>`,
        `<text x="28" y="139" class="f-mono" font-size="9.5" font-weight="500" fill="${theme.muted}">CURRENT STREAK · ${currentStreak}D</text>`,
        `</g>`,
        // Right circular progress ring
        `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${theme.track}" stroke-width="5.5"/>`,
        activePct > 0
          ? `<circle class="ring-anim" cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${theme.ink}" stroke-width="5.5" stroke-linecap="round" stroke-dasharray="${circumference.toFixed(2)}" transform="rotate(-90 ${cx} ${cy})"/>`
          : '',
        `<text x="${cx}" y="${cy + 3}" text-anchor="middle" class="f-display" font-size="16" font-weight="700" fill="${theme.ink}">${activePct}%</text>`,
        `<text x="${cx}" y="${cy + 15}" text-anchor="middle" class="f-mono" font-size="7" font-weight="700" letter-spacing="0.7" fill="${theme.muted}">ACTIVE</text>`,
        `<text x="${cx}" y="146" text-anchor="middle" class="f-mono" font-size="8" font-weight="700" letter-spacing="0.9" fill="${theme.muted}">DAYS ACTIVE</text>`,
        // Personality row
        `<g class="anim-fade anim-d3">`,
        `<rect x="28" y="158" width="${badgeW}" height="24" rx="4" fill="${theme.badgeBg}"/>`,
        `<text x="${28 + badgeW / 2}" y="173.5" text-anchor="middle" class="f-mono" font-size="9.5" font-weight="700" letter-spacing="0.7" fill="${theme.badgeFg}">${esc(personalityUpper)}</text>`,
        `<text x="412" y="174" text-anchor="end" class="f-body" font-size="11" font-weight="400" fill="${theme.secondary}">active on ${activeDays} of ${totalDays} days</text>`,
        `</g>`,
        // 52-week heatmap container
        `<g class="anim-fade anim-d4">`,
        `<rect x="28" y="196" width="384" height="72" rx="6" fill="${theme.tile}" stroke="${theme.divider}" stroke-width="1"/>`,
        heatmapCells.join(''),
        `</g>`,
        // Day-of-week bar chart container
        `<rect x="28" y="282" width="384" height="122" rx="6" fill="${theme.tile}" stroke="${theme.divider}" stroke-width="1"/>`,
        `<text x="40" y="300" class="f-mono" font-size="8.5" font-weight="700" letter-spacing="1.1" fill="${theme.muted}">BY DAY OF WEEK</text>`,
        `<text x="400" y="300" text-anchor="end" class="f-mono" font-size="8.5" font-weight="500" fill="${theme.muted}">${peakEntry ? `PEAK ${esc(String(peakEntry.label).toUpperCase())}` : 'NO ACTIVITY YET'}</text>`,
        dayBarsMarkup,
      ].join('');

      return {
        w: W,
        h: H,
        title: `GitHub Activity — ${username}`,
        css,
        body,
      };
    },
  };
}
