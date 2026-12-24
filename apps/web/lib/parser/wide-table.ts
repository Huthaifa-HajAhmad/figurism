import { TemplateRegistry } from '@/lib/templates/registry';
import { isTypeCompatible } from '@/lib/templates/column-matching';
import { toWords } from '@/lib/templates/column-words';
import { inferColumnTypes } from './column-inference';
import type { ParsedData } from './types';

/**
 * A "wide" table has one column for each group or sample. Most charts need a "long" table instead:
 * one row for each value, with the name of the group in a column of its own.
 */
export interface Reshape {
  /** The positions of the columns whose values go below each other. */
  selected: number[];
  /** The new column for the old column names. */
  nameColumn: string;
  valueColumn: string;
  /** True to add a column with the group of samples such as "Control_1" and "Control_2". */
  hasStems: boolean;
}

/** More rows than this would make every change in the editor slow. */
export const MOST_VALUES = 100_000;

/** Words of columns that hold a measurement or a result of their own, and not one group of a shared measurement. */
const OWN_MEANING = new Set([
  'id', 'age', 'bmi', 'weight', 'height', 'length', 'year', 'sex', 'n', 'mean', 'median', 'sd', 'sem', 'se', 'error', 'ci', 'lower', 'upper',
  'p', 'pval', 'pvalue', 'padj', 'fdr', 'qval', 'qvalue', 'stat', 'chr', 'pos', 'start', 'end', 'score', 'marker',
]);

const joined = (name: string) => toWords(name).join('');

/** The names that charts expect for columns of numbers, such as "log2FoldChange". */
const NUMBER_ROLES = new Set(TemplateRegistry.getAll().flatMap(({ dataRequirements, detectionRules }) =>
  [...dataRequirements.requiredSlots, ...dataRequirements.alternativeSlots, ...dataRequirements.optionalSlots]
    .filter((slot) => isTypeCompatible('numerical', slot.acceptedTypes))
    .flatMap((slot) => [slot.name, ...(detectionRules?.columnNameHints[slot.name] ?? [])].map(joined))
));

const hasOwnMeaning = (name: string) => NUMBER_ROLES.has(joined(name)) || toWords(name).some((word) => OWN_MEANING.has(word));

/** The columns that seem to hold the same measurement for different groups or samples. The list is empty for other tables. */
export function findWideColumns({ columns, canvasData }: ParsedData): number[] {
  if (canvasData) return [];
  const found = [...columns.keys()].filter((i) => columns[i].inferredType === 'numerical' && !hasOwnMeaning(columns[i].name));
  return found.length >= 2 && found.length * 2 >= columns.length ? found : [];
}

const SAMPLE_NUMBER = /[\s_.-]+(?:rep(?:licate)?[\s_.-]*)?\d+$/i;
const stemOf = (name: string) => name.replace(SAMPLE_NUMBER, '');

/** The groups of samples such as "Control_1" and "Drug_1". The list is empty when the names show no groups. */
export function stemsOf(names: string[]): string[] {
  const stems = [...new Set(names.map(stemOf))];
  return stems.length > 1 && stems.length < names.length && !stems.includes('') ? stems : [];
}

const freeName = (name: string, taken: string[]): string => {
  let number = 1;
  let free = name;
  while (taken.includes(free)) free = `${name}_${++number}`;
  return free;
};

const keptColumns = ({ headers }: ParsedData, selected: number[]) => [...headers.keys()].filter((i) => !selected.includes(i));

/** The name of the group column stays free of the other names. */
const stemColumn = (data: ParsedData, { selected, nameColumn, valueColumn }: Reshape) =>
  freeName('group', [...keptColumns(data, selected).map((i) => data.headers[i]), nameColumn, valueColumn]);

/** The first suggestion, which the user can change. */
export function startReshape(data: ParsedData): Reshape {
  const found = findWideColumns(data);
  const selected = found.length > 0 ? found : [...data.columns.keys()].filter((i) => data.columns[i].inferredType === 'numerical');
  const kept = keptColumns(data, selected).map((i) => data.headers[i]);
  // With other columns, such as the gene, each column is usually a sample. Alone, it is usually a group.
  return { selected, nameColumn: freeName(kept.length > 0 ? 'sample' : 'group', kept), valueColumn: freeName('value', kept), hasStems: false };
}

/** Why a table cannot get this shape. The text is empty when it can. */
export function findReshapeProblem(data: ParsedData, { selected, nameColumn, valueColumn }: Reshape): string {
  if (selected.length < 2) return 'Choose at least two columns.';
  const names = [nameColumn, valueColumn, ...keptColumns(data, selected).map((i) => data.headers[i])];
  if (names.some((name) => name.trim() === '')) return 'Both new columns need a name.';
  if (new Set(names).size < names.length) return 'Every column needs a different name.';
  const count = data.rows.length * selected.length;
  return count > MOST_VALUES ? `This would make ${count.toLocaleString('en')} rows. The limit is ${MOST_VALUES.toLocaleString('en')}, so choose fewer columns.` : '';
}

const isEmpty = (cell: unknown) => cell === null || cell === undefined || cell === '';

/**
 * The number of empty cells that get no row. Without other columns, an empty cell only fills up a short column.
 * Otherwise it is a missing value of a gene or a patient, and it keeps its row.
 */
export function countDroppedCells(data: ParsedData, { selected }: Reshape): number {
  if (selected.length < data.headers.length) return 0;
  return data.rows.reduce((count, row) => count + selected.filter((column) => isEmpty(row[column])).length, 0);
}

/** Puts the values of the chosen columns below each other. */
export function toLongTable(data: ParsedData, reshape: Reshape): ParsedData {
  const { selected, nameColumn, valueColumn, hasStems } = reshape;
  const kept = keptColumns(data, selected);
  const rows = data.rows.flatMap((row) => selected
    .filter((column) => kept.length > 0 || !isEmpty(row[column]))
    .map((column) => {
      const name = data.headers[column];
      return [...kept.map((i) => row[i]), name, ...(hasStems ? [stemOf(name)] : []), row[column]];
    }));
  const headers = [...kept.map((i) => data.headers[i]), nameColumn, ...(hasStems ? [stemColumn(data, reshape)] : []), valueColumn];
  return {
    ...data, headers, rows, rowCount: rows.length, columns: inferColumnTypes(headers, rows),
    // The old column names are values now, so they are checked for personal data too.
    isPersonalDataReviewed: undefined,
    // The text would be read as a wide table again.
    reading: undefined,
    // Messages about a row count the rows of the old table.
    parseErrors: data.parseErrors.filter(({ row }) => row < 0),
    original: data,
  };
}
