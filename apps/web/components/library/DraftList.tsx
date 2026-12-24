import React from 'react';
import Link from 'next/link';
import { Button, buttonClass } from '@/components/ui/Button';
import type { Draft } from '@/lib/figures/drafts';

/** Work that the user left without saving. It is only in this browser. */
export function DraftList({ drafts, onDelete }: { drafts: Draft[]; onDelete: (draft: Draft) => void }) {
  if (drafts.length === 0) return null;
  return (
    <section aria-labelledby="unsaved-changes" className="mx-12 mb-7 rounded-md border border-warning-border bg-warning-light p-4 text-sm max-tablet:mx-5">
      <h2 id="unsaved-changes" className="font-semibold">Unsaved changes</h2>
      <p className="text-text-secondary">They are only in this browser. Open a chart and save it to keep it.</p>
      <ul className="mt-2 divide-y divide-warning-border">
        {drafts.map((draft) => (
          <li key={draft.id} className="flex flex-wrap items-center gap-3 py-2">
            <span className="min-w-0 flex-1 truncate font-medium">{draft.title}</span>
            <span className="text-xs text-text-secondary">{new Date(draft.updatedAt).toLocaleString()}</span>
            <Link href={`/editor/${draft.id}`} className={buttonClass('secondary')} aria-label={`Continue with ${draft.title}`}>Continue</Link>
            <Button variant="quiet" onClick={() => onDelete(draft)} aria-label={`Discard the changes of ${draft.title}`}>Discard</Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
