import React, { useState } from "react";
import { ArrowLeftRight, Pencil, Plus, RefreshCw, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import type { CompositePanelSlot, EditorStyles } from "@/lib/figures/types";
import { ChartRenderer } from "../charts/ChartRenderer";

interface PanelActionsProps {
  onSwap?: () => void;
  onReplace: () => void;
  onRemove: () => void;
}

/** The buttons of a panel. They appear under the mouse, and also when the keyboard reaches one of them. */
function PanelActions({ onSwap, onReplace, onRemove }: PanelActionsProps) {
  return (
    <div className="absolute top-2 right-2 z-30 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity flex items-center gap-0.5 bg-surface-elevated p-0.5 rounded-md shadow-md">
      {onSwap && (
        <Button variant="quiet" onClick={onSwap} title="Cycle slot position">
          <ArrowLeftRight className="w-4 h-4" />
          Shift
        </Button>
      )}
      <Button variant="quiet" onClick={onReplace} title="Replace figure in this slot">
        <RefreshCw className="w-4 h-4" />
        Replace
      </Button>
      <IconButton label="Remove panel" isDanger onClick={onRemove}>
        <X className="w-4 h-4" />
      </IconButton>
    </div>
  );
}

interface CompositePanelProps extends PanelActionsProps {
  panel: CompositePanelSlot;
  letter: string;
  letterFontSize: number;
  letterFont: string;
  styles: EditorStyles;
  width: number;
  height: number;
  /** The user wants to change this panel. */
  onOpen: (element: HTMLElement) => void;
  /** Another panel was dropped here. */
  onDropPanel: (fromSlot: number) => void;
}

/** The whole panel is one button. The user can also drag it onto another panel, and both change places. */
function OpenPanel({ panel, letter, onOpen, onDropPanel }: Pick<CompositePanelProps, "panel" | "letter" | "onOpen" | "onDropPanel">) {
  const [isOver, setIsOver] = useState(false);
  return (
    <button
      type="button"
      aria-label={panel.figureId ? `Edit panel ${letter}` : `Choose your own figure for panel ${letter}`}
      draggable
      onClick={(event) => onOpen(event.currentTarget.parentElement!)}
      onDragStart={(event) => event.dataTransfer.setData("text/plain", String(panel.slotIndex))}
      onDragOver={(event) => { event.preventDefault(); setIsOver(true); }}
      onDragLeave={() => setIsOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setIsOver(false);
        onDropPanel(Number(event.dataTransfer.getData("text/plain")));
      }}
      className={`absolute inset-0 z-10 rounded-sm transition-shadow group-hover:shadow-[0_0_0_4px_#fff,0_0_0_5.5px_var(--color-border-strong)] ${isOver ? "shadow-[0_0_0_4px_#fff,0_0_0_6.5px_var(--color-accent)]" : ""}`}
    >
      <span className="absolute bottom-1 right-1 flex items-center gap-1.5 rounded-sm bg-accent py-1 pl-1.5 pr-2 text-xs font-semibold text-text-inverse opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
        <Pencil className="h-3.5 w-3.5" />
        {panel.figureId ? "Edit" : "Use your figure"}
      </span>
    </button>
  );
}

/** A slot with a chart, its letter and its buttons. */
export function CompositePanel({ panel, letter, letterFontSize, letterFont, styles, width, height, onOpen, onDropPanel, ...actions }: CompositePanelProps) {
  return (
    <div className="relative w-full h-full">
      <div
        className="absolute top-2.5 left-3 z-20 font-bold text-text-primary pointer-events-none"
        style={{ fontSize: `${letterFontSize}px`, fontFamily: letterFont }}
      >
        {letter}
      </div>
      <OpenPanel panel={panel} letter={letter} onOpen={onOpen} onDropPanel={onDropPanel} />
      <PanelActions {...actions} />
      <div className="w-full h-full flex items-center justify-center">
        <ChartRenderer
          templateId={panel.templateId}
          data={panel.data}
          config={{
            title: panel.title || "",
            mappings: panel.columnMappings,
            canvasData: panel.canvasData,
            showGrid: styles.showGrid !== false,
          }}
          styles={styles}
          annotations={panel.annotations}
          width={width}
          height={height}
        />
      </div>
    </div>
  );
}

interface EmptySlotProps {
  letter: string;
  slotName: string;
  letterFont: string;
  onClick: () => void;
}

export function EmptySlot({ letter, slotName, letterFont, onClick }: EmptySlotProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full h-full border border-dashed border-border-strong hover:border-accent hover:bg-accent-subtle rounded-md flex flex-col items-center justify-center p-4 transition-colors gap-1.5"
    >
      <span style={{ fontFamily: letterFont }} className="font-bold text-lg text-text-secondary">
        {letter}
      </span>
      <span className="text-sm font-semibold text-accent flex items-center justify-center gap-1">
        <Plus className="w-4 h-4" />
        <span>Assign Panel {slotName}</span>
      </span>
      <span className="text-caption text-text-secondary block">Choose saved figure or template</span>
    </button>
  );
}
