"use client";

import React, { useRef } from "react";
import { 
  CompositePanelSlot, 
  MultiPanelLayoutGrid, 
  PanelLetterFormat,
  EditorStyles 
} from "@/lib/figures/types";
import { computeCompositeLayout, formatPanelLetter } from "./layout-math";
import { ChartRenderer } from "../charts/ChartRenderer";
import { Plus, X, RefreshCw, ArrowLeftRight, ChevronLeft, ChevronRight } from "lucide-react";
import { COLOR_PALETTES, getPalette } from "@/lib/color/palettes";

export interface CompositeCanvasProps {
  layoutGrid: MultiPanelLayoutGrid;
  width?: number;
  height?: number;
  gap?: number;
  splitRatioRow?: number;
  splitRatioCol?: number;
  panelLetterFormat?: PanelLetterFormat;
  panelLetterFontSize?: number;
  panelLetterFontFamily?: 'serif' | 'sans';
  panels: CompositePanelSlot[];
  onSlotClick: (slotIndex: number) => void;
  onRemoveSlot: (slotIndex: number) => void;
  onSwapSlots?: (slotA: number, slotB: number) => void;
  harmonizePalette?: boolean;
  sharedPaletteId?: string;
  legendPosition?: 'none' | 'top' | 'bottom' | 'right';
  zoom?: number;
}

export const CompositeCanvas = React.forwardRef<HTMLDivElement, CompositeCanvasProps>(
  (
    {
      layoutGrid,
      width = 720,
      height = 540,
      gap = 16,
      splitRatioRow = 0.5,
      splitRatioCol = 0.5,
      panelLetterFormat = '(A)',
      panelLetterFontSize = 18,
      panelLetterFontFamily = 'serif',
      panels,
      onSlotClick,
      onRemoveSlot,
      onSwapSlots,
      harmonizePalette = false,
      sharedPaletteId = 'okabe_ito',
      legendPosition = 'none',
      zoom = 100,
    },
    ref
  ) => {
    const activePalette = getPalette(sharedPaletteId);
    const legendBarHeight = (legendPosition === 'top' || legendPosition === 'bottom') ? 37 : 0;
    const availableGridHeight = Math.max(100, height - legendBarHeight);

    const slots = computeCompositeLayout(layoutGrid, width, availableGridHeight, gap, {
      splitRatioRow,
      splitRatioCol,
    });

    return (
      <div 
        ref={ref}
        id="figurism-composite-canvas"
        className="relative bg-white shadow-2xl rounded-xl border border-gray-200/90 transition-transform origin-center select-none flex flex-col"
        style={{
          width: `${width}px`,
          height: `${height}px`,
          transform: `scale(${zoom / 100})`,
        }}
      >
        {/* Optional Top Shared Legend */}
        {legendPosition === 'top' && (
          <div className="w-full px-6 py-2 border-b border-gray-100 flex items-center justify-center gap-6 bg-gray-50/50 flex-shrink-0">
            {activePalette.colors.slice(0, 4).map((c, i) => (
              <div key={i} className="flex items-center gap-1.5 text-xs font-medium text-gray-700">
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: c }} />
                <span>Group {String.fromCharCode(65 + i)}</span>
              </div>
            ))}
          </div>
        )}

        {/* Main Panels Grid Container */}
        <div className="relative flex-1 w-full h-full overflow-hidden">
          {slots.map((slotBox) => {
            const panel = panels.find((p) => p.slotIndex === slotBox.slotIndex);
            const letterText = formatPanelLetter(
              panel?.letter || slotBox.defaultLetter,
              panelLetterFormat
            );

            const effectiveStyles: EditorStyles = {
              ...(panel?.styles || {}),
              paletteId: (harmonizePalette && sharedPaletteId) ? sharedPaletteId : panel?.styles?.paletteId,
              panelLetter: "", // Panel letter rendered explicitly in composite header
            };

            return (
              <div
                key={slotBox.slotIndex}
                className="absolute group overflow-hidden bg-white/60 border border-gray-100 rounded-lg transition-all"
                style={{
                  left: `${slotBox.x}px`,
                  top: `${slotBox.y}px`,
                  width: `${slotBox.width}px`,
                  height: `${slotBox.height}px`,
                }}
              >
                {panel ? (
                  // Populated Slot with Live Chart
                  <div className="relative w-full h-full">
                    {/* High-Impact Scientific Panel Letter */}
                    <div 
                      className={`absolute top-2.5 left-3 z-20 font-bold text-gray-950 pointer-events-none drop-shadow-xs ${
                        panelLetterFontFamily === 'serif' ? 'font-serif' : 'font-sans'
                      }`}
                      style={{ fontSize: `${panelLetterFontSize}px` }}
                    >
                      {letterText}
                    </div>

                    {/* Panel Hover Action Bar */}
                    <div className="absolute top-2 right-2 z-30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 bg-white/95 backdrop-blur-xs p-1 rounded-lg border border-gray-200/90 shadow-sm">
                      {/* Slot Swap controls */}
                      {onSwapSlots && slots.length > 1 && (
                        <button
                          onClick={() => {
                            const nextSlot = (slotBox.slotIndex + 1) % slots.length;
                            onSwapSlots(slotBox.slotIndex, nextSlot);
                          }}
                          className="p-1 text-gray-500 hover:text-[#0D7377] hover:bg-gray-100 rounded text-xs transition-colors flex items-center gap-1"
                          title="Cycle slot position"
                        >
                          <ArrowLeftRight className="w-3.5 h-3.5" />
                          <span className="text-[10px] font-semibold">Shift</span>
                        </button>
                      )}
                      <button
                        onClick={() => onSlotClick(slotBox.slotIndex)}
                        className="p-1 text-gray-500 hover:text-[#0D7377] hover:bg-gray-100 rounded text-xs transition-colors flex items-center gap-1"
                        title="Replace figure in this slot"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span className="text-[10px] font-semibold">Replace</span>
                      </button>
                      <button
                        onClick={() => onRemoveSlot(slotBox.slotIndex)}
                        className="p-1 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded text-xs transition-colors"
                        title="Remove panel"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Live Rendered Chart */}
                    <div className="w-full h-full flex items-center justify-center">
                      <ChartRenderer
                        templateId={panel.templateId}
                        data={panel.data}
                        config={{
                          title: panel.title || "",
                          mappings: panel.columnMappings,
                          showGrid: effectiveStyles.showGrid !== false,
                        }}
                        styles={effectiveStyles}
                        annotations={panel.annotations}
                        width={slotBox.width}
                        height={slotBox.height}
                      />
                    </div>
                  </div>
                ) : slotBox.isLegendSlot ? (
                  // Dedicated Shared Cohort/Variant Legend Slot
                  <div className="w-full h-full bg-slate-50/80 border border-slate-200/80 rounded-lg flex flex-col items-center justify-center p-4 gap-3 select-none">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Shared Cohort / Variant Legend
                    </span>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                      {activePalette.colors.slice(0, 6).map((c, i) => (
                        <div key={i} className="flex items-center gap-2 text-[11px] font-medium text-slate-700">
                          <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: c }} />
                          <span>
                            {i === 0
                              ? "Proband / Case"
                              : i === 1
                              ? "Control / Benign"
                              : i === 2
                              ? "Pathogenic"
                              : i === 3
                              ? "VUS"
                              : i === 4
                              ? "Wildtype"
                              : `Cohort ${i + 1}`}
                          </span>
                        </div>
                      ))}
                    </div>
                    <span className="text-[9px] text-slate-400 italic">
                      Dedicated axis preserves uncrowded data panels (figures4papers standard)
                    </span>
                  </div>
                ) : (
                  // Empty Slot Dropzone
                  <div 
                    onClick={() => onSlotClick(slotBox.slotIndex)}
                    className="w-full h-full border-2 border-dashed border-gray-200 hover:border-[#0D7377]/60 hover:bg-[#0D7377]/5 rounded-lg flex flex-col items-center justify-center p-4 cursor-pointer transition-all gap-2"
                  >
                    <div className={`w-10 h-10 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center font-bold text-base group-hover:bg-[#0D7377]/10 group-hover:text-[#0D7377] transition-colors ${
                      panelLetterFontFamily === 'serif' ? 'font-serif' : 'font-sans'
                    }`}>
                      {letterText}
                    </div>
                    <div className="text-center">
                      <div className="text-xs font-semibold text-gray-700 flex items-center justify-center gap-1">
                        <Plus className="w-3.5 h-3.5 text-[#0D7377]" />
                        <span>Assign Panel {slotBox.defaultLetter}</span>
                      </div>
                      <span className="text-[10px] text-gray-400 block mt-0.5">
                        Choose saved figure or template
                      </span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Optional Bottom Shared Legend */}
        {legendPosition === 'bottom' && (
          <div className="w-full px-6 py-2 border-t border-gray-100 flex items-center justify-center gap-6 bg-gray-50/50 flex-shrink-0">
            {activePalette.colors.slice(0, 4).map((c, i) => (
              <div key={i} className="flex items-center gap-1.5 text-xs font-medium text-gray-700">
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: c }} />
                <span>Group {String.fromCharCode(65 + i)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }
);

CompositeCanvas.displayName = "CompositeCanvas";

