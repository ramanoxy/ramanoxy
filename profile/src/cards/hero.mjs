import { FONT_STACKS } from '../render/theme.mjs';
import { esc } from '../render/svg.mjs';

const W = 880;
const H = 312;
const SPLIT_X = 556;

/**
 * Builds the Hero card TileDef (880x312) with pure monochrome editorial geometry
 * and animate.ui-inspired CSS motion (no anime image).
 * @param {{ profile: any, stats?: any }} ctx
 */
export function heroTile({ profile }) {
  const username = String(profile?.username ?? '');
  const name = String(profile?.name ?? username);
  const role = String(profile?.role ?? '');
  const tagline = String(profile?.tagline ?? '');
  const status = String(profile?.status ?? '');
  const location = String(profile?.location ?? '');
  const pills = Array.isArray(profile?.pills) ? profile.pills : [];
  const href = String(profile?.heroUrl ?? `https://github.com/${encodeURIComponent(username)}`);

  return {
    key: 'hero',
    group: 'hero',
    w: W,
    h: H,
    href,
    alt: `${name} (@${username}) — ${role}`,
    widthAttr: '100%',
    draw(theme) {
      const statusText = status.toUpperCase();
      const statusPillW = Math.min(480, Math.max(120, Math.round(statusText.length * 6.8 + 40)));

      let pillX = 36;
      const pillsMarkup = pills
        .map((rawPill, idx) => {
          const label = String(rawPill);
          const pw = Math.max(84, Math.round(label.length * 7.2 + 28));
          if (pillX + pw > SPLIT_X - 24) return '';
          const isPrimary = idx === 0;
          const fill = isPrimary ? theme.badgeBg : theme.tile;
          const stroke = isPrimary ? theme.badgeBg : theme.frame;
          const textFill = isPrimary ? theme.badgeFg : theme.ink;
          const el = [
            `<rect x="${pillX}" y="228" width="${pw}" height="27" rx="5" fill="${fill}" stroke="${stroke}" stroke-width="1"/>`,
            `<text x="${pillX + pw / 2}" y="245" text-anchor="middle" class="f-mono" font-size="10.5" font-weight="600" fill="${textFill}">${esc(label)}</text>`,
          ].join('');
          pillX += pw + 10;
          return el;
        })
        .join('');

      const defs = [
        `<clipPath id="hero-panel-clip">`,
        `<path d="M ${SPLIT_X} 7.5 L ${W - 16.5} 7.5 A 9 9 0 0 1 ${W - 7.5} 16.5 L ${W - 7.5} ${H - 16.5} A 9 9 0 0 1 ${W - 16.5} ${H - 7.5} L ${SPLIT_X} ${H - 7.5} Z"/>`,
        `</clipPath>`,
      ].join('');

      // Right geometric Web & AI editorial emblem center
      const cx = 714;
      const cy = 156;
      const cursorX = Math.min(510, 36 + (username.length + 1) * 7.8 + 4);

      const body = [
        // Right minimalist geometric editorial panel
        `<g clip-path="url(#hero-panel-clip)">`,
        `<rect x="${SPLIT_X}" y="7.5" width="${W - SPLIT_X - 7.5}" height="${H - 15}" fill="url(#grid-fine)"/>`,
        `<rect x="${SPLIT_X}" y="7.5" width="${W - SPLIT_X - 7.5}" height="${H - 15}" fill="url(#halftone)" opacity="0.55"/>`,
        // Outer dashed orbital ring (slow clockwise spin)
        `<g class="anim-spin">`,
        `<circle cx="${cx}" cy="${cy}" r="106" fill="none" stroke="${theme.divider}" stroke-width="1" stroke-dasharray="4 6"/>`,
        `<circle cx="${cx}" cy="${cy - 106}" r="3.5" fill="${theme.ink}"/>`,
        `<circle cx="${cx + 106}" cy="${cy}" r="2.5" fill="${theme.muted}"/>`,
        `</g>`,
        // Middle orbital ring (counter-clockwise spin)
        `<g class="anim-spin-rev">`,
        `<circle cx="${cx}" cy="${cy}" r="76" fill="none" stroke="${theme.muted}" stroke-width="1" stroke-dasharray="14 8"/>`,
        `<rect x="${cx - 3}" y="${cy + 73}" width="6" height="6" rx="1" fill="${theme.ink}"/>`,
        `</g>`,
        // Floating central minimalist monogram emblem
        `<g class="anim-float">`,
        `<rect x="${cx - 48}" y="${cy - 48}" width="96" height="96" rx="14" fill="${theme.tile}" stroke="${theme.frame}" stroke-width="1.5"/>`,
        `<rect x="${cx - 42}" y="${cy - 42}" width="84" height="84" rx="10" fill="none" stroke="${theme.divider}" stroke-width="1"/>`,
        `<text x="${cx}" y="${cy + 4}" text-anchor="middle" class="f-display" font-size="36" font-weight="700" letter-spacing="-1.5" fill="${theme.ink}">R.</text>`,
        `<text x="${cx}" y="${cy + 26}" text-anchor="middle" class="f-mono" font-size="8.5" font-weight="700" letter-spacing="1.6" fill="${theme.muted}">WEB × AI</text>`,
        `</g>`,
        // Corner technical readouts inside right panel
        `<text x="${SPLIT_X + 18}" y="30" class="f-mono" font-size="8.5" font-weight="700" letter-spacing="1.2" fill="${theme.muted}">SYS // ACTIVE</text>`,
        `<text x="${W - 22}" y="${H - 22}" text-anchor="end" class="f-mono" font-size="8.5" font-weight="500" letter-spacing="1.2" fill="${theme.muted}">NODE 01 · MONO</text>`,
        `</g>`,
        // Vertical editorial divider
        `<line x1="${SPLIT_X}" y1="7.5" x2="${SPLIT_X}" y2="${H - 7.5}" stroke="${theme.frame}" stroke-width="1.5"/>`,
        `<line x1="${SPLIT_X - 5}" y1="7.5" x2="${SPLIT_X - 5}" y2="${H - 7.5}" stroke="${theme.divider}" stroke-width="0.75"/>`,
        // Subtle corner registration marks
        `<path d="M 18 26 L 18 18 L 26 18" fill="none" stroke="${theme.muted}" stroke-width="1"/>`,
        `<path d="M 18 ${H - 26} L 18 ${H - 18} L 26 ${H - 18}" fill="none" stroke="${theme.muted}" stroke-width="1"/>`,
        // Top editorial header
        `<g class="anim-fade anim-d1">`,
        `<text x="36" y="38" class="f-mono" font-size="10" font-weight="700" letter-spacing="1.3" fill="${theme.muted}">01 // PROFILE<tspan font-family="${FONT_STACKS.jp}" font-weight="400"> · プロフィール</tspan></text>`,
        `<text x="530" y="38" text-anchor="end" class="f-mono" font-size="9.5" font-weight="500" letter-spacing="1" fill="${theme.muted}">GITHUB.COM/${esc(username.toUpperCase())}</text>`,
        `<line x1="36" y1="50" x2="530" y2="50" stroke="${theme.divider}" stroke-width="1"/>`,
        `</g>`,
        // Status pill
        statusText
          ? [
              `<g class="anim-fade anim-d2">`,
              `<rect x="36" y="64" width="${statusPillW}" height="24" rx="12" fill="${theme.tile}" stroke="${theme.divider}" stroke-width="1"/>`,
              `<circle cx="50" cy="76" r="3.5" fill="${theme.ink}" class="anim-pulse"/>`,
              `<text x="61" y="79.5" class="f-mono" font-size="9.5" font-weight="700" letter-spacing="1.1" fill="${theme.ink}">${esc(statusText)}</text>`,
              `</g>`,
            ].join('')
          : '',
        // Display name
        `<g class="anim-fade anim-d2">`,
        `<text x="36" y="148" class="f-display" font-size="58" font-weight="700" letter-spacing="-2" fill="${theme.ink}">${esc(name)}</text>`,
        `</g>`,
        // Handle, blinking cursor & role
        `<g class="anim-fade anim-d3">`,
        `<text x="36" y="180" class="f-mono" font-size="12.5" font-weight="700" fill="${theme.ink}">@${esc(username)}</text>`,
        `<rect x="${cursorX}" y="169" width="6" height="13" rx="1" fill="${theme.ink}" class="anim-blink"/>`,
        `<text x="${cursorX + 14}" y="180" class="f-mono" font-size="12" font-weight="500" fill="${theme.muted}">/<tspan class="f-body" font-size="14" font-weight="600" fill="${theme.secondary}">  ${esc(role)}</tspan></text>`,
        `<text x="36" y="207" class="f-body" font-size="13" font-weight="400" fill="${theme.secondary}">${esc(tagline)}</text>`,
        `</g>`,
        // Focus pills
        `<g class="anim-fade anim-d4">${pillsMarkup}</g>`,
        // Bottom metadata bar
        `<g class="anim-fade anim-d5">`,
        `<line x1="36" y1="272" x2="530" y2="272" stroke="${theme.divider}" stroke-width="1"/>`,
        location
          ? [
              `<circle cx="41" cy="288" r="2.2" fill="none" stroke="${theme.muted}" stroke-width="1.2"/>`,
              `<text x="50" y="291.5" class="f-mono" font-size="9.5" font-weight="500" letter-spacing="1.2" fill="${theme.muted}">${esc(location.toUpperCase())}</text>`,
            ].join('')
          : '',
        `<text x="530" y="291.5" text-anchor="end" class="f-mono" font-size="9.5" font-weight="500" letter-spacing="1.2" fill="${theme.muted}">MONOCHROME // VOL. 01</text>`,
        `</g>`,
      ].join('');

      return {
        w: W,
        h: H,
        title: `${name} — ${role}`,
        defs,
        body,
      };
    },
  };
}
