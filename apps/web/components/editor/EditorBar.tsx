import React from 'react';
import { WorkspaceBar } from '@/components/workspace/WorkspaceBar';
import { toFileName } from '@/lib/export/svg-file';
import { SaveNote } from '@/components/papers/SaveNote';
import type { ChartPlace } from '@/components/papers/useChartPlace';
import type { FixView } from '@/components/fixes/useFixView';
import { EditableTitle } from './EditableTitle';
import { FigureExport } from './FigureExport';
import { SaveButton } from './SaveButton';
import { UndoButtons } from './UndoButtons';
import type { FigureEditor } from './useFigureEditor';

interface EditorBarProps {
  editor: FigureEditor;
  /** The paper of the chart, when it is in one. */
  place: ChartPlace | null;
  fixes: FixView;
  onSave: () => ReturnType<FigureEditor['save']>;
  canvasRef: React.RefObject<HTMLDivElement | null>;
}

export function EditorBar({ editor, place, fixes, onSave, canvasRef }: EditorBarProps) {
  const { status, isUnsaved, isDraftKept, figureId, figureTitle, setFigureTitle, journalPreset } = editor;
  const fileName = place ? `${toFileName(place.name)}${place.letter ?? ''}-${toFileName(figureTitle)}` : `${toFileName(figureTitle)}-${journalPreset}`;
  return (
    <WorkspaceBar
      parent={place ?? undefined}
      title={
        <EditableTitle
          title={figureTitle || (figureId ? `Figure ${figureId}` : 'New Figure')}
          onChange={setFigureTitle}
          className="min-w-0"
        />
      }
    >
      {place && !isUnsaved && <SaveNote state={place.saveState} />}
      {isUnsaved && (
        <span className="px-2 text-xs text-text-secondary max-tablet:sr-only">
          {isDraftKept ? 'Unsaved changes' : 'Unsaved changes. This browser has no space to keep them'}
        </span>
      )}
      <UndoButtons {...editor} />
      <SaveButton onSave={onSave} disabled={status !== 'ready'} />
      <FigureExport canvasRef={canvasRef} fileName={fileName} fixes={fixes} onExported={editor.keepColumnNames} />
    </WorkspaceBar>
  );
}
