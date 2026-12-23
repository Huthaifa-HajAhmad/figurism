import { create } from 'zustand';
import { TemplateConfig } from '../lib/templates/schema';

interface TemplateState {
  selectedTemplateId: string | null;
  currentTemplateConfig: TemplateConfig | null;
  currentTemplate?: TemplateConfig | null;
  customStyleOverrides: {
    colors?: string[];
    typography?: {
      fontFamily?: string;
      fontSize?: number;
    };
    journalPreset?: string;
  };
  columnSlotMappings: Record<string, string>; // e.g., { 'x': 'dataset_col_name' }
  columnMappings: Record<string, string>;
  figureTitle: string;
  
  selectTemplate: (template: TemplateConfig) => void;
  clearTemplate: () => void;
  updateStyleOverrides: (overrides: Partial<TemplateState['customStyleOverrides']>) => void;
  mapSlot: (slotName: string, columnName: string) => void;
  setColumnMapping: (slotName: string, columnName: string) => void;
  setFigureTitle: (title: string) => void;
}

export const useTemplateStore = create<TemplateState>((set) => ({
  selectedTemplateId: null,
  currentTemplateConfig: null,
  currentTemplate: null,
  customStyleOverrides: {},
  columnSlotMappings: {},
  columnMappings: {},
  figureTitle: "Untitled Figure",
  
  selectTemplate: (template) => set({ 
    selectedTemplateId: template.id, 
    currentTemplateConfig: template,
    currentTemplate: template,
    columnSlotMappings: {},
    columnMappings: {},
    customStyleOverrides: {},
    figureTitle: template.name || "Untitled Figure"
  }),
  
  clearTemplate: () => set({ 
    selectedTemplateId: null, 
    currentTemplateConfig: null,
    currentTemplate: null,
    columnSlotMappings: {},
    columnMappings: {},
    customStyleOverrides: {},
    figureTitle: "Untitled Figure"
  }),

  updateStyleOverrides: (overrides) => set((state) => ({
    customStyleOverrides: { ...state.customStyleOverrides, ...overrides }
  })),

  mapSlot: (slotName, columnName) => set((state) => ({
    columnSlotMappings: { ...state.columnSlotMappings, [slotName]: columnName },
    columnMappings: { ...state.columnMappings, [slotName]: columnName }
  })),

  setColumnMapping: (slotName, columnName) => set((state) => ({
    columnSlotMappings: { ...state.columnSlotMappings, [slotName]: columnName },
    columnMappings: { ...state.columnMappings, [slotName]: columnName }
  })),

  setFigureTitle: (title) => set({ figureTitle: title })
}));
