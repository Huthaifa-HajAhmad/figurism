import { TemplateRegistry } from '@/lib/templates/registry';
import { usedSlots } from '@/lib/templates/slots';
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

/** Names the groups of a chart. The text is empty when there are none. */
export const describeGroups = (groups: string[]) => (groups.length > 0 ? `Groups: ${listGroups(groups)}.` : '');

/** The text alternative of a chart: only what the user's data and settings say, and no interpretation of the result. */
export function describeChart(templateId: string, data: Row[], { title, mappings = {} }: ChartNames): string {
  const template = TemplateRegistry.getById(templateId);
  const columns = (template ? usedSlots(template, mappings) : [])
    .filter(({ name }) => mappings[name])
    .map(({ name, label }) => `${label}: ${mappings[name]}`);
  // An oncoprint leaves out genes and samples without room, so only the drawing knows its kinds of change (useChart).
  const groups = templateId === 'oncoprint' ? [] : chartGroups(templateId, data, mappings);

  return [
    nameChart(templateId, title),
    columns.length > 0 && `${columns.join(', ')}.`,
    describeGroups(groups),
  ].filter(Boolean).join(' ');
}
