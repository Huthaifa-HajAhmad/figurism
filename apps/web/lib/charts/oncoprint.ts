import { describeUnusableRows } from './left-out';
import { readLabel, type Row } from './values';

/** What the table says about one gene in one sample. */
export interface OncoCell {
  /** Each kind of change, with the first row that names it. */
  changes: Map<string, Row>;
  /** Only for a cell without a change: the table says that nothing was found, or that the result is not known. */
  state?: 'unchanged' | 'unknown';
  /** The row of the state. */
  row?: Row;
}

export interface OncoGene {
  name: string;
  /** The entries of the table. A sample without an entry is not in here, because nothing is known about it. */
  cells: Map<string, OncoCell>;
  /** The number of samples with a change. */
  changed: number;
  /** The samples that "changed" is compared with. */
  total: number;
}

export interface Oncoprint {
  /** The genes with the most changed samples, the first one on top. */
  genes: OncoGene[];
  /** All samples of the table. Those with changes in the first genes come first. */
  samples: string[];
  /** The kinds of change, in the order of the table. */
  kinds: string[];
  hasUnchanged: boolean;
  hasUnknown: boolean;
  /** True when a shown gene has no entry for a sample. */
  hasGaps: boolean;
  /** Rows and genes that the figure does not show. */
  notes: string[];
}

/** The number of genes that the chart shows at most, if the user did not choose another one. */
export const USUAL_GENES = 20;

/** More kinds than this cannot have a color of their own. The column then holds something else, such as the exact change "p.R175H". */
export const MOST_KINDS = 20;

const UNCHANGED = /^(0|no|none|wt|wild[ _-]?type|negative|normal|neutral|diploid|absent|un(changed|altered|mutated)|(no|not)[ _-](change|mutation|alteration|variant|changed|mutated|altered|detected|found)s?)$/i;
const UNKNOWN = /^(na|n\/a|nan|null|-|\.|\?|nd|unknown|missing|failed|not[ _-](tested|done|known|available|sequenced|assessed|covered))$/i;

type Entry = { kinds: string[] } | { state: 'unchanged' | 'unknown' };

function readEntry(cell: unknown): Entry {
  const text = readLabel(cell);
  if (text === null || UNKNOWN.test(text)) return { state: 'unknown' };
  if (UNCHANGED.test(text)) return { state: 'unchanged' };
  return { kinds: text.split(/\s*[;|]\s*/).filter(Boolean) };
}

interface OncoColumns {
  sample: string;
  gene: string;
  change: string;
}

/** Collects the entries of every gene, and counts the rows that get no mark of their own. */
function collectCells(data: Row[], columns: OncoColumns) {
  const genes = new Map<string, Map<string, OncoCell>>();
  const samples = new Set<string>();
  const kinds = new Set<string>();
  let [unnamed, repeated] = [0, 0];
  for (const row of data) {
    const [sample, gene, entry] = [readLabel(row[columns.sample]), readLabel(row[columns.gene]), readEntry(row[columns.change])];
    if (sample !== null) samples.add(sample);
    if (sample === null || gene === null) {
      // A row can also name only a sample, to say that it was part of the study.
      if (sample === null || 'kinds' in entry) unnamed += 1;
      continue;
    }
    const cells = genes.get(gene) ?? new Map<string, OncoCell>();
    genes.set(gene, cells);
    if (!addEntry(cells, sample, entry, row)) repeated += 1;
    if ('kinds' in entry) entry.kinds.forEach((kind) => kinds.add(kind));
  }
  return { genes, samples: [...samples], kinds: [...kinds], unnamed, repeated };
}

/** Gives false when the cell already says the same or more. A change counts more than "unchanged", and that more than "unknown". */
function addEntry(cells: Map<string, OncoCell>, sample: string, entry: Entry, row: Row): boolean {
  const cell: OncoCell = cells.get(sample) ?? { changes: new Map() };
  cells.set(sample, cell);
  if ('kinds' in entry) {
    const added = entry.kinds.filter((kind) => !cell.changes.has(kind));
    added.forEach((kind) => cell.changes.set(kind, row));
    return added.length > 0;
  }
  if (cell.changes.size > 0 || cell.state === 'unchanged' || cell.state === entry.state) return false;
  Object.assign(cell, { state: entry.state, row });
  return true;
}

const isChanged = (cell?: OncoCell) => Boolean(cell?.changes.size);

/** Samples with a change in the first gene come first, then those with a change in the second one, and so on. */
function sortSamples(samples: string[], genes: OncoGene[]): string[] {
  const keys = new Map(samples.map((sample) => [sample, genes.map(({ cells }) => (isChanged(cells.get(sample)) ? '1' : '0')).join('')]));
  return [...samples].sort((a, b) => (keys.get(a) === keys.get(b) ? 0 : keys.get(a)! > keys.get(b)! ? -1 : 1));
}

/**
 * Reads a table with one row for each change of a gene in a sample. A sample without an entry for a gene is never called unchanged,
 * because many tables list only what was found.
 */
export function readOncoprint(data: Row[], columns: OncoColumns, mostGenes: number): Oncoprint {
  const { genes, samples, kinds, unnamed, repeated } = collectCells(data, columns);
  const states = [...genes.values()].flatMap((cells) => [...cells.values()]);
  const listsUnchanged = states.some((cell) => !isChanged(cell) && cell.state === 'unchanged');
  const counted = [...genes].map(([name, cells]): OncoGene => {
    const entries = [...cells.values()];
    const changed = entries.filter(isChanged).length;
    const unknown = entries.filter((cell) => !isChanged(cell) && cell.state === 'unknown').length;
    // A table that lists unchanged samples lists every result, so a sample without an entry has none.
    return { name, cells, changed, total: listsUnchanged ? entries.length - unknown : samples.length - unknown };
  });
  const shown = counted.sort((a, b) => b.changed - a.changed).slice(0, mostGenes);
  const others = counted.length - shown.length;
  const shownCells = shown.flatMap(({ cells }) => [...cells.values()]).filter((cell) => !isChanged(cell));
  return {
    genes: shown,
    samples: sortSamples(samples, shown),
    kinds,
    hasUnchanged: listsUnchanged,
    hasUnknown: shownCells.some(({ state }) => state === 'unknown'),
    hasGaps: shown.some(({ cells }) => cells.size < samples.length),
    notes: [
      describeUnusableRows(unnamed, [columns.sample, columns.gene]),
      repeated > 0 ? `${repeated} repeated ${repeated === 1 ? 'row is' : 'rows are'} drawn once` : '',
      others > 0 ? `${others} ${others === 1 ? 'gene' : 'genes'} with fewer changes ${others === 1 ? 'is' : 'are'} left out` : '',
    ].filter(Boolean),
  };
}

/** The samples that have room, and a note about the others. They stand at the end, so they have the fewest changes in the first genes. */
export function chooseSamples({ samples, genes }: Pick<Oncoprint, 'samples' | 'genes'>, most: number): { samples: string[]; note: string } {
  const others = samples.slice(most);
  if (others.length === 0) return { samples, note: '' };
  const changed = others.filter((sample) => genes.some(({ cells }) => isChanged(cells.get(sample)))).length;
  return {
    samples: samples.slice(0, most),
    note: `${others.length} of ${samples.length} samples are left out, because there is no room for them. ` +
      `${changed === 0 ? 'None' : changed} of them ${changed > 1 ? 'have' : 'has'} a change in these genes, and the numbers count them`,
  };
}
