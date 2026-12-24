import type { RefObject } from "react";
import { useRouter } from "next/navigation";
import { growIntoEditor } from "@/components/workspace/grow-into";
import { Stage } from "@/components/workspace/Stage";
import type { CompositePanelSlot } from "@/lib/figures/types";
import { CompositeCanvas } from "./CompositeCanvas";
import { JournalPage } from "./JournalPage";
import type { Composer } from "./useComposer";

interface ComposerStageProps {
  composer: Composer;
  canvasRef: RefObject<HTMLDivElement | null>;
  zoom: number | null;
  onZoomChange: (zoom: number | null) => void;
  /** Opens the window that puts a figure into a slot. */
  onAssign: (slotIndex: number) => void;
  onCaptionPress: () => void;
}

/** The width of a page (210 mm), and the space for the page title and a caption of a few lines, in pixels. */
const PAGE_WIDTH = 794;
const HEAD_AND_CAPTION = 140;

export function ComposerStage({ composer, canvasRef, zoom, onZoomChange, onAssign, onCaptionPress }: ComposerStageProps) {
  const { composition, canvasWidth, legend, removePanel, swapPanels } = composer;
  const router = useRouter();
  const openPanel = (panel: CompositePanelSlot, element: HTMLElement) => {
    if (panel.figureId) growIntoEditor(element, () => router.push(`/editor/${panel.figureId}`));
    else onAssign(panel.slotIndex);
  };

  return (
    <Stage figure={{ width: PAGE_WIDTH, height: composition.canvasHeight + HEAD_AND_CAPTION }} zoom={zoom} onZoomChange={onZoomChange}>
      <JournalPage composer={composer} onCaptionPress={onCaptionPress}>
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
          onSlotClick={onAssign}
          onOpenPanel={openPanel}
          onRemoveSlot={removePanel}
          onSwapSlots={swapPanels}
          harmonizePalette={composition.harmonizePalette}
          sharedPaletteId={composition.sharedPaletteId}
          legend={legend}
        />
      </JournalPage>
    </Stage>
  );
}
