import { TemplateRegistry } from '@/lib/templates/registry';
import { chartGroups } from './groups';
import type { Row } from './values';

/** A screen reader reads the whole text, so a long list of groups ends with a number. */
const MAX_GROUPS = 10;

interface ChartNames {
  title?: string;
  mappings?: Record<string, string>;
}

function listGroups(groups: string[]): string {
  const rest = groups.length - MAX_GROUPS;
  return groups.slice(0, MAX_GROUPS).join(', ') + (rest > 0 ? ` and ${rest} more` : '');
}

/** The kind of chart and its title. */
export function nameChart(templateId: string, title?: string): string {
  return `${TemplateRegistry.getById(templateId)?.name ?? 'Chart'}${title ? `: ${title}` : ''}.`;
}

/** The text alternative of a chart: only what the user's data and settings say, and no interpretation of the result. */
export function describeChart(templateId: string, data: Row[], { title, mappings = {} }: ChartNames): string {
  const template = TemplateRegistry.getById(templateId);
  const { requiredSlots = [], optionalSlots = [] } = template?.dataRequirements ?? {};
  const columns = [...requiredSlots, ...optionalSlots]
    .filter(({ name }) => mappings[name])
    .map(({ name, label }) => `${label}: ${mappings[name]}`);
  const groups = chartGroups(templateId, data, mappings);

  return [
    nameChart(templateId, title),
    columns.length > 0 && `${columns.join(', ')}.`,
    groups.length > 0 && `Groups: ${listGroups(groups)}.`,
  ].filter(Boolean).join(' ');
}
