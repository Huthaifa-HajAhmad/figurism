import { matchByName } from './column-matching';
import { KEY_FIGURES } from './key-figures';
import { TemplateRegistry } from './registry';
import type { TemplateConfig } from './schema';
import { suggestShapes } from './shape-figures';
import { usedSlots } from './slots';
import { readTableFacts, type SuggestableTable, type TableFacts } from './table-facts';

export interface FigureSuggestion {
  template: TemplateConfig;
  /** Facts of the table that led to this figure. */
  reason: string;
  mappings: Record<string, string>;
}

/** Specialized figures whose key columns are all there, and whose values fit. More known columns come first. */
function suggestKeyFigures(facts: TableFacts, templates: TemplateConfig[]): FigureSuggestion[] {
  return templates
    .flatMap((template) => {
      const mappings = matchByName(template, facts.columns.map(({ profile }) => profile));
      const optional = template.dataRequirements.optionalSlots.map(({ name }) => name);
      const isComplete = usedSlots(template, mappings).every(({ name }) => mappings[name] || optional.includes(name));
      const reason = isComplete ? KEY_FIGURES[template.id]?.(facts, mappings) : null;
      return reason ? [{ template, reason, mappings }] : [];
    })
    .sort((a, b) => Object.keys(b.mappings).length - Object.keys(a.mappings).length);
}

/** Several parts of a page ask for the same table, and a large one takes about a second. A changed table is always a new object. */
const known = new WeakMap<SuggestableTable, FigureSuggestion[]>();

/**
 * Suggests the figures that fit a table, the best one first. It uses fixed rules about names and values and runs in the browser.
 * A table with the key columns of a specialized figure was made for it, so general figures are suggested only for other tables.
 */
export function suggestFigures(table: SuggestableTable): FigureSuggestion[] {
  const suggestions = known.get(table) ?? findFigures(table);
  known.set(table, suggestions);
  return suggestions;
}

function findFigures(table: SuggestableTable): FigureSuggestion[] {
  if (table.canvasData) return [{ template: TemplateRegistry.getById('pedigree-tree')!, reason: 'The file is the drawing of a family.', mappings: {} }];
  if (table.rows.length === 0) return [];
  const facts = readTableFacts(table);
  const templates = TemplateRegistry.getAll();
  const special = suggestKeyFigures(facts, templates.filter(({ id }) => id in KEY_FIGURES));
  if (special.length > 0) return special;
  const profiles = facts.columns.map(({ profile }) => profile);
  const namesFor = (id: string) => matchByName(TemplateRegistry.getById(id)!, profiles);
  return suggestShapes(facts, namesFor).map(({ id, ...figure }) => ({ ...figure, template: TemplateRegistry.getById(id)! }));
}
