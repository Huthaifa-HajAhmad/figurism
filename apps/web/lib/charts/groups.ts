import { group } from 'd3';
import { readBars } from './bars';
import { readMeasurement } from './limits';
import { createXReader, findXKind, readLinePoints } from './line-points';
import { parseEvents } from './statistics';
import { readLabel, readNumber, type Row } from './values';

interface GroupSource {
  /** The slots that can hold the group, the most specific one first. */
  slots: string[];
  /** Slots that must have a name, besides the group. */
  names?: string[];
  /** True when the chart leaves out numbers below 0. */
  isPositive?: boolean;
  /** The slots that must hold a number. A row without it is not drawn. */
  numbers: string[];
  /** True when the chart also draws limits such as "<0.001". */
  drawsLimits?: boolean;
}

/** The charts that give every group its own colour. */
const GROUP_SOURCES: Record<string, GroupSource> = {
  'bar-chart': { slots: ['group', 'x'], numbers: ['y'], names: ['x'] },
  'box-plot': { slots: ['x'], numbers: ['y'] },
  'violin-plot': { slots: ['group'], numbers: ['value'] },
  'scatter-plot': { slots: ['color'], numbers: ['x', 'y'], drawsLimits: true },
  'kaplan-meier': { slots: ['group'], numbers: ['time'], isPositive: true },
  'roc-curve': { slots: ['group'], numbers: ['fpr', 'tpr'] },
  'radar-comparison': { slots: ['series'], numbers: ['value'], names: ['axis'] },
  'composition-breakdown': { slots: ['segment'], numbers: ['value'], names: ['category'], isPositive: true },
};

/** A line chart leaves out limits when it shows means, so it reads its own points. */
function lineGroups(data: Row[], { x, y, color }: Record<string, string>): string[] {
  const xValues = data.map((row) => row[x]);
  const readX = createXReader(findXKind(xValues), xValues);
  const points = readX ? readLinePoints(data, readX, { x, y, group: color }).points : [];
  return [...new Set(points.map(({ group }) => group))].filter((name) => name !== '');
}

/** The group names that a chart really shows, in the order of the data. */
export function chartGroups(templateId: string, data: Row[], mappings: Record<string, string>): string[] {
  if (templateId === 'line-chart') return lineGroups(data, mappings);
  const source = GROUP_SOURCES[templateId];
  const groupColumn = source?.slots.map((slot) => mappings[slot]).find(Boolean);
  if (!groupColumn) return [];
  // Without events there is no survival curve.
  if (templateId === 'kaplan-meier' && !mappings.event) return [];

  const events = mappings.event ? parseEvents(data.map((row) => row[mappings.event])) : [];
  const read = source.drawsLimits ? readMeasurement : readNumber;
  const isDrawn = (row: Row) =>
    source.numbers.every((slot) => read(row[mappings[slot]]) !== null) &&
    (source.names ?? []).every((slot) => readLabel(row[mappings[slot]]) !== null) &&
    !(source.isPositive && source.numbers.some((slot) => readNumber(row[mappings[slot]])! < 0));
  const drawn = data.filter((row, i) => isDrawn(row) && events[i] !== null);
  return [...new Set(drawn.map((row) => readLabel(row[groupColumn])).filter((name) => name !== null))];
}

/** The number of values in the smallest group of a chart that shows only a summary of each group. Null for other charts. */
export function smallestGroupSize(templateId: string, data: Row[], mappings: Record<string, string>): number | null {
  const sizes = countValues(templateId, data, mappings);
  return sizes.length > 0 && sizes.some((size) => size > 1) ? Math.min(...sizes) : null;
}

function countValues(templateId: string, data: Row[], { x, y, group: groupColumn, value }: Record<string, string>): number[] {
  if (templateId === 'bar-chart') return readBars(data, { x, y, group: groupColumn }).map((bar) => bar.n);
  const columns = { 'box-plot': [x, y], 'violin-plot': [groupColumn, value] }[templateId];
  if (!columns) return [];
  const [nameColumn, valueColumn] = columns;
  const drawn = data.filter((row) => readLabel(row[nameColumn]) !== null && readNumber(row[valueColumn]) !== null);
  return [...group(drawn, (row) => readLabel(row[nameColumn])).values()].map((rows) => rows.length);
}
