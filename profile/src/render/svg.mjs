import { FONT_STACKS, monoPatterns } from './theme.mjs';
import { loadFonts } from './fonts.mjs';

export const SIZE_BUDGET = 153600;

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
 * Renders a monochrome editorial manga SVG card with embedded fonts,
 * screentone patterns, rounded card surface/border frame, and size-budget guard.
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
    `text{fill:${theme.ink};font-family:${FONT_STACKS.body};text-rendering:geometricPrecision;}`,
    `.f-display{font-family:${FONT_STACKS.display};font-weight:700;}`,
    `.f-body{font-family:${FONT_STACKS.body};}`,
    `.f-mono{font-family:${FONT_STACKS.mono};}`,
    `.f-jp{font-family:${FONT_STACKS.jp};}`,
  ].join('');

  const styleContent = `${fontsCss}${baseCss}${css}`;
  const defsContent = `${monoPatterns(theme)}${defs}`;

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img">`,
    `<title>${esc(title)}</title>`,
    `<defs>${defsContent}</defs>`,
    `<style>${styleContent}</style>`,
    `<rect x="0.75" y="0.75" width="${w - 1.5}" height="${h - 1.5}" rx="8" fill="${theme.surface}" stroke="${theme.frame}" stroke-width="1.5"/>`,
    body,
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
