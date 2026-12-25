import { esc } from '../render/svg.mjs';

const W = 293;
const H = 92;
const MAX_HANDLE_LEN = 24;

function truncateHandle(str, maxLen = MAX_HANDLE_LEN) {
  const s = String(str);
  return s.length > maxLen ? `${s.slice(0, maxLen - 1)}…` : s;
}

function renderSocialIcon(key, ink) {
  switch (String(key).toLowerCase()) {
    case 'github':
      return `<path d="M12 2C6.48 2 2 6.58 2 12.26c0 4.53 2.87 8.37 6.84 9.73.5.09.68-.22.68-.49 0-.24-.01-.88-.01-1.72-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.49-1.11-1.49-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.89 1.57 2.34 1.12 2.91.85.09-.66.35-1.12.63-1.38-2.22-.26-4.56-1.14-4.56-5.08 0-1.12.39-2.04 1.03-2.76-.1-.26-.45-1.31.1-2.73 0 0 .84-.28 2.75 1.05A9.3 9.3 0 0 1 12 6.84c.85 0 1.71.12 2.51.35 1.91-1.33 2.75-1.05 2.75-1.05.55 1.42.2 2.47.1 2.73.64.72 1.03 1.64 1.03 2.76 0 3.95-2.34 4.82-4.57 5.07.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.59.69.49A10.22 10.22 0 0 0 22 12.26C22 6.58 17.52 2 12 2Z" fill="${ink}"/>`;
    case 'linkedin':
      return [
        `<rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="${ink}" stroke-width="1.8"/>`,
        `<circle cx="7.5" cy="8" r="1.2" fill="${ink}"/>`,
        `<line x1="7.5" y1="11" x2="7.5" y2="17" stroke="${ink}" stroke-width="1.8" stroke-linecap="round"/>`,
        `<path d="M11.5 17v-3.5a2 2 0 0 1 4 0V17M11.5 11v6" fill="none" stroke="${ink}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,
      ].join('');
    case 'website':
      return [
        `<circle cx="12" cy="12" r="9" fill="none" stroke="${ink}" stroke-width="1.8"/>`,
        `<ellipse cx="12" cy="12" rx="4" ry="9" fill="none" stroke="${ink}" stroke-width="1.5"/>`,
        `<line x1="3.5" y1="9" x2="20.5" y2="9" stroke="${ink}" stroke-width="1.4"/>`,
        `<line x1="3.5" y1="15" x2="20.5" y2="15" stroke="${ink}" stroke-width="1.4"/>`,
      ].join('');
    case 'instagram':
      return [
        `<rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="${ink}" stroke-width="1.8"/>`,
        `<circle cx="12" cy="12" r="4" fill="none" stroke="${ink}" stroke-width="1.8"/>`,
        `<circle cx="17.2" cy="6.8" r="1.1" fill="${ink}"/>`,
      ].join('');
    case 'tiktok':
      return `<path d="M15.6 3h-2.5v11.1a2.6 2.6 0 1 1-2-2.5V9.1a5.1 5.1 0 1 0 4.5 5.1V8.6a6.4 6.4 0 0 0 3.9 1.3V7.4a3.9 3.9 0 0 1-3.9-4.4Z" fill="${ink}"/>`;
    case 'threads':
      return [
        `<path d="M19.2 10.6c-.2-4.2-2.9-6.8-7.1-6.8-4.5 0-7.6 3.3-7.6 8.2s3.1 8.2 7.7 8.2c2.9 0 5.1-1.1 6.4-3" fill="none" stroke="${ink}" stroke-width="1.8" stroke-linecap="round"/>`,
        `<path d="M15.8 11.4c-.2-2.2-1.6-3.4-3.7-3.4-1.8 0-3.1.9-3.5 2.2m7.2 1.2c.1 2.7-1.4 4.3-3.8 4.3-1.6 0-2.7-.9-2.7-2.2 0-1.4 1.2-2.3 3.2-2.3 1.4 0 2.5.3 3.3.9 1.6.9 2.4 2.2 2.4 3.8" fill="none" stroke="${ink}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`,
      ].join('');
    case 'x':
      return `<path d="M4.5 4h3.2l4.1 5.6L16.5 4H19l-5.7 6.8L19.5 20h-3.2l-4.4-6-5 6H4.5l6-7.2L4.5 4Z" fill="${ink}"/>`;
    case 'email':
      return [
        `<rect x="3" y="5" width="18" height="14" rx="2.5" fill="none" stroke="${ink}" stroke-width="1.8"/>`,
        `<path d="M3.8 6.5 L12 13 L20.2 6.5" fill="none" stroke="${ink}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,
      ].join('');
    case 'discord':
      return [
        `<path d="M18.9 5.3A15.8 15.8 0 0 0 15 4.1l-.5 1a14.4 14.4 0 0 0-5 0l-.5-1a15.8 15.8 0 0 0-3.9 1.2C2.6 9 2 12.6 2.3 16.2a16 16 0 0 0 4.8 2.4l1-1.7a10.4 10.4 0 0 1-1.6-.8l.4-.3a11.3 11.3 0 0 0 10.2 0l.4.3c-.5.3-1.1.6-1.6.8l1 1.7a16 16 0 0 0 4.8-2.4c.4-4.1-.6-7.7-2.8-10.9Z" fill="none" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/>`,
        `<circle cx="9.2" cy="12.5" r="1.2" fill="${ink}"/>`,
        `<circle cx="14.8" cy="12.5" r="1.2" fill="${ink}"/>`,
      ].join('');
    default:
      return [
        `<path d="M10 14a4 4 0 0 0 5.66 0l2.83-2.83a4 4 0 0 0-5.66-5.66L11.4 6.9" fill="none" stroke="${ink}" stroke-width="1.8" stroke-linecap="round"/>`,
        `<path d="M14 10a4 4 0 0 0-5.66 0l-2.83 2.83a4 4 0 0 0 5.66 5.66l1.43-1.4" fill="none" stroke="${ink}" stroke-width="1.8" stroke-linecap="round"/>`,
      ].join('');
  }
}

/**
 * Computes a clean responsive bento width attribute for social tiles:
 * - 1..4 socials: single row (100%, 50%, 33%, 25%)
 * - 5..6 socials: 3-column bento grid (33% each -> 2 crisp rows of 3)
 * - 7+ socials: equal floor(100 / n)%
 * @param {number} count
 */
function computeSocialWidthAttr(count) {
  if (count === 5 || count === 6) return '33%';
  return `${Math.floor(100 / count)}%`;
}

/**
 * Builds one TileDef per configured social link (293x92 each).
 * @param {{ profile: any }} ctx
 */
export function socialTiles({ profile }) {
  const socials = Array.isArray(profile?.socials) ? profile.socials : [];
  if (socials.length === 0) return [];

  const widthAttr = computeSocialWidthAttr(socials.length);

  return socials.map((social, idx) => {
    const key = String(social?.key ?? 'link');
    const label = String(social?.label ?? key);
    const handle = String(social?.handle ?? '');
    const url = String(social?.url ?? '#');
    const delay = (0.06 + idx * 0.05).toFixed(2);

    return {
      key: `social-${key}`,
      group: 'socials',
      w: W,
      h: H,
      href: url,
      alt: `${label} — ${handle}`,
      widthAttr,
      draw(theme) {
        const iconMarkup = renderSocialIcon(key, theme.ink);
        const body = [
          // Subtle halftone corner accent
          `<rect x="234" y="7.5" width="51.5" height="32" rx="8" fill="url(#halftone)"/>`,
          `<g class="anim-fade" style="animation-delay:${delay}s">`,
          // Icon badge box on left
          `<rect x="20" y="24" width="44" height="44" rx="8" fill="${theme.tile}" stroke="${theme.divider}" stroke-width="1"/>`,
          `<g transform="translate(30 34) scale(1)">${iconMarkup}</g>`,
          // Editorial corner arrow
          `<text x="272" y="32" text-anchor="end" class="f-mono" font-size="13" font-weight="700" fill="${theme.muted}">↗</text>`,
          // Platform label & handle
          `<text x="78" y="43" class="f-display" font-size="16" font-weight="700" fill="${theme.ink}">${esc(label)}</text>`,
          `<text x="78" y="61" class="f-mono" font-size="10.5" font-weight="500" fill="${theme.muted}">${esc(truncateHandle(handle))}</text>`,
          `</g>`,
        ].join('');

        return {
          w: W,
          h: H,
          title: `${label} (${handle})`,
          body,
        };
      },
    };
  });
}
