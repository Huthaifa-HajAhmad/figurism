import { useEffect } from "react";
import { getFigureById } from "@/lib/figures/storage";
import type { CompositePanelSlot, SavedFigure } from "@/lib/figures/types";
import { CHART_COLORS } from "@/components/charts/chart-frame";
import { resolveChartDimensions } from "@/lib/charts/resolve-dimensions";
import { getPalette } from "@/lib/color/palettes";
import { useCompositionStore } from "@/stores/composition-store";
import {
  assignPanel,
  createPanelFromExample,
  createPanelFromFigure,
  refreshPanel,
  removePanel,
  setCaptionNote,
  swapPanels,
  type ComposerExample,
  type Composition,
} from "./composition";
import { computeCompositeLayout } from "./layout-math";
import { createSharedLegend } from "./shared-legend";

/** The panels that the layout has a place for, in reading order. A smaller layout hides the others, but they stay in memory. */
function findVisiblePanels({ panels, layoutGrid }: Composition): CompositePanelSlot[] {
  const slotCount = computeCompositeLayout(layoutGrid, 100, 100).length;
  return panels.filter((panel) => panel.slotIndex < slotCount).sort((a, b) => a.slotIndex - b.slotIndex);
}

function findSharedLegend({ sharedLegend, harmonizePalette, sharedPaletteId }: Composition, panels: CompositePanelSlot[], width: number) {
  if (!sharedLegend) return null;
  const palette = harmonizePalette ? getPalette(sharedPaletteId).colors : panels.find((panel) => panel.styles.colors?.length)?.styles.colors;
  return createSharedLegend(panels, palette ?? CHART_COLORS, width);
}

/** The user can have changed a figure in the editor since the page was open. A deleted figure stays as it was. */
function useNewestFigures() {
  useEffect(() => {
    const { composition, edit } = useCompositionStore.getState();
    const ids = new Set(composition.panels.flatMap(({ figureId }) => figureId ?? []));
    ids.forEach(async (id) => {
      const figure = await getFigureById(id);
      if (figure) edit(({ panels }) => ({ panels: refreshPanel(panels, figure) }));
    });
  }, []);
}

/** Owns the composition: every change of the figure goes through this hook. */
export function useComposer() {
  const { composition, edit } = useCompositionStore();
  useNewestFigures();

  const change = (changes: Partial<Composition>) => edit(() => changes);
  const changePanels = (editPanels: (panels: CompositePanelSlot[]) => CompositePanelSlot[]) =>
    edit(({ panels }) => ({ panels: editPanels(panels) }));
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
