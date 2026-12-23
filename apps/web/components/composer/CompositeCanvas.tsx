"use client";

import React from "react";
import { getPalette } from "@/lib/color/palettes";
import type { CompositePanelSlot, EditorStyles, MultiPanelLayoutGrid, PanelLetterFormat } from "@/lib/figures/types";
import { CompositePanel, EmptySlot } from "./CompositePanel";
import { computeCompositeLayout, formatPanelLetter } from "./layout-math";
import type { SharedLegend } from "./shared-legend";
import { SharedLegendView } from "./SharedLegendView";

export interface CompositeCanvasProps {
  layoutGrid: MultiPanelLayoutGrid;
  width?: number;
  /** The height of the whole figure. A shared legend takes its space from it. */
  height?: number;
  gap?: number;
  splitRatioRow?: number;
  splitRatioCol?: number;
  panelLetterFormat?: PanelLetterFormat;
  panelLetterFontSize?: number;
  panelLetterFontFamily?: "serif" | "sans";
  panels: CompositePanelSlot[];
  onSlotClick: (slotIndex: number) => void;
  onRemoveSlot: (slotIndex: number) => void;
  onSwapSlots?: (slotA: number, slotB: number) => void;
  harmonizePalette?: boolean;
  sharedPaletteId?: string;
  legend?: SharedLegend | null;
  zoom?: number;
}

export const CompositeCanvas = React.forwardRef<HTMLDivElement, CompositeCanvasProps>(function CompositeCanvas(props, ref) {
  const {
    layoutGrid, width = 720, height = 540, gap = 16, splitRatioRow, splitRatioCol, panels, legend, zoom = 100,
    panelLetterFormat = "(A)", panelLetterFontSize = 18, panelLetterFontFamily = "serif",
    onSlotClick, onRemoveSlot, onSwapSlots, harmonizePalette = false, sharedPaletteId = "okabe_ito",
  } = props;
  const slots = computeCompositeLayout(layoutGrid, width, height - (legend?.height ?? 0), gap, { splitRatioRow, splitRatioCol });
  const letterFontClass = panelLetterFontFamily === "serif" ? "font-serif" : "font-sans";
  const sharedStyles: EditorStyles = {
    ...(harmonizePalette && { paletteId: sharedPaletteId, colors: getPalette(sharedPaletteId).colors }),
    ...(legend && { groupColors: legend.colors }),
    // The canvas writes the letter itself, so the chart must not write it again.
    panelLetter: "",
  };

  return (
    <div
      ref={ref}
      id="figurism-composite-canvas"
      className="relative bg-white shadow-2xl rounded-xl border border-gray-200/90 transition-transform origin-center select-none flex flex-col"
      style={{ width: `${width}px`, height: `${height}px`, transform: `scale(${zoom / 100})` }}
    >
      <div className="relative flex-1 w-full overflow-hidden">
        {slots.map(({ slotIndex, defaultLetter, x, y, width: slotWidth, height: slotHeight }) => {
          const panel = panels.find((candidate) => candidate.slotIndex === slotIndex);
          const letter = formatPanelLetter(panel?.letter || defaultLetter, panelLetterFormat);
          return (
            <div
              key={slotIndex}
              data-slot-index={slotIndex}
              className="absolute group overflow-hidden bg-white/60 border border-gray-100 rounded-lg transition-all"
              style={{ left: `${x}px`, top: `${y}px`, width: `${slotWidth}px`, height: `${slotHeight}px` }}
            >
              {panel ? (
                <CompositePanel
                  panel={panel}
                  letter={letter}
                  letterFontSize={panelLetterFontSize}
                  letterFontClass={letterFontClass}
                  styles={{ ...panel.styles, ...sharedStyles }}
                  width={slotWidth}
                  height={slotHeight}
                  onSwap={onSwapSlots && slots.length > 1 ? () => onSwapSlots(slotIndex, (slotIndex + 1) % slots.length) : undefined}
                  onReplace={() => onSlotClick(slotIndex)}
                  onRemove={() => onRemoveSlot(slotIndex)}
                />
              ) : (
                <EmptySlot letter={letter} slotName={defaultLetter} letterFontClass={letterFontClass} onClick={() => onSlotClick(slotIndex)} />
              )}
            </div>
          );
        })}
      </div>
      {legend && <SharedLegendView legend={legend} width={width} />}
    </div>
  );
});
