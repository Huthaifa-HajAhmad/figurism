import React from "react";
import { BODY_FONT, TITLE_FONT } from "@/lib/charts/fonts";
import { unitsPerPixel } from "@/lib/charts/print-scale";
import type { CompositePanelSlot } from "@/lib/figures/types";
import type { PaperFigure } from "@/lib/papers/paper";
import type { FigureLayout } from "./composition";
import { EmptySlot, PanelButtons } from "./PanelButtons";
import { formatPanelLetter, type SlotLayoutBox } from "@/lib/papers/layout-math";
import { PanelChart } from "./PanelChart";
import { SharedLegendView } from "./SharedLegendView";

export interface CanvasActions {
  /** Opens the window that puts a chart into a slot. */
  onAssign: (slotIndex: number) => void;
  /** The user wants to change this panel. */
  onOpenPanel: (panel: CompositePanelSlot, element: HTMLElement) => void;
  onRemovePanel: (slotIndex: number) => void;
  onSwapPanels: (slotA: number, slotB: number) => void;
}

interface CompositeCanvasProps {
  layout: FigureLayout;
  figure: Pick<PaperFigure, "canvasHeight" | "panelLetterFormat" | "panelLetterFontSize" | "panelLetterFontFamily">;
  paletteId: string | null;
  /** Without them, the figure is only a picture. */
  actions?: CanvasActions;
}

type SlotProps = CompositeCanvasProps & { slot: SlotLayoutBox };

/** One place of the figure, with its chart and its letter. */
function Slot({ layout, figure, paletteId, actions, slot }: SlotProps) {
  const { slotIndex, defaultLetter, x, y, width, height } = slot;
  const { visiblePanels, lostSlots, waitingSlots, legend, slots, journalPreset } = layout;
  const panel = visiblePanels.find((candidate) => candidate.slotIndex === slotIndex);
  const letter = formatPanelLetter(defaultLetter, figure.panelLetterFormat);
  const letterFont = figure.panelLetterFontFamily === "serif" ? TITLE_FONT : BODY_FONT;
  return (
    <div data-slot-index={slotIndex} className="group absolute" style={{ left: x, top: y, width, height }}>
      {panel && (
        <>
          <div
            className="pointer-events-none absolute left-3 top-2.5 z-20 font-bold text-text-primary"
            style={{ fontSize: `${figure.panelLetterFontSize / unitsPerPixel(journalPreset)}px`, fontFamily: letterFont }}
          >
            {letter}
          </div>
          {actions && <PanelButtons panel={panel} letter={letter} slotCount={slots.length} actions={actions} />}
          <PanelChart panel={panel} paletteId={paletteId} groupColors={legend?.colors} journalPreset={journalPreset} width={width} height={height} />
        </>
      )}
      {!panel && actions && (
        <EmptySlot
          letter={letter}
          slotName={defaultLetter}
          letterFont={letterFont}
          state={lostSlots.includes(slotIndex) ? "lost" : waitingSlots.includes(slotIndex) ? "waiting" : "empty"}
          onClick={() => actions.onAssign(slotIndex)}
        />
      )}
    </div>
  );
}

/** "isolate" keeps the layers of the panels together, so that the numbers of the fixes lie above all of them. */
export const CompositeCanvas = React.forwardRef<HTMLDivElement, CompositeCanvasProps>(function CompositeCanvas(props, ref) {
  const { slots, legend, canvasWidth } = props.layout;
  return (
    <div ref={ref} className="relative isolate flex select-none flex-col bg-surface-elevated" style={{ width: canvasWidth, height: props.figure.canvasHeight }}>
      <div className="relative w-full flex-1">
        {slots.map((slot) => <Slot key={slot.slotIndex} {...props} slot={slot} />)}
      </div>
      {legend && <SharedLegendView legend={legend} width={canvasWidth} />}
    </div>
  );
});
