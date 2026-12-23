"use client";

import { useState } from "react";
import { AssignPanelDialog } from "@/components/composer/AssignPanelDialog";
import { CanvasInfoBar } from "@/components/composer/CanvasInfoBar";
import { CanvasViewport } from "@/components/composer/CanvasViewport";
import { CaptionDrawer } from "@/components/composer/CaptionDrawer";
import { ComposerToolbar } from "@/components/composer/ComposerToolbar";
import { ComposerSidebar } from "@/components/composer/sidebar/ComposerSidebar";
import { useComposer } from "@/components/composer/useComposer";
import { useCompositeExport } from "@/components/composer/useCompositeExport";

export default function ComposerPage() {
  const composer = useComposer();
  const { canvasRef, isExporting, exportFigure } = useCompositeExport(composer);

  const [zoom, setZoom] = useState(100);
  const [isCaptionOpen, setIsCaptionOpen] = useState(false);
  const [slotToAssign, setSlotToAssign] = useState<number | null>(null);
  const closeDialog = () => setSlotToAssign(null);

  return (
    <div className="flex flex-col h-screen bg-[#F9FAFB] overflow-hidden">
      <ComposerToolbar
        composition={composer.composition}
        onChange={composer.change}
        zoom={zoom}
        onZoomChange={setZoom}
        isExporting={isExporting}
        onExport={exportFigure}
      />

      <div className="flex flex-1 overflow-hidden relative">
        <ComposerSidebar composer={composer} />

        <main className="flex-1 flex flex-col relative overflow-hidden bg-[#F4F4F1]">
          <CanvasInfoBar
            composer={composer}
            isCaptionOpen={isCaptionOpen}
            onToggleCaption={() => setIsCaptionOpen(!isCaptionOpen)}
          />
          <CanvasViewport composer={composer} canvasRef={canvasRef} zoom={zoom} onSlotClick={setSlotToAssign} />
          <CaptionDrawer composer={composer} isOpen={isCaptionOpen} onClose={() => setIsCaptionOpen(false)} />
        </main>
      </div>

      <AssignPanelDialog
        slotIndex={slotToAssign}
        onSelectFigure={(slotIndex, figure) => {
          composer.assignFigure(slotIndex, figure);
          closeDialog();
        }}
        onSelectExample={(slotIndex, example) => {
          composer.assignExample(slotIndex, example);
          closeDialog();
        }}
        onClose={closeDialog}
      />
    </div>
  );
}
