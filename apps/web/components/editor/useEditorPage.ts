import { useRef, useState } from 'react';
import { useWorkspace } from '@/components/workspace/useWorkspace';
import { useFixView } from './fixes/useFixView';
import { useRowLink } from './table/useRowLink';
import { useFigureEditor } from './useFigureEditor';
import { useLeaveGuard } from './useLeaveGuard';
import { usePartSettings } from './usePartSettings';
import { useSavedFigures } from './useSavedFigures';

/** Connects the figure with everything that stands around it: the tools, the table, the fixes and the list of figures. */
export function useEditorPage(figureId?: string) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const editor = useFigureEditor(figureId);
  const workspace = useWorkspace();
  const guard = useLeaveGuard(editor.isUnsaved);
  const parts = usePartSettings(workspace, canvasRef);
  const rows = useRowLink(editor, workspace, canvasRef);
  const fixes = useFixView(editor, workspace, canvasRef, {
    showPart: parts.show, showLeftOut: rows.showLeftOut, uploadData: () => guard.open('/upload'),
  });
  const [zoom, setZoom] = useState<number | null>(null);
  const [saveCount, setSaveCount] = useState(0);
  const figures = useSavedFigures(saveCount);

  const save = async () => {
    const savedIn = await editor.save(zoom ?? 100);
    setSaveCount((count) => count + 1);
    return savedIn;
  };
  const saveAndLeave = async () => {
    // Personal data needs a decision first. The page then shows its own question.
    if ((await save()) === 'needs-review') guard.stay();
    else guard.leave();
  };

  return { canvasRef, editor, workspace, guard, parts, rows, fixes, zoom, setZoom, figures, save, saveAndLeave };
}
