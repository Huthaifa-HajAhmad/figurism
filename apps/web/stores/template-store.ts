import { create } from 'zustand';
import { TemplateRegistry } from '@/lib/templates/registry';
import { addRemembered, readRemembered } from '@/lib/templates/remembered-columns';
import { useDataStore } from './data-store';

/** The columns that the user picked with the chart, and for the open roles the ones that the user chose in earlier figures. */
function startMappings(id: string, mappings: Record<string, string>): Record<string, string> {
  const template = TemplateRegistry.getById(id);
  const columns = useDataStore.getState().parsedData?.columns;
  return template && columns ? addRemembered(template, columns, mappings, readRemembered()) : mappings;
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
