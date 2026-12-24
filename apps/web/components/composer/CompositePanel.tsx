import React from "react";
import { ArrowLeftRight, Plus, RefreshCw, X } from "lucide-react";
import type { CompositePanelSlot, EditorStyles } from "@/lib/figures/types";
import { ChartRenderer } from "../charts/ChartRenderer";

const ACTION_CLASS = "p-1 rounded text-xs transition-colors flex items-center gap-1";

interface PanelActionsProps {
  onSwap?: () => void;
  onReplace: () => void;
  onRemove: () => void;
}

/** The buttons of a panel. They appear under the mouse, and also when the keyboard reaches one of them. */
function PanelActions({ onSwap, onReplace, onRemove }: PanelActionsProps) {
  return (
    <div className="absolute top-2 right-2 z-30 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity flex items-center gap-1 bg-white/95 backdrop-blur-xs p-1 rounded-lg border border-gray-200/90 shadow-sm">
      {onSwap && (
        <button onClick={onSwap} className={`${ACTION_CLASS} text-gray-600 hover:text-[#0D7377] hover:bg-gray-100`} title="Cycle slot position">
          <ArrowLeftRight className="w-3.5 h-3.5" />
          <span className="text-[10px] font-semibold">Shift</span>
        </button>
      )}
      <button onClick={onReplace} className={`${ACTION_CLASS} text-gray-600 hover:text-[#0D7377] hover:bg-gray-100`} title="Replace figure in this slot">
        <RefreshCw className="w-3.5 h-3.5" />
        <span className="text-[10px] font-semibold">Replace</span>
      </button>
      <button onClick={onRemove} className={`${ACTION_CLASS} text-gray-500 hover:text-red-600 hover:bg-red-50`} title="Remove panel">
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

interface CompositePanelProps extends PanelActionsProps {
  panel: CompositePanelSlot;
  letter: string;
  journalPreset?: string;
  letterFontSize: number;
  letterFont: string;
  styles: EditorStyles;
  width: number;
  height: number;
}

/** A slot with a chart, its letter and its buttons. */
export function CompositePanel({ panel, letter, letterFontSize, letterFont, journalPreset, styles, width, height, ...actions }: CompositePanelProps) {
  return (
    <div className="relative w-full h-full">
      <div
        className="absolute top-2.5 left-3 z-20 font-bold text-gray-950 pointer-events-none drop-shadow-xs"
        style={{ fontSize: `${letterFontSize}px`, fontFamily: letterFont }}
      >
        {letter}
      </div>
      <PanelActions {...actions} />
      <div className="w-full h-full flex items-center justify-center">
        <ChartRenderer
          templateId={panel.templateId}
          data={panel.data}
          config={{
            title: panel.title || "",
            mappings: panel.columnMappings,
            canvasData: panel.canvasData,
            isCut: panel.isCut,
            showGrid: styles.showGrid !== false,
          }}
          styles={styles}
          annotations={panel.annotations}
          journalPreset={journalPreset}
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
      className="w-full h-full border-2 border-dashed border-gray-200 hover:border-[#0D7377]/60 hover:bg-[#0D7377]/5 rounded-lg flex flex-col items-center justify-center p-4 cursor-pointer transition-all gap-2"
    >
      <span style={{ fontFamily: letterFont }} className="w-10 h-10 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center font-bold text-base group-hover:bg-[#0D7377]/10 group-hover:text-[#0D7377] transition-colors">
        {letter}
      </span>
      <span className="text-xs font-semibold text-gray-700 flex items-center justify-center gap-1">
        <Plus className="w-3.5 h-3.5 text-[#0D7377]" />
        <span>Assign Panel {slotName}</span>
      </span>
      <span className="text-[10px] text-gray-500 block">Choose saved figure or template</span>
    </button>
  );
}
