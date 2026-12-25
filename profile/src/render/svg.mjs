import { FONT_STACKS, monoPatterns } from './theme.mjs';
import { loadFonts } from './fonts.mjs';

export const SIZE_BUDGET = 153600;
export const CARD_PAD = 6;

const XML_ESCAPES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/**
 * Escapes XML special characters for safe interpolation inside SVG markup.
 * @param {unknown} str
 * @returns {string}
 */
export function esc(str) {
  if (str === null || str === undefined) return '';
  return String(str).replace(/[&<>"']/g, (ch) => XML_ESCAPES[ch]);
}

/**
 * Renders a monochrome editorial SVG card with embedded fonts, screentone patterns,
 * uniform bento outer gutter, animate.ui-inspired CSS keyframes, and size-budget guard.
 *
 * Note: Default text fill is set via presentation attribute on the root <g> rather than
 * CSS `text{fill:...}` so per-element `fill="..."` attributes (e.g. inverted badges,
 * muted labels, secondary copy) always take effect cleanly.
 *
 * @param {{
 *   w: number,
 *   h: number,
 *   title: string,
 *   theme: import('./theme.mjs').THEMES['light'] | import('./theme.mjs').THEMES['dark'],
 *   defs?: string,
 *   css?: string,
 *   body: string,
 * }} opts
 * @returns {Promise<string>}
 */
export async function svgCard({ w, h, title, theme, defs = '', css = '', body }) {
  const fontsCss = await loadFonts();

  const baseCss = [
    `text{font-family:${FONT_STACKS.body};text-rendering:geometricPrecision;}`,
    `.f-display{font-family:${FONT_STACKS.display};font-weight:700;}`,
    `.f-body{font-family:${FONT_STACKS.body};}`,
    `.f-mono{font-family:${FONT_STACKS.mono};}`,
    `.f-jp{font-family:${FONT_STACKS.jp};}`,
    // animate.ui-inspired smooth entrance & ambient motion choreography
    `.anim-fade{opacity:0;animation:fadeUp .55s cubic-bezier(.22,1,.36,1) forwards;}`,
    `.anim-d1{animation-delay:.06s;}.anim-d2{animation-delay:.14s;}.anim-d3{animation-delay:.22s;}.anim-d4{animation-delay:.30s;}.anim-d5{animation-delay:.38s;}`,
    `.anim-bar{transform-box:fill-box;transform-origin:center bottom;transform:scaleY(0);animation:barGrow .65s cubic-bezier(.22,1,.36,1) forwards;}`,
    `.anim-wipe{transform-box:fill-box;transform-origin:left center;transform:scaleX(0);animation:barWipe .75s cubic-bezier(.22,1,.36,1) .18s forwards;}`,
    `.anim-pulse{animation:pulseDot 2.2s ease-in-out infinite;}`,
    `.anim-float{animation:floatY 5s ease-in-out infinite;}`,
    `.anim-spin{transform-box:fill-box;transform-origin:center;animation:spinSlow 28s linear infinite;}`,
    `.anim-spin-rev{transform-box:fill-box;transform-origin:center;animation:spinSlow 42s linear infinite reverse;}`,
    `.anim-blink{animation:blinkCur 1.1s steps(1,end) infinite;}`,
    `@keyframes fadeUp{from{opacity:0;transform:translateY(6px);}to{opacity:1;transform:translateY(0);}}`,
    `@keyframes barGrow{from{transform:scaleY(0);}to{transform:scaleY(1);}}`,
    `@keyframes barWipe{from{transform:scaleX(0);}to{transform:scaleX(1);}}`,
    `@keyframes pulseDot{0%,100%{opacity:1;}50%{opacity:.22;}}`,
    `@keyframes floatY{0%,100%{transform:translateY(0);}50%{transform:translateY(-4px);}}`,
    `@keyframes spinSlow{from{transform:rotate(0deg);}to{transform:rotate(360deg);}}`,
    `@keyframes blinkCur{0%,49%{opacity:1;}50%,100%{opacity:0;}}`,
  ].join('');

  const styleContent = `${fontsCss}${baseCss}${css}`;
  const defsContent = `${monoPatterns(theme)}${defs}`;
  const innerX = CARD_PAD + 0.75;
  const innerY = CARD_PAD + 0.75;
  const innerW = w - (CARD_PAD * 2 + 1.5);
  const innerH = h - (CARD_PAD * 2 + 1.5);

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img">`,
    `<title>${esc(title)}</title>`,
    `<defs>${defsContent}</defs>`,
    `<style>${styleContent}</style>`,
    `<rect x="${innerX}" y="${innerY}" width="${innerW}" height="${innerH}" rx="10" fill="${theme.surface}" stroke="${theme.frame}" stroke-width="1.5"/>`,
    `<g fill="${theme.ink}">${body}</g>`,
    `</svg>`,
  ].join('\n');

  const byteLength = Buffer.byteLength(svg, 'utf8');
  if (byteLength > SIZE_BUDGET) {
    throw new Error(
      `SVG "${title}" (${byteLength} bytes) exceeds size budget of ${SIZE_BUDGET} bytes`,
    );
  }

  return svg;
}
