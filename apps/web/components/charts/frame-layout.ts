import type { EditorStyles } from "@/lib/figures/types";
import { legendRoom, placeAbove, placeBeside, SMALLEST_PLOT, type LegendItem, type LegendPlace } from "./chart-legend";
import { breakIntoLines, NOTE_LINE } from "./chart-notes";

/** The places of everything around the plot, in pixels. */
export interface FrameLayout {
  innerWidth: number;
  innerHeight: number;
  margin: { top: number; right: number; bottom: number; left: number };
  /** The space for the figure title, at the top. Notes and other marks between the title and the plot come below it. */
  titleHeight: number;
  /** The place of each legend item, measured from the upper left corner of the plot. */
  legend: LegendPlace[];
  /** Short explanations above the plot, each one broken into lines. */
  notes: { text: string; lines: string[] }[];
}

export interface NeededSpace {
  top?: number;
  right?: number;
  left?: number;
  bottom?: number;
  /** Short explanations above the plot, for example which error the bars show. Empty texts are skipped. */
  notes?: string[];
  /** The names and colours of the groups. The legend stands on the right side, or above the plot when there is too little room. */
  legend?: LegendItem[];
  /** True puts the legend above the plot, even when there is room at the side. */
  isLegendAbove?: boolean;
}

/** An UpSet plot has no numbers below the plot, so it needs less room there than other charts. */
export const UPSET_BOTTOM_MARGIN = 30;

/** Divides a figure into the plot and the space around it. "needed" is the space that labels need, even if the user set a smaller margin. */
export function layoutFrame(size: { width: number; height: number }, styles: EditorStyles | undefined, needed: NeededSpace): FrameLayout {
  const titleHeight = styles?.marginTop ?? 45;
  const margin = {
    top: Math.max(titleHeight, needed.top ?? 0),
    right: Math.max(styles?.marginRight ?? 30, needed.right ?? 0),
    bottom: Math.max(styles?.marginBottom ?? 55, needed.bottom ?? 0),
    left: Math.max(styles?.marginLeft ?? 65, needed.left ?? 0),
  };
  const legend = needed.legend ?? [];
  const roomBeside = needed.isLegendAbove ? 0 : legendRoom(legend, size.width, margin.left);
  margin.right = Math.max(margin.right, roomBeside);
  // Long labels in a small thumbnail must not use up the whole chart.
  const innerWidth = Math.max(size.width * SMALLEST_PLOT, size.width - margin.left - margin.right);
  margin.left = Math.min(margin.left, size.width - innerWidth);
  const notes = [styles?.dataNote ?? "", ...(needed.notes ?? [])].filter(Boolean).map((text) => ({ text, lines: breakIntoLines(text, margin.left + innerWidth - 8) }));
  // One line fits between the title and the plot. More lines move the plot down.
  margin.top += Math.max(0, notes.flatMap(({ lines }) => lines).length - 1) * NOTE_LINE;
  const above = roomBeside === 0 ? placeAbove(legend, size.width) : { places: [], height: 0 };
  margin.top += above.height;
  const innerHeight = Math.max(20, size.height - margin.top - margin.bottom);
  return {
    innerWidth,
    innerHeight,
    margin,
    titleHeight,
    notes,
    legend: roomBeside > 0
      ? placeBeside(legend, innerWidth, innerHeight + margin.bottom)
      : above.places.map((place) => ({ ...place, x: place.x - margin.left, y: place.y - above.height })),
  };
}
