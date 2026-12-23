import type { ColumnProfile } from '../parser/types';
import type { QuickRecommendationResult, TemplateRecommendation } from './types';
import { TemplateRegistry } from '../templates/registry';

/**
 * Automatically computes best column mappings for a given template's required/optional slots
 */
function inferSlotMappings(
  template: any,
  columns: ColumnProfile[]
): Record<string, string> {
  const mappings: Record<string, string> = {};
  const hints = template.detectionRules?.columnNameHints || {};

  const allSlots = [
    ...(template.dataRequirements?.requiredSlots || []),
    ...(template.dataRequirements?.optionalSlots || []),
  ];

  for (const slot of allSlots) {
    const slotHints: string[] = hints[slot.name] || [slot.name];
    
    // First, look for exact or partial name match in hints
    let matchedCol = columns.find((c) =>
      slotHints.some((h) => c.name.toLowerCase().includes(h.toLowerCase()))
    );

    // Fallback: match by slot name directly
    if (!matchedCol) {
      matchedCol = columns.find((c) =>
        c.name.toLowerCase().includes(slot.name.toLowerCase())
      );
    }

    if (matchedCol) {
      mappings[slot.name] = matchedCol.name;
    }
  }

  return mappings;
}

export async function getQuickRecommendations(
  columns: ColumnProfile[],
  rowCount: number,
  fileName?: string
): Promise<QuickRecommendationResult> {
  const startTime = Date.now();

  // If columns are provided, compute compatibility using the Template Registry
  if (columns && columns.length > 0) {
    const compatibleTemplates = TemplateRegistry.getCompatible(columns);

    if (compatibleTemplates.length > 0) {
      const top3 = compatibleTemplates.slice(0, 3);
      const badges: ('1st' | '2nd' | '3rd')[] = ['1st', '2nd', '3rd'];

      const recommendations: TemplateRecommendation[] = top3.map((res, index) => {
        const { template, score, reason } = res;
        const confidenceScore = Math.min(98, Math.max(75, Math.round(70 + score * 1.5)));
        const suggestedMappings = inferSlotMappings(template, columns);

        let rationale = reason;
        if (template.bestFor) {
          rationale = `${reason} ${template.bestFor}`;
        }

        return {
          templateId: template.id,
          templateName: template.name,
          category: template.category.charAt(0).toUpperCase() + template.category.slice(1),
          badge: badges[index] || '3rd',
          confidenceScore,
          rationale,
          suggestedMappings,
        };
      });

      return {
        recommendations,
        dataSummary: `Analyzed ${columns.length} columns and ${rowCount} rows from ${fileName || 'uploaded data'}. Ranked ${compatibleTemplates.length} compatible publication templates.`,
        executionTimeMs: Date.now() - startTime,
        engine: 'heuristic_fallback',
      };
    }
  }

  // Fallback defaults if no columns available
  const fallbackRecommendations: TemplateRecommendation[] = [
    {
      templateId: 'pedigree-tree',
      templateName: 'Clinical Pedigree Tree',
      category: 'Genomics',
      badge: '1st',
      confidenceScore: 95,
      rationale: 'Ideal for mapping Mendelian inheritance, clinical variant segregation, and family pedigrees.',
      suggestedMappings: { individualId: 'individualId', sex: 'sex', affected: 'affected' },
    },
    {
      templateId: 'volcano-plot',
      templateName: 'Volcano Plot',
      category: 'Genomics',
      badge: '2nd',
      confidenceScore: 90,
      rationale: 'Highlights significant changes effectively, ideal for differential expression data with fold change and p-values.',
      suggestedMappings: { x: 'log2FoldChange', y: 'padj' },
    },
    {
      templateId: 'mutation-lollipop',
      templateName: 'Mutation Lollipop Plot',
      category: 'Genomics',
      badge: '3rd',
      confidenceScore: 88,
      rationale: 'Visualizes genetic variant recurrence along protein amino acid sequences with functional domain capsules.',
      suggestedMappings: { pos: 'pos', count: 'count' },
    },
  ];

  return {
    recommendations: fallbackRecommendations,
    dataSummary: 'Default scientific templates ready for clinical and experimental exploration.',
    executionTimeMs: Date.now() - startTime,
    engine: 'heuristic_fallback',
  };
}
