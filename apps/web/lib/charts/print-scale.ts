/**
 * Charts are laid out in units, and one unit is one pixel (0.75 pt) without a journal. Texts have 10 to 12 units.
 * Journals ask for different text sizes, so each one prints a unit in its own size. Texts, gaps and lines then
 * change together, and what does not touch in one journal does not touch in another one.
 */
interface PrintScale {
  /** The size of one unit in print, in points (pt). */
  unit: number;
  /** The smallest text that the journal accepts, in points. */
  smallestText: number;
}

const DEFAULT_SCALE: PrintScale = { unit: 0.75, smallestText: 5.25 };

/** The smallest sizes come from PRD.md 9.2. Nature journals also ask for 7 pt at most, and Cell Press journals for about 6 to 8 pt. */
const JOURNAL_SCALES: [preset: string, scale: PrintScale][] = [
  ['nature', { unit: 0.583, smallestText: 5 }],
  ['cell', { unit: 0.65, smallestText: 6 }],
  ['gim', { unit: 0.7, smallestText: 7 }],
  ['ajhg', { unit: 0.8, smallestText: 8 }],
  ['ajmg', { unit: 0.8, smallestText: 8 }],
  ['bmc', { unit: 0.8, smallestText: 8 }],
  ['plos', { unit: 0.8, smallestText: 8 }],
];

/** The names of the presets start with the name of the journal, for example "ajhg_2col". */
const findScale = (journalPreset = '') => JOURNAL_SCALES.find(([name]) => journalPreset.startsWith(name))?.[1] ?? DEFAULT_SCALE;

export const pointsPerUnit = (journalPreset?: string) => findScale(journalPreset).unit;

/** The smallest text of the journal, in units. */
export const smallestText = (journalPreset?: string) => findScale(journalPreset).smallestText / findScale(journalPreset).unit;

/** Browsers and SVG files count 0.75 pt for each pixel. */
export const unitsPerPixel = (journalPreset?: string) => DEFAULT_SCALE.unit / findScale(journalPreset).unit;

/** The size of a figure in units, for the layout of a chart. */
export function toUnits({ width, height }: { width: number; height: number }, journalPreset?: string) {
  const factor = unitsPerPixel(journalPreset);
  return { width: width * factor, height: height * factor };
}
