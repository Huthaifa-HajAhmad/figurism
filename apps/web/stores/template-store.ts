import { create } from 'zustand';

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
    set({ selectedTemplateId: template.id, columnMappings: mappings, figureTitle: template.name }),
}));
