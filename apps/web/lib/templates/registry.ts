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
import radarComparison from '../../../../templates/universal/radar-comparison.json';
import compositionBreakdown from '../../../../templates/universal/composition-breakdown.json';

// In a real app, these could be loaded dynamically. For now, bundle them.
const rawTemplates = [
  barChart, scatterPlot, lineChart, boxPlot, heatmap,
  volcanoPlot, kaplanMeier, forestPlot, rocCurve, manhattanPlot, violinPlot,
  pedigreeTree, mutationLollipop, radarComparison, compositionBreakdown
];

export const templates: TemplateConfig[] = rawTemplates.map((t) => TemplateSchema.parse(t));
export type { ColumnProfile } from '../parser/types';
import type { ColumnProfile } from '../parser/types';

const TYPE_MAP: Record<string, string[]> = {
  numerical: ['numerical', 'number', 'integer', 'float'],
  categorical: ['categorical', 'string', 'text'],
  text: ['text', 'string'],
  date: ['date', 'time', 'datetime'],
  boolean: ['boolean', 'bool'],
  genomic_id: ['genomic_id', 'gene', 'string', 'text'],
};

function isTypeCompatible(inferredType: string, acceptedTypes: string[]): boolean {
  if (acceptedTypes.includes(inferredType)) return true;
  const mapped = TYPE_MAP[inferredType] || [];
  return acceptedTypes.some((t) => mapped.includes(t));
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

  static getCompatible(columns: ColumnProfile[]): { template: TemplateConfig; score: number; reason: string }[] {
    const results = templates.map((template) => {
      let score = 0;
      let reason = 'Compatible based on available data types.';

      // Check min columns
      if (columns.length < template.dataRequirements.minColumns) {
        return { template, score: 0, reason: 'Not enough columns.' };
      }

      // Check required slots
      const hasReq = template.dataRequirements.requiredSlots.every((slot) => {
        return columns.some((c) => isTypeCompatible(c.inferredType, slot.acceptedTypes));
      });

      if (!hasReq) {
        return { template, score: 0, reason: 'Missing required data types.' };
      }
      
      score += 10;
      
      if (template.detectionRules?.columnNameHints) {
        let hintMatches = 0;
        for (const [slot, hints] of Object.entries(template.detectionRules.columnNameHints)) {
           for (const hint of hints) {
             if (columns.some(c => c.name.toLowerCase().includes(hint.toLowerCase()))) {
               hintMatches++;
             }
           }
        }
        if (hintMatches > 0) {
            score += (hintMatches * 5) * (template.detectionRules.confidenceBoost || 1);
            reason = 'Strong match based on column names and types.';
        }
      }

      return { template, score, reason };
    });

    return results
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score);
  }
}
