import React from 'react';
import type { SaveState } from './useAutosave';

const TEXTS = {
  saving: 'Saving…',
  account: 'Saved to your account',
  browser: 'Saved in this browser',
  'needs-review': 'Saved in this browser',
  'too-large': 'Too large for your account, saved in this browser',
  failed: 'Not saved: the browser storage is full',
};

/** A paper saves itself. This says where the last change is. */
export function SaveNote({ state }: { state: SaveState }) {
  return (
    <p role="status" className={`px-2 text-xs max-tablet:sr-only ${state === 'failed' ? 'font-semibold text-error' : 'text-text-secondary'}`}>
      {state && TEXTS[state]}
    </p>
  );
}
