import { textWidth } from "@/components/charts/chart-notes";
import { chartGroups } from "@/lib/charts/groups";
import { distinctColors } from "@/lib/color/distinct-colors";
import type { CompositePanelSlot } from "@/lib/figures/types";

export interface SharedLegend {
  /** The place of each group. x and y are the top left corner of the item. */
  items: { label: string; color: string; x: number; y: number }[];
  height: number;
  /** The colour of each group, for the panels. */
  colors: Record<string, string>;
  /** True when there are more groups than clearly different colours. The legend is then not clear. */
  hasRepeatedColors: boolean;
}

export const LEGEND_FONT_SIZE = 11;
export const LEGEND_MARK_SIZE = 10;
const LINE_HEIGHT = 18;
const SPACE_BETWEEN = 18;

/** Fills lines from left to right and starts a new line when the next item does not fit. */
function breakIntoLines(labels: string[], width: number): { label: string; width: number }[][] {
  const lines: { label: string; width: number }[][] = [[]];
  let used = 0;
  for (const label of labels) {
    const itemWidth = LEGEND_MARK_SIZE + 6 + textWidth([label], LEGEND_FONT_SIZE) + SPACE_BETWEEN;
    if (used > 0 && used + itemWidth > width) {
      lines.push([]);
      used = 0;
    }
    lines[lines.length - 1].push({ label, width: itemWidth });
    used += itemWidth;
  }
  return lines;
}

/**
 * One legend for all panels. The names come from the data of the panels, and a name has the same
 * colour everywhere. Without that, one legend could not explain several charts.
 */
export function createSharedLegend(panels: CompositePanelSlot[], palette: string[], width: number): SharedLegend | null {
  const inOrder = [...panels].sort((a, b) => a.slotIndex - b.slotIndex);
  const labels = [...new Set(inOrder.flatMap((panel) => chartGroups(panel.templateId, panel.data, panel.columnMappings)))];
  if (labels.length === 0) return null;

  const available = distinctColors(palette);
  const colors = Object.fromEntries(labels.map((label, i) => [label, available[i % available.length]]));
  const lines = breakIntoLines(labels, width);
  const items = lines.flatMap((line, lineIndex) => {
    const lineWidth = line.reduce((sum, item) => sum + item.width, -SPACE_BETWEEN);
    let x = Math.max(0, (width - lineWidth) / 2);
    return line.map(({ label, width: itemWidth }) => {
      const item = { label, color: colors[label], x, y: 8 + lineIndex * LINE_HEIGHT };
      x += itemWidth;
      return item;
    });
  });
  return { items, height: 12 + lines.length * LINE_HEIGHT, colors, hasRepeatedColors: labels.length > available.length };
}
