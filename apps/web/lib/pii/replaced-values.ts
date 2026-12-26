import type { EditorStyles, FigureAnnotation } from '@/lib/figures/types';
import { cellToText } from './cell-text';

/** Each removed text of a table and what stands in its place. null: no new text belongs to this one alone. */
export type ReplacedValues = Map<string, string | null>;

/** An annotation holds the text that the page shows, and that differs from the table for a date. */
const textsOf = (cell: unknown) => (cell instanceof Date ? [cellToText(cell), cellToText(cell).slice(0, 10), String(cell)] : [cellToText(cell)]);

/** Compares a table before and after personal data was removed. Both have the same rows and columns. */
export function findReplacedValues(before: unknown[][], after: unknown[][]): ReplacedValues {
  // A text that is still somewhere in the table, such as a group name, is not a secret.
  const remaining = new Set(after.flat().map(cellToText));
  const replaced: ReplacedValues = new Map();
  const oldTexts = new Map<string, Set<string>>();
  before.forEach((row, r) => row.forEach((cell, c) => {
    const [oldText, newText] = [cellToText(cell), cellToText(after[r][c])];
    if (oldText === newText || remaining.has(oldText)) return;
    oldTexts.set(newText, (oldTexts.get(newText) ?? new Set()).add(oldText));
    for (const text of textsOf(cell)) replaced.set(text, replaced.has(text) && replaced.get(text) !== newText ? null : newText);
  }));
  // Two birth dates can become the same year. An annotation on that year could then point to the wrong person.
  for (const [text, newText] of replaced) {
    if (!newText || oldTexts.get(newText)!.size > 1) replaced.set(text, null);
  }
  return replaced;
}

/** Shorter texts, such as "no", are also parts of ordinary sentences. They count only when nothing else is there. */
const SHORTEST_PART = 3;

function containsWord(text: string, part: string): RegExp | null {
  // "Max" is a name and "max" is not. A full name or an e-mail address means the same person in all letters.
  const isClear = /[\s@]/.test(part);
  const isIn = isClear ? text.toLowerCase().includes(part.toLowerCase()) : text.includes(part);
  if (!isIn || (part.length < SHORTEST_PART && text !== part)) return null;
  const word = new RegExp(`(?<![\\p{L}\\p{N}])${part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, isClear ? 'giu' : 'gu');
  return text.search(word) >= 0 ? word : null;
}

/** The text without removed values, or null when a value has no replacement. */
function replaceInText(text: string, replaced: ReplacedValues): string | null {
  // "Jane Doe" comes before "Jane". Otherwise, the family name would stay.
  const found = [...replaced].filter(([oldText]) => oldText && containsWord(text, oldText)).sort(([a], [b]) => b.length - a.length);
  let result = text;
  for (const [oldText, newText] of found) {
    const word = containsWord(result, oldText);
    if (word && newText === null) return null;
    if (word) result = result.replace(word, () => newText!);
  }
  return result;
}

const TEXT_FIELDS = ['group1', 'group2', 'label', 'featureId', 'customLabel', 'text', 'xVal'];

/** Places of names, without the names that were removed from the table. */
export const removeNames = <Place>(places: Record<string, Place>, replaced: ReplacedValues): Record<string, Place> =>
  Object.fromEntries(Object.entries(places).filter(([name]) => !replaced.has(name)));

/** Writes the new values into the annotations of a figure. An annotation without a clear new value is removed. */
export function replaceInAnnotations(annotations: FigureAnnotation[], replaced: ReplacedValues): FigureAnnotation[] {
  return annotations.flatMap((annotation) => {
    const texts = Object.entries(annotation).filter(([field, value]) => TEXT_FIELDS.includes(field) && typeof value === 'string');
    const changed = texts.map(([field, value]) => [field, replaceInText(value, replaced)]);
    return changed.some(([, value]) => value === null) ? [] : [{ ...annotation, ...Object.fromEntries(changed) }];
  });
}

/** Group names in the settings of a figure. A name without a clear new value is removed. */
export function replaceInStyles(styles: EditorStyles, replaced: ReplacedValues): EditorStyles {
  const { nameOrder, ownColors } = styles;
  if (!nameOrder && !ownColors) return styles;
  const rename = (name: string) => replaceInText(name, replaced);
  const orders = Object.entries(nameOrder ?? {}).map(([slot, names]) => [slot, names.map(rename).filter((name) => name !== null)]);
  const colors = Object.entries(ownColors ?? {}).flatMap(([name, color]) => {
    const newName = rename(name);
    return newName === null ? [] : [[newName, color]];
  });
  return { ...styles, nameOrder: nameOrder && Object.fromEntries(orders), ownColors: ownColors && Object.fromEntries(colors) };
}

/** The parts of a figure that can repeat a text of the table. */
interface FigureTexts {
  title: string;
  annotations: FigureAnnotation[];
  columnMappings: Record<string, string>;
  styles: EditorStyles;
}

const TITLES = ['title', 'subtitle', 'xAxisTitle', 'yAxisTitle'] as const;

/** Removes the values from everything in a figure that can repeat them. A title without a clear new text becomes empty. */
export function removeFromFigure<Figure extends FigureTexts>(figure: Figure, replaced: ReplacedValues): Figure {
  const { title, annotations, columnMappings, styles } = figure;
  const clean = (text: string) => replaceInText(text, replaced) ?? '';
  const titles = TITLES.filter((name) => styles[name]).map((name) => [name, clean(styles[name]!)]);
  // The new name of a column is known, so the figure still finds it.
  // The removed names have no spaces around them, but a column of the file can.
  const newColumn = (column: string) => (replaced.has(column.trim()) ? replaced.get(column.trim()) ?? '' : column);
  const mappings = Object.entries(columnMappings).map(([slot, column]) => [slot, newColumn(column)]);
  // An answered suggestion holds the name of its column, such as "order-x:Jane Doe".
  const answered = styles.dismissedSuggestions?.flatMap((id) => {
    const [kind, column] = [id.slice(0, id.indexOf(':') + 1), id.slice(id.indexOf(':') + 1)];
    return newColumn(column) ? [kind + newColumn(column)] : [];
  });
  return {
    ...figure,
    title: clean(title),
    annotations: replaceInAnnotations(annotations, replaced),
    columnMappings: Object.fromEntries(mappings),
    styles: {
      ...replaceInStyles(styles, replaced),
      ...Object.fromEntries(titles),
      ...(styles.testSubject && { testSubject: newColumn(styles.testSubject) || undefined }),
      ...(answered && { dismissedSuggestions: answered }),
      nameOffsets: removeNames(styles.nameOffsets ?? {}, replaced),
    },
  };
}
