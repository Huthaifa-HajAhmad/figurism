import React, { useLayoutEffect, useRef } from 'react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Notice } from '@/components/ui/Notice';
import { BackupReview, hasWorkToAdd } from './BackupReview';
import { useOpenBackup, type OpeningState } from './useOpenBackup';

const PROBLEMS = {
  'other-file': 'This is not a Figurism backup. The name of a backup ends in ".figurism".',
  damaged: 'This file is damaged or not complete, so it cannot be opened. Nothing has changed. If you have another copy of it, try that one.',
  newer: 'This file comes from a newer version of Figurism. Load this page again, and then open the file once more.',
  'too-large': 'This file is too large to open in a browser. Nothing has changed.',
  unknown: 'The file could not be opened. Nothing has changed. Please try again.',
};

const FAILURES = {
  full: 'This browser has no space for this work. Nothing has changed.',
  changed: 'Your work in this browser changed in the meantime. Nothing has been added. Please look at the list again.',
  unknown: 'The work could not be added. Please try again.',
};

/** Why the last step did not work. */
function Problem({ state }: { state: OpeningState }) {
  const problem = state.step === 'choose' && state.problem;
  const failure = state.step === 'review' && state.failure;
  if (problem) return <Notice tone="error" role="alert">{PROBLEMS[problem]}</Notice>;
  if (!failure) return null;
  return (
    <Notice tone="error" role="alert">
      {typeof failure === 'string' ? FAILURES[failure] : `Nothing has changed, because this work is open in another tab: ${failure.open.join(', ')}. Close it there, and then try again.`}
    </Notice>
  );
}

function FileField({ onChoose }: { onChoose: (file: File) => void }) {
  return (
    <label className="block text-sm font-medium">
      Backup file
      <input
        type="file"
        accept=".figurism"
        className="mt-1 block w-full font-normal"
        onChange={({ target }) => {
          const file = target.files?.[0];
          if (file) onChoose(file);
          target.value = ''; // The user can choose the same file again.
        }}
      />
    </label>
  );
}

/** Opens a backup file. It shows what is in the file first, and adds it only when the user says so. */
export function OpenBackupDialog({ onAdded, onClose }: { onAdded: () => void; onClose: () => void }) {
  const { state, read, add, fromFile, choose } = useOpenBackup(onAdded);
  const reviewed = state.step === 'review' || state.step === 'adding' ? state : null;
  const isDone = state.step === 'done';
  const content = useRef<HTMLDivElement>(null);
  // The field or button that the user used can be gone now, so the keyboard needs a new place in the window.
  useLayoutEffect(() => {
    const box = content.current!;
    const heading = box.querySelector('h2')!;
    // On the heading, the keyboard only waits for the next step.
    if (box.contains(document.activeElement) && document.activeElement !== heading) return;
    (box.querySelector<HTMLElement>(isDone ? 'button' : 'input') ?? heading).focus();
  }, [state, isDone]);

  return (
    <Dialog label="Open backup" onClose={onClose} className="max-w-lg">
      <div ref={content} className="space-y-4 p-6">
        <h2 tabIndex={-1} className="text-h2 font-semibold">Open backup</h2>
        {!reviewed && !isDone && (
          <p className="text-sm text-text-secondary">Adds the work of a backup file to this browser. You see first what is in the file, and nothing here is deleted.</p>
        )}
        {state.step === 'choose' && <FileField onChoose={read} />}
        <div aria-live="polite" className="space-y-4">
          {state.step === 'reading' && <p className="text-sm">Checking the file…</p>}
          {isDone && <p className="text-sm">The work from the file is in this browser now.</p>}
          <Problem state={state} />
        </div>
        {reviewed && <BackupReview reviewed={reviewed} fromFile={fromFile} onChoose={choose} />}
        <div className="flex justify-end gap-2">
          <Button size="md" onClick={onClose}>{isDone || (reviewed && !hasWorkToAdd(reviewed.compared)) ? 'Close' : 'Cancel'}</Button>
          {reviewed && hasWorkToAdd(reviewed.compared) && (
            <Button size="md" variant="primary" disabled={state.step === 'adding'} onClick={() => add(reviewed)}>
              {state.step === 'adding' ? 'Adding…' : 'Add to this browser'}
            </Button>
          )}
        </div>
      </div>
    </Dialog>
  );
}
