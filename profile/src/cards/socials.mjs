import { esc } from '../render/svg.mjs';

const W = 176;
const H = 82;
const MAX_HANDLE_LEN = 22;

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
 * Builds one TileDef per configured social link (176x82 each).
 * @param {{ profile: any }} ctx
 */
export function socialTiles({ profile }) {
  const socials = Array.isArray(profile?.socials) ? profile.socials : [];
  if (socials.length === 0) return [];

  const widthAttr = `${Math.floor(100 / socials.length)}%`;

  return socials.map((social) => {
    const key = String(social?.key ?? 'link');
    const label = String(social?.label ?? key);
    const handle = String(social?.handle ?? '');
    const url = String(social?.url ?? '#');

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
          `<rect x="136" y="1.5" width="38.5" height="28" rx="6" fill="url(#halftone)"/>`,
          // Icon (scaled to 18x18 at 16,14)
          `<g transform="translate(15 13) scale(0.75)">${iconMarkup}</g>`,
          // Editorial corner arrow
          `<text x="160" y="25" text-anchor="end" class="f-mono" font-size="12" font-weight="700" fill="${theme.muted}">↗</text>`,
          // Label & handle
          `<text x="16" y="52" class="f-display" font-size="14" font-weight="700" fill="${theme.ink}">${esc(label)}</text>`,
          `<text x="16" y="69" class="f-mono" font-size="10" font-weight="500" fill="${theme.muted}">${esc(truncateHandle(handle))}</text>`,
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
