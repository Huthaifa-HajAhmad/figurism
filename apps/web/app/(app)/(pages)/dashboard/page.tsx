"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { BackupDialog } from "@/components/library/BackupDialog";
import { DraftList } from "@/components/library/DraftList";
import { OpenBackupDialog } from "@/components/library/OpenBackupDialog";
import { NewPaperDialog } from "@/components/library/NewPaperDialog";
import { PaperRow } from "@/components/library/PaperRow";
import { UnsortedRow } from "@/components/library/UnsortedRow";
import { WorkSafety } from "@/components/library/WorkSafety";
import { useLibraryActions } from "@/components/library/useLibraryActions";
import { Button, buttonClass } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { findUnsorted } from "@/lib/papers/paper";

function NothingYet() {
  return (
    <div className="border-t border-border px-12 py-10 max-tablet:px-5">
      <h2 className="mb-1 text-h2 font-semibold">Nothing here yet</h2>
      <p className="mb-5 max-w-lg text-text-secondary">
        Upload a table (Excel, CSV or TSV) and make a chart of it. Or start a paper, and plan its figures with examples.
      </p>
      <div className="flex flex-wrap gap-2">
        <Link href="/upload" className={buttonClass("primary", "md")}>Upload a table</Link>
        <Link href="/templates" className={buttonClass("secondary", "md")}>Look at the chart types</Link>
      </div>
    </div>
  );
}

export default function LibraryPage() {
  const { library, newPaper, setNewPaper, createPaper, deletePaper, discardDraft, charts: chartActions } = useLibraryActions();
  const { papers, charts, drafts, damaged, isComplete, isLoaded } = library;
  const unsorted = findUnsorted(papers, charts);
  const hasWork = papers.length + charts.length + drafts.length > 0;
  const [backup, setBackup] = useState<"download" | "open" | null>(null);

  return (
    <div className="pb-16">
      <header className="flex flex-wrap items-center justify-between gap-4 px-12 pb-7 pt-9 max-tablet:px-5">
        <h1 className="text-[36px] font-semibold leading-[1.1] tracking-[-0.03em]">Your papers</h1>
        <div className="flex flex-wrap gap-2">
          {hasWork && <Button size="md" variant="quiet" onClick={() => setBackup("download")}>Download backup</Button>}
          <Button size="md" variant="quiet" onClick={() => setBackup("open")}>Open backup</Button>
          <Button size="md" onClick={() => setNewPaper({})}>New paper</Button>
          <Link href="/upload" className={buttonClass("primary", "md")}><Plus className="h-4 w-4" />New chart</Link>
        </div>
      </header>

      {!isComplete && (
        <Notice tone="warning" role="status" className="mx-12 mb-7 max-tablet:mx-5">
          The papers and charts on the server could not be loaded. This list shows only what is saved in this browser.
        </Notice>
      )}
      {damaged.length > 0 && (
        <Notice tone="error" role="alert" className="mx-12 mb-7 max-tablet:mx-5">
          This browser cannot read its list of {damaged.join(" and ")} any more, so they are missing here. If you have a backup file, open it to get them back.
        </Notice>
      )}
      {isLoaded && <WorkSafety library={library} onDownload={() => setBackup("download")} />}
      <DraftList drafts={drafts} onDelete={discardDraft} />
      {!isLoaded && <p role="status" className="px-12 text-text-secondary max-tablet:px-5">Loading your papers…</p>}
      {isLoaded && isComplete && !hasWork && damaged.length === 0 && <NothingYet />}

      {papers.map((paper) => <PaperRow key={paper.id} paper={paper} charts={charts} onDelete={() => deletePaper(paper)} />)}
      {unsorted.length > 0 && <UnsortedRow charts={unsorted} papers={papers} actions={chartActions} />}
      {newPaper && <NewPaperDialog onCreate={createPaper} onClose={() => setNewPaper(null)} />}
      {backup === "download" && <BackupDialog onClose={() => setBackup(null)} />}
      {backup === "open" && <OpenBackupDialog onAdded={library.reload} onClose={() => setBackup(null)} />}
    </div>
  );
}
