import { heroTile } from './hero.mjs';
import { statsTile } from './stats.mjs';
import { activityTile } from './activity.mjs';
import { languagesTile } from './languages.mjs';
import { socialTiles } from './socials.mjs';

/**
 * Returns all ordered card TileDefs for the GitHub profile README.
 * @param {{ profile: any, stats: any, heroArt: { light: string, dark: string } }} ctx
 */
export function allTiles(ctx) {
  return [
    heroTile(ctx),
    statsTile(ctx),
    activityTile(ctx),
    languagesTile(ctx),
    ...socialTiles(ctx),
  ];
}
