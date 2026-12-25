import { rollup } from 'd3';
import { readMeasurement } from '../charts/limits';
import { createXReader, findXKind, orderXNames, readLinePoints } from '../charts/line-points';
import { findNaturalOrder } from '../charts/natural-order';
import { nameKindOf } from '../charts/subjects';
import { readLabel, readNumber } from '../charts/values';
import { findGrid, suggestForGrid, type Grid } from './grid-figures';
import { suggestForGroups } from './group-figures';
import { ENOUGH_FOR_GROUPS, FEWEST_POINTS, formatRange, preferred, type ColumnNames, type NamesFor, type ShapeFigure } from './shape';
import { groupColumns, isRepeatedGroup, isTimeName, namesTime, rowsByEntries, withRole, type ColumnFacts, type TableFacts } from './table-facts';

/** True when every line has the same x values, as in "0, 24, 48 hours for each group". */
function sharesPoints({ rows }: TableFacts, x: ColumnFacts, series: ColumnFacts): boolean {
  const size = x.entries.length * series.entries.length;
  return x.entries.length >= FEWEST_POINTS && size <= rows.length && rowsByEntries(rows, [x.name, series.name]).length === size;
}

/** True when each row is another patient. Their dates are then no steps of one timeline. */
const hasOwnSubjects = (facts: TableFacts) =>
  withRole(facts, 'subject').some(({ name, entries, filledCount }) => nameKindOf(name) === 'subject' && entries.length === filledCount);

/** Numbers such as "days" are a timeline only when they were planned: one row for each time, or several rows at the same times. */
function isPlanned(facts: TableFacts, x: ColumnFacts, series?: ColumnFacts): boolean {
  if (x.entries.length < FEWEST_POINTS) return false;
  const cells = rowsByEntries(facts.rows, series ? [x.name, series.name] : [x.name]);
  const count = cells.reduce((total, rows) => total + rows.length, 0);
  const isShared = !series || cells.length > (x.entries.length * series.entries.length) / 2;
  return isShared && (count >= cells.length * 2 || (count === cells.length && !hasOwnSubjects(facts)));
}

/** The points of the lines. "hasNames" is true when names such as "Week 0" are the points. */
interface LinePoints {
  x: ColumnFacts;
  isTime: boolean;
  series?: ColumnFacts;
  hasNames: boolean;
}

/** The points when a column holds names with an order of their own, such as weeks or doses. A line between other names would claim an order that they do not have. */
function findNamedPoints(facts: TableFacts, color?: string): LinePoints | undefined {
  const found = withRole(facts, 'name').flatMap((x) => {
    if (x.entries.length < FEWEST_POINTS || !findNaturalOrder(x.entries)?.isSorted) return [];
    const series = preferred(groupColumns({ ...facts, columns: facts.columns.filter((column) => column !== x) }), color);
    return isPlanned(facts, x, series) ? [{ x, series, hasNames: true, isTime: namesTime(x) }] : [];
  });
  return found.find(({ isTime }) => isTime) ?? found[0];
}

/** The column with numbers or dates that are the points of the lines. A column that the user chose before is tried first. */
function findPoints(facts: TableFacts, series?: ColumnFacts, remembered?: string): { x?: ColumnFacts; isTime: boolean } {
  const rememberedFirst = (columns: ColumnFacts[]) => [...columns].sort((a, b) => Number(b.name === remembered) - Number(a.name === remembered));
  const measures = withRole(facts, 'measure');
  const timed = rememberedFirst([...withRole(facts, 'date'), ...measures.filter(({ name }) => isTimeName(name))]).find((column) => isPlanned(facts, column, series));
  const steps = series && measures.length > 1 ? rememberedFirst(measures).find((column) => sharesPoints(facts, column, series)) : undefined;
  const isTime = Boolean(timed) && (!steps || steps === timed || steps.name !== remembered);
  return { x: isTime ? timed : steps, isTime };
}

/** "isTime" is false for steps such as doses. */
function suggestLine(facts: TableFacts, { all, remembered }: ColumnNames): { figure: ShapeFigure; isTime: boolean; hasNames: boolean } | undefined {
  const names = all('line-chart');
  const usualSeries = preferred(groupColumns(facts), names.color);
  const numbered = findPoints(facts, usualSeries, remembered('line-chart').x);
  const points: LinePoints | undefined = numbered.x ? { x: numbered.x, isTime: numbered.isTime, series: usualSeries, hasNames: false } : findNamedPoints(facts, names.color);
  const y = preferred(withRole(facts, 'measure').filter((column) => column !== points?.x), names.y);
  if (!points || !y) return undefined;
  const { x, series, hasNames, isTime } = points;
  // The same values as in the chart, so that the reason names no point that is missing there.
  const values = facts.rows.map((row) => row[x.name]);
  const readX = createXReader(findXKind(values), values);
  if (!readX) return undefined;
  const drawn = readLinePoints(facts.rows, readX, { x: x.name, y: y.name, group: series?.name }).points;
  const counts = [...rollup(drawn, (line) => new Set(line.map((point) => point.x)).size, ({ group }) => group).values()];
  if (counts.length === 0 || Math.max(...counts) < FEWEST_POINTS) return undefined;
  const order = hasNames ? orderXNames(drawn) : [];
  const kind = `${isTime ? 'points in time' : 'steps'}${hasNames ? `, from "${order[0]}" to "${order.at(-1)}",` : ''}`;
  const lines = counts.length === 1 ? 'one entry' : `each of the ${counts.length} entries`;
  const figure = {
    id: 'line-chart',
    reason: `"${x.name}" has ${formatRange(counts)} ${kind}${series ? ` for ${lines} of "${series.name}"` : ` for "${y.name}"`}.`,
    mappings: { x: x.name, y: y.name, ...(series && { color: series.name }) },
  };
  return { figure, isTime, hasNames };
}

const MOST_COLORS = 8;

function suggestScatter(facts: TableFacts, namesFor: NamesFor): ShapeFigure[] {
  const measures = withRole(facts, 'measure');
  const names = namesFor('scatter-plot');
  const x = preferred(measures, names.x);
  const y = preferred(measures.filter((column) => column !== x), names.y);
  if (!x || !y) return [];
  // A point can also stand at a limit such as "<0.001".
  const together = facts.rows.filter((row) => readMeasurement(row[x.name]) !== null && readMeasurement(row[y.name]) !== null).length;
  if (together < FEWEST_POINTS) return [];
  // "height" stands on the y axis by its name, but the order of the table is as good and easier to follow.
  const color = preferred(groupColumns(facts).filter(({ entries }) => entries.length <= MOST_COLORS), names.color);
  return [{
    id: 'scatter-plot', reason: `"${x.name}" and "${y.name}" are measured together in ${together} rows.`,
    mappings: { x: x.name, y: y.name, ...(color && { color: color.name }) },
  }];
}

const MOST_BARS = 30;
const LONGEST_NAME = 40;

/** One number for each name, such as the cases of each hospital. */
function suggestSingleBars(facts: TableFacts, namesFor: NamesFor): ShapeFigure[] {
  const names = namesFor('bar-chart');
  const x = preferred(withRole(facts, 'name').filter(({ entries, filledCount }) => entries.length === filledCount && entries.length >= 2 && entries.length <= MOST_BARS && entries.every((entry) => entry.length <= LONGEST_NAME)), names.x);
  const y = preferred(withRole(facts, 'measure'), names.y);
  if (!x || !y) return [];
  const count = facts.rows.filter((row) => readLabel(row[x.name]) !== null && readNumber(row[y.name]) !== null).length;
  if (count < 2) return [];
  const errors = withRole(facts, 'error');
  const error = errors.length === 1 ? errors[0] : undefined;
  const size = count === x.entries.length ? `one value for each of the ${count}` : `a value for ${count} of the ${x.entries.length}`;
  return [{
    id: 'bar-chart',
    reason: `"${y.name}" has ${size} entries of "${x.name}"${error ? `, with its error in "${error.name}"` : ''}.`,
    mappings: { x: x.name, y: y.name, ...(error && { yError: error.name }) },
  }];
}

/** Two conditions for many genes are a grid, and also two groups of values. */
function groupsOfGrid({ a, b }: Grid): ColumnFacts[] {
  const [short, long] = a.entries.length <= b.entries.length ? [a, b] : [b, a];
  return short.entries.length === 2 && long.entries.length >= ENOUGH_FOR_GROUPS ? [short] : [];
}

/** A plain 0 or 1 is a weak sign of groups, so it counts only when no other column has groups. */
function comparableGroups(facts: TableFacts): ColumnFacts[] {
  const groups = groupColumns(facts);
  return groups.length > 0 ? groups : withRole(facts, 'flag').filter(isRepeatedGroup);
}

/** General figures for a table, from the shape of its values. One chart can appear only once. */
export function suggestShapes(facts: TableFacts, names: ColumnNames): ShapeFigure[] {
  // Remembered names can fit to no grid, although the names in the table do.
  const rememberedGrid = findGrid(facts, names.all);
  const grid = rememberedGrid ?? findGrid(facts, names.inTable);
  const gridNames = rememberedGrid ? names.all : names.inTable;
  const line = suggestLine(facts, names);
  // Groups such as doses are mostly different animals. Then a comparison says more than a line.
  const isLineLast = line?.hasNames && !line.isTime;
  const found = [
    ...(line && !isLineLast ? [line.figure] : []),
    ...(grid
      ? [...suggestForGrid(facts, grid, gridNames), ...suggestForGroups(facts, groupsOfGrid(grid), names)]
      : [...suggestScatter(facts, names.all), ...suggestForGroups(facts, comparableGroups(facts), names), ...suggestSingleBars(facts, names.all)]),
    ...(line && isLineLast ? [line.figure] : []),
  ];
  return found.filter(({ id }, i) => found.findIndex((other) => other.id === id) === i);
}
