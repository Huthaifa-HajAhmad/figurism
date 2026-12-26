import { create } from 'zustand';
import { completeMappings } from '@/lib/templates/column-matching';
import { TemplateRegistry } from '@/lib/templates/registry';
import { addRemembered, readRemembered } from '@/lib/templates/remembered-columns';
import { useDataStore } from './data-store';

/**
 * The columns that came with the chart, and for the open roles that it needs the ones that the user chose in earlier figures.
 * A suggestion says which columns it uses. An optional role that it leaves out stays empty, or the figure would not be the described one.
 */
function startMappings(id: string, mappings: Record<string, string>): Record<string, string> {
  const template = TemplateRegistry.getById(id);
  const columns = useDataStore.getState().parsedData?.columns;
  if (!template || !columns) return mappings;
  const started = addRemembered(template, columns, mappings, readRemembered());
  if (Object.keys(mappings).length === 0) return started;
  const completed = completeMappings(template, columns, started);
  const leftOut = template.dataRequirements.optionalSlots.filter(({ name }) => completed[name] && !(name in mappings));
  return { ...started, ...Object.fromEntries(leftOut.map(({ name }) => [name, ''])) };
}

/** What the user picked in the template gallery. The editor starts with it and keeps the figure itself. */
interface TemplateState {
  selectedTemplateId: string | null;
  /** Which dataset column fills which role of the chart, for example { x: 'log2FoldChange' }. */
  columnMappings: Record<string, string>;
  figureTitle: string;

  selectTemplate: (template: { id: string; name: string }, mappings?: Record<string, string>) => void;
}

export const useTemplateStore = create<TemplateState>((set) => ({
  selectedTemplateId: null,
  columnMappings: {},
  figureTitle: 'Untitled Figure',

  selectTemplate: (template, mappings = {}) =>
    set({ selectedTemplateId: template.id, columnMappings: startMappings(template.id, mappings), figureTitle: template.name }),
}));
