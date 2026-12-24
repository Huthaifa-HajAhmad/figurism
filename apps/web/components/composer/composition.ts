import type {
  CompositePanelSlot,
  MultiPanelLayoutGrid,
  PanelLetterFormat,
  SavedFigure,
} from "@/lib/figures/types";
import { rowsToRecords } from "@/lib/parser/records";
import { COMPOSER_EXAMPLES } from "@/lib/sample-data/composer-examples";

/** Everything that belongs to the figure itself. View settings such as the zoom are not part of it. */
export interface Composition {
  title: string;
  layoutGrid: MultiPanelLayoutGrid;
  journalPreset: string;
  gap: number;
  canvasHeight: number;
  splitRatioRow: number;
  splitRatioCol: number;
  panelLetterFormat: PanelLetterFormat;
  panelLetterFontSize: number;
  panelLetterFontFamily: "serif" | "sans";
  harmonizePalette: boolean;
  sharedPaletteId: string;
  /** One legend below the panels instead of one legend in each panel. */
  sharedLegend: boolean;
  captionIntroduction: string;
  panels: CompositePanelSlot[];
}

/** Props of the components that edit the composition. */
export interface CompositionControlProps {
  composition: Composition;
  onChange: (changes: Partial<Composition>) => void;
}

export type ComposerExample = (typeof COMPOSER_EXAMPLES)[number];

export function createInitialComposition(): Composition {
  return {
    title: "Figure 1",
    layoutGrid: "2x2",
    journalPreset: "nature_double",
    gap: 16,
    canvasHeight: 520,
    splitRatioRow: 0.5,
    splitRatioCol: 0.5,
    panelLetterFormat: "(A)",
    panelLetterFontSize: 18,
    panelLetterFontFamily: "serif",
    harmonizePalette: false,
    sharedPaletteId: "okabe_ito",
    sharedLegend: false,
    captionIntroduction: "",
    panels: ["volcano-plot", "box-plot"].map((templateId, slotIndex) =>
      createPanelFromExample(COMPOSER_EXAMPLES.find((example) => example.templateId === templateId)!, slotIndex)
    ),
  };
}

/** Slot 0 is "A", slot 1 is "B" and so on. */
export const slotLetter = (slotIndex: number) => String.fromCharCode(65 + slotIndex);

const createPanelId = (slotIndex: number) => `panel_${Date.now()}_${slotIndex}`;

export function createPanelFromExample(example: ComposerExample, slotIndex: number): CompositePanelSlot {
  return {
    ...example,
    id: createPanelId(slotIndex),
    slotIndex,
    letter: slotLetter(slotIndex),
    styles: { fontSize: 11 },
  };
}

export function createPanelFromFigure(figure: SavedFigure, slotIndex: number): CompositePanelSlot {
  return {
    id: createPanelId(slotIndex),
    slotIndex,
    letter: slotLetter(slotIndex),
    figureId: figure.id,
    title: figure.dataSnapshot.isExample ? `${figure.title} (example)` : figure.title,
    templateId: figure.templateId,
    data: rowsToRecords(figure.dataSnapshot.headers, figure.dataSnapshot.rows),
    canvasData: figure.dataSnapshot.canvasData,
    columnMappings: figure.editorState?.columnMappings || {},
    styles: figure.editorState?.styles || {},
    annotations: figure.editorState?.annotations || [],
  };
}

/** Shows the newest version of a saved figure. The place and the note in the caption belong to the panel and stay. */
export function refreshPanel(panels: CompositePanelSlot[], figure: SavedFigure): CompositePanelSlot[] {
  return panels.map((panel) =>
    panel.figureId === figure.id
      ? { ...createPanelFromFigure(figure, panel.slotIndex), id: panel.id, captionNote: panel.captionNote }
      : panel
  );
}

export function removePanel(panels: CompositePanelSlot[], slotIndex: number): CompositePanelSlot[] {
  return panels.filter((panel) => panel.slotIndex !== slotIndex);
}

/** Puts a panel into its slot. A panel that was there before is replaced. */
export function assignPanel(panels: CompositePanelSlot[], newPanel: CompositePanelSlot): CompositePanelSlot[] {
  return [...removePanel(panels, newPanel.slotIndex), newPanel];
}

/** Exchanges two slots. Either slot may be empty. The letter belongs to the slot, so it does not move. */
export function swapPanels(panels: CompositePanelSlot[], slotA: number, slotB: number): CompositePanelSlot[] {
  const moveTo = (from: number, to: number) =>
    panels
      .filter((panel) => panel.slotIndex === from)
      .map((panel) => ({ ...panel, slotIndex: to, letter: slotLetter(to) }));

  const others = removePanel(removePanel(panels, slotA), slotB);
  return [...others, ...moveTo(slotA, slotB), ...moveTo(slotB, slotA)];
}

export function setCaptionNote(panels: CompositePanelSlot[], panelId: string, captionNote: string): CompositePanelSlot[] {
  return panels.map((panel) => (panel.id === panelId ? { ...panel, captionNote } : panel));
}
