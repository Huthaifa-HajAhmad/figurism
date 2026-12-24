import { breakIntoLines, textWidth } from "./chart-notes";

/** The distance between the lines of a name, for each unit of its font size. */
export const NAME_LINE = 1.15;

interface SideNames {
  fontSize: number;
  /** Each name, broken into lines. */
  lines: string[][];
  width: number;
  /** The number of names that lost their end. */
  shortened: number;
}

/**
 * Fits the names beside the rows of a chart. A name that is wider than the room gets several lines. When the row is too
 * low for them, all names get smaller, and only at the smallest size of the journal a name loses its end.
 */
export function fitSideNames(names: string[], room: { width: number; rowHeight: number }, wanted: number, smallest: number): SideNames {
  const breakAt = (fontSize: number) => names.map((name) => breakIntoLines(name, room.width, textWidth(["m"], fontSize)));
  const fits = (fontSize: number) => Math.max(...breakAt(fontSize).map((lines) => lines.length)) * fontSize * NAME_LINE <= room.rowHeight;
  const fontSize = [wanted, (wanted + smallest) / 2].find((size) => size >= smallest && fits(size)) ?? smallest;
  const most = Math.max(1, Math.floor(room.rowHeight / (fontSize * NAME_LINE)));
  const whole = breakAt(fontSize);
  const lines = whole.map((parts) => (parts.length <= most ? parts : [...parts.slice(0, most - 1), `${parts[most - 1].slice(0, -1).trimEnd()}…`]));
  return { fontSize, lines, width: textWidth(lines.flat(), fontSize), shortened: whole.filter((parts) => parts.length > most).length };
}
