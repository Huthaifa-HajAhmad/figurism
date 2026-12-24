import { useState } from 'react';
import type { Workspace } from '@/components/workspace/useWorkspace';
import type { Fixes } from './fixes';

/** The fixes of the figure, and the one that the user looks at. */
export function useFixView(list: Fixes, { view, toggle }: Workspace) {
  const [pointed, setPointed] = useState<string | null>(null);
  /** A new object for every press, so that a second press on the same number also works. */
  const [chosen, setChosen] = useState<{ id: string } | null>(null);
  const showList = () => {
    if (view.side !== 'fixes') toggle('fixes');
  };

  return {
    list, chosen, showList,
    point: setPointed,
    choose: (id: string) => {
      setChosen({ id });
      showList();
    },
    /** The numbers leave together with the panels when the figure stands alone, and come back with their list. */
    pins: view.isFocused && view.side !== 'fixes' ? [] : list.open,
    /** The item that a line connects with its number now. */
    linked: view.side === 'fixes' && list.open.some(({ id, spot }) => id === pointed && spot) ? pointed : null,
  };
}

export type FixView = ReturnType<typeof useFixView>;
