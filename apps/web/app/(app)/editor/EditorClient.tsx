"use client";

import React, { useRef, useState } from "react";
import { CanvasArea } from "@/components/editor/CanvasArea";
import { DataDrawer } from "@/components/editor/DataDrawer";
import { EditorToolbar } from "@/components/editor/EditorToolbar";
import { TabBar, type EditorTab } from "@/components/editor/TabBar";
import { AnnotationsTab } from "@/components/editor/tabs/AnnotationsTab";
import { AxesTab } from "@/components/editor/tabs/AxesTab";
import { DataTab } from "@/components/editor/tabs/DataTab";
import { MarginsTab } from "@/components/editor/tabs/MarginsTab";
import { MarksTab } from "@/components/editor/tabs/MarksTab";
import { PiiReviewDialog } from "@/components/pii/PiiReviewDialog";
import { TabPanel } from "@/components/ui/Tabs";
import { useAnnotationDrafts } from "@/components/editor/useAnnotationDrafts";
import { chartGroups } from "@/lib/charts/groups";
import { useFigureEditor } from "@/components/editor/useFigureEditor";

export default function EditorClient({ figureId }: { figureId?: string }) {
  const editor = useFigureEditor(figureId);
  const drafts = useAnnotationDrafts();
  const [activeTab, setActiveTab] = useState<EditorTab>("data");
  const [zoom, setZoom] = useState(100);
  const canvasRef = useRef<HTMLDivElement>(null);

  return (
    <div className="flex flex-col h-screen w-full overflow-hidden">
      <EditorToolbar editor={editor} zoom={zoom} onZoomChange={setZoom} canvasRef={canvasRef} />
      <div className="flex flex-1 overflow-hidden relative">
        <aside aria-label="Figure settings" className="w-80 flex-shrink-0 border-r border-border flex flex-col">
          <TabBar chartType={editor.chartType} activeTab={activeTab} onChange={setActiveTab} />
          <TabPanel name="editor" active={activeTab} className="flex-1 overflow-y-auto p-4">
            {activeTab === "data" && <DataTab {...editor} />}
            {activeTab === "axes" && <AxesTab {...editor} />}
            {activeTab === "marks" && <MarksTab {...editor} groupCount={chartGroups(editor.chartType, editor.data, editor.mappings).length} />}
            {activeTab === "annotations" && <AnnotationsTab editor={editor} drafts={drafts} />}
            {activeTab === "margins" && <MarginsTab {...editor} />}
          </TabPanel>
        </aside>
        <div className="flex-1 flex flex-col relative overflow-hidden bg-desk">
          <CanvasArea editor={editor} zoom={zoom} canvasRef={canvasRef} />
          <DataDrawer data={editor.data} headers={editor.headers} />
        </div>
      </div>
      <PiiReviewDialog
        isOpen={editor.isReviewOpen}
        onClose={editor.closeReview}
        onStripped={editor.removeValues}
        reason="This figure is saved only in this browser so far. Decide about these columns, then save again to store it in your account."
      />
    </div>
  );
}
