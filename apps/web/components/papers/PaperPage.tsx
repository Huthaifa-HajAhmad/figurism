'use client';

import React from 'react';
import Link from 'next/link';
import type { PaperFigure } from '@/lib/papers/paper';
import { FigurePage } from './FigurePage';
import { usePaperPage } from './usePaperPage';

/** A message in place of the page. */
function PageMessage({ children }: { children: React.ReactNode }) {
  return <div className="grid h-dvh place-items-center p-8 text-center text-text-secondary"><div>{children}</div></div>;
}

export const LoadingPaper = () => <PageMessage><p role="status">Loading the paper…</p></PageMessage>;

/** Loads a paper and shows one of its figures on a page of the journal. */
export function PaperPage({ paperId, figureId }: { paperId: string; figureId: PaperFigure['id'] }) {
  const page = usePaperPage(paperId, figureId);
  const { editor: { paper, isMissing }, figure } = page;
  if (isMissing) {
    return (
      <PageMessage>
        <p>This paper could not be found. It may have been deleted, or it was saved in another browser.</p>
        <Link href="/dashboard" className="mt-3 inline-block font-semibold text-accent underline">Your papers</Link>
      </PageMessage>
    );
  }
  if (!paper || !figure || !page.isReady) return <LoadingPaper />;
  return <FigurePage page={page} paper={paper} figure={figure} />;
}
