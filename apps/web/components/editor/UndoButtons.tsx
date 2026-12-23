import React from 'react';
import { Redo2, Undo2 } from 'lucide-react';
import type { FigureEditor } from './useFigureEditor';

const BUTTON_CLASS = 'p-1.5 rounded text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors disabled:opacity-40 disabled:hover:bg-transparent';

export function UndoButtons({ undo, redo, canUndo, canRedo }: Pick<FigureEditor, 'undo' | 'redo' | 'canUndo' | 'canRedo'>) {
  return (
    <div className="flex items-center">
      <button onClick={undo} disabled={!canUndo} aria-label="Undo" title="Undo (Ctrl+Z)" className={BUTTON_CLASS}>
        <Undo2 className="w-4 h-4" />
      </button>
      <button onClick={redo} disabled={!canRedo} aria-label="Redo" title="Redo (Ctrl+Shift+Z or Ctrl+Y)" className={BUTTON_CLASS}>
        <Redo2 className="w-4 h-4" />
      </button>
    </div>
  );
}
