export const THEMES = Object.freeze({
  light: Object.freeze({
    name: 'light',
    surface: '#F7F6F2',
    tile: '#FFFFFF',
    ink: '#111111',
    secondary: '#4A4A48',
    muted: '#7A7A76',
    frame: '#111111',
    divider: '#DCDAD3',
    track: '#E5E3DC',
    badgeBg: '#111111',
    badgeFg: '#F7F6F2',
    heat: Object.freeze(['#E5E3DC', '#B8B6AE', '#6E6D68', '#111111']),
    heat5: Object.freeze(['#EAE8E1', '#C8C6BE', '#929089', '#52514C', '#111111']),
  }),
  dark: Object.freeze({
    name: 'dark',
    surface: '#000000',
    tile: '#0A0A0A',
    ink: '#FFFFFF',
    secondary: '#B8B8B8',
    muted: '#7A7A7A',
    frame: '#262626',
    divider: '#1F1F1F',
    track: '#181818',
    badgeBg: '#FFFFFF',
    badgeFg: '#000000',
    heat: Object.freeze(['#161616', '#4A4A4A', '#9A9A9A', '#FFFFFF']),
    heat5: Object.freeze(['#141414', '#363636', '#686868', '#ADADAD', '#FFFFFF']),
  }),
});

export const FONT_STACKS = Object.freeze({
  display: "'Space Grotesk', system-ui, sans-serif",
  body: "'Inter', system-ui, sans-serif",
  mono: "'JetBrains Mono', ui-monospace, monospace",
  jp: "'Hiragino Kaku Gothic ProN', 'Noto Sans JP', 'Yu Gothic', sans-serif",
});

/**
 * Monochrome manga screentone & geometric SVG <pattern> definitions for a theme.
 * @param {typeof THEMES.light | typeof THEMES.dark} t
 * @returns {string}
 */
export function monoPatterns(t) {
  const ink = t.ink;
  const divider = t.divider;
  const isDark = t.name === 'dark';
  const dotOpacity = isDark ? '0.14' : '0.12';
  const hatchOpacity = isDark ? '0.22' : '0.18';
  const denseOpacity = isDark ? '0.24' : '0.20';

  return [
    `<pattern id="halftone" width="6" height="6" patternUnits="userSpaceOnUse">`,
    `<circle cx="1.5" cy="1.5" r="0.9" fill="${ink}" fill-opacity="${dotOpacity}"/>`,
    `<circle cx="4.5" cy="4.5" r="0.9" fill="${ink}" fill-opacity="${dotOpacity}"/>`,
    `</pattern>`,
    `<pattern id="hatch-45" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">`,
    `<line x1="0" y1="0" x2="0" y2="6" stroke="${ink}" stroke-width="1.2" stroke-opacity="${hatchOpacity}"/>`,
    `</pattern>`,
    `<pattern id="hatch-neg45" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">`,
    `<line x1="0" y1="0" x2="0" y2="6" stroke="${ink}" stroke-width="1.2" stroke-opacity="${hatchOpacity}"/>`,
    `</pattern>`,
    `<pattern id="dots-dense" width="4" height="4" patternUnits="userSpaceOnUse">`,
    `<circle cx="2" cy="2" r="0.85" fill="${ink}" fill-opacity="${denseOpacity}"/>`,
    `</pattern>`,
    `<pattern id="grid-fine" width="12" height="12" patternUnits="userSpaceOnUse">`,
    `<path d="M 12 0 L 0 0 0 12" fill="none" stroke="${divider}" stroke-width="0.75"/>`,
    `</pattern>`,
  ].join('');
}
