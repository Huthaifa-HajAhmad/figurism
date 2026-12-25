import { resolveChartDimensions } from "@/lib/charts/resolve-dimensions";
import { getPalette } from "@/lib/color/palettes";
import type { CompositePanelSlot, SavedFigure } from "@/lib/figures/types";
import { sizeOf, type PanelRef, type Paper, type PaperFigure } from "@/lib/papers/paper";
import { rowsToRecords } from "@/lib/parser/records";
import { COMPOSER_EXAMPLES } from "@/lib/sample-data/composer-examples";
import { computeCompositeLayout } from "@/lib/papers/layout-math";
import { createSharedLegend } from "./shared-legend";

/** Props of the components that edit a figure on its page. */
export interface CompositionControlProps {
  composition: PaperFigure;
  onChange: (changes: Partial<PaperFigure>) => void;
}

/** The app cannot always know the reason: without the server, a chart of the account is not there either. */
export const LOST_CHART = "The chart that was here could not be loaded. It may have been deleted, or the server does not answer.";

/** Slot 0 is "A", slot 1 is "B" and so on. */
export const slotLetter = (slotIndex: number) => String.fromCharCode(65 + slotIndex);

export function removePanel(panels: PanelRef[], slotIndex: number): PanelRef[] {
  return panels.filter((panel) => panel.slotIndex !== slotIndex);
}

/** Puts a panel into its slot. A panel that was there before is replaced. */
export function assignPanel(panels: PanelRef[], newPanel: PanelRef): PanelRef[] {
  return [...removePanel(panels, newPanel.slotIndex), newPanel];
}

/** Exchanges two slots. Either slot may be empty. */
export function swapPanels(panels: PanelRef[], slotA: number, slotB: number): PanelRef[] {
  const places: Record<number, number> = { [slotA]: slotB, [slotB]: slotA };
  return panels.map((panel) => ({ ...panel, slotIndex: places[panel.slotIndex] ?? panel.slotIndex }));
}

export function setCaptionNote(panels: PanelRef[], panelId: string, captionNote: string): PanelRef[] {
  return panels.map((panel) => (panel.id === panelId ? { ...panel, captionNote } : panel));
}

/** What a panel draws. */
export type PanelContent = Omit<CompositePanelSlot, "id" | "slotIndex" | "letter" | "captionNote">;

/** A chart draws itself again when it gets a new object, so every chart is turned into a content only once. */
const contents = new WeakMap<SavedFigure, PanelContent>();

const EXAMPLES: Record<string, PanelContent> = Object.fromEntries(
  COMPOSER_EXAMPLES.map((example) => [example.templateId, { ...example, isExample: true, styles: { fontSize: 11 } }])
);

export function readChart(chart: SavedFigure): PanelContent {
  const known = contents.get(chart);
  if (known) return known;
  const { isExample, headers, rows, canvasData, isCut } = chart.dataSnapshot;
  const content: PanelContent = {
    figureId: chart.id,
    title: isExample ? `${chart.title} (example)` : chart.title,
    templateId: chart.templateId,
    isExample: Boolean(isExample),
    data: rowsToRecords(headers, rows),
    canvasData,
    isCut,
    columnMappings: chart.editorState?.columnMappings ?? {},
    styles: chart.editorState?.styles ?? {},
    annotations: chart.editorState?.annotations ?? [],
  };
  contents.set(chart, content);
  return content;
}

function findContent({ chartId, exampleId }: PanelRef, charts: SavedFigure[]): PanelContent | undefined {
  const chart = charts.find(({ id }) => id === chartId);
  return chart ? readChart(chart) : EXAMPLES[exampleId ?? ""];
}

/**
 * Everything that is needed to draw a figure of a paper: its places, its charts and its shared legend.
 * "isLoading" says that a missing chart can still come.
 */
export function layOutFigure({ journal, paletteId }: Pick<Paper, "journal" | "paletteId">, figure: PaperFigure, charts: SavedFigure[], isLoading = false) {
  const { layoutGrid, canvasHeight, gap, splitRatioRow, splitRatioCol } = figure;
  const journalPreset = sizeOf(journal, figure);
  const canvasWidth = resolveChartDimensions(journalPreset).width;
  const placesFor = (height: number) => computeCompositeLayout(layoutGrid, canvasWidth, height, gap, { splitRatioRow, splitRatioCol });

  // A smaller layout hides the other panels. They stay in the paper, but not in the export, the caption or the legend.
  const slotCount = placesFor(canvasHeight).length;
  const shown = figure.panels.filter(({ slotIndex }) => slotIndex < slotCount).sort((a, b) => a.slotIndex - b.slotIndex);
  const found = shown.map((panel) => ({ panel, content: findContent(panel, charts) }));
  const visiblePanels = found.flatMap(({ panel: { id, slotIndex, captionNote }, content }): CompositePanelSlot[] =>
    content ? [{ ...content, id, slotIndex, captionNote, letter: slotLetter(slotIndex) }] : []
  );
  const missingSlots = found.filter(({ content }) => !content).map(({ panel }) => panel.slotIndex);
  const legend = figure.sharedLegend
    ? createSharedLegend(visiblePanels, paletteId ? getPalette(paletteId).colors : undefined, canvasWidth, journalPreset)
    : null;

  return {
    journalPreset,
    canvasWidth,
    legend,
    visiblePanels,
    slots: placesFor(canvasHeight - (legend?.height ?? 0)),
    /** The slots whose chart does not exist any more. */
    lostSlots: isLoading ? [] : missingSlots,
    /** The slots whose chart is on its way. */
    waitingSlots: isLoading ? missingSlots : [],
    hiddenCount: figure.panels.length - shown.length,
  };
}

export type FigureLayout = ReturnType<typeof layOutFigure>;
