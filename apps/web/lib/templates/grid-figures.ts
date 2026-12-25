import { sum } from 'd3';
import { readMeasurement } from '../charts/limits';
import { nameKindOf } from '../charts/subjects';
import { readNumber } from '../charts/values';
import { toWords } from './column-words';
import { ENOUGH_FOR_GROUPS, FEWEST_POINTS, type NamesFor, type ShapeFigure } from './shape';
import { isClearName, rowsByEntries, withRole, type ColumnFacts, type TableFacts } from './table-facts';

/** Two columns of names, with at most one value for each combination. */
export interface Grid {
  a: ColumnFacts;
  b: ColumnFacts;
  value: ColumnFacts;
  /** The combinations that have a value. */
  filled: number;
  /** The same without limits such as "<0.01", which bars leave out. */
  exact: number;
}

const MOST_PARTS = 10;
const COUNT_WORDS = /^(counts?|numbers?|cases|patients|samples|cells|reads|freq|frequency|events|deaths|variants|mutations|people|animals)$/;

/** Whole numbers can also be measurements, such as a concentration of 15 nM. Only the name says that they count something, as in "n_patients". "total" counts only alone, because "total_cholesterol" is a measurement. */
const isCount = ({ name, numbers }: ColumnFacts) =>
  toWords(name).some((word, i, words) => COUNT_WORDS.test(word) || (word === 'n' && i === 0) || (word === 'total' && words.length === 1)) && numbers.every((value) => Number.isInteger(value) && value >= 0);
const isWhole = (total: number) => Math.abs(total - 1) < 0.02 || Math.abs(total - 100) < 2;

/** The category whose parts add up to 100 percent. */
function findWhole({ rows }: TableFacts, pair: ColumnFacts[], value: ColumnFacts): ColumnFacts | undefined {
  if (value.numbers.some((number) => number < 0)) return undefined;
  return pair.find(({ name }) => rowsByEntries(rows, [name]).every((part) => isWhole(sum(part, (row) => readNumber(row[value.name]) ?? 0))));
}

/** Patients "before" and "after" are two groups with pairs, and no grid of patients. Two genes in three samples are a small grid. */
const areGroupsOfSubjects = (a: ColumnFacts, b: ColumnFacts) =>
  [[a, b], [b, a]].some(([{ name, entries }, other]) => other.entries.length < FEWEST_POINTS &&
    (nameKindOf(name) === 'subject' || (!isClearName(name) && entries.length >= ENOUGH_FOR_GROUPS)));

export function findGrid(facts: TableFacts, namesFor: NamesFor): Grid | null {
  const [value, ...others] = withRole(facts, 'measure');
  if (!value || others.length > 0) return null;
  const { row, col } = namesFor('heatmap');
  const names = withRole(facts, 'name', 'subject').filter(({ name }) => (row && col ? [row, col].includes(name) : isClearName(name)));
  const measured = facts.rows.filter((record) => readMeasurement(record[value.name]) !== null);
  for (const [a, b] of names.flatMap((first, i) => names.slice(i + 1).map((second) => [first, second]))) {
    const [fewer, more] = [a.entries.length, b.entries.length].sort((first, second) => first - second);
    // The size alone rules out most pairs, without reading the rows.
    if (fewer < 2 || measured.length <= more || measured.length < (fewer * more) / 2 || areGroupsOfSubjects(a, b)) continue;
    const cells = rowsByEntries(measured, [a.name, b.name]);
    const isRepeated = cells.length > more && cells.length >= (fewer * more) / 2;
    if (isRepeated && cells.every((rows) => rows.length === 1)) return { a, b, value, filled: cells.length, exact: cells.filter(([row]) => readNumber(row[value.name]) !== null).length };
  }
  return null;
}

function describeSize({ a, b }: Grid, filled: number): string {
  const size = a.entries.length * b.entries.length;
  const pairs = `of "${a.name}" (${a.entries.length}) and "${b.name}" (${b.entries.length})`;
  return filled === size ? `one value for each pair ${pairs}` : `values for ${filled} of the ${size} pairs ${pairs}`;
}

function suggestRadar({ a, b, value }: Grid, namesFor: NamesFor): ShapeFigure | null {
  const { axis, series } = namesFor('radar-comparison');
  const named = [a, b].find(({ name }) => name === axis);
  if (!named || ![a.name, b.name].includes(series) || named.entries.length < FEWEST_POINTS) return null;
  return { id: 'radar-comparison', reason: `"${axis}" names ${named.entries.length} measures for each entry of "${series}".`, mappings: { axis, series, value: value.name } };
}

function suggestComposition(facts: TableFacts, { a, b, value }: Grid, namesFor: NamesFor): ShapeFigure | null {
  const whole = findWhole(facts, [a, b], value);
  const category = whole ?? [a, b].find(({ name }) => name === namesFor('composition-breakdown').category) ?? a;
  const segment = category === a ? b : a;
  if (segment.entries.length > MOST_PARTS || !(whole || isCount(value))) return null;
  const reason = whole
    ? `The values of "${value.name}" add up to a whole for each entry of "${category.name}".`
    : `"${value.name}" counts ${segment.entries.length} kinds of "${segment.name}" for each entry of "${category.name}".`;
  return { id: 'composition-breakdown', reason, mappings: { category: category.name, segment: segment.name, value: value.name } };
}

export function suggestForGrid(facts: TableFacts, grid: Grid, namesFor: NamesFor): ShapeFigure[] {
  const { a, b, value } = grid;
  const { row, col } = namesFor('heatmap');
  const isNamed = Boolean(row && col);
  const isLarge = Math.min(a.entries.length, b.entries.length) >= FEWEST_POINTS;
  const heatmap = { id: 'heatmap', reason: `"${value.name}" has ${describeSize(grid, grid.filled)}.`, mappings: { row: isNamed ? row : a.name, col: isNamed ? col : b.name, value: value.name } };
  const isSmall = Math.max(a.entries.length, b.entries.length) < ENOUGH_FOR_GROUPS;
  if (isNamed && (isLarge || isSmall)) return [heatmap];
  const bars = grid.exact === 0 ? [] : [{ id: 'bar-chart', reason: `"${value.name}" has ${describeSize(grid, grid.exact)}, so the bars can stand side by side.`, mappings: { x: a.name, group: b.name, y: value.name } }];
  const special = suggestRadar(grid, namesFor) ?? suggestComposition(facts, grid, namesFor);
  if (special) return [special, ...bars];
  return isLarge ? [heatmap, ...bars] : bars;
}
