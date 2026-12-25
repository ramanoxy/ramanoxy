import { FONT_STACKS } from '../render/theme.mjs';
import { esc } from '../render/svg.mjs';

const W = 880;
const H = 248;

function formatNum(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0';
  return Math.round(num).toLocaleString('en-US');
}

/**
 * Builds the Contribution Graphs card TileDef (880x248):
 * - Left: 12-month animated Area + Line trend curve
 * - Right: Horizontal bar breakdown for Commits, PRs, Code Reviews, Issues + Yearly growth bars
 * @param {{ profile: any, stats: any }} ctx
 */
export function breakdownTile({ profile, stats }) {
  const username = String(profile?.username ?? '');
  const href = `https://github.com/${encodeURIComponent(username)}`;
  const months = Array.isArray(stats?.monthlyTotals) ? stats.monthlyTotals.slice(0, 12) : [];
  const metrics = stats?.metrics ?? {};
  const yearly = Array.isArray(stats?.yearlyTotals) ? stats.yearlyTotals.slice(-4) : [];

  const breakdownRows = [
    { label: 'Commits', count: Math.max(0, Number(metrics.commits) || 0), pattern: null },
    { label: 'Pull Requests', count: Math.max(0, Number(metrics.prs) || 0), pattern: 'url(#hatch-45)' },
    { label: 'Code Reviews', count: Math.max(0, Number(metrics.reviews) || 0), pattern: 'url(#dots-dense)' },
    { label: 'Issues', count: Math.max(0, Number(metrics.issues) || 0), pattern: 'url(#hatch-neg45)' },
  ];

  const totalBreakdown = breakdownRows.reduce((s, r) => s + r.count, 0);

  return {
    key: 'breakdown',
    group: 'main',
    w: W,
    h: H,
    href,
    alt: `Contribution Graphs — ${formatNum(totalBreakdown)} tracked activities across commits, PRs, reviews, and issues`,
    widthAttr: '100%',
    draw(theme) {
      // Left panel: 12-Month Area + Line Chart
      const chartX = 48;
      const chartY = 86;
      const chartW = 368;
      const chartH = 108;
      const maxM = months.reduce((m, e) => Math.max(m, Number(e?.count) || 0), 0);
      const scaleMax = Math.max(1, maxM);

      const points = (months.length > 0 ? months : Array.from({ length: 12 }, (_, i) => ({ label: String(i + 1), count: 0 }))).map(
        (entry, i, arr) => {
          const count = Math.max(0, Number(entry?.count) || 0);
          const x = chartX + (arr.length > 1 ? (i / (arr.length - 1)) * chartW : chartW / 2);
          const y = chartY + chartH - (maxM > 0 ? (count / scaleMax) * (chartH - 12) : 0);
          return { x, y, count, label: String(entry?.label ?? '') };
        },
      );

      // Build polyline & area path
      const linePath = points
        .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
        .join(' ');
      const areaPath =
        points.length > 0
          ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(chartY + chartH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(chartY + chartH).toFixed(1)} Z`
          : '';

      // Estimate path length for smooth draw-in animation
      let pathLen = 0;
      for (let i = 1; i < points.length; i += 1) {
        pathLen += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
      }
      const dashLen = Math.max(10, Math.ceil(pathLen + 8));

      const css = [
        `.curve-anim{stroke-dasharray:${dashLen};stroke-dashoffset:${dashLen};animation:curveDraw 1.1s cubic-bezier(.22,1,.36,1) .15s forwards;}`,
        `@keyframes curveDraw{to{stroke-dashoffset:0;}}`,
      ].join('');

      const gridLines = [0, 0.5, 1]
        .map((frac) => {
          const gy = (chartY + chartH - frac * (chartH - 12)).toFixed(1);
          const val = maxM > 0 ? Math.round(scaleMax * frac) : 0;
          return [
            `<line x1="${chartX}" y1="${gy}" x2="${chartX + chartW}" y2="${gy}" stroke="${theme.divider}" stroke-width="0.8" stroke-dasharray="${frac === 0 ? 'none' : '3 3'}"/>`,
            `<text x="${chartX - 6}" y="${(Number(gy) + 3).toFixed(1)}" text-anchor="end" class="f-mono" font-size="7.5" fill="${theme.muted}">${val}</text>`,
          ].join('');
        })
        .join('');

      const peakPt = maxM > 0 ? points.find((p) => p.count === maxM) : null;
      const dotsMarkup = points
        .map((p, idx) => {
          const isPeak = peakPt && p === peakPt;
          const x = p.x.toFixed(1);
          const y = p.y.toFixed(1);
          const labelY = (chartY + chartH + 14).toFixed(1);
          const delay = (0.2 + idx * 0.04).toFixed(2);
          return [
            isPeak
              ? `<circle class="anim-fade" style="animation-delay:${delay}s" cx="${x}" cy="${y}" r="5.5" fill="none" stroke="${theme.ink}" stroke-width="1.2" opacity="0.45"/>`
              : '',
            `<circle class="anim-fade" style="animation-delay:${delay}s" cx="${x}" cy="${y}" r="${isPeak ? '3.2' : '2.2'}" fill="${isPeak ? theme.ink : theme.tile}" stroke="${theme.ink}" stroke-width="1.3"/>`,
            `<text x="${x}" y="${labelY}" text-anchor="middle" class="f-mono" font-size="8" font-weight="${isPeak ? '700' : '500'}" fill="${isPeak ? theme.ink : theme.muted}">${esc(p.label)}</text>`,
          ].join('');
        })
        .join('');

      // Right panel: Contribution Breakdown horizontal bar graph
      const rightX = 456;
      const rightW = 392;
      const barTrackX = 552;
      const barTrackW = 210;

      const breakdownMarkup = breakdownRows
        .map((row, idx) => {
          const y = 84 + idx * 24;
          const pct = totalBreakdown > 0 ? Math.round((row.count / totalBreakdown) * 100) : 0;
          const fillW =
            totalBreakdown > 0 && row.count > 0
              ? Math.max(6, Math.round((row.count / totalBreakdown) * barTrackW))
              : 0;
          const delay = (0.14 + idx * 0.06).toFixed(2);
          return [
            `<g class="anim-fade" style="animation-delay:${delay}s">`,
            `<text x="${rightX + 12}" y="${y + 11}" class="f-body" font-size="10.5" font-weight="600" fill="${theme.ink}">${esc(row.label)}</text>`,
            `<rect x="${barTrackX}" y="${y + 2}" width="${barTrackW}" height="10" rx="3" fill="${theme.track}"/>`,
            fillW > 0
              ? row.pattern
                ? `<g class="anim-wipe"><rect x="${barTrackX}" y="${y + 2}" width="${fillW}" height="10" rx="3" fill="${theme.track}"/><rect x="${barTrackX}" y="${y + 2}" width="${fillW}" height="10" rx="3" fill="${row.pattern}" stroke="${theme.ink}" stroke-width="0.75"/></g>`
                : `<rect class="anim-wipe" x="${barTrackX}" y="${y + 2}" width="${fillW}" height="10" rx="3" fill="${theme.ink}"/>`
              : '',
            `<text x="${rightX + rightW - 12}" y="${y + 11}" text-anchor="end" class="f-mono" font-size="9.5" font-weight="700" fill="${theme.ink}">${formatNum(row.count)}<tspan font-weight="500" fill="${theme.muted}"> (${pct}%)</tspan></text>`,
            `</g>`,
          ].join('');
        })
        .join('');

      // Yearly growth mini-bar graph at bottom of right panel
      const maxYear = yearly.reduce((m, e) => Math.max(m, e.total), 0);
      const yearSlotW = yearly.length > 0 ? (rightW - 24) / yearly.length : rightW - 24;
      const yearlyMarkup =
        yearly.length > 0
          ? yearly
              .map((entry, idx) => {
                const bx = rightX + 12 + idx * yearSlotW;
                const bw = Math.max(36, yearSlotW - 10);
                const ratio = maxYear > 0 ? entry.total / maxYear : 0;
                const fillW = entry.total > 0 ? Math.max(8, Math.round(ratio * bw)) : 0;
                const isLatest = idx === yearly.length - 1;
                return [
                  `<text x="${bx.toFixed(1)}" y="198" class="f-mono" font-size="8.5" font-weight="${isLatest ? '700' : '500'}" fill="${isLatest ? theme.ink : theme.muted}">${entry.year}</text>`,
                  `<text x="${(bx + bw).toFixed(1)}" y="198" text-anchor="end" class="f-mono" font-size="8.5" font-weight="700" fill="${theme.ink}">${formatNum(entry.total)}</text>`,
                  `<rect x="${bx.toFixed(1)}" y="204" width="${bw.toFixed(1)}" height="7" rx="2.5" fill="${theme.track}"/>`,
                  fillW > 0
                    ? `<rect class="anim-wipe" x="${bx.toFixed(1)}" y="204" width="${fillW}" height="7" rx="2.5" fill="${isLatest ? theme.ink : theme.secondary}"/>`
                    : '',
                ].join('');
              })
              .join('')
          : `<text x="${rightX + 12}" y="205" class="f-mono" font-size="8.5" fill="${theme.muted}">YEARLY GROWTH DATA PENDING</text>`;

      const body = [
        // Card header
        `<g class="anim-fade anim-d1">`,
        `<text x="32" y="34" class="f-mono" font-size="10" font-weight="700" letter-spacing="1.2" fill="${theme.muted}">05 // CONTRIBUTIONS<tspan font-family="${FONT_STACKS.jp}" font-weight="400"> · 貢献グラフ</tspan></text>`,
        `<text x="848" y="34" text-anchor="end" class="f-mono" font-size="9.5" font-weight="500" letter-spacing="1" fill="${theme.muted}">TREND &amp; ACTIVITY BREAKDOWN</text>`,
        `<line x1="32" y1="46" x2="848" y2="46" stroke="${theme.divider}" stroke-width="1"/>`,
        `</g>`,
        // Left panel container (Trend curve)
        `<rect x="32" y="58" width="404" height="166" rx="6" fill="${theme.tile}" stroke="${theme.divider}" stroke-width="1"/>`,
        `<text x="46" y="74" class="f-mono" font-size="8.5" font-weight="700" letter-spacing="1" fill="${theme.muted}">12-MONTH CONTRIBUTION CURVE</text>`,
        `<text x="422" y="74" text-anchor="end" class="f-mono" font-size="8.5" font-weight="600" fill="${theme.ink}">${maxM > 0 ? `MAX ${formatNum(maxM)}/MO` : 'NO DATA'}</text>`,
        gridLines,
        areaPath ? `<path d="${areaPath}" fill="url(#halftone)" opacity="0.7"/>` : '',
        linePath ? `<path class="curve-anim" d="${linePath}" fill="none" stroke="${theme.ink}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>` : '',
        dotsMarkup,
        // Right panel container (Breakdown + Yearly growth)
        `<rect x="${rightX}" y="58" width="${rightW}" height="166" rx="6" fill="${theme.tile}" stroke="${theme.divider}" stroke-width="1"/>`,
        `<text x="${rightX + 12}" y="74" class="f-mono" font-size="8.5" font-weight="700" letter-spacing="1" fill="${theme.muted}">ACTIVITY BREAKDOWN</text>`,
        `<text x="${rightX + rightW - 12}" y="74" text-anchor="end" class="f-mono" font-size="8.5" font-weight="500" fill="${theme.muted}">TOTAL ${formatNum(totalBreakdown)}</text>`,
        breakdownMarkup,
        `<line x1="${rightX + 12}" y1="182" x2="${rightX + rightW - 12}" y2="182" stroke="${theme.divider}" stroke-width="0.8"/>`,
        yearlyMarkup,
      ].join('');

      return {
        w: W,
        h: H,
        title: `Contribution Graphs — ${username}`,
        css,
        body,
      };
    },
  };
}
