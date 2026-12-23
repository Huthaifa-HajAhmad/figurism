import { useState } from "react";
import type { CompositePanelSlot, SavedFigure } from "@/lib/figures/types";
import { resolveChartDimensions } from "@/lib/charts/resolve-dimensions";
import {
  assignPanel,
  createInitialComposition,
  createPanelFromExample,
  createPanelFromFigure,
  removePanel,
  setCaptionNote,
  swapPanels,
  type ComposerExample,
  type Composition,
} from "./composition";
import { computeCompositeLayout } from "./layout-math";

/** Owns the composition: every change of the figure goes through this hook. */
export function useComposer() {
  const [composition, setComposition] = useState(createInitialComposition);

  const change = (changes: Partial<Composition>) => setComposition((current) => ({ ...current, ...changes }));
  const changePanels = (edit: (panels: CompositePanelSlot[]) => CompositePanelSlot[]) =>
    setComposition((current) => ({ ...current, panels: edit(current.panels) }));
  const assign = (newPanel: CompositePanelSlot) => changePanels((panels) => assignPanel(panels, newPanel));

  const { layoutGrid, journalPreset, canvasHeight, gap, splitRatioRow, splitRatioCol, panels } = composition;
  const canvasWidth = resolveChartDimensions(journalPreset).width;
  const slots = computeCompositeLayout(layoutGrid, canvasWidth, canvasHeight, gap, { splitRatioRow, splitRatioCol });

  return {
    composition,
    canvasWidth,
    slots,
    // A smaller layout hides panels. They stay in memory, but they do not belong in the export or the caption.
    visiblePanels: panels.filter((panel) => panel.slotIndex < slots.length),
    change,
    assignFigure: (slotIndex: number, figure: SavedFigure) => assign(createPanelFromFigure(figure, slotIndex)),
    assignExample: (slotIndex: number, example: ComposerExample) => assign(createPanelFromExample(example, slotIndex)),
    removePanel: (slotIndex: number) => changePanels((panels) => removePanel(panels, slotIndex)),
    swapPanels: (slotA: number, slotB: number) => changePanels((panels) => swapPanels(panels, slotA, slotB)),
    setCaptionNote: (panelId: string, note: string) => changePanels((panels) => setCaptionNote(panels, panelId, note)),
  };
}

export type Composer = ReturnType<typeof useComposer>;
