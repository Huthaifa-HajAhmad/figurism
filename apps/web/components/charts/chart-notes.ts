import type { ChartText } from "./chart-description";

/** The height of one line of a note, and a careful guess of the width of one letter, in pixels. */
export const NOTE_LINE = 12;
const LETTER_WIDTH = 6;

/** Breaks a text into lines between its words. SVG text has no line breaks of its own. */
export function breakIntoLines(text: string, width: number): string[] {
  const lines: string[] = [];
  for (const word of text.split(" ")) {
    const longer = lines.length > 0 ? `${lines[lines.length - 1]} ${word}` : word;
    if (lines.length === 0 || longer.length * LETTER_WIDTH > width) lines.push(word);
    else lines[lines.length - 1] = longer;
  }
  return lines;
}

const asSentence = (text: string) => (/[.!?]$/.test(text) ? text : `${text}.`);

/**
 * The text alternative of a chart after it was drawn. It repeats the notes in the figure, such as the number of
 * rows that are left out. When a message stands in place of the chart, only this message is read.
 */
export function describeDrawing(svg: SVGSVGElement, { name, description }: ChartText): string {
  const message = svg.querySelector(".message")?.textContent;
  if (message) return `${name} ${asSentence(message)}`;
  const notes = [...svg.querySelectorAll<SVGTextElement>(".note, .log-rank")].map((note) => note.dataset.text ?? note.textContent!);
  return [description, ...notes.map(asSentence)].join(" ");
}
