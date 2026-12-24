import React from 'react';
import type { OpenedDraft } from './useOpenedFigure';

const formatTime = (time: string) => new Date(time).toLocaleString();

/** Says that the page shows unsaved changes and not the saved figure. */
export function DraftNotice({ draft, onDiscard }: { draft: OpenedDraft; onDiscard: () => void }) {
  const discard = () => {
    if (window.confirm('Discard your unsaved changes and show the saved figure? This cannot be undone.')) onDiscard();
  };
  return (
    <p role="status" className="px-4 py-2 bg-amber-50 border-b border-amber-200 text-xs text-amber-900">
      These are your unsaved changes from {formatTime(draft.changedAt)}. The saved figure is from {formatTime(draft.saved.updatedAt)}.{' '}
      <button onClick={discard} className="font-semibold underline">Discard my changes</button>
    </p>
  );
}
