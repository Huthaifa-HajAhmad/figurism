import { CHART_COLORS } from "@/components/charts/chart-frame";
import { breakIntoLines, textWidth } from "@/components/charts/chart-notes";
import { chartGroups, coloredSlot } from "@/lib/charts/groups";
import { unitsPerPixel } from "@/lib/charts/print-scale";
import { entryOf, orderNames } from "@/lib/charts/name-order";
import { distinctColors } from "@/lib/color/distinct-colors";
import type { CompositePanelSlot } from "@/lib/figures/types";

export interface SharedLegend {
  /** The place of each group. x and y are the top left corner of the item, in the units of the charts. */
  items: { label: string; lines: string[]; color: string; x: number; y: number }[];
  /** The height in pixels. */
  height: number;
  unitsPerPixel: number;
  /** The colour of each group, for the panels. */
  colors: Record<string, string>;
  /** True when there are more groups than clearly different colours. The legend is then not clear. */
  hasRepeatedColors: boolean;
}

export const LEGEND_FONT_SIZE = 11;
export const LEGEND_MARK_SIZE = 10;
const ROW_HEIGHT = 18;
/** The distance between the lines of a name that is wider than the figure. */
export const LEGEND_LINE_HEIGHT = 14;
const SPACE_BETWEEN = 18;

interface PlacedLabel {
  label: string;
  lines: string[];
  width: number;
}

/** Fills rows from left to right and starts a new row when the next item does not fit. */
function fillRows(labels: string[], width: number): PlacedLabel[][] {
  const rows: PlacedLabel[][] = [[]];
  let used = 0;
  for (const label of labels) {
    const lines = breakIntoLines(label, width - LEGEND_MARK_SIZE - 6, textWidth(["m"], LEGEND_FONT_SIZE));
    const itemWidth = LEGEND_MARK_SIZE + 6 + textWidth(lines, LEGEND_FONT_SIZE) + SPACE_BETWEEN;
    if (used > 0 && used + itemWidth > width) {
      rows.push([]);
      used = 0;
    }
    rows[rows.length - 1].push({ label, lines, width: itemWidth });
    used += itemWidth;
  }
  return rows;
}

/**
 * One legend for all panels. The names come from the data of the panels, and a name has the same
 * colour everywhere. Without that, one legend could not explain several charts.
 * Without a palette, the colours of the first panel with groups are used. A heatmap has colours for numbers, not for groups.
 */
export function createSharedLegend(panels: CompositePanelSlot[], palette: string[] | undefined, pixelWidth: number, journalPreset?: string): SharedLegend | null {
  const scale = unitsPerPixel(journalPreset);
  const width = pixelWidth * scale;
  const withGroups = [...panels]
    .sort((a, b) => a.slotIndex - b.slotIndex)
    .map(({ templateId, data, columnMappings, styles }) => ({
      groups: orderNames(chartGroups(templateId, data, columnMappings), styles.nameOrder?.[coloredSlot(templateId, columnMappings) ?? ""]),
      colors: styles.colors,
      ownColors: styles.ownColors,
    }))
    .filter(({ groups }) => groups.length > 0);
  const labels = [...new Set(withGroups.flatMap(({ groups }) => groups))];
  if (labels.length === 0) return null;

  const available = distinctColors(palette ?? withGroups.find(({ colors }) => colors?.length)?.colors ?? CHART_COLORS);
  // The user chose these colours for single groups. The first panel decides when two panels differ.
  const chosen = [...withGroups].reverse().flatMap((panel) => Object.entries(panel.ownColors ?? {}).filter(([name]) => panel.groups.includes(name)));
  const ownColors = Object.fromEntries(chosen);
  const colors = Object.fromEntries(labels.map((label, i) => [label, entryOf(ownColors, label) ?? available[i % available.length]]));
  let top = 8;
  const items = fillRows(labels, width).flatMap((row) => {
    const rowWidth = row.reduce((sum, item) => sum + item.width, -SPACE_BETWEEN);
    let x = Math.max(0, (width - rowWidth) / 2);
    const y = top;
    top += ROW_HEIGHT + (Math.max(...row.map(({ lines }) => lines.length)) - 1) * LEGEND_LINE_HEIGHT;
    return row.map(({ label, lines, width: itemWidth }) => {
      const item = { label, lines, color: colors[label], x, y };
      x += itemWidth;
      return item;
    });
  });
  return { items, height: (top + 4) / scale, unitsPerPixel: scale, colors, hasRepeatedColors: labels.length > available.length };
}
