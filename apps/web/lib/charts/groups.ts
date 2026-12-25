import { group } from 'd3';
import { readBars } from './bars';
import { readMeasurement } from './limits';
import { countChanges, MOST_KINDS } from './oncoprint';
import { createXReader, findXKind, readLinePoints } from './line-points';
import { hasBothResults, readScoreGroups } from './roc';
import { parseEvents } from './events';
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
  'embedding-plot': { slots: ['color'], numbers: ['dim1', 'dim2'], drawsLimits: true },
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

/** A ROC curve that is calculated from scores needs patients with and without the event. */
const scoredGroups = (data: Row[], { score, outcome, group: model }: Record<string, string>) =>
  readScoreGroups(data, { score, outcome, group: model }).filter(hasBothResults).map(({ name }) => name).filter((name) => name !== '');

/** With percentages in place of rates, the chart shows only a message. */
const holdsRates = (data: Row[], { fpr, tpr }: Record<string, string>) =>
  data.every((row) => [row[fpr], row[tpr]].map(readNumber).every((value) => value === null || (value >= 0 && value <= 1)));

/** An oncoprint has a color for each kind of change. One cell can name several. With too many kinds, it draws nothing. */
function changeKinds(data: Row[], { sample, gene, change }: Record<string, string>): string[] {
  const { kinds } = sample && gene && change ? countChanges(data, { sample, gene, change }) : { kinds: [] };
  return kinds.length > MOST_KINDS ? [] : kinds;
}

/** The names of a column, in the order of the data. */
const namesOf = (rows: Row[], column: string) => [...new Set(rows.map((row) => readLabel(row[column])).filter((name) => name !== null))];

/** The rows that a chart draws. */
function drawnRows(templateId: string, data: Row[], mappings: Record<string, string>): Row[] {
  const source = GROUP_SOURCES[templateId];
  const events = mappings.event ? parseEvents(data.map((row) => row[mappings.event])) : [];
  const read = source.drawsLimits ? readMeasurement : readNumber;
  const isDrawn = (row: Row) =>
    source.numbers.every((slot) => read(row[mappings[slot]]) !== null) &&
    (source.names ?? []).every((slot) => readLabel(row[mappings[slot]]) !== null) &&
    !(source.isPositive && source.numbers.some((slot) => readNumber(row[mappings[slot]])! < 0));
  return data.filter((row, i) => isDrawn(row) && events[i] !== null);
}

/** The group names that a chart really shows, in the order of the data. */
export function chartGroups(templateId: string, data: Row[], mappings: Record<string, string>): string[] {
  if (templateId === 'line-chart') return lineGroups(data, mappings);
  if (templateId === 'oncoprint') return changeKinds(data, mappings);
  const slot = coloredSlot(templateId, mappings);
  // Without events there is no survival curve.
  if (!slot || (templateId === 'kaplan-meier' && !mappings.event)) return [];
  if (templateId === 'roc-curve' && mappings.score && mappings.outcome) return scoredGroups(data, mappings);
  if (templateId === 'roc-curve' && !holdsRates(data, mappings)) return [];
  return namesOf(drawnRows(templateId, data, mappings), mappings[slot]);
}

/**
 * The names in the order in which the chart gives them colors, before the user puts them in another order.
 * Some charts read their data in another order, or count a name that they do not draw.
 */
export function namesInColorOrder(templateId: string, data: Row[], mappings: Record<string, string>): string[] {
  const { x, y, group: groupColumn } = mappings;
  // Bars stand together by category, so a group of the first category comes first.
  if (templateId === 'bar-chart' && coloredSlot(templateId, mappings) === 'group') return [...new Set(readBars(data, { x, y, group: groupColumn }).map((bar) => bar.group))];
  if (templateId === 'radar-comparison') return namedRoles(templateId, data, mappings).find(({ hasColors }) => hasColors)?.names ?? [];
  return chartGroups(templateId, data, mappings);
}

/** A summary of fewer values says little about how they are spread. */
export const SMALL_GROUP = 10;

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

/** A role of the chart that holds names, such as the categories of a bar chart. */
export interface NamedRole {
  slot: string;
  column: string;
  names: string[];
  /** True when each name has its own colour. */
  hasColors: boolean;
}

/** Roles with names, besides the one with the colours. */
const OTHER_NAMES: Record<string, string> = { 'bar-chart': 'x', 'composition-breakdown': 'category' };

/** The slot whose names have the colours of the chart. */
export function coloredSlot(templateId: string, mappings: Record<string, string>): string | undefined {
  if (templateId === 'line-chart') return 'color';
  if (templateId === 'oncoprint') return 'change';
  const colored = GROUP_SOURCES[templateId]?.slots.find((slot) => mappings[slot]);
  const other = OTHER_NAMES[templateId];
  // One column for both roles has one order.
  return colored && other && mappings[other] === mappings[colored] ? other : colored;
}

/** The names that the user can put in order, in the order of the data. */
export function namedRoles(templateId: string, data: Row[], mappings: Record<string, string>): NamedRole[] {
  const colored = coloredSlot(templateId, mappings);
  const groups = chartGroups(templateId, data, mappings);
  if (!colored || groups.length === 0) return [];
  // A radar chart keeps the place and the colour of a group without values, and says so in the legend.
  const names = templateId === 'radar-comparison' ? namesOf(data, mappings[colored]) : groups;
  const role = { slot: colored, column: mappings[colored], names, hasColors: true };
  const other = OTHER_NAMES[templateId];
  if (!other || other === colored || !mappings[other]) return [role];
  const rows = drawnRows(templateId, data, mappings).filter((row) => readLabel(row[mappings[colored]]) !== null);
  const otherNames = namesOf(rows, mappings[other]);
  return [{ slot: other, column: mappings[other], names: otherNames, hasColors: false }, role];
}
