import { useState } from 'react';
import type { EditorTab } from '@/components/editor/TabBar';
import { smoothly } from './smoothly';
import { FIRST_VIEW, goBack, openPart, openRow, toggleFocus, toggleTool, type Tool, type WorkspaceView } from './workspace-view';

/** What is open around the figure, and the ways to change it. */
export function useWorkspace() {
  const [view, setView] = useState(FIRST_VIEW);
  const choose = (changes: Partial<WorkspaceView>) => setView((current) => ({ ...current, ...changes }));

  return {
    view,
    toggle: (tool: Tool) => smoothly(() => setView((current) => toggleTool(current, tool, window.innerWidth))),
    toggleFocus: () => smoothly(() => setView(toggleFocus)),
    back: () => {
      const next = goBack(view, window.innerWidth);
      const isMoving = next.isFocused !== view.isFocused || next.isTableOpen !== view.isTableOpen;
      if (isMoving) smoothly(() => setView(next));
      else setView(next);
    },
    showPart: (part: EditorTab) => setView((current) => openPart(current, part)),
    closePart: () => choose({ isPartFloating: false }),
    showRow: (row: number) => {
      const show = () => setView((current) => openRow(current, row, window.innerWidth));
      if (view.isTableOpen) show();
      else smoothly(show);
    },
    chooseRow: (row: number | null) => choose({ row }),
  };
}

export type Workspace = ReturnType<typeof useWorkspace>;
