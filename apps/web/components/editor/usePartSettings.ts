import { useState } from 'react';
import type { Place } from '@/components/workspace/Popover';
import type { Workspace } from '@/components/workspace/useWorkspace';
import { findPartElement } from './figure-parts';
import type { EditorTab } from './TabBar';

/** Opens the settings of a part, and remembers where the part is, so that they can stand beside it. */
export function usePartSettings({ view, showPart, closePart }: Workspace, canvasRef: React.RefObject<HTMLElement | null>) {
  const [place, setPlace] = useState<Place | null>(null);

  const press = (part: EditorTab, element: Element | null) => {
    setPlace(element && element.getBoundingClientRect());
    showPart(part);
  };
  /** For a button elsewhere on the page. */
  const show = (part: EditorTab) => press(part, findPartElement(canvasRef.current, part));
  /** For the list of parts. A second press on the open part closes it. */
  const choose = (part: EditorTab) => {
    if (view.isPartFloating && view.part === part) closePart();
    else show(part);
  };

  return { place, press, choose, show };
}
