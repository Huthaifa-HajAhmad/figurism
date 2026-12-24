import { readMeasurement } from './limits';
import { createXReader, findXKind, readLinePoints } from './line-points';
import { parseEvents } from './statistics';
import { readLabel, readNumber, type Row } from './values';

interface GroupSource {
  /** The slots that can hold the group, the most specific one first. */
  slots: string[];
  /** The slots that must hold a number. A row without it is not drawn. */
  numbers: string[];
  /** True when the chart also draws limits such as "<0.001". */
  drawsLimits?: boolean;
}

/** The charts that give every group its own colour. */
const GROUP_SOURCES: Record<string, GroupSource> = {
  'bar-chart': { slots: ['group', 'x'], numbers: ['y'] },
  'box-plot': { slots: ['x'], numbers: ['y'] },
  'violin-plot': { slots: ['group'], numbers: ['value'] },
  'scatter-plot': { slots: ['color'], numbers: ['x', 'y'], drawsLimits: true },
  'kaplan-meier': { slots: ['group'], numbers: ['time'] },
  'roc-curve': { slots: ['group'], numbers: ['fpr', 'tpr'] },
  'radar-comparison': { slots: ['series'], numbers: ['value'] },
  'composition-breakdown': { slots: ['segment'], numbers: ['value'] },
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

  const events = mappings.event ? parseEvents(data.map((row) => row[mappings.event])) : [];
  const read = source.drawsLimits ? readMeasurement : readNumber;
  const drawn = data.filter(
    (row, i) => source.numbers.every((slot) => read(row[mappings[slot]]) !== null) && events[i] !== null
  );
  return [...new Set(drawn.map((row) => readLabel(row[groupColumn])).filter((name) => name !== null))];
}
