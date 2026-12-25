"use client";

import React, { useState } from "react";
import { EditorBar } from "@/components/editor/EditorBar";
import { EditorDock } from "@/components/editor/EditorDock";
import { FigureSide } from "@/components/workspace/FigureSide";
import { figureDestinations } from "@/components/editor/figure-destinations";
import { FigureOutline } from "@/components/editor/FigureOutline";
import { FixPins } from "@/components/fixes/FixPins";
import { FixThread } from "@/components/fixes/FixThread";
import { PaperOutline } from "@/components/papers/PaperOutline";
import { FigureStage } from "@/components/editor/FigureStage";
import { LeaveDialog } from "@/components/editor/LeaveDialog";
import { PartSettings } from "@/components/editor/PartSettings";
import { SettingSuggestions } from "@/components/editor/SettingSuggestions";
import { TabBar, type EditorTab } from "@/components/editor/TabBar";
import { RowThread } from "@/components/editor/table/RowThread";
import { TablePane } from "@/components/editor/table/TablePane";
import { useAnnotationDrafts } from "@/components/editor/useAnnotationDrafts";
import { useEditorPage } from "@/components/editor/useEditorPage";
import type { FigureEditor } from "@/components/editor/useFigureEditor";
import { PiiReviewDialog } from "@/components/pii/PiiReviewDialog";
import { Divider } from "@/components/workspace/Divider";
import { Popover } from "@/components/workspace/Popover";
import { WorkspaceFrame } from "@/components/workspace/WorkspaceFrame";
import { findUnsorted } from "@/lib/papers/paper";

/** Asks what to do with personal data before the figure goes to the account. */
function EditorReview({ isReviewOpen, closeReview, removeValues }: Pick<FigureEditor, "isReviewOpen" | "closeReview" | "removeValues">) {
  return (
    <PiiReviewDialog
      isOpen={isReviewOpen}
      onClose={closeReview}
      onStripped={removeValues}
      reason="This figure is saved only in this browser so far. Decide about these columns, then save again to store it in your account."
    />
  );
}

type EditorPage = ReturnType<typeof useEditorPage>;

/** The paper of the chart, or the other charts that are in no paper. */
function EditorOutline({ editor, drawn: { place, library }, guard }: Pick<EditorPage, "editor" | "drawn" | "guard">) {
  if (!place) return <FigureOutline {...editor} figures={findUnsorted(library.papers, library.charts)} />;
  const { paper, figure, layout, change, addFigure } = place;
  return (
    <PaperOutline
      paper={paper} onChange={change} figure={figure} layout={layout} chartId={editor.figureId}
      onAddFigure={() => guard.open(addFigure)}
    />
  );
}

function ChartSettings({ editor, drawn: { place, styles, journalPreset }, ...part }: Pick<EditorPage, "editor" | "drawn"> & Omit<React.ComponentProps<typeof PartSettings>, "editor" | "paperColors" | "journalPreset">) {
  // The paper gives no colors to a heatmap that needs a scale, and none when each chart keeps its own.
  const paperColors = place && styles !== editor.styles ? { colors: styles.colors!, name: place.name, address: place.address } : undefined;
  return <PartSettings editor={editor} paperColors={paperColors} journalPreset={journalPreset} {...part} />;
}

interface EditorClientProps {
  figureId?: string;
  /** The id that a new figure gets. */
  newId?: string;
  /** The figure of a paper that the user comes from. */
  pageId?: string;
}

export default function EditorClient({ figureId, newId, pageId }: EditorClientProps) {
  const { canvasRef, editor, drawn, workspace, guard, parts, rows, fixes, zoom, setZoom, save, saveAndLeave } = useEditorPage(figureId, pageId, newId);
  const { view } = workspace;
  const drafts = useAnnotationDrafts();
  const [tableShare, setTableShare] = useState(42);
  const fixCount = fixes.list.open.length;
  const partList = (active: EditorTab | null) => <TabBar chartType={editor.chartType} activeTab={active} onChange={parts.choose} />;

  const settings = <ChartSettings editor={editor} drawn={drawn} drafts={drafts} part={view.part} />;

  return (
    <div onClickCapture={guard.checkClick}>
      <h1 className="sr-only">Figure editor</h1>
      <WorkspaceFrame
        bar={!view.isFocused && <EditorBar editor={editor} onSave={save} canvasRef={canvasRef} place={drawn.place} fixes={fixes} />}
        left={
          view.isTableOpen ? (
            <>
              <TablePane {...editor} {...rows.table} share={tableShare} onClose={() => workspace.toggle("table")} />
              <Divider share={tableShare} onChange={setTableShare} />
            </>
          ) : !view.isFocused && <EditorOutline editor={editor} drawn={drawn} guard={guard} />
        }
        right={view.side && (
          <FigureSide side={view.side} onChange={workspace.toggle} fixes={fixes} suggestions={<SettingSuggestions {...editor} />} parts={partList(view.part)}>
            {settings}
          </FigureSide>
        )}
        dock={
          <EditorDock workspace={workspace} fixCount={fixCount} findDestinations={() => figureDestinations(editor, workspace, drawn, guard.open)}>
            {partList(view.isPartFloating ? view.part : null)}
          </EditorDock>
        }
      >
        <FigureStage editor={editor} drawn={drawn} zoom={zoom} onZoomChange={setZoom} canvasRef={canvasRef} onPressPart={parts.press} {...rows.figure}>
          <FixPins fixes={fixes.pins} onPress={fixes.choose} />
        </FigureStage>
        {view.isPartFloating && (
          <Popover label="Settings of the chosen part" place={parts.place} sheetRef={canvasRef} onClose={workspace.closePart}>
            {settings}
          </Popover>
        )}
      </WorkspaceFrame>
      {fixes.linked && <FixThread id={fixes.linked} />}
      {rows.thread && <RowThread {...rows.thread} />}
      {guard.isAsking && <LeaveDialog onSave={saveAndLeave} onLeave={guard.leave} onStay={guard.stay} />}
      <EditorReview {...editor} />
    </div>
  );
}
