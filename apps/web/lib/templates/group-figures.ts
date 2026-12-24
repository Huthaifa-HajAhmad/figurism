import { median, rollup } from 'd3';
import { readGroupFacts } from '../charts/group-facts';
import { readLabel, readNumber } from '../charts/values';
import { formatRange, preferred, type NamesFor, type ShapeFigure } from './shape';
import { isTimeName, rowsByEntries, withRole, type ColumnFacts, type TableFacts } from './table-facts';

/** From this size on, the smooth outline of a violin says more than a box. */
const MANY_VALUES = 20;
/** A violin of fewer values shows a shape that nobody measured. */
const FEWEST_FOR_VIOLIN = 10;

function describeRepeats(facts: TableFacts, x: string, y: string): string {
  const subjects = readGroupFacts('box-plot', facts.rows, { x, y })?.subjects;
  return subjects?.isCertain && subjects.inAllGroups > 1 && subjects.inAllGroups * 2 >= subjects.total
    ? ` The same ${subjects.inAllGroups} entries of "${subjects.column}" are in every group, so their values belong together.` : '';
}

/** Compares the values of the groups in one of these columns. */
export function suggestForGroups(facts: TableFacts, groups: ColumnFacts[], namesFor: NamesFor): ShapeFigure[] {
  const measures = withRole(facts, 'measure');
  const others = measures.filter(({ name }) => !isTimeName(name));
  const x = preferred(groups, namesFor('box-plot').x);
  const y = preferred(others.length > 0 ? others : measures, namesFor('box-plot').y);
  if (!x || !y) return [];

  // These charts calculate from exact values, so a limit such as "<0.001" does not count.
  const exact = facts.rows.filter((row) => readLabel(row[x.name]) !== null && readNumber(row[y.name]) !== null);
  const counts = [...rollup(exact, (rows) => rows.length, (row) => readLabel(row[x.name])).values()];
  if (counts.length < 2 || Math.max(...counts) < 2) return [];
  const size = `"${x.name}" has ${counts.length} groups with ${formatRange(counts)} values${new Set(counts).size === 1 ? ' each' : ''} in "${y.name}".`;
  const box = { id: 'box-plot', reason: size + describeRepeats(facts, x.name, y.name), mappings: { x: x.name, y: y.name } };
  const violin = { id: 'violin-plot', reason: `${size} A violin shows the shape of their distribution.`, mappings: { group: x.name, value: y.name } };
  const bars = { id: 'bar-chart', reason: `Each bar can show the mean of "${y.name}" for one of the ${counts.length} groups, with an error.`, mappings: { x: x.name, y: y.name } };
  const usual = median(counts)!;
  const distributions = usual >= MANY_VALUES ? [violin, box] : usual >= FEWEST_FOR_VIOLIN ? [box, violin] : [box];

  const second = groups.length === 2 ? groups.find((column) => column !== x)! : undefined;
  const cells = second ? rowsByEntries(exact, [x.name, second.name]) : [];
  if (!second || cells.length < counts.length * second.entries.length) return [...distributions, bars];
  return [
    { id: 'bar-chart', reason: `"${x.name}" (${counts.length}) and "${second.name}" (${second.entries.length}) divide the values of "${y.name}" into ${cells.length} groups. Only bars can show both columns.`, mappings: { x: x.name, group: second.name, y: y.name } },
    ...distributions,
  ];
}
