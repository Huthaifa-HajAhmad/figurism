import type { EditorTab } from './TabBar';

/** The settings that belong to a part of the drawing. The parts have these names in every chart. */
const PARTS: [EditorTab, string][] = [
  ['axes', '.x-axis, .y-axis, .axis-title'],
  ['annotations', '.threshold, .figurism-annotations-layer'],
];

/** The part of the figure that the user pressed. Null means empty paper. */
export function findPart(target: Element): EditorTab | null {
  const svg = target.closest('svg[data-figure]');
  if (!svg || target === svg) return null;
  const named = PARTS.find(([, selector]) => target.closest(selector));
  if (named) return named[0];
  // Lines behind the data, notes and titles are neither marks nor parts with their own settings.
  return target.closest('text, .grid') ? null : 'marks';
}

/** An example of a part in the drawing, to put its settings beside it. */
export function findPartElement(canvas: Element | null, part: EditorTab): Element | null {
  const selector = PARTS.find(([name]) => name === part)?.[1];
  return selector ? canvas?.querySelector(selector) ?? null : null;
}
