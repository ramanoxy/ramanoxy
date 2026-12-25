import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ASSETS_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
  'assets',
);
const FONTS_DIR = path.join(ASSETS_DIR, 'fonts');

const FONT_SPECS = [
  { file: 'space-grotesk-700.woff2', family: 'Space Grotesk', weight: 700 },
  { file: 'inter-400.woff2', family: 'Inter', weight: 400 },
  { file: 'inter-600.woff2', family: 'Inter', weight: 600 },
  { file: 'jetbrains-mono-500.woff2', family: 'JetBrains Mono', weight: 500 },
  { file: 'jetbrains-mono-700.woff2', family: 'JetBrains Mono', weight: 700 },
];

let fontsCssPromise = null;

/**
 * Reads local .woff2 fonts once and returns cached @font-face CSS rules.
 * @returns {Promise<string>}
 */
export function loadFonts() {
  if (!fontsCssPromise) {
    fontsCssPromise = Promise.all(
      FONT_SPECS.map(async ({ file, family, weight }) => {
        const buf = await readFile(path.join(FONTS_DIR, file));
        const b64 = buf.toString('base64');
        return `@font-face{font-family:'${family}';font-style:normal;font-weight:${weight};src:url(data:font/woff2;base64,${b64}) format('woff2');}`;
      }),
    ).then((rules) => rules.join(''));
  }
  return fontsCssPromise;
}
