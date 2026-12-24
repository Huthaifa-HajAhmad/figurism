import type { RefObject } from "react";
import { CompositeCanvas } from "./CompositeCanvas";
import type { Composer } from "./useComposer";

interface CanvasViewportProps {
  composer: Composer;
  canvasRef: RefObject<HTMLDivElement | null>;
  zoom: number;
  onSlotClick: (slotIndex: number) => void;
}

export function CanvasViewport({ composer, canvasRef, zoom, onSlotClick }: CanvasViewportProps) {
  const { composition, canvasWidth, legend, removePanel, swapPanels } = composer;

  return (
    <div
      className="flex-1 overflow-auto flex p-8 relative"
      style={{
        backgroundImage: "radial-gradient(#d1d5db 1.2px, transparent 1.2px)",
        backgroundSize: "24px 24px",
      }}
    >
      <CompositeCanvas
        ref={canvasRef}
        layoutGrid={composition.layoutGrid}
        journalPreset={composition.journalPreset}
        width={canvasWidth}
        height={composition.canvasHeight}
        gap={composition.gap}
        splitRatioRow={composition.splitRatioRow}
        splitRatioCol={composition.splitRatioCol}
        panelLetterFormat={composition.panelLetterFormat}
        panelLetterFontSize={composition.panelLetterFontSize}
        panelLetterFontFamily={composition.panelLetterFontFamily}
        panels={composition.panels}
        onSlotClick={onSlotClick}
        onRemoveSlot={removePanel}
        onSwapSlots={swapPanels}
        harmonizePalette={composition.harmonizePalette}
        sharedPaletteId={composition.sharedPaletteId}
        legend={legend}
        zoom={zoom}
      />
    </div>
  );
}
