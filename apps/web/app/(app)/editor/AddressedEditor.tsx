'use client';

import React, { useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { createFigureId } from '@/lib/figures/storage';
import EditorClient from './EditorClient';

/** One stay in the editor. A new figure has no "openedId", and "newId" is the id that it gets with its first change. */
const startStay = (openedId?: string) => ({ openedId, newId: createFigureId() });
type Stay = ReturnType<typeof startStay>;

/** The editor writes the id of a new figure into the address itself, and also takes it away again. That is no other figure. */
const isSameFigure = ({ openedId, newId }: Stay, id?: string) => id === openedId || (openedId === undefined && id === newId);

/** Opens the figure of the address "/editor/<figure>", or a new one for "/editor". */
export function AddressedEditor() {
  const figureId = usePathname().split('/')[2];
  /** The figure of a paper that the user comes from. */
  const pageId = useSearchParams().get('page') ?? undefined;
  const [stay, setStay] = useState(() => startStay(figureId));
  if (!isSameFigure(stay, figureId)) setStay(startStay(figureId));
  // With another key, React starts the editor again and nothing of the last figure stays.
  return <EditorClient key={stay.newId} figureId={stay.openedId} newId={stay.newId} pageId={pageId} />;
}
