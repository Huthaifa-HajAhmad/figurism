import type * as d3 from "d3";

/** The parts of a drawing that the user can move with the mouse. As with the rows, nothing of this is in the drawing. */

/** A line for a limit, such as p = 0.05. */
export interface MovableLimit {
  setting: "thresholdX" | "thresholdY";
  /** The value of the axis at a place inside the plot. */
  valueAt: (point: { x: number; y: number }) => number;
}

/** A name that stands beside its point. */
export interface MovableName {
  /** The chart wrote the name itself (then this is the name), or the user added a pin (then this is its id). */
  owner: { name: string } | { pin: string };
  point: [x: number, y: number];
}

const limitOfLine = new WeakMap<Element, MovableLimit>();
const nameOfText = new WeakMap<Element, MovableName>();

export const connectLimit = (line: d3.Selection<SVGLineElement, any, any, any>, limit: MovableLimit) =>
  void limitOfLine.set(line.node()!, limit);

export const connectName = (text: d3.Selection<SVGTextElement, any, any, any>, name: MovableName) =>
  void nameOfText.set(text.node()!, name);

export const findLimit = (line: Element) => limitOfLine.get(line);
export const findName = (text: Element) => nameOfText.get(text);

/** All names of a drawing that can be moved. */
export const findNames = (drawing: Element) =>
  [...drawing.querySelectorAll("text")].flatMap((element) => {
    const name = nameOfText.get(element);
    return name ? [{ element, name }] : [];
  });
