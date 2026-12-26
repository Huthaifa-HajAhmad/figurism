import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Notice';
import type { SnapshotProblem, SnapshotSettings } from '@/lib/snapshots/snapshot-settings';
import { continueSnapshots, turnOffSnapshots } from '@/lib/snapshots/snapshots';
import { SnapshotDialog } from './SnapshotDialog';
import { useSnapshots } from './useSnapshots';

const PROBLEMS: Record<SnapshotProblem, { text: string; action: string }> = {
  permission: { text: 'They are paused, because the browser asks for your permission again.', action: 'Continue' },
  folder: { text: 'They are paused, because the folder was moved or deleted.', action: 'Choose another folder' },
  failed: { text: 'The last one could not be saved. The disk may be full.', action: 'Try again' },
};

const lastSnapshot = ({ saved, folder }: SnapshotSettings, hasWork: boolean) => (saved
  ? `Last snapshot: ${new Date(saved.at).toLocaleString()} in the folder "${folder.name}".`
  : `No snapshot yet in the folder "${folder.name}".${hasWork ? '' : ' The first one comes with your first work.'}`);

function Problem({ problem, settings, onChooseFolder }: { problem: SnapshotProblem; settings: SnapshotSettings; onChooseFolder: () => void }) {
  const { text, action } = PROBLEMS[problem];
  const solve = () => {
    if (problem === 'folder') onChooseFolder();
    else continueSnapshots(settings).catch((err) => console.warn('The snapshots could not continue:', err));
  };
  return (
    <Notice tone="error" role="alert" className="flex flex-wrap items-center gap-3">
      <span className="min-w-0 flex-1">Automatic snapshots: {text}</span>
      <Button onClick={solve}>{action}</Button>
    </Notice>
  );
}

function turnOff() {
  if (confirm('Turn off automatic snapshots? The files in the folder stay.')) void turnOffSnapshots();
}

/** Says when the last automatic snapshot was saved, or offers to turn the snapshots on. It shows nothing in a browser that cannot make them. */
export function SnapshotStatus({ hasWork }: { hasWork: boolean }) {
  const settings = useSnapshots();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  if (settings === undefined || (settings === null && !hasWork)) return null;
  const openDialog = () => setIsDialogOpen(true);
  return (
    <>
      <section aria-label="Automatic snapshots" className="mx-12 mb-7 space-y-3 text-sm max-tablet:mx-5">
        {settings?.problem && <Problem problem={settings.problem} settings={settings} onChooseFolder={openDialog} />}
        {settings?.saved?.isIncomplete && (
          <Notice tone="warning" role="status">
            The last snapshot is not complete, because a part of your work could not be read. It has its own file, so it replaces no complete one.
          </Notice>
        )}
        <div className="flex flex-wrap items-center gap-3 text-text-secondary">
          <p>{settings ? lastSnapshot(settings, hasWork) : 'Figurism can save a copy of your work into a folder by itself.'}</p>
          {settings ? <Button variant="quiet" onClick={turnOff}>Turn off</Button> : <Button onClick={openDialog}>Turn on automatic snapshots</Button>}
        </div>
      </section>
      {isDialogOpen && <SnapshotDialog onClose={() => setIsDialogOpen(false)} />}
    </>
  );
}
