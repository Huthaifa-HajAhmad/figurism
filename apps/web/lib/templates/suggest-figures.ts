import type { ColumnProfile } from '../parser/types';
import { matchByName } from './column-matching';
import { KEY_FIGURES } from './key-figures';
import { TemplateRegistry } from './registry';
import { readRemembered, recallColumns, type RememberedColumn } from './remembered-columns';
import type { TemplateConfig } from './schema';
import { suggestShapes } from './shape-figures';
import { followChoice, usedSlots } from './slots';
import { readTableFacts, type SuggestableTable, type TableFacts } from './table-facts';

export interface FigureSuggestion {
  template: TemplateConfig;
  /** Facts of the table that led to this figure. */
  reason: string;
  mappings: Record<string, string>;
}

/** The columns for the roles of a chart. A name that the user chose before is a better sign than a similar word. */
function findColumns(template: TemplateConfig, columns: ColumnProfile[], remembered: RememberedColumn[]): Record<string, string> {
  const recalled = recallColumns(template, columns, remembered);
  const free = columns.filter(({ name }) => !Object.values(recalled).includes(name));
  return { ...followChoice(template, matchByName(template, free), recalled), ...recalled };
}

/** Specialized figures whose key columns are all there, and whose values fit. More known columns come first. */
function suggestKeyFigures(facts: TableFacts, templates: TemplateConfig[], remembered: RememberedColumn[]): FigureSuggestion[] {
  return templates
    .flatMap((template) => {
      const mappings = findColumns(template, facts.columns.map(({ profile }) => profile), remembered);
      const optional = template.dataRequirements.optionalSlots.map(({ name }) => name);
      const isComplete = usedSlots(template, mappings).every(({ name }) => mappings[name] || optional.includes(name));
      const reason = isComplete ? KEY_FIGURES[template.id]?.(facts, mappings) : null;
      return reason ? [{ template, reason, mappings }] : [];
    })
    .sort((a, b) => Object.keys(b.mappings).length - Object.keys(a.mappings).length);
}

/** Several parts of a page ask for the same table, and a large one takes a few seconds. A changed table is always a new object. */
const known = new WeakMap<SuggestableTable, { list: string; suggestions: readonly FigureSuggestion[] }>();

/**
 * Suggests the figures that fit a table, the best one first. It uses fixed rules about names and values and runs in the browser.
 * A table with the key columns of a specialized figure was made for it, so general figures are suggested only for other tables.
 */
export function suggestFigures(table: SuggestableTable): readonly FigureSuggestion[] {
  const remembered = readRemembered();
  const list = JSON.stringify(remembered);
  const earlier = known.get(table);
  if (earlier?.list === list) return earlier.suggestions;
  // All callers get the same list, so none of them can change it.
  const suggestions = Object.freeze(findFigures(table, remembered));
  known.set(table, { list, suggestions });
  return suggestions;
}

function findFigures(table: SuggestableTable, remembered: RememberedColumn[]): FigureSuggestion[] {
  if (table.canvasData) return [{ template: TemplateRegistry.getById('pedigree-tree')!, reason: 'The file is the drawing of a family.', mappings: {} }];
  if (table.rows.length === 0) return [];
  const facts = readTableFacts(table);
  const templates = TemplateRegistry.getAll();
  const special = suggestKeyFigures(facts, templates.filter(({ id }) => id in KEY_FIGURES), remembered);
  if (special.length > 0) return special;
  const profiles = facts.columns.map(({ profile }) => profile);
  const namesFor = (id: string) => findColumns(TemplateRegistry.getById(id)!, profiles, remembered);
  return suggestShapes(facts, namesFor).map(({ id, ...figure }) => ({ ...figure, template: TemplateRegistry.getById(id)! }));
}
