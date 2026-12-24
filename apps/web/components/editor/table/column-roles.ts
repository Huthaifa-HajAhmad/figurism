import { readLabel } from '@/lib/charts/values';
import type { TemplateConfig } from '@/lib/templates/schema';

export interface ColumnRole {
  /** Decides the colour of the column. */
  kind: 'x' | 'y' | 'name' | 'other';
  label: string;
  isRequired: boolean;
}

/** What the roles of the templates do in a figure. Roles that are not here change a colour, a size or a text. */
const KINDS: Record<string, ColumnRole['kind']> = {
  x: 'x', time: 'x', fpr: 'x', chromosome: 'x', position: 'x', pos: 'x', effect: 'x', dim1: 'x', ratio: 'x', col: 'x', axis: 'x',
  y: 'y', dim2: 'y', event: 'y', tpr: 'y', pvalue: 'y', count: 'y', value: 'y',
  label: 'name', rsid: 'name', hgvsp: 'name', study: 'name', pathway: 'name', individualId: 'name', row: 'name', category: 'name',
};

/** The role of each column that the chart uses. */
export function columnRoles(template: TemplateConfig | undefined, mappings: Record<string, string>): Map<string, ColumnRole> {
  const { requiredSlots = [], optionalSlots = [] } = template?.dataRequirements ?? {};
  return new Map([...optionalSlots, ...requiredSlots].filter(({ name }) => mappings[name]).map(({ name, label }) => [
    mappings[name],
    // The labels explain themselves in brackets, for example "Fold Change (log2 or ratio)". A table has no space for that.
    { kind: KINDS[name] ?? 'other', label: label.replace(/ \(.*/, ''), isRequired: requiredSlots.some((slot) => slot.name === name) },
  ]));
}

/** True for a cell without a value, also when it says so with a text such as "NA". */
export const isEmptyCell = (cell: unknown) => readLabel(cell) === null || /^\s*(na|n\/a|nan|null)\s*$/i.test(String(cell));
