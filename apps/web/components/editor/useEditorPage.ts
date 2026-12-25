import { useMemo, useRef, useState } from 'react';
import { useFixView } from '@/components/fixes/useFixView';
import { useChartPlace } from '@/components/papers/useChartPlace';
import { useLibrary } from '@/components/papers/useLibrary';
import { useWorkspace } from '@/components/workspace/useWorkspace';
import { resolveChartDimensions } from '@/lib/charts/resolve-dimensions';
import { withPaperColors } from '@/lib/color/paper-colors';
import { useRowLink } from './table/useRowLink';
import { useFigureEditor } from './useFigureEditor';
import { useFixes } from './useFixes';
import { useLeaveGuard } from './useLeaveGuard';
import { usePartSettings } from './usePartSettings';

/** The chart as it is drawn: a paper decides about its size and its colors. */
function useDrawnChart({ figureId, chartType, styles, journalPreset }: ReturnType<typeof useFigureEditor>, pageId: string | undefined, saveCount: number) {
  const library = useLibrary(saveCount);
  const { place, isLoading } = useChartPlace(figureId, pageId, library);
  const paletteId = place?.paper.paletteId;
  return {
    library, place,
    /** Before the paper is known, the chart would appear in the wrong size and then jump. */
    isReady: figureId === undefined || (library.isLoaded && !isLoading),
    /** The journal decides how large the texts are in print. */
    journalPreset: place?.layout.journalPreset ?? journalPreset,
    size: place?.size ?? resolveChartDimensions(journalPreset),
    styles: useMemo(() => withPaperColors(chartType, styles, paletteId), [chartType, styles, paletteId]),
  };
}

export type DrawnChart = ReturnType<typeof useDrawnChart>;

/** Connects the chart with everything that stands around it: the tools, the table, the fixes and its paper. */
export function useEditorPage(figureId?: string, pageId?: string, newId?: string) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const editor = useFigureEditor(figureId, newId);
  const [saveCount, setSaveCount] = useState(0);
  const drawn = useDrawnChart(editor, pageId, saveCount);
  const workspace = useWorkspace();
  const guard = useLeaveGuard(editor.isUnsaved);
  const parts = usePartSettings(workspace, canvasRef);
  const rows = useRowLink(editor, workspace, canvasRef);
  const { place } = drawn;
  const list = useFixes(editor, drawn, canvasRef, {
    showPart: parts.show, showLeftOut: rows.showLeftOut, uploadData: () => guard.open('/upload'),
    enlargePanel: place ? { label: `Make ${place.name} larger`, run: () => guard.open(place.address) } : undefined,
  });
  const fixes = useFixView(list, workspace);
  const [zoom, setZoom] = useState<number | null>(null);

  const save = async () => {
    const savedIn = await editor.save(zoom ?? 100);
    setSaveCount((count) => count + 1);
    return savedIn;
  };
  const saveAndLeave = async () => {
    const savedIn = await save().catch((err: Error) => {
      alert(err.message);
      return null;
    });
    // Personal data needs a decision first. The page then shows its own question. Null: the user did not save.
    if (savedIn === null || savedIn === 'needs-review') guard.stay();
    else guard.leave();
  };

  return { canvasRef, editor, drawn, workspace, guard, parts, rows, fixes, zoom, setZoom, save, saveAndLeave };
}
