import type { ReactNode, RefObject } from "react";
import { useRouter } from "next/navigation";
import { growIntoEditor } from "@/components/workspace/grow-into";
import { Stage } from "@/components/workspace/Stage";
import type { CompositePanelSlot } from "@/lib/figures/types";
import { chartAddress } from "@/lib/papers/paper";
import { CompositeCanvas } from "./CompositeCanvas";
import { JournalPage } from "./JournalPage";
import type { Composer } from "./useComposer";

interface ComposerStageProps {
  composer: Composer;
  canvasRef: RefObject<HTMLDivElement | null>;
  zoom: number | null;
  onZoomChange: (zoom: number | null) => void;
  /** Opens the window that puts a chart into a slot. */
  onAssign: (slotIndex: number) => void;
  onCaptionPress: () => void;
  /** False when the charts on the server could not be loaded. */
  isComplete: boolean;
  /** The numbers of the fixes. They lie above the figure, outside of the export. */
  children: ReactNode;
}

/** The width of a page (210 mm), and the space for the page title and a caption of a few lines, in pixels. */
const PAGE_WIDTH = 794;
const HEAD_AND_CAPTION = 140;

export function ComposerStage({ composer, canvasRef, zoom, onZoomChange, onAssign, onCaptionPress, isComplete, children }: ComposerStageProps) {
  const { paper, composition, removePanel, swapPanels } = composer;
  const router = useRouter();
  const openPanel = ({ figureId, slotIndex }: CompositePanelSlot, element: HTMLElement) => {
    if (figureId) growIntoEditor(element, () => router.push(chartAddress(figureId, composition)));
    else onAssign(slotIndex);
  };

  return (
    <Stage
      figure={{ width: PAGE_WIDTH, height: composition.canvasHeight + HEAD_AND_CAPTION }}
      zoom={zoom}
      onZoomChange={onZoomChange}
      notice={!isComplete && (
        <p role="status" className="mb-4 rounded-md bg-warning-light px-3 py-2 text-sm text-warning">
          The charts on the server could not be loaded, so some panels can be missing here.
        </p>
      )}
    >
      <JournalPage composer={composer} onCaptionPress={onCaptionPress}>
        <div className="relative">
          <CompositeCanvas
            ref={canvasRef}
            layout={composer.layout}
            figure={composition}
            paletteId={paper.paletteId}
            actions={{ onAssign, onOpenPanel: openPanel, onRemovePanel: removePanel, onSwapPanels: swapPanels }}
          />
          {children}
        </div>
      </JournalPage>
    </Stage>
  );
}
