"use client";

import React, { useRef, useState } from "react";
import { Table2 } from "lucide-react";
import { EditorBar } from "@/components/editor/EditorBar";
import { figureDestinations } from "@/components/editor/figure-destinations";
import { findPartElement } from "@/components/editor/figure-parts";
import { FigureOutline } from "@/components/editor/FigureOutline";
import { FigureStage } from "@/components/editor/FigureStage";
import { LeaveDialog } from "@/components/editor/LeaveDialog";
import { PartSettings } from "@/components/editor/PartSettings";
import { TabBar, type EditorTab } from "@/components/editor/TabBar";
import { TablePane } from "@/components/editor/TablePane";
import { useAnnotationDrafts } from "@/components/editor/useAnnotationDrafts";
import { useFigureEditor } from "@/components/editor/useFigureEditor";
import { useLeaveGuard } from "@/components/editor/useLeaveGuard";
import { useSavedFigures } from "@/components/editor/useSavedFigures";
import { PiiReviewDialog } from "@/components/pii/PiiReviewDialog";
import { Divider } from "@/components/workspace/Divider";
import { Popover, type Place } from "@/components/workspace/Popover";
import { SidePanel } from "@/components/workspace/SidePanel";
import { useWorkspace } from "@/components/workspace/useWorkspace";
import { WorkspaceFrame } from "@/components/workspace/WorkspaceFrame";
import { WorkspaceTools } from "@/components/workspace/WorkspaceTools";

export default function EditorClient({ figureId }: { figureId?: string }) {
  const editor = useFigureEditor(figureId);
  const drafts = useAnnotationDrafts();
  const workspace = useWorkspace();
  const [zoom, setZoom] = useState<number | null>(null);
  const [tableShare, setTableShare] = useState(42);
  const [saveCount, setSaveCount] = useState(0);
  const [place, setPlace] = useState<Place | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const figures = useSavedFigures(saveCount);
  const guard = useLeaveGuard(editor.isUnsaved);
  const { view, toggle, showPart, closePart } = workspace;

  const save = async () => {
    const savedIn = await editor.save(zoom ?? 100);
    setSaveCount((count) => count + 1);
    return savedIn;
  };
  const saveAndLeave = async () => {
    // Personal data needs a decision first. The page then shows its own question.
    if ((await save()) === "needs-review") guard.stay();
    else guard.leave();
  };
  const pressPart = (part: EditorTab, element: Element | null) => {
    setPlace(element && element.getBoundingClientRect());
    showPart(part);
  };
  const choosePart = (part: EditorTab) => {
    if (view.isPartFloating && view.part === part) closePart();
    else pressPart(part, findPartElement(canvasRef.current, part));
  };

  const areSettingsOpen = view.side === "settings";
  const parts = (active: EditorTab | null) => <TabBar chartType={editor.chartType} activeTab={active} onChange={choosePart} />;

  return (
    <div onClickCapture={guard.checkClick}>
      <h1 className="sr-only">Figure editor</h1>
      <WorkspaceFrame
        bar={!view.isFocused && <EditorBar editor={editor} onSave={save} canvasRef={canvasRef} />}
        left={
          view.isTableOpen ? (
            <>
              <TablePane {...editor} share={tableShare} onClose={() => toggle("table")} />
              <Divider share={tableShare} onChange={setTableShare} />
            </>
          ) : !view.isFocused && <FigureOutline {...editor} figures={figures} />
        }
        right={areSettingsOpen && (
          <SidePanel label="Figure settings">
            <div className="flex-none border-b border-border px-3 py-2.5">{parts(view.part)}</div>
            <PartSettings editor={editor} drafts={drafts} part={view.part} className="flex-1 overflow-y-auto px-[18px] py-5" />
          </SidePanel>
        )}
        dock={
          <>
            {!areSettingsOpen && (
              <div className="max-w-full rounded-[11px] bg-surface-elevated p-1 shadow-float max-tablet:hidden">
                {parts(view.isPartFloating ? view.part : null)}
              </div>
            )}
            <WorkspaceTools
              workspace={workspace}
              ownTool={{ id: "table", name: "Table", icon: Table2, shortcut: "T", isOn: view.isTableOpen, onPress: () => toggle("table") }}
              findDestinations={() => figureDestinations(editor, workspace, figures, guard.open)}
            />
          </>
        }
      >
        <FigureStage editor={editor} zoom={zoom} onZoomChange={setZoom} canvasRef={canvasRef} onPressPart={pressPart} />
        {view.isPartFloating && (
          <Popover label="Settings of the chosen part" place={place} sheetRef={canvasRef} onClose={closePart}>
            <PartSettings editor={editor} drafts={drafts} part={view.part} />
          </Popover>
        )}
      </WorkspaceFrame>
      {guard.isAsking && <LeaveDialog onSave={saveAndLeave} onLeave={guard.leave} onStay={guard.stay} />}
      <PiiReviewDialog
        isOpen={editor.isReviewOpen}
        onClose={editor.closeReview}
        onStripped={editor.removeValues}
        reason="This figure is saved only in this browser so far. Decide about these columns, then save again to store it in your account."
      />
    </div>
  );
}
