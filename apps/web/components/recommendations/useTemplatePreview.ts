import { useMemo } from 'react';
import type { TemplateRecommendation } from '@/lib/ai/types';
import { rowsToRecords } from '@/lib/parser/records';
import { getTemplateDefaultData } from '@/lib/sample-data/template-defaults';
import { suggestMappings } from '@/lib/templates/column-matching';
import { TemplateRegistry } from '@/lib/templates/registry';
import { useDataStore } from '@/stores/data-store';

/** The data and column roles for a preview: the user's dataset, or built-in sample data without one. */
export function useTemplatePreview({ templateId, suggestedMappings }: TemplateRecommendation, maxRows?: number) {
  const { parsedData } = useDataStore();

  return useMemo(() => {
    if (parsedData && parsedData.rows.length > 0) {
      return {
        data: rowsToRecords(parsedData.headers, parsedData.rows.slice(0, maxRows)),
        mappings: suggestedMappings,
        canvasData: parsedData.canvasData,
      };
    }
    const data = getTemplateDefaultData(templateId);
    const template = TemplateRegistry.getById(templateId);
    const columns = Object.keys(data[0]).map((name) => ({ name }));
    return { data, mappings: template ? suggestMappings(template, columns) : {} };
  }, [parsedData, templateId, suggestedMappings, maxRows]);
}
