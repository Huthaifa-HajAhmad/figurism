import React from 'react';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { toFileName } from '@/lib/export/svg-file';
import { EditableTitle } from './EditableTitle';
import { ExportButtons } from './ExportButtons';
import { JOURNAL_PRESETS } from './journal-presets';
import { SaveButton } from './SaveButton';
import { UndoButtons } from './UndoButtons';
import type { FigureEditor } from './useFigureEditor';
import { ZoomControls } from './ZoomControls';

interface EditorToolbarProps {
  editor: FigureEditor;
  zoom: number;
  onZoomChange: React.Dispatch<React.SetStateAction<number>>;
  canvasRef: React.RefObject<HTMLDivElement | null>;
}

export function EditorToolbar({ editor, zoom, onZoomChange, canvasRef }: EditorToolbarProps) {
  const { status, isUnsaved, isDraftKept, figureId, figureTitle, setFigureTitle, journalPreset, setJournalPreset, save } = editor;
  return (
    <header className="h-14 flex items-center justify-between px-5 border-b border-gray-200 bg-white shadow-xs z-20 flex-shrink-0">
      <h1 className="sr-only">Figure editor</h1>
      <div className="flex items-center space-x-3">
        <EditableTitle
          title={figureTitle || (figureId ? `Figure ${figureId}` : 'New Figure')}
          onChange={setFigureTitle}
        />
      </div>
      <div className="flex items-center space-x-3">
        <UndoButtons {...editor} />
        {isUnsaved && (
          <span className="text-xs text-gray-600">
            {isDraftKept ? 'Unsaved changes' : 'Unsaved changes. This browser has no space to keep them'}
          </span>
        )}
        <SaveButton onSave={() => save(zoom)} disabled={status !== 'ready'} />
        <div className="h-5 w-px bg-gray-200" />
        <div className="w-56">
          <CustomSelect label="Journal" size="sm" value={journalPreset} onChange={setJournalPreset} options={JOURNAL_PRESETS} />
        </div>
        <ZoomControls zoom={zoom} onChange={onZoomChange} />
        <ExportButtons canvasRef={canvasRef} fileName={`${toFileName(figureTitle)}-${journalPreset}`} />
      </div>
    </header>
  );
}
