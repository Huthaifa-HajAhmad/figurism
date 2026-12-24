import React from 'react';
import type { OpenedDraft } from './useOpenedFigure';

const formatTime = (time: string) => new Date(time).toLocaleString();

/** Says that the page shows unsaved changes and not the saved figure. */
export function DraftNotice({ draft, onDiscard }: { draft: OpenedDraft; onDiscard: () => void }) {
  const discard = () => {
    if (window.confirm('Discard your unsaved changes and show the saved figure? This cannot be undone.')) onDiscard();
  };
  return (
    <p role="status" className="mb-4 rounded-md bg-warning-light px-3 py-2 text-sm text-warning">
      These are your unsaved changes from {formatTime(draft.changedAt)}. The saved figure is from {formatTime(draft.saved.updatedAt)}.{' '}
      <button onClick={discard} className="font-semibold underline">Discard my changes</button>
    </p>
  );
}
