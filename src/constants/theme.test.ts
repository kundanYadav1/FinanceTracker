import { Colors } from './theme';

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

type Palette = (typeof Colors)['light'];
type Key = keyof Palette;

// [foreground, background, minimum ratio] — 4.5 for text (WCAG AA), 3 for UI boundaries and large elements.
const PAIRS: [Key, Key, number][] = [
  ['ink', 'surface100', 4.5],
  ['ink', 'surface200', 4.5],
  ['ink', 'surface300', 4.5],
  ['inkMuted', 'surface100', 4.5],
  ['inkMuted', 'surface200', 4.5],
  ['brand', 'surface100', 4.5],
  ['brand', 'surface200', 4.5],
  ['onBrand', 'brand', 4.5],
  ['onNegative', 'negative', 4.5],
  ['negative', 'surface200', 4.5],
  ['positive', 'surface200', 4.5],
  ['accentText', 'surface200', 4.5],
  ['onAccent', 'accent', 4.5],
  ['ink', 'brandTint', 4.5],
  ['lineStrong', 'surface200', 3],
  ['focus', 'surface100', 3],
];

describe.each(['light', 'dark'] as const)('%s theme contrast', (scheme) => {
  it.each(PAIRS)('%s on %s ≥ %s:1', (fg, bg, min) => {
    const p = Colors[scheme];
    expect(contrast(p[fg], p[bg])).toBeGreaterThanOrEqual(min);
  });
});
