import { max } from "d3";
import { describeGroups } from "@/lib/charts/describe-chart";
import type { ChartText } from "./chart-description";

/** The height of one line of a note, and a careful guess of the width of one letter, in pixels. */
export const NOTE_LINE = 12;
const LETTER_WIDTH = 6;

/** A rough width of text in pixels. The browser can only measure text that is already on screen. */
export function textWidth(texts: string[], fontSize = 11): number {
  return (max(texts, (text) => text.length) ?? 0) * fontSize * 0.6;
}

/** The parts of a text that stay in one line. There is no break around "=", so that "n = 48" stays together. */
export const splitWords = (text: string) => text.split(/(?<!=) (?!=)/);

/**
 * Breaks a text into lines between its words. SVG text has no line breaks of its own.
 * A word that is wider than a line, such as a long name with "_", is broken where the line ends.
 */
export function breakIntoLines(text: string, width: number, letterWidth = LETTER_WIDTH): string[] {
  const lines: string[] = [];
  for (const word of splitWords(text)) {
    const longer = lines.length > 0 ? `${lines[lines.length - 1]} ${word}` : word;
    if (lines.length === 0 || longer.length * letterWidth > width) lines.push(word);
    else lines[lines.length - 1] = longer;
    const fitting = Math.max(1, Math.floor(width / letterWidth));
    while (lines[lines.length - 1].length > fitting) {
      const tooLong = lines.pop()!;
      lines.push(tooLong.slice(0, fitting), tooLong.slice(fitting));
    }
  }
  return lines;
}

const asSentence = (text: string) => (/[.!?]$/.test(text) ? text : `${text}.`);

/**
 * The text alternative of a chart after it was drawn. It repeats the notes in the figure, such as the number of
 * rows that are left out, and the comparisons above brackets. When a message stands in place of the chart, only this message is read.
 */
export function describeDrawing(svg: SVGSVGElement, { name, description }: ChartText, drawnGroups: string[] = []): string {
  const message = svg.querySelector(".message")?.textContent;
  if (message) return `${name} ${asSentence(message)}`;
  const notes = [...svg.querySelectorAll<SVGTextElement>(".note")].map((note) => note.dataset.text ?? note.textContent!);
  const comparisons = [...svg.querySelectorAll<SVGTextElement>(".annotation-bracket text")].map((label) => label.dataset.text!);
  return [description, describeGroups(drawnGroups), ...[...notes, ...comparisons].map(asSentence)].filter(Boolean).join(" ");
}
