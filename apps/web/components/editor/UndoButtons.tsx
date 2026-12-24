import React from 'react';
import { Redo2, Undo2 } from 'lucide-react';
import { IconButton } from '@/components/ui/IconButton';
import type { FigureEditor } from './useFigureEditor';

export function UndoButtons({ undo, redo, canUndo, canRedo }: Pick<FigureEditor, 'undo' | 'redo' | 'canUndo' | 'canRedo'>) {
  return (
    <div className="flex items-center">
      <IconButton label="Undo" tooltip="Undo (Ctrl+Z)" onClick={undo} disabled={!canUndo}>
        <Undo2 className="w-4 h-4" />
      </IconButton>
      <IconButton label="Redo" tooltip="Redo (Ctrl+Shift+Z or Ctrl+Y)" onClick={redo} disabled={!canRedo}>
        <Redo2 className="w-4 h-4" />
      </IconButton>
    </div>
  );
}
