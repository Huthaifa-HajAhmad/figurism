import { useCallback, useState, type RefObject } from "react";
import { sortChecks, type Fixes } from "@/components/fixes/fixes";
import { useDrawing } from "@/components/workspace/useDrawing";
import type { PaperFigure } from "@/lib/papers/paper";
import type { FigureLayout } from "./composition";
import { checkPage, readPage, type PageTools, type PanelReading } from "./page-checks";

/** Checks a figure of a paper after every change. "layout" and "figure" keep their identity until something changes. */
export function usePageFixes(layout: FigureLayout, figure: PaperFigure, canvasRef: RefObject<HTMLElement | null>, tools: PageTools): Fixes {
  const [reading, setReading] = useState<{ figureId: string; panels: PanelReading[] } | null>(null);

  useDrawing(canvasRef, useCallback((canvas) => {
    const panels = readPage(canvas, layout, figure);
    if (panels) setReading({ figureId: figure.id, panels });
  }, [layout, figure]), { figure: layout });

  // Right after another figure was opened, the last measurement still belongs to the one before it.
  const panels = reading?.figureId === figure.id ? reading.panels : null;
  return sortChecks(panels && checkPage(panels, layout, tools));
}
