import { heroTile } from './hero.mjs';
import { statsTile } from './stats.mjs';
import { activityTile } from './activity.mjs';
import { languagesTile } from './languages.mjs';
import { breakdownTile } from './breakdown.mjs';
import { socialTiles } from './socials.mjs';

/**
 * Registers all profile SVG tiles in canonical order.
 * @param {{ profile: any, stats: any }} ctx
 */
export function allTiles(ctx) {
  return [
    heroTile(ctx),
    statsTile(ctx),
    activityTile(ctx),
    languagesTile(ctx),
    breakdownTile(ctx),
    ...socialTiles(ctx),
  ];
}
