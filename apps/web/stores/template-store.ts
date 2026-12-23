import { create } from 'zustand';

interface TemplateState {
  selectedTemplateId: string | null;
  /** Which dataset column fills which role of the chart, for example { x: 'log2FoldChange' }. */
  columnMappings: Record<string, string>;
  figureTitle: string;

  selectTemplate: (template: { id: string; name: string }, mappings?: Record<string, string>) => void;
  setColumnMapping: (slotName: string, columnName: string) => void;
  setColumnMappings: (mappings: Record<string, string>) => void;
  setFigureTitle: (title: string) => void;
}

export const useTemplateStore = create<TemplateState>((set) => ({
  selectedTemplateId: null,
  columnMappings: {},
  figureTitle: 'Untitled Figure',

  selectTemplate: (template, mappings = {}) =>
    set({ selectedTemplateId: template.id, columnMappings: mappings, figureTitle: template.name }),

  setColumnMapping: (slotName, columnName) =>
    set((state) => ({ columnMappings: { ...state.columnMappings, [slotName]: columnName } })),

  setColumnMappings: (mappings) => set({ columnMappings: mappings }),

  setFigureTitle: (title) => set({ figureTitle: title }),
}));
