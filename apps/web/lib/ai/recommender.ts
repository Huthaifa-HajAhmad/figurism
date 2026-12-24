import { suggestFigures } from '../templates/suggest-figures';
import type { SuggestableTable } from '../templates/table-facts';
import type { TemplateRecommendation } from './types';

const MAX_RECOMMENDATIONS = 3;

/** The figures that fit a table best, each with facts of the table as the reason. No data is sent anywhere. */
export function getQuickRecommendations(table: SuggestableTable): TemplateRecommendation[] {
  return suggestFigures(table)
    .slice(0, MAX_RECOMMENDATIONS)
    .map(({ template, reason, mappings }) => ({ templateId: template.id, templateName: template.name, rationale: reason, suggestedMappings: mappings }));
}
