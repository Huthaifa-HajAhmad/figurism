import React, { useLayoutEffect, useRef } from 'react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Notice } from '@/components/ui/Notice';
import { canUseFolders } from '@/lib/snapshots/folder';
import { countOf } from './count-of';
import { useBackupDownload, type BackupState } from './useBackupDownload';

function Result({ state }: { state: BackupState }) {
  if (state.step === 'failed') {
    return <Notice tone="error" role="alert">The file could not be made. Your work in this browser has not changed. Please try again.</Notice>;
  }
  if (!('collected' in state)) return null;
  const { work, missing, isComplete, damaged } = state.collected;
  const isDone = state.step === 'done';
  return (
    <>
      {isDone && (
        <p className="text-sm">
          The file with {countOf(work.papers, 'paper')}, {countOf(work.charts, 'chart')} and {countOf(work.drafts, 'unsaved change')} is
          ready. Your browser saves it like every other download. Check that it is there, and keep it in a safe place.
        </p>
      )}
      {(missing.length > 0 || !isDone) && (
        <Notice tone="error" role="alert">
          {!isDone && 'No file was made, because no work could be read. '}
          {missing.length > 0 && `These charts are not in the file, because their tables could not be read: ${missing.join(', ')}.`}
        </Notice>
      )}
      {damaged.length > 0 && <Notice tone="error" role="alert">The file does not hold your {damaged.join(' and ')}, because this browser cannot read them any more.</Notice>}
      {!isComplete && <Notice tone="warning">The server did not answer. Only the work in this browser could be read.</Notice>}
    </>
  );
}

/** Explains what a backup file holds, and downloads it. */
export function BackupDialog({ onClose }: { onClose: () => void }) {
  const { state, download } = useBackupDownload();
  const isDone = state.step === 'done';
  const buttons = useRef<HTMLDivElement>(null);
  // The button that the user pressed is gone now, and the keyboard needs a new place at the moment when the message appears.
  useLayoutEffect(() => { if (isDone) buttons.current?.querySelector('button')?.focus(); }, [isDone]);

  return (
    <Dialog label="Download backup" onClose={onClose} className="max-w-md">
      <div className="space-y-4 p-6">
        <h2 className="text-h2 font-semibold">Download backup</h2>
        <p className="text-sm text-text-secondary">One file with all your papers, charts, unsaved changes and tables.</p>
        <Notice tone="warning">The file contains your research data and is not encrypted. Everyone who has the file can read the data.</Notice>
        {!canUseFolders() && (
          <p className="text-sm text-text-secondary">
            This browser does not let a website write into a folder. In Chrome or Edge on a computer, Figurism can save such files by itself.
          </p>
        )}
        {/* It is always there, because screen readers only say what changes in a part that they know already. */}
        <div aria-live="polite" className="space-y-4"><Result state={state} /></div>
        <div ref={buttons} className="flex justify-end gap-2">
          <Button size="md" onClick={onClose}>{isDone ? 'Close' : 'Cancel'}</Button>
          {!isDone && (
            <Button size="md" variant="primary" disabled={state.step === 'working'} onClick={download}>
              {state.step === 'working' ? 'Preparing the file…' : 'Download the file'}
            </Button>
          )}
        </div>
      </div>
    </Dialog>
  );
}
