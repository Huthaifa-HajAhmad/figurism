import { TemplateRegistry } from '@/lib/templates/registry';
import { completeMappings } from '@/lib/templates/column-matching';
import { inferColumnTypes } from '@/lib/parser/column-inference';
import { recordsToRows } from '@/lib/parser/records';
import { getTemplateDefaultData } from './template-defaults';

/** Example panels for every chart type. The title says "example", so nobody publishes them by accident. */
export const COMPOSER_EXAMPLES = TemplateRegistry.getAll().map((template) => {
  const data = getTemplateDefaultData(template.id);
  const { headers, rows } = recordsToRows(data);
  return {
    templateId: template.id,
    title: `${template.name} (example)`,
    data,
    columnMappings: completeMappings(template, inferColumnTypes(headers, rows), {}),
  };
});
