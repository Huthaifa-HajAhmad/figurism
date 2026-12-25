import { rollup } from 'd3';
import { isTypeCompatible } from './column-matching';
import { TemplateConfig, TemplateSchema, type TemplateSlot } from './schema';
import barChart from '../../../../templates/universal/bar-chart.json';
import scatterPlot from '../../../../templates/universal/scatter-plot.json';
import lineChart from '../../../../templates/universal/line-chart.json';
import boxPlot from '../../../../templates/universal/box-plot.json';
import heatmap from '../../../../templates/biomedical/heatmap.json';
import volcanoPlot from '../../../../templates/biomedical/volcano-plot.json';
import kaplanMeier from '../../../../templates/biomedical/kaplan-meier.json';
import forestPlot from '../../../../templates/biomedical/forest-plot.json';
import rocCurve from '../../../../templates/biomedical/roc-curve.json';
import manhattanPlot from '../../../../templates/genomics/manhattan-plot.json';
import violinPlot from '../../../../templates/universal/violin-plot.json';
import pedigreeTree from '../../../../templates/genomics/pedigree-tree.json';
import mutationLollipop from '../../../../templates/genomics/mutation-lollipop.json';
import embeddingPlot from '../../../../templates/genomics/embedding-plot.json';
import enrichmentDotPlot from '../../../../templates/genomics/enrichment-dot-plot.json';
import oncoprint from '../../../../templates/genomics/oncoprint.json';
import upsetPlot from '../../../../templates/genomics/upset-plot.json';
import radarComparison from '../../../../templates/universal/radar-comparison.json';
import compositionBreakdown from '../../../../templates/universal/composition-breakdown.json';

// In a real app, these could be loaded dynamically. For now, bundle them.
const rawTemplates = [
  barChart, scatterPlot, lineChart, boxPlot, heatmap,
  volcanoPlot, kaplanMeier, forestPlot, rocCurve, manhattanPlot, violinPlot,
  pedigreeTree, mutationLollipop, radarComparison, compositionBreakdown,
  embeddingPlot, enrichmentDotPlot, oncoprint, upsetPlot
];

export const templates: TemplateConfig[] = rawTemplates.map((t) => TemplateSchema.parse(t));
export type { ColumnProfile } from '../parser/types';
import type { ColumnProfile, ColumnType } from '../parser/types';

/** "code" is a number that can also be the name of a group, such as 0 and 1. */
type FreeType = ColumnType | 'code';
const MOST_CODES = 6;

const freeTypeOf = ({ inferredType, uniqueCount, sampleValues }: ColumnProfile): FreeType =>
  inferredType === 'numerical' && uniqueCount <= MOST_CODES && sampleValues.every((value) => Number.isInteger(Number(value))) ? 'code' : inferredType;

const fits = (type: FreeType, { acceptedTypes }: TemplateSlot) =>
  (type === 'code' ? (['numerical', 'categorical'] as const) : [type]).some((possible) => isTypeCompatible(possible, acceptedTypes));

/**
 * True when each role can have a column of its own. "free" counts the columns of each type that have no role yet.
 * It tries types and not single columns, because a table can have hundreds of columns.
 */
function canFill([slot, ...others]: TemplateSlot[], free: Map<FreeType, number>): boolean {
  if (!slot) return true;
  return [...free].some(([type, count]) => count > 0 && fits(type, slot) && canFill(others, new Map(free).set(type, count - 1)));
}

/** A family tree and an oncoprint need three columns with names. A whole number can be the name of a patient. */
const hasThreeNames = (columns: ColumnProfile[]) =>
  columns.filter(({ inferredType, sampleValues }) => inferredType !== 'numerical' || sampleValues.every((value) => Number.isInteger(Number(value)))).length >= 3;

/** What the types of the columns cannot say: a text can be a ratio such as "12/345", and a number can be a name such as 7. */
const VALUE_CHECKS: Record<string, (columns: ColumnProfile[]) => boolean> = {
  'enrichment-dot-plot': (columns) => columns.some(({ inferredType, sampleValues }) => inferredType === 'numerical' || sampleValues.some((value) => /^\s*\d+\s*\/\s*\d+\s*$/.test(String(value)))),
  'pedigree-tree': hasThreeNames,
  oncoprint: hasThreeNames,
};

export class TemplateRegistry {
  static getAll(): TemplateConfig[] {
    return templates;
  }

  static getById(id: string): TemplateConfig | undefined {
    return templates.find((t) => t.id === id);
  }

  static getByCategory(category: string): TemplateConfig[] {
    return templates.filter((t) => t.category === category);
  }

  static search(query: string): TemplateConfig[] {
    const lowerQuery = query.toLowerCase();
    return templates.filter(
      (t) =>
        t.name.toLowerCase().includes(lowerQuery) ||
        t.description.toLowerCase().includes(lowerQuery) ||
        t.tags.some((tag) => tag.toLowerCase().includes(lowerQuery))
    );
  }

  /** The templates that have a different column of the right type for every role. It says nothing about how well they fit. */
  static getPossible(columns: ColumnProfile[]): TemplateConfig[] {
    const free = rollup(columns, (same) => same.length, freeTypeOf);
    return templates.filter(({ id, dataRequirements: { minColumns, requiredSlots, alternativeSlots } }) =>
      columns.length >= minColumns && (VALUE_CHECKS[id]?.(columns) ?? true) &&
      (canFill(requiredSlots, free) || (alternativeSlots.length > 0 && canFill(alternativeSlots, free)))
    );
  }
}
