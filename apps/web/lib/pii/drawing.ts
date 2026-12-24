import type { CanvasData } from '@/components/charts/pedigree/types';
import type { PiiMatch, PiiType } from './types';

/** The column number of findings that are not in the table, but in the drawing of a family tree. */
export const DRAWING_TEXT = -1;

const MAX_SAMPLES = 3;

/**
 * People write whole notes next to a symbol, such as "born 12.03.1980". So these patterns search inside a text,
 * while the patterns for tables compare a whole cell. The first type that fits wins.
 */
const PATTERNS: [PiiType, RegExp][] = [
  ['EMAIL', /[^\s@]+@[^\s@]+\.[^\s@]+/],
  ['MEDICAL_RECORD_NUMBER', /\bMRN\W*\d{4,}/i],
  ['DATE', /(?<!\d)(?:\d{1,2}[-/.]\d{1,2}[-/.](?:\d{4}|\d{2})|\d{4}[-/.]\d{1,2}[-/.]\d{1,2})(?!\d)/],
  // At least eight digits. Numbers of variants and genome positions follow a letter, "_" or ":".
  ['PHONE', /(?<![\w:.])\+?\(?\d(?:[\s()-]*\d){7,}(?![\w.])/],
  // "Jane Doe", "Doe, Jane", "JANE DOE" or "Mary O'Brien". This also fits "Long QT": asking once too often does no harm.
  ['NAME', /\p{Lu}[\p{L}.'’-]+(?:,?\s+|-)\p{Lu}[\p{L}.'’-]+/u],
  ['FREE_TEXT', /^(?=(?:\S+\s+){5})[\s\S]{40,}$/],
];

/** The texts that a family tree shows next to and inside its symbols. */
export const textsOfDrawing = (drawing: CanvasData | undefined): string[] => [
  ...(drawing?.annotations ?? []).map((annotation) => annotation.text),
  ...(drawing?.nodes ?? []).map((node) => node.insideText),
].map((text) => String(text ?? ''));

/** Looks for personal data in the texts that a family tree shows next to and inside its symbols. */
export function scanDrawing(drawing: CanvasData | undefined): PiiMatch[] {
  const texts = textsOfDrawing(drawing);

  // The user decides about the drawing as a whole, so one finding is enough.
  const found = PATTERNS.find(([, pattern]) => texts.some((text) => pattern.test(text)));
  if (!found) return [];
  const [piiType, pattern] = found;
  return [{
    columnIndex: DRAWING_TEXT,
    columnName: 'Texts in the drawing',
    piiType,
    confidence: 0.7,
    detectionMethod: 'value_pattern',
    sampleMatches: texts.filter((text) => pattern.test(text)).slice(0, MAX_SAMPLES),
    recommendation: 'flag_for_review',
  }];
}
