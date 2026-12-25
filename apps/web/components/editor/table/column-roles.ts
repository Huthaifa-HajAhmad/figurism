import { readLabel } from '@/lib/charts/values';
import type { TemplateConfig } from '@/lib/templates/schema';
import { usedSlots } from '@/lib/templates/slots';

export interface ColumnRole {
  /** Decides the colour of the column. */
  kind: 'x' | 'y' | 'name' | 'other';
  label: string;
  isRequired: boolean;
}

/** What the roles of the templates do in a figure. Roles that are not here change a colour, a size or a text. */
const KINDS: Record<string, ColumnRole['kind']> = {
  x: 'x', time: 'x', fpr: 'x', score: 'x', chromosome: 'x', position: 'x', pos: 'x', effect: 'x', dim1: 'x', ratio: 'x', col: 'x', axis: 'x', sample: 'x',
  y: 'y', dim2: 'y', event: 'y', tpr: 'y', outcome: 'y', pvalue: 'y', count: 'y', value: 'y',
  label: 'name', rsid: 'name', hgvsp: 'name', study: 'name', pathway: 'name', individualId: 'name', row: 'name', category: 'name', gene: 'name', item: 'name', set: 'x',
};

/** The role of each column that the chart uses. */
export function columnRoles(template: TemplateConfig | undefined, mappings: Record<string, string>): Map<string, ColumnRole> {
  const slots = template ? usedSlots(template, mappings) : [];
  const isOptional = (name: string) => Boolean(template?.dataRequirements.optionalSlots.some((slot) => slot.name === name));
  // A column can have two roles. The table then shows the required one, which comes last here.
  const ordered = [...slots.filter(({ name }) => isOptional(name)), ...slots.filter(({ name }) => !isOptional(name))];
  return new Map(ordered.filter(({ name }) => mappings[name]).map(({ name, label }) => [
    mappings[name],
    // The labels explain themselves in brackets, for example "Fold Change (log2 or ratio)". A table has no space for that.
    { kind: KINDS[name] ?? 'other', label: label.replace(/ \(.*/, ''), isRequired: !isOptional(name) },
  ]));
}

/** True for a cell without a value, also when it says so with a text such as "NA". */
export const isEmptyCell = (cell: unknown) => readLabel(cell) === null || /^\s*(na|n\/a|nan|null)\s*$/i.test(String(cell));
