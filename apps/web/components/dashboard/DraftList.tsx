import React from 'react';
import Link from 'next/link';
import type { Draft } from '@/lib/figures/drafts';

/** Work that the user left without saving. It is only in this browser. */
export function DraftList({ drafts, onDelete }: { drafts: Draft[]; onDelete: (draft: Draft) => void }) {
  if (drafts.length === 0) return null;
  return (
    <section aria-labelledby="unsaved-changes" className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-950">
      <h2 id="unsaved-changes" className="font-semibold">Unsaved changes</h2>
      <p className="text-xs mt-0.5">They are only in this browser. Open a figure and save it to keep it.</p>
      <ul className="mt-3 divide-y divide-amber-200">
        {drafts.map((draft) => (
          <li key={draft.id} className="py-2 flex items-center gap-4">
            <span className="flex-1 truncate font-medium">{draft.title}</span>
            <span className="text-xs">{new Date(draft.updatedAt).toLocaleString()}</span>
            <Link href={`/editor/${draft.id}`} className="font-semibold underline" aria-label={`Continue with ${draft.title}`}>Continue</Link>
            <button onClick={() => onDelete(draft)} className="underline" aria-label={`Discard the changes of ${draft.title}`}>Discard</button>
          </li>
        ))}
      </ul>
    </section>
  );
}
