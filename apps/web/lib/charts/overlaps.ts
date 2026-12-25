import { describeUnusableRows } from './left-out';
import { readLabel, type Row } from './values';

/** The entries that are in exactly these lists, and in no other one. */
export interface Overlap {
  /** The names of the lists, the largest list first. */
  sets: string[];
  count: number;
}

export interface Overlaps {
  /** All lists with the number of their entries, the largest one first. */
  sets: { name: string; size: number }[];
  /** Each combination of lists that has entries, the largest one first. */
  overlaps: Overlap[];
  /** The number of different entries that are in at least one list. */
  itemCount: number;
  /** Rows and entries that are not counted. */
  notes: string[];
}

export interface OverlapColumns {
  /** The things in the lists, such as genes. */
  item: string;
  set: string;
  /** Says yes or no for each entry and list. Without this column, every row is a yes. */
  member?: string;
}

/** More lists than this do not fit below each other, and hardly any entry is then in the same lists as another one. */
export const MOST_SETS = 12;

/** The number of combinations that the chart shows at most, if the user did not choose another one. */
export const USUAL_OVERLAPS = 20;

const YES = /^(1(\.0+)?|yes|y|true|t|x|\+|present|member)$/i;
const NO = /^(0(\.0+)?|no|n|false|f|absent)$/i;

/** Reads the cells of a column as yes or no, and as null when a cell is empty or says something else. "-" is a no only in a column that also has "+". */
export function createMemberReader(data: Row[], column: string): (row: Row) => boolean | null {
  const hasPlus = data.some((row) => readLabel(row[column]) === '+');
  return ({ [column]: cell }) => {
    const text = typeof cell === 'boolean' ? String(cell) : readLabel(cell) ?? String(cell ?? '').trim();
    return YES.test(text) ? true : NO.test(text) || (hasPlus && text === '-') ? false : null;
  };
}

/** For each entry the lists that the table names, with yes, no or null for "not clear". */
function collectEntries(data: Row[], { item, set, member }: OverlapColumns) {
  const entries = new Map<string, Map<string, boolean | null>>();
  /** The number of rows for each entry that say the same as an earlier one. */
  const repeats = new Map<string, number>();
  const isInList = member ? createMemberReader(data, member) : () => true;
  let unnamed = 0;
  for (const row of data) {
    const [name, list] = [readLabel(row[item]), readLabel(row[set])];
    if (name === null || list === null) {
      unnamed += 1;
      continue;
    }
    const isMember = isInList(row);
    const lists = entries.get(name) ?? new Map<string, boolean | null>();
    entries.set(name, lists);
    const known = lists.get(list);
    if (known === isMember) repeats.set(name, (repeats.get(name) ?? 0) + 1);
    // Two rows that say yes and no are not clear either.
    lists.set(list, known === undefined || known === isMember ? isMember : null);
  }
  return { entries, unnamed, repeats };
}

const countNames = (names: Iterable<string>) => {
  const counts = new Map<string, number>();
  for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1);
  return counts;
};

const entriesOf = (count: number, item: string) => `${count} ${count === 1 ? 'entry' : 'entries'} of "${item}"`;

/** Counts the overlaps of lists in a table with one row for each entry of a list. */
export function readOverlaps(data: Row[], columns: OverlapColumns): Overlaps {
  const { entries, unnamed, repeats } = collectEntries(data, columns);
  const all = [...entries.values()];
  // One unclear cell can change the combination of an entry, so the entry is left out and not guessed.
  const isClear = (lists: Map<string, boolean | null>) => ![...lists.values()].includes(null);
  const clear = all.filter(isClear);
  const repeated = [...repeats].reduce((sum, [name, count]) => sum + (isClear(entries.get(name)!) ? count : 0), 0);
  const memberships = clear.map((lists) => [...lists].filter(([, isMember]) => isMember).map(([name]) => name)).filter((names) => names.length > 0);

  const sizes = countNames(memberships.flat());
  const names = [...new Set(all.flatMap((lists) => [...lists.keys()]))];
  const sets = names.map((name) => ({ name, size: sizes.get(name) ?? 0 })).sort((a, b) => b.size - a.size);
  const places = new Map(sets.map(({ name }, i) => [name, i]));

  const combinations = countNames(memberships.map((lists) => lists.map((name) => places.get(name)!).sort((a, b) => a - b).join()));
  const overlaps = [...combinations]
    .map(([key, count]) => ({ sets: key.split(',').map((place) => sets[Number(place)].name), count }))
    .sort((a, b) => b.count - a.count || a.sets.length - b.sets.length);

  const [unclear, inNone] = [all.length - clear.length, clear.length - memberships.length];
  return {
    sets, overlaps, itemCount: memberships.length,
    notes: [
      describeUnusableRows(unnamed, [columns.item, columns.set]),
      repeated > 0 ? `${repeated} repeated ${repeated === 1 ? 'row is' : 'rows are'} counted once` : '',
      unclear > 0 ? `${entriesOf(unclear, columns.item)} ${unclear === 1 ? 'is' : 'are'} left out, because "${columns.member}" does not clearly say yes or no` : '',
      inNone > 0 ? `${entriesOf(inNone, columns.item)} ${inNone === 1 ? 'is' : 'are'} in none of the lists` : '',
    ].filter(Boolean),
  };
}

/** The largest combinations, and a note about the others. */
export function chooseOverlaps(overlaps: Overlap[], most: number, item: string): { shown: Overlap[]; note: string } {
  const others = overlaps.slice(most);
  if (others.length === 0) return { shown: overlaps, note: '' };
  const [largest, smallest] = [others[0].count, others[others.length - 1].count];
  const range = largest === smallest ? entriesOf(largest, item) : `${smallest} to ${entriesOf(largest, item)}`;
  return {
    shown: overlaps.slice(0, most),
    note: `${others.length} of ${overlaps.length} combinations ${others.length === 1 ? 'is' : 'are'} left out. ${others.length === 1 ? 'It has' : 'They have'} ${range}${others.length === 1 ? '' : ' each'}`,
  };
}
