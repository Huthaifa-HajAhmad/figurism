import { findTopRows } from '@/lib/charts/top-rows';
import { readLabel, type Row } from '@/lib/charts/values';
import type { FigureAnnotation } from '@/lib/figures/types';

const PIN_STYLE = { color: '#0D7377', fontSize: 11 };
const TEXT_STYLE = { color: '#1F2937', fontSize: 12 };

export interface BracketDraft {
  group1: string;
  group2: string;
  label: string;
  /** True when the user types the label although a test is chosen. */
  isTyped?: boolean;
  elevation: number;
}

export interface TextDraft {
  text: string;
  xPercent: number;
  yPercent: number;
}

/** The different labels of a column, without empty cells. */
export function uniqueLabels(data: Row[], column: string): string[] {
  return [...new Set(data.map((row) => readLabel(row[column])).filter((label) => label !== null))];
}

/** Without a label from the user, the chart writes the p-value of the chosen test above the bracket. */
export function createBracket({ group1, group2, label, elevation }: BracketDraft, isCalculated = false): FigureAnnotation {
  return {
    id: `bracket_${Date.now()}`,
    type: 'bracket',
    group1,
    group2,
    yElevation: elevation,
    ...(isCalculated ? { label: '', isCalculated } : { label: label.trim() }),
    ...TEXT_STYLE,
  };
}

/**
 * Pins for the three most striking rows that have a label.
 * They alternate between right and left, so the labels overlap less.
 */
export function createOutlierPins(data: Row[], valueColumn: string, labelColumn: string): FigureAnnotation[] {
  const labelled = data.filter((row) => readLabel(row[labelColumn]) !== null);
  return findTopRows(labelled, valueColumn, 3).map((row, index) => ({
    id: `pin_${Date.now()}_${index}`,
    type: 'callout',
    featureId: String(row[labelColumn]),
    dx: index % 2 === 0 ? 40 : -40,
    dy: -30 - index * 12,
    ...PIN_STYLE,
  }));
}

export function createPin(feature: string): FigureAnnotation {
  return {
    id: `pin_${Date.now()}`,
    type: 'callout',
    featureId: feature,
    customLabel: feature,
    dx: 40,
    dy: -35,
    ...PIN_STYLE,
  };
}

export function createTextLabel({ text, xPercent, yPercent }: TextDraft): FigureAnnotation {
  return {
    id: `text_${Date.now()}`,
    type: 'text',
    text: text.trim(),
    xPercent,
    yPercent,
    fontWeight: 'bold',
    ...TEXT_STYLE,
  };
}

/** A short description for the list of annotations. */
export function describeAnnotation(annotation: FigureAnnotation): string {
  switch (annotation.type) {
    case 'bracket':
      return `${annotation.group1} vs ${annotation.group2} (${annotation.isCalculated ? 'calculated' : `${annotation.label}, typed by hand`})`;
    case 'callout':
      return annotation.customLabel || annotation.featureId;
    case 'text':
      return annotation.text;
    case 'region':
      return 'Region';
  }
}
