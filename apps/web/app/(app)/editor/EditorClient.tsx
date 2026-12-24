"use client";

import React, { useRef, useState } from "react";
import { EditorBar } from "@/components/editor/EditorBar";
import { EditorDock } from "@/components/editor/EditorDock";
import { EditorSide } from "@/components/editor/EditorSide";
import { figureDestinations } from "@/components/editor/figure-destinations";
import { FigureOutline } from "@/components/editor/FigureOutline";
import { FixPins } from "@/components/editor/fixes/FixPins";
import { FixThread } from "@/components/editor/fixes/FixThread";
import { useFixView } from "@/components/editor/fixes/useFixView";
import { FigureStage } from "@/components/editor/FigureStage";
import { LeaveDialog } from "@/components/editor/LeaveDialog";
import { PartSettings } from "@/components/editor/PartSettings";
import { TabBar, type EditorTab } from "@/components/editor/TabBar";
import { RowThread } from "@/components/editor/table/RowThread";
import { TablePane } from "@/components/editor/table/TablePane";
import { useRowLink } from "@/components/editor/table/useRowLink";
import { useAnnotationDrafts } from "@/components/editor/useAnnotationDrafts";
import { useFigureEditor } from "@/components/editor/useFigureEditor";
import { useLeaveGuard } from "@/components/editor/useLeaveGuard";
import { usePartSettings } from "@/components/editor/usePartSettings";
import { useSavedFigures } from "@/components/editor/useSavedFigures";
import { PiiReviewDialog } from "@/components/pii/PiiReviewDialog";
import { Divider } from "@/components/workspace/Divider";
import { Popover } from "@/components/workspace/Popover";
import { useWorkspace } from "@/components/workspace/useWorkspace";
import { WorkspaceFrame } from "@/components/workspace/WorkspaceFrame";

export default function EditorClient({ figureId }: { figureId?: string }) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const editor = useFigureEditor(figureId);
  const drafts = useAnnotationDrafts();
  const workspace = useWorkspace();
  const { view } = workspace;
  const parts = usePartSettings(workspace, canvasRef);
  const rows = useRowLink(editor.data, workspace, canvasRef);
  const fixes = useFixView(editor, workspace, canvasRef, { showPart: parts.show, showLeftOut: rows.showLeftOut });
  const fixCount = fixes.list.open.length;
  const guard = useLeaveGuard(editor.isUnsaved);
  const [zoom, setZoom] = useState<number | null>(null);
  const [tableShare, setTableShare] = useState(42);
  const [saveCount, setSaveCount] = useState(0);
  const figures = useSavedFigures(saveCount);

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
  const partList = (active: EditorTab | null) => <TabBar chartType={editor.chartType} activeTab={active} onChange={parts.choose} />;

  return (
    <div onClickCapture={guard.checkClick}>
      <h1 className="sr-only">Figure editor</h1>
      <WorkspaceFrame
        bar={!view.isFocused && <EditorBar editor={editor} onSave={save} canvasRef={canvasRef} fixCount={fixCount} onShowFixes={fixes.showList} />}
        left={
          view.isTableOpen ? (
            <>
              <TablePane {...editor} {...rows.table} share={tableShare} onClose={() => workspace.toggle("table")} />
              <Divider share={tableShare} onChange={setTableShare} />
            </>
          ) : !view.isFocused && <FigureOutline {...editor} figures={figures} />
        }
        right={view.side && (
          <EditorSide side={view.side} onChange={workspace.toggle} fixes={fixes} parts={partList(view.part)}>
            <PartSettings editor={editor} drafts={drafts} part={view.part} />
          </EditorSide>
        )}
        dock={
          <EditorDock workspace={workspace} fixCount={fixCount} findDestinations={() => figureDestinations(editor, workspace, figures, guard.open)}>
            {partList(view.isPartFloating ? view.part : null)}
          </EditorDock>
        }
      >
        <FigureStage editor={editor} zoom={zoom} onZoomChange={setZoom} canvasRef={canvasRef} onPressPart={parts.press} {...rows.figure}>
          <FixPins fixes={fixes.pins} onPress={fixes.choose} />
        </FigureStage>
        {view.isPartFloating && (
          <Popover label="Settings of the chosen part" place={parts.place} sheetRef={canvasRef} onClose={workspace.closePart}>
            <PartSettings editor={editor} drafts={drafts} part={view.part} />
          </Popover>
        )}
      </WorkspaceFrame>
      {fixes.linked && <FixThread id={fixes.linked} />}
      {rows.thread && <RowThread {...rows.thread} />}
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
