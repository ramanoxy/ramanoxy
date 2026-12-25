import { FONT_STACKS } from '../render/theme.mjs';
import { esc } from '../render/svg.mjs';

const W = 440;
const H = 432;
const HEATMAP_WEEKS = 52;

/**
 * Builds the Activity & Streak card TileDef (440x432) with a GitHub-profile-style
 * 5-level contribution calendar (month headers, Mon/Wed/Fri labels, Less..More legend).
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
  const rawWeeks5 = Array.isArray(stats?.heatmapWeeks5)
    ? stats.heatmapWeeks5
    : Array.isArray(stats?.heatmapWeeks)
      ? stats.heatmapWeeks
      : [];
  const heatmapMonths = Array.isArray(stats?.heatmapMonths) ? stats.heatmapMonths : [];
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
      const cy = 96;
      const r = 31;
      const circumference = 2 * Math.PI * r;
      const dashOffset = circumference * (1 - activePct / 100);

      const css = [
        `.ring-anim{stroke-dashoffset:${circumference.toFixed(2)};animation:ringDraw 1s cubic-bezier(.22,1,.36,1) .2s forwards;}`,
        `@keyframes ringDraw{to{stroke-dashoffset:${dashOffset.toFixed(2)};}}`,
      ].join('');

      // Personality pill
      const personalityUpper = personality.toUpperCase();
      const badgeW = Math.min(200, Math.max(96, Math.round(personalityUpper.length * 7.2 + 24)));

      // GitHub-profile-style 52x7 contribution calendar
      const palette = theme.heat5 ?? theme.heat;
      const maxLevel = palette.length - 1;
      const padCount = Math.max(0, HEATMAP_WEEKS - rawWeeks5.length);
      const paddedWeeks = [
        ...Array.from({ length: padCount }, () => [0, 0, 0, 0, 0, 0, 0]),
        ...rawWeeks5.slice(-HEATMAP_WEEKS),
      ];

      const gridX = 58;
      const gridY = 207;
      const cellSize = 5.3;
      const stepX = 6.6;
      const stepY = 7.4;

      const monthLabelsMarkup = heatmapMonths
        .filter((m) => m && m.col >= 0 && m.col < HEATMAP_WEEKS)
        .map((m) => {
          const mx = (gridX + m.col * stepX).toFixed(1);
          return `<text x="${mx}" y="201" class="f-mono" font-size="6.8" font-weight="600" fill="${theme.muted}">${esc(m.label)}</text>`;
        })
        .join('');

      const dayRowLabels = [
        { row: 1, text: 'Mon' },
        { row: 3, text: 'Wed' },
        { row: 5, text: 'Fri' },
      ]
        .map(
          ({ row, text }) =>
            `<text x="53" y="${(gridY + row * stepY + 4.4).toFixed(1)}" text-anchor="end" class="f-mono" font-size="6.8" font-weight="500" fill="${theme.muted}">${text}</text>`,
        )
        .join('');

      const heatmapCells = [];
      for (let w = 0; w < HEATMAP_WEEKS; w += 1) {
        const col = Array.isArray(paddedWeeks[w]) ? paddedWeeks[w] : [0, 0, 0, 0, 0, 0, 0];
        for (let d = 0; d < 7; d += 1) {
          const level = Math.max(0, Math.min(maxLevel, Number(col[d]) || 0));
          const x = (gridX + w * stepX).toFixed(1);
          const y = (gridY + d * stepY).toFixed(1);
          const strokeAttr = level === 0 ? ` stroke="${theme.divider}" stroke-width="0.45"` : '';
          heatmapCells.push(
            `<rect x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" rx="1.2" fill="${palette[level]}"${strokeAttr}/>`,
          );
        }
      }

      // GitHub-style "Less [][][][][] More" legend
      const legendStartX = 335;
      const legendY = 264;
      const legendSquares = palette
        .map((color, idx) => {
          const sx = legendStartX + idx * 8.2;
          const strokeAttr = idx === 0 ? ` stroke="${theme.divider}" stroke-width="0.45"` : '';
          return `<rect x="${sx.toFixed(1)}" y="${legendY}" width="6" height="6" rx="1.2" fill="${color}"${strokeAttr}/>`;
        })
        .join('');

      // Day-of-week bar chart
      const maxDay = weekdays.reduce((m, entry) => Math.max(m, Number(entry?.count) || 0), 0);
      const peakEntry = maxDay > 0 ? weekdays.find((e) => (Number(e?.count) || 0) === maxDay) : null;
      const chartStartX = 42;
      const slotW = 50.8;
      const barW = 26;
      const baselineY = 384;
      const maxBarH = 54;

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

          const labelEl = `<text x="${labelX}" y="399" text-anchor="middle" class="f-mono" font-size="9.5" font-weight="${isPeak ? '700' : '500'}" fill="${isPeak ? theme.ink : theme.muted}">${esc(entry?.label ?? '')}</text>`;
          return `${barShape}${labelEl}`;
        })
        .join('');

      const body = [
        // Header
        `<g class="anim-fade anim-d1">`,
        `<text x="28" y="34" class="f-mono" font-size="10" font-weight="700" letter-spacing="1.2" fill="${theme.muted}">03 // ACTIVITY<tspan font-family="${FONT_STACKS.jp}" font-weight="400"> · 活動</tspan></text>`,
        `<text x="412" y="34" text-anchor="end" class="f-mono" font-size="9.5" font-weight="500" letter-spacing="0.9" fill="${theme.muted}">STREAK · LAST 12 MONTHS</text>`,
        `<line x1="28" y1="46" x2="412" y2="46" stroke="${theme.divider}" stroke-width="1"/>`,
        `</g>`,
        // Left streak hero
        `<g class="anim-fade anim-d2">`,
        `<text x="28" y="96" class="f-display" font-size="44" font-weight="700" letter-spacing="-1.5" fill="${theme.ink}">${longestStreak}</text>`,
        `<text x="28" y="115" class="f-body" font-size="12" font-weight="600" fill="${theme.secondary}">days in a row.</text>`,
        `<text x="28" y="131" class="f-mono" font-size="9" font-weight="500" fill="${theme.muted}">CURRENT STREAK · ${currentStreak}D</text>`,
        `</g>`,
        // Right circular progress ring
        `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${theme.track}" stroke-width="5.5"/>`,
        activePct > 0
          ? `<circle class="ring-anim" cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${theme.ink}" stroke-width="5.5" stroke-linecap="round" stroke-dasharray="${circumference.toFixed(2)}" transform="rotate(-90 ${cx} ${cy})"/>`
          : '',
        `<text x="${cx}" y="${cy + 3}" text-anchor="middle" class="f-display" font-size="15.5" font-weight="700" fill="${theme.ink}">${activePct}%</text>`,
        `<text x="${cx}" y="${cy + 14}" text-anchor="middle" class="f-mono" font-size="6.8" font-weight="700" letter-spacing="0.7" fill="${theme.muted}">ACTIVE</text>`,
        `<text x="${cx}" y="139" text-anchor="middle" class="f-mono" font-size="7.5" font-weight="700" letter-spacing="0.9" fill="${theme.muted}">DAYS ACTIVE</text>`,
        // Personality row
        `<g class="anim-fade anim-d3">`,
        `<rect x="28" y="150" width="${badgeW}" height="23" rx="4" fill="${theme.badgeBg}"/>`,
        `<text x="${28 + badgeW / 2}" y="165" text-anchor="middle" class="f-mono" font-size="9" font-weight="700" letter-spacing="0.7" fill="${theme.badgeFg}">${esc(personalityUpper)}</text>`,
        `<text x="412" y="165" text-anchor="end" class="f-body" font-size="10.5" font-weight="400" fill="${theme.secondary}">active on ${activeDays} of ${totalDays} days</text>`,
        `</g>`,
        // GitHub-profile-style 52-week commit calendar container
        `<g class="anim-fade anim-d4">`,
        `<rect x="28" y="184" width="384" height="96" rx="6" fill="${theme.tile}" stroke="${theme.divider}" stroke-width="1"/>`,
        monthLabelsMarkup,
        dayRowLabels,
        heatmapCells.join(''),
        `<text x="38" y="270" class="f-mono" font-size="7.2" font-weight="600" letter-spacing="0.8" fill="${theme.muted}">COMMIT GRAPH · GITHUB PROFILE</text>`,
        `<text x="329" y="270" text-anchor="end" class="f-mono" font-size="7" font-weight="500" fill="${theme.muted}">Less</text>`,
        legendSquares,
        `<text x="380" y="270" class="f-mono" font-size="7" font-weight="500" fill="${theme.muted}">More</text>`,
        `</g>`,
        // Day-of-week bar chart container
        `<rect x="28" y="290" width="384" height="118" rx="6" fill="${theme.tile}" stroke="${theme.divider}" stroke-width="1"/>`,
        `<text x="40" y="307" class="f-mono" font-size="8.5" font-weight="700" letter-spacing="1.1" fill="${theme.muted}">BY DAY OF WEEK</text>`,
        `<text x="400" y="307" text-anchor="end" class="f-mono" font-size="8.5" font-weight="500" fill="${theme.muted}">${peakEntry ? `PEAK ${esc(String(peakEntry.label).toUpperCase())}` : 'NO ACTIVITY YET'}</text>`,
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
