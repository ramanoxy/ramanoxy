import { mkdir, readdir, readFile, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { validateProfile } from './stats/validate.mjs';
import { collect } from './github/collect.mjs';
import { derive } from './stats/derive.mjs';
import { THEMES } from './render/theme.mjs';
import { loadFonts, loadHeroArt } from './render/fonts.mjs';
import { svgCard } from './render/svg.mjs';
import { allTiles } from './cards/index.mjs';
import { renderReadme } from './readme.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROFILE_DIR = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(PROFILE_DIR, '..');

const PROFILE_CONFIG_PATH = path.join(PROFILE_DIR, 'data', 'profile.json');
const STATS_SNAPSHOT_PATH = path.join(PROFILE_DIR, 'data', 'stats.json');
const TEMPLATE_PATH = path.join(PROFILE_DIR, 'templates', 'README.md');
const DIST_CARDS_DIR = path.join(PROFILE_DIR, 'dist', 'cards');
const ROOT_README_PATH = path.join(REPO_ROOT, 'README.md');

/**
 * Parses CLI flags (--offline, --only=<prefix>).
 * @param {string[]} argv
 */
export function parseArgs(argv) {
  let offline = false;
  let only = null;

  for (const arg of argv) {
    if (arg === '--offline') {
      offline = true;
    } else if (arg.startsWith('--only=')) {
      const prefix = arg.slice('--only='.length).trim();
      if (prefix !== '') {
        only = prefix;
      }
    }
  }

  return { offline, only };
}

async function readJsonFile(filePath) {
  const raw = await readFile(filePath, 'utf8');
  return JSON.parse(raw);
}

/**
 * Loads raw GitHub stats snapshot from live API or offline snapshot with fallback.
 * @param {import('./stats/validate.mjs').ProfileConfig} profile
 * @param {{ offline: boolean }} options
 */
async function loadSnapshot(profile, { offline }) {
  if (offline) {
    return readJsonFile(STATS_SNAPSHOT_PATH);
  }

  try {
    const snapshot = await collect(profile);
    await mkdir(path.dirname(STATS_SNAPSHOT_PATH), { recursive: true });
    await writeFile(STATS_SNAPSHOT_PATH, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');
    return snapshot;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    process.stderr.write(
      `Warning: live GitHub stats fetch failed (${message}); falling back to ${STATS_SNAPSHOT_PATH}\n`,
    );
    try {
      return await readJsonFile(STATS_SNAPSHOT_PATH);
    } catch (fallbackErr) {
      const fbMsg = fallbackErr instanceof Error ? fallbackErr.message : String(fallbackErr);
      throw new Error(
        `Live fetch failed (${message}) and no readable fallback snapshot exists at ${STATS_SNAPSHOT_PATH} (${fbMsg})`,
      );
    }
  }
}

/**
 * Main CLI orchestrator.
 * @param {string[]} [argv]
 */
export async function main(argv = process.argv.slice(2)) {
  const { offline, only } = parseArgs(argv);

  const rawProfile = await readJsonFile(PROFILE_CONFIG_PATH);
  const profile = validateProfile(rawProfile);

  const snapshot = await loadSnapshot(profile, { offline });
  const stats = derive(snapshot);

  const [, heroArt] = await Promise.all([loadFonts(), loadHeroArt()]);
  const tiles = allTiles({ profile, stats, heroArt });

  const selectedTiles = only ? tiles.filter((tile) => tile.key.startsWith(only)) : tiles;

  const outDir =
    process.env.PROFILE_OUT_DIR && process.env.PROFILE_OUT_DIR.trim() !== ''
      ? path.resolve(process.env.PROFILE_OUT_DIR)
      : DIST_CARDS_DIR;
  const readmePath =
    process.env.PROFILE_README_PATH && process.env.PROFILE_README_PATH.trim() !== ''
      ? path.resolve(process.env.PROFILE_README_PATH)
      : ROOT_README_PATH;

  await mkdir(outDir, { recursive: true });

  /** @type {Set<string>} */
  const writtenFiles = new Set();

  for (const tile of selectedTiles) {
    for (const mode of ['light', 'dark']) {
      const theme = THEMES[mode];
      const drawn = tile.draw(theme);
      const svg = await svgCard({
        w: drawn.w ?? tile.w,
        h: drawn.h ?? tile.h,
        title: drawn.title ?? tile.alt,
        theme,
        defs: drawn.defs ?? '',
        css: drawn.css ?? '',
        body: drawn.body ?? '',
      });
      const filename = `${tile.key}-${mode}.svg`;
      await writeFile(path.join(outDir, filename), `${svg}\n`, 'utf8');
      writtenFiles.add(filename);
    }
  }

  if (!only) {
    const existing = await readdir(outDir);
    for (const entry of existing) {
      if (entry.endsWith('.svg') && !writtenFiles.has(entry)) {
        await unlink(path.join(outDir, entry));
      }
    }

    const template = await readFile(TEMPLATE_PATH, 'utf8');
    const readme = renderReadme(template, tiles, profile);
    await mkdir(path.dirname(readmePath), { recursive: true });
    await writeFile(readmePath, `${readme.trimEnd()}\n`, 'utf8');
  }
}

const isEntrypoint =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isEntrypoint) {
  main().catch((err) => {
    const message = err instanceof Error ? err.stack || err.message : String(err);
    process.stderr.write(`Error: ${message}\n`);
    process.exitCode = 1;
  });
}
