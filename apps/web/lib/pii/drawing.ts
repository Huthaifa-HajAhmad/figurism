import type { CanvasData } from '@/components/charts/pedigree/types';
import { detectPii } from './detector';
import type { PiiMatch } from './types';

/** The column number of findings that are not in the table, but in the drawing of a family tree. */
export const DRAWING_TEXT = -1;

/** Looks for personal data in the texts that a family tree shows next to and inside its symbols. */
export function scanDrawing(drawing: CanvasData | undefined): PiiMatch[] {
  if (!drawing) return [];
  const texts = [
    ...(drawing.annotations ?? []).map((annotation) => annotation.text),
    ...drawing.nodes.map((node) => node.insideText),
  ];
  // The word "label" in the name makes the scan look for names of people as well.
  const { matches } = detectPii(['Label in the drawing'], texts.map((text) => [text]));
  return matches.map((match) => ({ ...match, columnIndex: DRAWING_TEXT }));
}
