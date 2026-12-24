"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { FileText } from "lucide-react";
import { AssignPanelDialog } from "@/components/composer/AssignPanelDialog";
import { CaptionDrawer } from "@/components/composer/CaptionDrawer";
import { composerDestinations } from "@/components/composer/composer-destinations";
import { ComposerStage } from "@/components/composer/ComposerStage";
import { JOURNAL_PRESETS } from "@/components/composer/journal-presets";
import { ComposerSidebar } from "@/components/composer/sidebar/ComposerSidebar";
import { PanelListSection } from "@/components/composer/sidebar/PanelListSection";
import { useComposer, type Composer } from "@/components/composer/useComposer";
import { useCompositeExport } from "@/components/composer/useCompositeExport";
import { ExportMenu } from "@/components/ui/ExportMenu";
import { OutlinePanel } from "@/components/workspace/OutlinePanel";
import { SidePanel } from "@/components/workspace/SidePanel";
import { useWorkspace } from "@/components/workspace/useWorkspace";
import { WorkspaceBar } from "@/components/workspace/WorkspaceBar";
import { WorkspaceFrame } from "@/components/workspace/WorkspaceFrame";
import { WorkspaceTools } from "@/components/workspace/WorkspaceTools";

function ComposerBar({ composer, children }: { composer: Composer; children: ReactNode }) {
  return (
    <WorkspaceBar
      title={
        <input
          type="text"
          aria-label="Title of the composed figure"
          value={composer.composition.title}
          onChange={(e) => composer.change({ title: e.target.value })}
          className="h-8 w-96 min-w-0 truncate rounded-md bg-transparent px-2 font-semibold transition-colors hover:bg-accent-light"
        />
      }
    >
      {children}
    </WorkspaceBar>
  );
}

function ComposerOutline({ composer }: { composer: Composer }) {
  return (
    <OutlinePanel
      label="Panels of this figure"
      journal={composer.composition.journalPreset}
      journals={JOURNAL_PRESETS}
      onJournalChange={(journalPreset) => composer.change({ journalPreset })}
    >
      <div className="px-2"><PanelListSection composer={composer} /></div>
    </OutlinePanel>
  );
}

export default function ComposerPage() {
  const composer = useComposer();
  const workspace = useWorkspace();
  const router = useRouter();
  const { canvasRef, isExporting, exportFigure } = useCompositeExport(composer);

  const [zoom, setZoom] = useState<number | null>(null);
  const [isCaptionOpen, setIsCaptionOpen] = useState(false);
  const [slotToAssign, setSlotToAssign] = useState<number | null>(null);
  const closeDialog = () => setSlotToAssign(null);
  const toggleCaption = () => setIsCaptionOpen(!isCaptionOpen);
  const { view } = workspace;

  return (
    <>
      <h1 className="sr-only">Manuscript composer</h1>
      <WorkspaceFrame
        bar={!view.isFocused && (
          <ComposerBar composer={composer}>
            <ExportMenu isExporting={isExporting} onExport={exportFigure} />
          </ComposerBar>
        )}
        left={!view.isFocused && <ComposerOutline composer={composer} />}
        right={view.side === "settings" && (
          <SidePanel label="Composer settings"><ComposerSidebar composer={composer} /></SidePanel>
        )}
        dock={
          <>
            <CaptionDrawer composer={composer} isOpen={isCaptionOpen} onClose={() => setIsCaptionOpen(false)} />
            <WorkspaceTools
              workspace={workspace}
              closeOwn={() => { setIsCaptionOpen(false); return isCaptionOpen; }}
              ownTools={[{ id: "caption", name: "Caption", icon: FileText, shortcut: "C", isOn: isCaptionOpen, onPress: toggleCaption }]}
              findDestinations={() => composerDestinations(composer, workspace, { toggleCaption, assign: setSlotToAssign, open: router.push })}
            />
          </>
        }
      >
        <ComposerStage composer={composer} canvasRef={canvasRef} zoom={zoom} onZoomChange={setZoom} onAssign={setSlotToAssign} onCaptionPress={() => setIsCaptionOpen(true)} />
      </WorkspaceFrame>

      <AssignPanelDialog
        slotIndex={slotToAssign}
        onSelectFigure={(...choice) => { composer.assignFigure(...choice); closeDialog(); }}
        onSelectExample={(...choice) => { composer.assignExample(...choice); closeDialog(); }}
        onClose={closeDialog}
      />
    </>
  );
}
