import { readFile } from 'node:fs/promises';

const FONT_FILES = [
  { family: 'Space Grotesk', weight: 700, file: 'space-grotesk-700.woff2' },
  { family: 'Inter', weight: 400, file: 'inter-400.woff2' },
  { family: 'Inter', weight: 600, file: 'inter-600.woff2' },
  { family: 'JetBrains Mono', weight: 500, file: 'jetbrains-mono-500.woff2' },
  { family: 'JetBrains Mono', weight: 700, file: 'jetbrains-mono-700.woff2' },
];

let fontsPromise = null;
let heroArtPromise = null;

/**
 * Reads local Latin-subset .woff2 fonts once and caches @font-face CSS rules.
 * @returns {Promise<string>}
 */
export function loadFonts() {
  if (!fontsPromise) {
    fontsPromise = Promise.all(
      FONT_FILES.map(async ({ family, weight, file }) => {
        const url = new URL(`../../assets/fonts/${file}`, import.meta.url);
        const buf = await readFile(url);
        const b64 = buf.toString('base64');
        return `@font-face{font-family:'${family}';font-style:normal;font-weight:${weight};src:url(data:font/woff2;base64,${b64}) format('woff2');}`;
      }),
    ).then((rules) => rules.join(''));
  }
  return fontsPromise;
}

/**
 * Reads monochrome Goku & Shenron hero art PNGs once and caches base64 data URIs.
 * @returns {Promise<{ light: string, dark: string }>}
 */
export function loadHeroArt() {
  if (!heroArtPromise) {
    heroArtPromise = Promise.all([
      readFile(new URL('../../assets/hero-art-light.png', import.meta.url)),
      readFile(new URL('../../assets/hero-art-dark.png', import.meta.url)),
    ]).then(([lightBuf, darkBuf]) =>
      Object.freeze({
        light: `data:image/png;base64,${lightBuf.toString('base64')}`,
        dark: `data:image/png;base64,${darkBuf.toString('base64')}`,
      }),
    );
  }
  return heroArtPromise;
}
