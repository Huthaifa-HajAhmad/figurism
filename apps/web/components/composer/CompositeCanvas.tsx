"use client";

import React from "react";
import { isHeatmap } from "@/components/editor/chart-kind";
import { BODY_FONT, TITLE_FONT } from "@/lib/charts/fonts";
import { getPalette } from "@/lib/color/palettes";
import { scalePalettes } from "@/lib/color/scale-palettes";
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
  onOpenPanel: (panel: CompositePanelSlot, element: HTMLElement) => void;
  onRemoveSlot: (slotIndex: number) => void;
  onSwapSlots?: (slotA: number, slotB: number) => void;
  harmonizePalette?: boolean;
  sharedPaletteId?: string;
  legend?: SharedLegend | null;
}

export const CompositeCanvas = React.forwardRef<HTMLDivElement, CompositeCanvasProps>(function CompositeCanvas(props, ref) {
  const {
    layoutGrid, width = 720, height = 540, gap = 16, splitRatioRow, splitRatioCol, panels, legend,
    panelLetterFormat = "(A)", panelLetterFontSize = 18, panelLetterFontFamily = "serif",
    onSlotClick, onOpenPanel, onRemoveSlot, onSwapSlots, harmonizePalette = false, sharedPaletteId = "okabe_ito",
  } = props;
  const slots = computeCompositeLayout(layoutGrid, width, height - (legend?.height ?? 0), gap, { splitRatioRow, splitRatioCol });
  const letterFont = panelLetterFontFamily === "serif" ? TITLE_FONT : BODY_FONT;
  const stylesOf = ({ templateId, styles }: CompositePanelSlot): EditorStyles => {
    // Colours for separate groups cannot show the values of a heatmap, so it then keeps its own palette.
    const fits = !isHeatmap(templateId) || scalePalettes(styles).some(({ id }) => id === sharedPaletteId);
    return {
      ...styles,
      ...(harmonizePalette && fits && { paletteId: sharedPaletteId, colors: getPalette(sharedPaletteId).colors }),
      ...(legend && { groupColors: legend.colors }),
      // The canvas writes the letter itself, so the chart must not write it again.
      panelLetter: "",
    };
  };

  return (
    <div
      ref={ref}
      id="figurism-composite-canvas"
      className="relative flex select-none flex-col bg-surface-elevated"
      style={{ width: `${width}px`, height: `${height}px` }}
    >
      <div className="relative flex-1 w-full">
        {slots.map(({ slotIndex, defaultLetter, x, y, width: slotWidth, height: slotHeight }) => {
          const panel = panels.find((candidate) => candidate.slotIndex === slotIndex);
          const letter = formatPanelLetter(panel?.letter || defaultLetter, panelLetterFormat);
          return (
            <div
              key={slotIndex}
              data-slot-index={slotIndex}
              className="group absolute transition-all"
              style={{ left: `${x}px`, top: `${y}px`, width: `${slotWidth}px`, height: `${slotHeight}px` }}
            >
              {panel ? (
                <CompositePanel
                  panel={panel}
                  letter={letter}
                  letterFontSize={panelLetterFontSize}
                  letterFont={letterFont}
                  styles={stylesOf(panel)}
                  width={slotWidth}
                  height={slotHeight}
                  onOpen={(element) => onOpenPanel(panel, element)}
                  onSwap={onSwapSlots && slots.length > 1 ? () => onSwapSlots(slotIndex, (slotIndex + 1) % slots.length) : undefined}
                  onDropPanel={(from) => from !== slotIndex && onSwapSlots?.(from, slotIndex)}
                  onReplace={() => onSlotClick(slotIndex)}
                  onRemove={() => onRemoveSlot(slotIndex)}
                />
              ) : (
                <EmptySlot letter={letter} slotName={defaultLetter} letterFont={letterFont} onClick={() => onSlotClick(slotIndex)} />
              )}
            </div>
          );
        })}
      </div>
      {legend && <SharedLegendView legend={legend} width={width} />}
    </div>
  );
});
