import type { ColumnProfile } from '../parser/types';
import { TemplateRegistry } from '../templates/registry';
import type { TemplateRecommendation } from './types';

const MAX_RECOMMENDATIONS = 3;

/**
 * Suggests the figures that fit a dataset best. It uses fixed rules on column names and types
 * and runs in the browser, so no data is sent anywhere.
 */
export function getQuickRecommendations(columns: ColumnProfile[]): TemplateRecommendation[] {
  return TemplateRegistry.getCompatible(columns)
    .slice(0, MAX_RECOMMENDATIONS)
    .map(({ template, reason, mappings }) => ({
      templateId: template.id,
      templateName: template.name,
      rationale: `${reason} ${template.bestFor}`,
      suggestedMappings: mappings,
    }));
}
