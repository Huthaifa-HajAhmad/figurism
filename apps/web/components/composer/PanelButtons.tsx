import React, { useState } from "react";
import { ArrowLeftRight, Pencil, Plus, RefreshCw, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import type { CompositePanelSlot } from "@/lib/figures/types";
import type { CanvasActions } from "./CompositeCanvas";
import { LOST_CHART } from "./composition";

/** Marks what is dragged, so that a text or a file from elsewhere is not taken for a panel. */
const PANEL_TYPE = "application/x-figurism-panel";

interface PanelButtonsProps {
  panel: CompositePanelSlot;
  letter: string;
  slotCount: number;
  actions: CanvasActions;
}

/** The whole panel is one button. The user can also drag it onto another panel, and both change places. */
function OpenPanel({ panel, letter, actions }: Omit<PanelButtonsProps, "slotCount">) {
  const [isOver, setIsOver] = useState(false);
  return (
    <button
      type="button"
      aria-label={panel.figureId ? `Edit panel ${letter}` : `Choose your own chart for panel ${letter}`}
      draggable
      onClick={(event) => actions.onOpenPanel(panel, event.currentTarget.parentElement!)}
      onDragStart={(event) => event.dataTransfer.setData(PANEL_TYPE, String(panel.slotIndex))}
      onDragOver={(event) => { event.preventDefault(); setIsOver(true); }}
      onDragLeave={() => setIsOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setIsOver(false);
        const dragged = event.dataTransfer.getData(PANEL_TYPE);
        if (dragged) actions.onSwapPanels(Number(dragged), panel.slotIndex);
      }}
      className={`absolute inset-0 z-10 rounded-sm transition-shadow group-hover:shadow-[0_0_0_4px_#fff,0_0_0_5.5px_var(--color-border-strong)] ${isOver ? "shadow-[0_0_0_4px_#fff,0_0_0_6.5px_var(--color-accent)]" : ""}`}
    >
      <span className="absolute bottom-1 right-1 flex items-center gap-1.5 rounded-sm bg-accent py-1 pl-1.5 pr-2 text-xs font-semibold text-text-inverse opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
        <Pencil className="h-3.5 w-3.5" />
        {panel.figureId ? "Edit" : "Use your chart"}
      </span>
    </button>
  );
}

/** The buttons of a panel. They appear under the mouse, and also when the keyboard reaches one of them. */
export function PanelButtons({ panel, letter, slotCount, actions }: PanelButtonsProps) {
  const { slotIndex } = panel;
  return (
    <>
      <OpenPanel panel={panel} letter={letter} actions={actions} />
      <div className="absolute right-2 top-2 z-30 flex items-center gap-0.5 rounded-md bg-surface-elevated p-0.5 opacity-0 shadow-md transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
        {slotCount > 1 && (
          <Button variant="quiet" onClick={() => actions.onSwapPanels(slotIndex, (slotIndex + 1) % slotCount)} title="Swap with the next panel" aria-label={`Swap panel ${letter} with the next panel`}>
            <ArrowLeftRight className="h-4 w-4" />
            Swap
          </Button>
        )}
        <Button variant="quiet" onClick={() => actions.onAssign(slotIndex)} title="Choose another chart for this panel" aria-label={`Replace panel ${letter}`}>
          <RefreshCw className="h-4 w-4" />
          Replace
        </Button>
        <IconButton label={`Remove panel ${letter}`} tooltip="Remove panel" isDanger onClick={() => actions.onRemovePanel(slotIndex)}>
          <X className="h-4 w-4" />
        </IconButton>
      </div>
    </>
  );
}

interface EmptySlotProps {
  letter: string;
  slotName: string;
  letterFont: string;
  /** "lost": there was a chart, but it does not exist any more. "waiting": the chart is on its way. */
  state: "empty" | "lost" | "waiting";
  onClick: () => void;
}

const SLOT_NOTES = { empty: "One of your charts, or an example", lost: LOST_CHART, waiting: "Loading the chart…" };

export function EmptySlot({ letter, slotName, letterFont, state, onClick }: EmptySlotProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-full w-full flex-col items-center justify-center gap-1.5 rounded-md border border-dashed border-border-strong p-4 transition-colors hover:border-accent hover:bg-accent-subtle"
    >
      <span style={{ fontFamily: letterFont }} className="text-lg font-bold text-text-secondary">{letter}</span>
      <span className="flex items-center justify-center gap-1 text-sm font-semibold text-accent">
        <Plus className="h-4 w-4" />
        Choose panel {slotName}
      </span>
      <span className="block text-caption text-text-secondary">
        {SLOT_NOTES[state]}
      </span>
    </button>
  );
}
