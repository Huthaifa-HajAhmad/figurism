import { useMemo } from "react";
import type { ChartTables } from "@/components/papers/useChartTables";
import type { ChangePaper } from "@/components/papers/usePaper";
import { createPanel, type PanelRef, type Paper, type PaperFigure } from "@/lib/papers/paper";
import { assignPanel, layOutFigure, removePanel, setCaptionNote, swapPanels } from "./composition";

/** One figure of a paper on its page. Every change of the figure goes through this hook. */
export function useComposer(paper: Paper, composition: PaperFigure, { charts, isLoading }: ChartTables, changePaper: ChangePaper) {
  const { journal, paletteId } = paper;
  const layout = useMemo(() => layOutFigure({ journal, paletteId }, composition, charts, isLoading), [journal, paletteId, composition, charts, isLoading]);

  const edit = (editFigure: (figure: PaperFigure) => Partial<PaperFigure>, group?: string) =>
    changePaper(({ figures }) => ({
      figures: figures.map((figure) => (figure.id === composition.id ? { ...figure, ...editFigure(figure) } : figure)),
    }), group && `${composition.id} ${group}`);
  const editPanels = (change: (panels: PanelRef[]) => PanelRef[], group?: string) =>
    edit(({ panels }) => ({ panels: change(panels) }), group);

  return {
    paper,
    composition,
    title: `Figure ${paper.figures.indexOf(composition) + 1}`,
    ...layout,
    /** The same object until something changes that the figure shows. */
    layout,
    change: (changes: Partial<PaperFigure>) => edit(() => changes, `${Object.keys(changes)}`),
    assign: (slotIndex: number, source: Pick<PanelRef, "chartId" | "exampleId">) =>
      editPanels((panels) => assignPanel(panels, createPanel(slotIndex, source))),
    removePanel: (slotIndex: number) => editPanels((panels) => removePanel(panels, slotIndex)),
    swapPanels: (slotA: number, slotB: number) => editPanels((panels) => swapPanels(panels, slotA, slotB)),
    setCaptionNote: (panelId: string, note: string) => editPanels((panels) => setCaptionNote(panels, panelId, note), `note ${panelId}`),
  };
}

export type Composer = ReturnType<typeof useComposer>;
