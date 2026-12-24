import { isTypeCompatible, matchByName, suggestMappings } from './column-matching';
import { TemplateConfig, TemplateSchema } from './schema';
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
import radarComparison from '../../../../templates/universal/radar-comparison.json';
import compositionBreakdown from '../../../../templates/universal/composition-breakdown.json';

// In a real app, these could be loaded dynamically. For now, bundle them.
const rawTemplates = [
  barChart, scatterPlot, lineChart, boxPlot, heatmap,
  volcanoPlot, kaplanMeier, forestPlot, rocCurve, manhattanPlot, violinPlot,
  pedigreeTree, mutationLollipop, radarComparison, compositionBreakdown,
  embeddingPlot, enrichmentDotPlot
];

export const templates: TemplateConfig[] = rawTemplates.map((t) => TemplateSchema.parse(t));
export type { ColumnProfile } from '../parser/types';
import type { ColumnProfile } from '../parser/types';

const POINTS_PER_MATCHED_NAME = 5;

export interface CompatibleTemplate {
  template: TemplateConfig;
  score: number;
  reason: string;
  mappings: Record<string, string>;
}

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

  /** Ranks the templates that can draw the given columns, best fit first. */
  static getCompatible(columns: ColumnProfile[]): CompatibleTemplate[] {
    return templates
      .filter(({ dataRequirements: { minColumns, requiredSlots } }) =>
        columns.length >= minColumns &&
        requiredSlots.every((slot) => columns.some((c) => isTypeCompatible(c.inferredType, slot.acceptedTypes)))
      )
      .map((template) => {
        const matches = Object.keys(matchByName(template, columns)).length;
        const boost = template.detectionRules?.confidenceBoost ?? 1;
        return {
          template,
          score: 10 + matches * POINTS_PER_MATCHED_NAME * boost,
          reason: matches > 0
            ? 'Your column names and types fit this figure.'
            : 'Your column types fit this figure.',
          mappings: suggestMappings(template, columns),
        };
      })
      .sort((a, b) => b.score - a.score);
  }
}
