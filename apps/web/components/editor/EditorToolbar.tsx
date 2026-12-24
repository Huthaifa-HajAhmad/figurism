import React from 'react';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { ZoomControls } from '@/components/ui/ZoomControls';
import { toFileName } from '@/lib/export/svg-file';
import { EditableTitle } from './EditableTitle';
import { FigureExport } from './FigureExport';
import { JOURNAL_PRESETS } from './journal-presets';
import { SaveButton } from './SaveButton';
import { UndoButtons } from './UndoButtons';
import type { FigureEditor } from './useFigureEditor';

interface EditorToolbarProps {
  editor: FigureEditor;
  zoom: number;
  onZoomChange: (zoom: number) => void;
  canvasRef: React.RefObject<HTMLDivElement | null>;
}

export function EditorToolbar({ editor, zoom, onZoomChange, canvasRef }: EditorToolbarProps) {
  const { isMissing, figureId, figureTitle, setFigureTitle, journalPreset, setJournalPreset, save } = editor;
  return (
    <header className="h-14 flex items-center justify-between gap-3 px-4 border-b border-border flex-shrink-0">
      <h1 className="sr-only">Figure editor</h1>
      <EditableTitle
        title={figureTitle || (figureId ? `Figure ${figureId}` : 'New Figure')}
        onChange={setFigureTitle}
        className="min-w-0"
      />
      <div className="flex items-center gap-3 flex-shrink-0">
        <UndoButtons {...editor} />
        <SaveButton onSave={() => save(zoom)} disabled={isMissing} />
        <div className="w-52">
          <CustomSelect label="Journal" size="sm" value={journalPreset} onChange={setJournalPreset} options={JOURNAL_PRESETS} />
        </div>
        <ZoomControls zoom={zoom} onChange={onZoomChange} min={50} max={200} step={10} />
        <FigureExport canvasRef={canvasRef} fileName={`${toFileName(figureTitle)}-${journalPreset}`} />
      </div>
    </header>
  );
}
