import { median, sum } from 'd3';
import { readGroupFacts } from '../charts/group-facts';
import { nameKindOf } from '../charts/subjects';
import { readLabel, readNumber } from '../charts/values';
import { groupColumns, isTimeName, rowsByEntries, withRole, type ColumnFacts, type TableFacts } from './table-facts';

/** A general figure that fits the shape of a table. The order of a list is the order of the suggestions. */
export interface ShapeFigure {
  id: string;
  reason: string;
  mappings: Record<string, string>;
}

/** The columns that a chart would choose by their names, for example x: "treatment". */
export type NamesFor = (templateId: string) => Record<string, string>;

/** Fewer points make no line. */
const FEWEST_POINTS = 3;

const preferred = (columns: ColumnFacts[], name?: string) => columns.find((column) => column.name === name) ?? columns[0];

/** True when every line has the same x values, as in "0, 24, 48 hours for each group". */
function sharesPoints({ rows }: TableFacts, x: ColumnFacts, series: ColumnFacts): boolean {
  return x.entries.length >= FEWEST_POINTS && rowsByEntries(rows, [x.name, series.name]).length === x.entries.length * series.entries.length;
}

/** Numbers such as "days" are a timeline only when they were planned: one row for each time, or several rows at the same times. */
function isPlanned({ rows }: TableFacts, x: ColumnFacts, series?: ColumnFacts): boolean {
  const places = rowsByEntries(rows, series ? [x.name, series.name] : [x.name]).length;
  return x.entries.length >= FEWEST_POINTS && (places === x.filledCount || x.filledCount >= places * 2);
}

function suggestLine(facts: TableFacts, namesFor: NamesFor): ShapeFigure[] {
  const series = preferred(groupColumns(facts), namesFor('line-chart').color);
  const measures = withRole(facts, 'measure');
  const timed = [...withRole(facts, 'date'), ...measures.filter(({ name }) => isTimeName(name))].find((column) => isPlanned(facts, column, series));
  const x = timed ?? (series && measures.length > 1 ? measures.find((column) => sharesPoints(facts, column, series)) : undefined);
  const y = preferred(measures.filter((column) => column !== x), namesFor('line-chart').y);
  if (!x || !y) return [];
  const kind = timed ? 'points in time' : 'steps';
  return [{
    id: 'line-chart',
    reason: `"${x.name}" has ${x.entries.length} ${kind}${series ? ` for each of the ${series.entries.length} entries of "${series.name}"` : ` for "${y.name}"`}.`,
    mappings: { x: x.name, y: y.name, ...(series && { color: series.name }) },
  }];
}

const MOST_COLORS = 8;

function suggestScatter(facts: TableFacts, namesFor: NamesFor): ShapeFigure[] {
  const measures = withRole(facts, 'measure');
  const names = namesFor('scatter-plot');
  const x = preferred(measures, names.x);
  const y = preferred(measures.filter((column) => column !== x), names.y);
  if (!x || !y) return [];
  const together = facts.rows.filter((row) => readNumber(row[x.name]) !== null && readNumber(row[y.name]) !== null).length;
  if (together < FEWEST_POINTS) return [];
  // "height" stands on the y axis by its name, but the order of the table is as good and easier to follow.
  const color = preferred(groupColumns(facts).filter(({ entries }) => entries.length <= MOST_COLORS), names.color);
  return [{
    id: 'scatter-plot', reason: `"${x.name}" and "${y.name}" are measured together in ${together} rows.`,
    mappings: { x: x.name, y: y.name, ...(color && { color: color.name }) },
  }];
}

const isWholeCount = (column: ColumnFacts) => column.numbers.every((value) => Number.isInteger(value) && value >= 0);
const isWhole = (total: number) => Math.abs(total - 1) < 0.02 || Math.abs(total - 100) < 2;

/** The category whose parts add up to 100 percent. */
function findWhole({ rows }: TableFacts, pair: ColumnFacts[], value: ColumnFacts): ColumnFacts | undefined {
  if (value.numbers.some((number) => number < 0)) return undefined;
  return pair.find(({ name }) => rowsByEntries(rows, [name]).every((part) => isWhole(sum(part, (row) => readNumber(row[value.name]) ?? 0))));
}

/** Two columns of names, with one value for each combination. */
interface Grid { a: ColumnFacts; b: ColumnFacts; value: ColumnFacts }

function findGrid(facts: TableFacts, namesFor: NamesFor): Grid | null {
  const value = withRole(facts, 'measure')[0];
  const { row, col } = namesFor('heatmap');
  const names = withRole(facts, 'name', 'subject').filter(({ name }) => (row && col ? [row, col].includes(name) : nameKindOf(name) === null));
  if (!value || withRole(facts, 'measure').length > 1) return null;
  const pairs = names.flatMap((a, i) => names.slice(i + 1).map((b) => ({ a, b, value })));
  return pairs.find(({ a, b }) => {
    const size = a.entries.length * b.entries.length;
    const cells = rowsByEntries(facts.rows, [a.name, b.name]);
    const isRepeated = a.entries.length >= 2 && b.entries.length >= 2 && cells.length > Math.max(a.entries.length, b.entries.length);
    return isRepeated && cells.every((rows) => rows.length === 1) && cells.length >= size / 2;
  }) ?? null;
}

const MOST_PARTS = 10;

function suggestForGrid(facts: TableFacts, { a, b, value }: Grid, namesFor: NamesFor): ShapeFigure[] {
  const size = `one value for each pair of "${a.name}" (${a.entries.length}) and "${b.name}" (${b.entries.length})`;
  const bars = { id: 'bar-chart', reason: `"${value.name}" has ${size}, so the bars can stand side by side.`, mappings: { x: a.name, group: b.name, y: value.name } };
  const { row, col } = namesFor('heatmap');
  const heatmap = { id: 'heatmap', reason: `"${value.name}" has ${size}.`, mappings: { row: row && col ? row : a.name, col: row && col ? col : b.name, value: value.name } };
  if (row && col) return [heatmap];

  const { axis, series } = namesFor('radar-comparison');
  const pair = [a.name, b.name];
  const isRadar = pair.includes(axis) && pair.includes(series) && [a, b].find(({ name }) => name === axis)!.entries.length >= FEWEST_POINTS;
  if (isRadar) return [{ id: 'radar-comparison', reason: `"${axis}" names ${[a, b].find(({ name }) => name === axis)!.entries.length} measures for each entry of "${series}".`, mappings: { axis, series, value: value.name } }, bars];

  const whole = findWhole(facts, [a, b], value);
  const category = whole ?? [a, b].find(({ name }) => name === namesFor('composition-breakdown').category) ?? a;
  const segment = category === a ? b : a;
  if (segment.entries.length <= MOST_PARTS && (whole || isWholeCount(value))) {
    const reason = whole
      ? `The values of "${value.name}" add up to a whole for each entry of "${category.name}".`
      : `"${value.name}" counts ${segment.entries.length} kinds of "${segment.name}" for each entry of "${category.name}".`;
    return [{ id: 'composition-breakdown', reason, mappings: { category: category.name, segment: segment.name, value: value.name } }, bars];
  }
  return Math.min(a.entries.length, b.entries.length) >= FEWEST_POINTS ? [heatmap, bars] : [bars];
}

/** From this size on, the smooth outline of a violin says more than a box. */
const MANY_VALUES = 20;
/** A violin of fewer values shows a shape that nobody measured. */
const FEWEST_FOR_VIOLIN = 10;

function describeRepeats(facts: TableFacts, x: string, y: string): string {
  const subjects = readGroupFacts('box-plot', facts.rows, { x, y })?.subjects;
  return subjects?.isCertain && subjects.inAllGroups > 1 && subjects.inAllGroups * 2 >= subjects.total
    ? ` The same ${subjects.inAllGroups} entries of "${subjects.column}" are in every group, so their values belong together.` : '';
}

function suggestForGroups(facts: TableFacts, namesFor: NamesFor): ShapeFigure[] {
  const groups = groupColumns(facts).filter(({ profile }) => profile.inferredType !== 'numerical');
  const x = preferred(groups, namesFor('box-plot').x);
  const y = preferred(withRole(facts, 'measure'), namesFor('box-plot').y);
  if (!x || !y) return [];
  const counts = x.entries.map((entry) => facts.rows.filter((row) => readLabel(row[x.name]) === entry && readNumber(row[y.name]) !== null).length);
  const [fewest, most] = [Math.min(...counts), Math.max(...counts)];
  const size = `"${x.name}" has ${x.entries.length} groups with ${fewest === most ? `${fewest} values each` : `${fewest} to ${most} values`} in "${y.name}".`;
  const usual = median(counts)!;
  const box = { id: 'box-plot', reason: size + describeRepeats(facts, x.name, y.name), mappings: { x: x.name, y: y.name } };
  const violin = { id: 'violin-plot', reason: `${size} A violin shows the shape of their distribution.`, mappings: { group: x.name, value: y.name } };
  const bars = { id: 'bar-chart', reason: `Each bar can show the mean of "${y.name}" for one of the ${x.entries.length} groups, with an error.`, mappings: { x: x.name, y: y.name } };
  const distributions = usual >= MANY_VALUES ? [violin, box] : usual >= FEWEST_FOR_VIOLIN ? [box, violin] : [box];

  const second = groups.length === 2 ? groups.find((column) => column !== x)! : undefined;
  const cells = second ? rowsByEntries(facts.rows, [x.name, second.name]) : [];
  if (!second || cells.length < x.entries.length * second.entries.length) return [...distributions, bars];
  return [
    { id: 'bar-chart', reason: `"${x.name}" (${x.entries.length}) and "${second.name}" (${second.entries.length}) divide the values of "${y.name}" into ${cells.length} groups. Only bars can show both columns.`, mappings: { x: x.name, group: second.name, y: y.name } },
    ...distributions,
  ];
}

const MOST_BARS = 30;
const LONGEST_NAME = 40;

/** One number for each name, such as the cases of each hospital. */
function suggestSingleBars(facts: TableFacts, namesFor: NamesFor): ShapeFigure[] {
  const names = namesFor('bar-chart');
  const x = preferred(withRole(facts, 'name').filter(({ entries, filledCount }) => entries.length === filledCount && entries.length >= 2 && entries.length <= MOST_BARS && entries.every((entry) => entry.length <= LONGEST_NAME)), names.x);
  const y = preferred(withRole(facts, 'measure'), names.y);
  if (!x || !y) return [];
  const errors = withRole(facts, 'error');
  const error = errors.length === 1 ? errors[0] : undefined;
  return [{
    id: 'bar-chart',
    reason: `"${y.name}" has one value for each of the ${x.entries.length} entries of "${x.name}"${error ? `, with its error in "${error.name}"` : ''}.`,
    mappings: { x: x.name, y: y.name, ...(error && { yError: error.name }) },
  }];
}

/** General figures for a table, from the shape of its values. One chart can appear only once. */
export function suggestShapes(facts: TableFacts, namesFor: NamesFor): ShapeFigure[] {
  const grid = findGrid(facts, namesFor);
  const found = [
    ...suggestLine(facts, namesFor),
    ...(grid ? suggestForGrid(facts, grid, namesFor) : [...suggestScatter(facts, namesFor), ...suggestForGroups(facts, namesFor), ...suggestSingleBars(facts, namesFor)]),
  ];
  return found.filter(({ id }, i) => found.findIndex((other) => other.id === id) === i);
}
