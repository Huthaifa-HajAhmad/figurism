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
  /** True when the table also says which samples have no change. The numbers then count only samples with a result. */
  listsUnchanged: boolean;
  /** Rows and genes that the figure does not show. */
  notes: string[];
}

/** The number of genes that the chart shows at most, if the user did not choose another one. */
export const USUAL_GENES = 20;

/** More kinds than this cannot have a color of their own. The column then holds something else, such as the exact change "p.R175H". */
export const MOST_KINDS = 20;

const UNCHANGED = /^(0|no|none|false|wt|wild[ _-]?type|negative|normal|neutral|diploid|absent|un(changed|altered|mutated)|(no|not)[ _-](change|mutation|alteration|variant|changed|mutated|altered|detected|found)s?)$/i;
const UNKNOWN = /^(#?n\/?a!?|nan|null|[-–—.?]|n\/?d|unknown|missing|failed|no[ _-](data|call|result|coverage)|not[ _-](tested|done|known|available|sequenced|assessed|covered|profiled|analy[sz]ed))$/i;

type Entry = { kinds: string[] } | { state: 'unchanged' | 'unknown' };

/** A cell can name several things, such as "Missense; WT". Only the changes count then. Half a result, such as "WT; NA", is not known. */
function readEntry(cell: unknown): Entry {
  const parts = (readLabel(cell) ?? '').split(/[;|]/).map((part) => part.trim()).filter(Boolean);
  const kinds = parts.filter((part) => !UNKNOWN.test(part) && !UNCHANGED.test(part));
  if (kinds.length > 0) return { kinds };
  return { state: parts.length > 0 && parts.every((part) => UNCHANGED.test(part)) ? 'unchanged' : 'unknown' };
}

export interface OncoColumns {
  sample: string;
  gene: string;
  change: string;
}

type NamedEntry = { row: Row; entry: Entry };

/** Sorts the rows by gene and sample. */
function collectCells(data: Row[], columns: OncoColumns) {
  const genes = new Map<string, Map<string, NamedEntry[]>>();
  const samples = new Set<string>();
  const kinds = new Set<string>();
  let [unnamed, onlySample] = [0, 0];
  for (const row of data) {
    const [sample, gene, entry] = [readLabel(row[columns.sample]), readLabel(row[columns.gene]), readEntry(row[columns.change])];
    if (sample !== null) samples.add(sample);
    if (sample === null || gene === null) {
      // A row can also name only a sample, to say that it was part of the study.
      if (sample === null || 'kinds' in entry) unnamed += 1;
      else onlySample += 1;
      continue;
    }
    const cells = genes.get(gene) ?? new Map<string, NamedEntry[]>();
    genes.set(gene, cells);
    const known = cells.get(sample);
    if (known) known.push({ row, entry });
    else cells.set(sample, [{ row, entry }]);
    if ('kinds' in entry) entry.kinds.forEach((kind) => kinds.add(kind));
  }
  return { genes, samples: [...samples], kinds: [...kinds], unnamed, onlySample };
}

/** Joins the rows of one cell. A change counts more than "unchanged", and that more than "unknown", in every order of the rows. */
function joinEntries(entries: NamedEntry[]): { cell: OncoCell; repeated: number; overruled: number } {
  const cell: OncoCell = { changes: new Map() };
  const [changed, others] = [entries.filter(({ entry }) => 'kinds' in entry), entries.filter(({ entry }) => 'state' in entry)];
  if (changed.length > 0) {
    let repeated = 0;
    for (const { row, entry } of changed) {
      const added = 'kinds' in entry ? entry.kinds.filter((kind) => !cell.changes.has(kind)) : [];
      added.forEach((kind) => cell.changes.set(kind, row));
      if (added.length === 0) repeated += 1;
    }
    return { cell, repeated, overruled: others.length };
  }
  const withState = (state: OncoCell['state']) => others.filter(({ entry }) => 'state' in entry && entry.state === state);
  const [unchanged, unknown] = [withState('unchanged'), withState('unknown')];
  const [state, shown] = unchanged.length > 0 ? ['unchanged' as const, unchanged] : ['unknown' as const, unknown];
  return { cell: { ...cell, state, row: shown[0].row }, repeated: shown.length - 1, overruled: others.length - shown.length };
}

const isChanged = (cell?: OncoCell) => Boolean(cell?.changes.size);

/** Samples with a change in the first gene come first, then those with a change in the second one, and so on. */
function sortSamples(samples: string[], genes: OncoGene[]): string[] {
  const keys = new Map(samples.map((sample) => [sample, genes.map(({ cells }) => (isChanged(cells.get(sample)) ? '1' : '0')).join('')]));
  return [...samples].sort((a, b) => (keys.get(a) === keys.get(b) ? 0 : keys.get(a)! > keys.get(b)! ? -1 : 1));
}

const rowsAre = (count: number, one: string, many: string) => (count === 0 ? '' : `${count} ${count === 1 ? one : many}`);

const OVERRULED = 'left out, because another row has a result for the same sample and gene';

/** What a table holds, without the order of the genes and samples. This is fast also for thousands of genes. */
export function countChanges(data: Row[], columns: OncoColumns) {
  const { genes, samples, kinds } = collectCells(data, columns);
  const cells = [...genes.values()].flatMap((entries) => [...entries.values()]);
  const changes = cells.reduce((sum, entries) => sum + new Set(entries.flatMap(({ entry }) => ('kinds' in entry ? entry.kinds : []))).size, 0);
  return { geneCount: genes.size, sampleCount: samples.length, kinds, changes };
}

/**
 * Reads a table with one row for each change of a gene in a sample. A sample without an entry for a gene is never called unchanged,
 * because many tables list only what was found.
 */
export function readOncoprint(data: Row[], columns: OncoColumns, mostGenes: number): Oncoprint {
  const { genes, samples, kinds, unnamed, onlySample } = collectCells(data, columns);
  let [repeated, overruled] = [0, 0];
  const joined = [...genes].map(([name, entries]) => {
    const cells = new Map([...entries].map(([sample, rows]) => {
      const found = joinEntries(rows);
      repeated += found.repeated;
      overruled += found.overruled;
      return [sample, found.cell] as const;
    }));
    return { name, cells, states: [...cells.values()] };
  });
  const listsUnchanged = joined.some(({ states }) => states.some(({ state }) => state === 'unchanged'));
  const counted = joined.map(({ name, cells, states }): OncoGene => {
    const unknown = states.filter(({ state }) => state === 'unknown').length;
    // A table that lists unchanged samples lists every result, so a sample without an entry has none.
    return { name, cells, changed: states.filter(isChanged).length, total: (listsUnchanged ? states.length : samples.length) - unknown };
  });
  const shown = counted.sort((a, b) => b.changed - a.changed).slice(0, mostGenes);
  return {
    genes: shown, samples: sortSamples(samples, shown), kinds, listsUnchanged,
    notes: [
      describeUnusableRows(unnamed, [columns.sample, columns.gene]),
      rowsAre(onlySample, 'row that names only a sample is left out of the plot', 'rows that name only a sample are left out of the plot'),
      rowsAre(repeated, 'repeated row is left out', 'repeated rows are left out'),
      rowsAre(overruled, `row without a change is ${OVERRULED}`, `rows without a change are ${OVERRULED}`),
      rowsAre(counted.length - shown.length, 'gene with fewer changes is left out', 'genes with fewer changes are left out'),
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
      `${changed === 0 ? 'None' : changed} of them ${changed > 1 ? 'have' : 'has'} a change in these genes. The numbers beside the genes are for all samples`,
  };
}

/** What the drawn cells show. The legend and the notes explain only this. */
export function findDrawn({ genes, kinds }: Pick<Oncoprint, 'genes' | 'kinds'>, samples: string[]) {
  const cells = genes.flatMap((gene) => samples.map((sample) => gene.cells.get(sample)));
  const drawn = new Set(cells.flatMap((cell) => [...(cell?.changes.keys() ?? [])]));
  return {
    kinds: kinds.filter((kind) => drawn.has(kind)),
    hasUnchanged: cells.some((cell) => cell?.state === 'unchanged'),
    hasUnknown: cells.some((cell) => cell?.state === 'unknown'),
    /** True when a drawn gene has no entry for a drawn sample. */
    hasGaps: cells.includes(undefined),
  };
}
