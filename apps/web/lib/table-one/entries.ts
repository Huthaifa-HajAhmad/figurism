import { findNaturalOrder } from '../charts/natural-order';
import { readLabel, readNumber, type Row } from '../charts/values';
import { MISSING_VALUE } from '../parser/column-inference';

/** Reads a cell as an entry. Words for a missing value, such as "NA", give null like an empty cell. */
export function readEntry(cell: unknown): string | null {
  const label = readLabel(cell);
  return label === null || MISSING_VALUE.test(label) ? null : label;
}

/** The different entries of a column with their counts, in the order of the table. */
export function countEntries(rows: Row[], column: string): Map<string, number> {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const entry = readEntry(row[column]);
    if (entry !== null) counts.set(entry, (counts.get(entry) ?? 0) + 1);
  }
  return counts;
}

/** Doses, stages and times from the first to the last, and the control first. Codes follow their number. Other names keep the order of the table. */
export function sortEntries(entries: string[]): string[] {
  const natural = findNaturalOrder(entries)?.order;
  if (natural) return natural;
  return entries.every((entry) => readNumber(entry) !== null) ? [...entries].sort((a, b) => Number(a) - Number(b)) : entries;
}

const YES_AND_NO = new Map([['yes', 'no'], ['y', 'n'], ['true', 'false'], ['1', '0'], ['positive', 'negative'], ['present', 'absent']]);

/** The entry that means "yes" when a column has only a yes and a no. */
export function findYes(entries: string[]): string | null {
  if (entries.length !== 2) return null;
  const words = entries.map((entry) => entry.toLowerCase());
  const place = words.findIndex((word, i) => YES_AND_NO.get(word) === words[1 - i]);
  return place < 0 ? null : entries[place];
}
