import { FONT_STACKS } from '../render/theme.mjs';
import { esc } from '../render/svg.mjs';

const W = 880;
const H = 320;
const SPLIT_X = 528;

/**
 * Builds the Hero card TileDef (880x320).
 * @param {{ profile: any, stats: any, heroArt: { light: string, dark: string } }} ctx
 */
export function heroTile({ profile, heroArt }) {
  const username = String(profile?.username ?? '');
  const name = String(profile?.name ?? username);
  const role = String(profile?.role ?? '');
  const tagline = String(profile?.tagline ?? '');
  const status = String(profile?.status ?? '');
  const location = String(profile?.location ?? '');
  const pills = Array.isArray(profile?.pills) ? profile.pills : [];
  const href = String(profile?.heroUrl ?? `https://github.com/${username}`);

  return {
    key: 'hero',
    group: 'hero',
    w: W,
    h: H,
    href,
    alt: `${name} (@${username}) — ${role}`,
    widthAttr: '100%',
    draw(theme) {
      const artUri = heroArt?.[theme.name] ?? '';
      const statusText = status.toUpperCase();
      const statusPillW = Math.min(468, Math.max(120, Math.round(statusText.length * 6.8 + 40)));

      let pillX = 32;
      const pillsMarkup = pills
        .map((rawPill, idx) => {
          const label = String(rawPill);
          const pw = Math.max(76, Math.round(label.length * 7.1 + 26));
          if (pillX + pw > SPLIT_X - 24) return '';
          const isPrimary = idx === 0;
          const fill = isPrimary ? theme.badgeBg : theme.tile;
          const stroke = isPrimary ? theme.badgeBg : theme.frame;
          const textFill = isPrimary ? theme.badgeFg : theme.ink;
          const el = [
            `<rect x="${pillX}" y="232" width="${pw}" height="26" rx="4" fill="${fill}" stroke="${stroke}" stroke-width="1"/>`,
            `<text x="${pillX + pw / 2}" y="248.5" text-anchor="middle" class="f-mono" font-size="10.5" font-weight="500" fill="${textFill}">${esc(label)}</text>`,
          ].join('');
          pillX += pw + 10;
          return el;
        })
        .join('');

      const defs = [
        `<clipPath id="hero-art-clip">`,
        `<path d="M ${SPLIT_X} 1.5 L ${W - 8.5} 1.5 A 7 7 0 0 1 ${W - 1.5} 8.5 L ${W - 1.5} ${H - 8.5} A 7 7 0 0 1 ${W - 8.5} ${H - 1.5} L ${SPLIT_X} ${H - 1.5} Z"/>`,
        `</clipPath>`,
      ].join('');

      const css = [
        `.pulse-dot{animation:pulse 2.2s ease-in-out infinite;}`,
        `@keyframes pulse{0%,100%{opacity:1;}50%{opacity:0.22;}}`,
      ].join('');

      const body = [
        // Right manga artwork panel with halftone screentone backing
        `<rect x="${SPLIT_X}" y="1.5" width="${W - SPLIT_X - 1.5}" height="${H - 3}" fill="url(#halftone)" clip-path="url(#hero-art-clip)"/>`,
        artUri
          ? `<image href="${artUri}" x="${SPLIT_X}" y="1.5" width="${W - SPLIT_X - 1.5}" height="${H - 3}" preserveAspectRatio="xMidYMid slice" clip-path="url(#hero-art-clip)"/>`
          : '',
        // Manga panel vertical divider + double editorial hairline
        `<line x1="${SPLIT_X}" y1="1.5" x2="${SPLIT_X}" y2="${H - 1.5}" stroke="${theme.frame}" stroke-width="1.5"/>`,
        `<line x1="${SPLIT_X - 5}" y1="1.5" x2="${SPLIT_X - 5}" y2="${H - 1.5}" stroke="${theme.divider}" stroke-width="0.75"/>`,
        // Subtle manga registration crop marks on left edge
        `<path d="M 12 20 L 12 12 L 20 12" fill="none" stroke="${theme.muted}" stroke-width="1"/>`,
        `<path d="M 12 ${H - 20} L 12 ${H - 12} L 20 ${H - 12}" fill="none" stroke="${theme.muted}" stroke-width="1"/>`,
        // Top editorial header
        `<text x="32" y="33" class="f-mono" font-size="10" font-weight="700" letter-spacing="1.4" fill="${theme.muted}">01 // PROFILE</text>`,
        `<text x="132" y="33" font-family="${FONT_STACKS.jp}" font-size="10" fill="${theme.muted}">プロフィール</text>`,
        `<text x="504" y="33" text-anchor="end" class="f-mono" font-size="9.5" font-weight="500" letter-spacing="1" fill="${theme.muted}">GITHUB.COM/${esc(username.toUpperCase())}</text>`,
        `<line x1="32" y1="45" x2="504" y2="45" stroke="${theme.divider}" stroke-width="1"/>`,
        // Status pill
        statusText
          ? [
              `<rect x="32" y="61" width="${statusPillW}" height="24" rx="12" fill="${theme.tile}" stroke="${theme.divider}" stroke-width="1"/>`,
              `<circle cx="46" cy="73" r="3.5" fill="${theme.ink}" class="pulse-dot"/>`,
              `<text x="57" y="76.5" class="f-mono" font-size="9.5" font-weight="700" letter-spacing="1.1" fill="${theme.ink}">${esc(statusText)}</text>`,
            ].join('')
          : '',
        // Display name
        `<text x="32" y="150" class="f-display" font-size="60" font-weight="700" letter-spacing="-2" fill="${theme.ink}">${esc(name)}</text>`,
        // Handle & role
        `<text x="32" y="182" class="f-mono" font-size="12.5" font-weight="700" fill="${theme.ink}">@${esc(username)}<tspan fill="${theme.muted}" font-weight="500">  /  </tspan><tspan class="f-body" font-size="14" font-weight="600" fill="${theme.secondary}">${esc(role)}</tspan></text>`,
        // Tagline
        `<text x="32" y="210" class="f-body" font-size="13" font-weight="400" fill="${theme.secondary}">${esc(tagline)}</text>`,
        // Focus pills
        pillsMarkup,
        // Bottom metadata bar
        `<line x1="32" y1="278" x2="504" y2="278" stroke="${theme.divider}" stroke-width="1"/>`,
        location
          ? [
              `<circle cx="37" cy="295" r="2.2" fill="none" stroke="${theme.muted}" stroke-width="1.2"/>`,
              `<text x="46" y="298.5" class="f-mono" font-size="9.5" font-weight="500" letter-spacing="1.2" fill="${theme.muted}">${esc(location.toUpperCase())}</text>`,
            ].join('')
          : '',
        `<text x="504" y="298.5" text-anchor="end" class="f-mono" font-size="9.5" font-weight="500" letter-spacing="1.2" fill="${theme.muted}">MONOCHROME // VOL. 01</text>`,
      ].join('');

      return {
        w: W,
        h: H,
        title: `${name} — ${role}`,
        defs,
        css,
        body,
      };
    },
  };
}
