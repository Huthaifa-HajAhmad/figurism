import type { RefObject } from "react";
import { Stage } from "@/components/workspace/Stage";
import { CompositeCanvas } from "./CompositeCanvas";
import type { Composer } from "./useComposer";

interface ComposerStageProps {
  composer: Composer;
  canvasRef: RefObject<HTMLDivElement | null>;
  zoom: number | null;
  onZoomChange: (zoom: number | null) => void;
  onSlotClick: (slotIndex: number) => void;
}

export function ComposerStage({ composer, canvasRef, zoom, onZoomChange, onSlotClick }: ComposerStageProps) {
  const { composition, canvasWidth, legend, removePanel, swapPanels } = composer;

  return (
    <Stage figure={{ width: canvasWidth, height: composition.canvasHeight }} zoom={zoom} onZoomChange={onZoomChange}>
      <CompositeCanvas
        ref={canvasRef}
        layoutGrid={composition.layoutGrid}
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
      />
    </Stage>
  );
}
