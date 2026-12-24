import type * as d3 from "d3";
import type { Row } from "@/lib/charts/values";

/**
 * Remembers which table row a mark shows. The information stays outside of the drawing,
 * so an exported figure contains nothing about it.
 */
const rowOfMark = new WeakMap<Element, Row>();

export const connectMark = (mark: Element, row: Row) => void rowOfMark.set(mark, row);

/** Connects marks that were drawn in the order of these rows. */
export function connectMarks<Mark extends d3.BaseType>(marks: d3.Selection<Mark, any, any, any>, rows: Row[]) {
  marks.nodes().forEach((mark, index) => connectMark(mark as unknown as Element, rows[index]));
}

/** The row of the mark that the user points at, or of the mark around it. */
export function findRow(target: Element): Row | null {
  for (let element: Element | null = target; element; element = element.parentElement) {
    const row = rowOfMark.get(element);
    if (row) return row;
  }
  return null;
}

/** All marks inside an element, with the row of each one. */
export function findMarks(drawing: Element): Map<Row, Element> {
  const marks = [...drawing.querySelectorAll("*")].flatMap((element): [Row, Element][] => {
    const row = rowOfMark.get(element);
    return row ? [[row, element]] : [];
  });
  return new Map(marks);
}

/** A line for a limit that the user can move in the figure. */
export interface MovableLimit {
  setting: "thresholdX" | "thresholdY";
  /** The value of the axis at a place inside the plot. */
  valueAt: (point: { x: number; y: number }) => number;
}

const limitOfLine = new WeakMap<Element, MovableLimit>();

export const connectLimit = (line: d3.Selection<SVGLineElement, any, any, any>, limit: MovableLimit) =>
  void limitOfLine.set(line.node()!, limit);

export const findLimit = (line: Element) => limitOfLine.get(line);
