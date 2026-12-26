import { ascending, extent, quantileSorted } from 'd3';
import { axisOfSlot, canUseLogScale } from '@/lib/charts/chart-kind';
import { readPathways, readRatio, USUAL_PATHWAYS } from '@/lib/charts/enrichment';
import { namedRoles, SMALL_GROUP, smallestGroupSize, type NamedRole } from '@/lib/charts/groups';
import { isLimit, readMeasurement } from '@/lib/charts/limits';
import { findXKind } from '@/lib/charts/line-points';
import { findNaturalOrder, type NaturalOrder } from '@/lib/charts/natural-order';
import { holdsLogarithms, readLabel, readNumber, type Row } from '@/lib/charts/values';
import type { EditorStyles } from '@/lib/figures/types';
import { toWords } from '@/lib/templates/column-words';

/** A setting that would show the data better. The user decides, and nothing is wrong without it. */
export interface SettingSuggestion {
  /** It holds the column, so another column gets a suggestion of its own. */
  id: string;
  name: string;
  /** Facts from the table. */
  reason: string;
  /** The text of the button. */
  action: string;
  styles: EditorStyles;
}

/** What the table says about the settings of a chart, before the choices of the user are considered. */
export interface SettingFacts {
  chartType: string;
  /** Number axes whose values cover several powers of ten. */
  wideAxes: { axis: 'x' | 'y'; column: string; smallest: number; largest: number }[];
  /** Names that stand in another order than readers expect. */
  orders: (NamedRole & { natural: NaturalOrder })[];
  smallestGroup: number | null;
}

/** The largest value is at least this many times the smallest one. */
const WIDE = 1000;
/** The same without the 5% at each end, because one value near 0 does not make an axis hard to read. */
const WIDE_MIDDLE = 100;
/** With fewer different values, there is little to spread out. */
const FEWEST_VALUES = 4;

/** "log10_titer" and "lfc" hold logarithms already. */
const isLogarithm = (column: string) => holdsLogarithms(column) || toWords(column).some((word) => /^(lfc|ln|log(\d.*)?)$/.test(word));

/** A violin and a line without the name of their group are left out. When no row has one, a line chart draws a single line, and a violin plot draws nothing. */
function withGroupName(chartType: string, data: Row[], { group, color }: Record<string, string>): Row[] {
  const column = { 'violin-plot': group, 'line-chart': color }[chartType];
  const named = column ? data.filter((row) => readLabel(row[column]) !== null) : [];
  return named.length > 0 || chartType === 'violin-plot' ? named : data;
}

/**
 * The exact values that the chart draws on an axis. The real value behind a limit such as "<0.1" is not known, so it cannot say how wide the axis is.
 * An empty list means that a log scale does not work.
 */
function readDrawnValues(chartType: string, axis: 'x' | 'y', table: Row[], mappings: Record<string, string>, mostPathways = USUAL_PATHWAYS): number[] {
  const data = withGroupName(chartType, table, mappings);
  if (chartType === 'enrichment-dot-plot') {
    const { pathway, ratio, size, significance } = mappings;
    // The user can show more pathways later, so none of them can be 0.
    if (!pathway || data.some((row) => (readRatio(row[ratio]) ?? 1) <= 0)) return [];
    return readPathways(data, { pathway, ratio, size: size || undefined, significance: significance || undefined }, mostPathways).pathways
      .filter(({ row }) => !isLimit(row[ratio])).map((found) => found.ratio);
  }
  const placed = Object.entries(mappings).flatMap(([slot, column]) => {
    const own = axisOfSlot(slot);
    return column && own ? [{ column, isWanted: own === axis, isNumber: chartType === 'scatter-plot' || (chartType === 'line-chart' && own === 'y') }] : [];
  });
  const column = placed.find(({ isWanted }) => isWanted)!.column;
  if (chartType === 'line-chart' && axis === 'x' && findXKind(data.map((row) => row[column])) !== 'number') return [];
  const drawn = data.filter((row) => placed.every((other) => other.column === column || (other.isNumber ? readMeasurement(row[other.column]) : readLabel(row[other.column])) !== null));
  if (drawn.some((row) => (readMeasurement(row[column])?.value ?? 1) <= 0)) return [];
  return drawn.map((row) => readNumber(row[column])).filter((value) => value !== null);
}

function findWideAxis(axis: 'x' | 'y', column: string, values: number[]) {
  if (isLogarithm(column)) return [];
  const [smallest, largest] = extent(values);
  if (smallest === undefined || largest === undefined || smallest <= 0 || largest / smallest < WIDE || new Set(values).size < FEWEST_VALUES) return [];
  const sorted = values.sort(ascending);
  return quantileSorted(sorted, 0.95)! / quantileSorted(sorted, 0.05)! >= WIDE_MIDDLE ? [{ axis, column, smallest, largest }] : [];
}

function findOrder(role: NamedRole) {
  const natural = findNaturalOrder(role.names);
  return natural && natural.order.some((name, i) => name !== role.names[i]) ? [{ ...role, natural }] : [];
}

/** Reads the table once. It is separate from the settings, because a large table takes time and a slider moves fast. */
export function readSettingFacts(chartType: string, data: Row[], mappings: Record<string, string>, mostPathways?: number): SettingFacts {
  return {
    chartType,
    wideAxes: Object.entries(mappings).flatMap(([slot, column]) => {
      const axis = axisOfSlot(slot);
      return column && axis && canUseLogScale(chartType, axis) ? findWideAxis(axis, column, readDrawnValues(chartType, axis, data, mappings, mostPathways)) : [];
    }),
    orders: namedRoles(chartType, data, mappings).flatMap(findOrder),
    smallestGroup: smallestGroupSize(chartType, data, mappings),
  };
}

const shortNumber = (value: number) => String(Number(value.toPrecision(3)));
const shortList = (names: string[]) => (names.length > 5 ? `${names.slice(0, 4).join(', ')}, … ${names.at(-1)}` : names.join(', '));

const suggestLogAxes = ({ wideAxes }: SettingFacts, styles: EditorStyles): SettingSuggestion[] =>
  wideAxes
    // A limit of the user at 0 has no logarithm.
    .filter(({ axis }) => styles[`${axis}Scale`] === undefined && ![styles[`${axis}Min`], styles[`${axis}Max`]].some((limit) => limit !== undefined && limit <= 0))
    .map(({ axis, column, smallest, largest }) => ({
      id: `log-${axis}:${column}`,
      name: `Log scale for the ${axis} axis`,
      reason: `"${column}" goes from ${shortNumber(smallest)} to ${shortNumber(largest)}, and the largest value is ${Number((largest / smallest).toPrecision(2)).toLocaleString('en-US')} times the smallest. ` +
        'On a linear axis, the small values lie on top of each other.',
      action: 'Use a log scale',
      styles: { [`${axis}Scale`]: 'log' },
    }));

export const orderSuggestionId = (slot: string, column: string) => `order-${slot}:${column}`;

const suggestOrders = ({ orders }: SettingFacts, { nameOrder }: EditorStyles): SettingSuggestion[] =>
  orders.filter(({ slot }) => !nameOrder?.[slot]?.length).map(({ slot, column, names, natural: { order, control, isSorted } }) => ({
    id: orderSuggestionId(slot, column),
    name: `Order of "${column}"`,
    reason: [
      control && `"${control}" looks like the group that the others are compared with, and readers expect it first.`,
      isSorted && `${control ? 'The other names' : 'The names'} have an order of their own.`,
      `The figure shows ${shortList(names)}. Better: ${shortList(order)}.`,
    ].filter(Boolean).join(' '),
    action: 'Use this order',
    styles: { nameOrder: { ...nameOrder, [slot]: order } },
  }));

function suggestPoints({ chartType, smallestGroup }: SettingFacts, { showPoints }: EditorStyles): SettingSuggestion[] {
  if (showPoints !== undefined || smallestGroup === null || smallestGroup >= SMALL_GROUP) return [];
  return [{
    id: `points:${chartType}`,
    name: 'Show the single values',
    reason: `The smallest group has ${smallestGroup} ${smallestGroup === 1 ? 'value' : 'values'}. A summary hides how few there are, and many journals ask for the single values of small groups.`,
    action: 'Show every value',
    styles: { showPoints: true },
  }];
}

/** Settings that fit the table better. It never suggests against a choice of the user, or what the user dismissed. */
export function suggestSettings(facts: SettingFacts, styles: EditorStyles): SettingSuggestion[] {
  return [...suggestOrders(facts, styles), ...suggestLogAxes(facts, styles), ...suggestPoints(facts, styles)]
    .filter(({ id }) => !styles.dismissedSuggestions?.includes(id));
}
