import React from 'react';
import { WorkspaceBar } from '@/components/workspace/WorkspaceBar';
import { toFileName } from '@/lib/export/svg-file';
import { useCompositionStore } from '@/stores/composition-store';
import { EditableTitle } from './EditableTitle';
import { FigureExport } from './FigureExport';
import { SaveButton } from './SaveButton';
import { UndoButtons } from './UndoButtons';
import type { FigureEditor } from './useFigureEditor';

interface EditorBarProps {
  editor: FigureEditor;
  fixCount: number;
  onShowFixes: () => void;
  onSave: () => ReturnType<FigureEditor['save']>;
  canvasRef: React.RefObject<HTMLDivElement | null>;
}

export function EditorBar({ editor, onSave, canvasRef, ...fixes }: EditorBarProps) {
  const { isMissing, figureId, figureTitle, setFigureTitle, journalPreset } = editor;
  const composition = useCompositionStore((state) => state.composition);
  const isOnPage = figureId !== undefined && composition.panels.some((panel) => panel.figureId === figureId);
  return (
    <WorkspaceBar
      parent={isOnPage ? { name: composition.title, address: '/composer' } : undefined}
      title={
        <EditableTitle
          title={figureTitle || (figureId ? `Figure ${figureId}` : 'New Figure')}
          onChange={setFigureTitle}
          className="min-w-0"
        />
      }
    >
      <UndoButtons {...editor} />
      <SaveButton onSave={onSave} disabled={isMissing} />
      <FigureExport canvasRef={canvasRef} fileName={`${toFileName(figureTitle)}-${journalPreset}`} {...fixes} />
    </WorkspaceBar>
  );
}
