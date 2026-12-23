import { useState } from "react";
import type { CompositePanelSlot, SavedFigure } from "@/lib/figures/types";
import { CHART_COLORS } from "@/components/charts/chart-frame";
import { resolveChartDimensions } from "@/lib/charts/resolve-dimensions";
import { getPalette } from "@/lib/color/palettes";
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
import { createSharedLegend } from "./shared-legend";

/** The panels that the layout has a place for. A smaller layout hides the others, but they stay in memory. */
function findVisiblePanels({ panels, layoutGrid }: Composition): CompositePanelSlot[] {
  const slotCount = computeCompositeLayout(layoutGrid, 100, 100).length;
  return panels.filter((panel) => panel.slotIndex < slotCount);
}

function findSharedLegend({ sharedLegend, harmonizePalette, sharedPaletteId }: Composition, panels: CompositePanelSlot[], width: number) {
  if (!sharedLegend) return null;
  const palette = harmonizePalette ? getPalette(sharedPaletteId).colors : panels.find((panel) => panel.styles.colors?.length)?.styles.colors;
  return createSharedLegend(panels, palette ?? CHART_COLORS, width);
}

/** Owns the composition: every change of the figure goes through this hook. */
export function useComposer() {
  const [composition, setComposition] = useState(createInitialComposition);

  const change = (changes: Partial<Composition>) => setComposition((current) => ({ ...current, ...changes }));
  const changePanels = (edit: (panels: CompositePanelSlot[]) => CompositePanelSlot[]) =>
    setComposition((current) => ({ ...current, panels: edit(current.panels) }));
  const assign = (newPanel: CompositePanelSlot) => changePanels((panels) => assignPanel(panels, newPanel));

  const { layoutGrid, journalPreset, canvasHeight, gap, splitRatioRow, splitRatioCol } = composition;
  const canvasWidth = resolveChartDimensions(journalPreset).width;
  const visiblePanels = findVisiblePanels(composition);
  const legend = findSharedLegend(composition, visiblePanels, canvasWidth);
  const slots = computeCompositeLayout(layoutGrid, canvasWidth, canvasHeight - (legend?.height ?? 0), gap, { splitRatioRow, splitRatioCol });

  return {
    composition,
    canvasWidth,
    slots,
    legend,
    // Hidden panels do not belong in the export, the caption or the legend.
    visiblePanels,
    change,
    assignFigure: (slotIndex: number, figure: SavedFigure) => assign(createPanelFromFigure(figure, slotIndex)),
    assignExample: (slotIndex: number, example: ComposerExample) => assign(createPanelFromExample(example, slotIndex)),
    removePanel: (slotIndex: number) => changePanels((panels) => removePanel(panels, slotIndex)),
    swapPanels: (slotA: number, slotB: number) => changePanels((panels) => swapPanels(panels, slotA, slotB)),
    setCaptionNote: (panelId: string, note: string) => changePanels((panels) => setCaptionNote(panels, panelId, note)),
  };
}

export type Composer = ReturnType<typeof useComposer>;
