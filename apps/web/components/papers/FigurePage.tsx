import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { FileText, ListChecks } from 'lucide-react';
import { AssignPanelDialog } from '@/components/composer/AssignPanelDialog';
import { CaptionDrawer } from '@/components/composer/CaptionDrawer';
import { composerDestinations } from '@/components/composer/composer-destinations';
import { ComposerStage } from '@/components/composer/ComposerStage';
import { ComposerSidebar } from '@/components/composer/sidebar/ComposerSidebar';
import { useComposer } from '@/components/composer/useComposer';
import { useCompositeExport } from '@/components/composer/useCompositeExport';
import { usePageFixes } from '@/components/composer/usePageFixes';
import { FigureJournal } from '@/components/editor/fields/print-size';
import { UndoButtons } from '@/components/editor/UndoButtons';
import { FixPins } from '@/components/fixes/FixPins';
import { fixNotice } from '@/components/fixes/fix-notice';
import { FixThread } from '@/components/fixes/FixThread';
import { useFixView } from '@/components/fixes/useFixView';
import { ExportMenu } from '@/components/ui/ExportMenu';
import { FigureSide } from '@/components/workspace/FigureSide';
import { useWorkspace } from '@/components/workspace/useWorkspace';
import { WorkspaceBar } from '@/components/workspace/WorkspaceBar';
import { WorkspaceFrame } from '@/components/workspace/WorkspaceFrame';
import { WorkspaceTools } from '@/components/workspace/WorkspaceTools';
import { chartAddress, paperName, type Paper, type PaperFigure } from '@/lib/papers/paper';
import { PaperOutline } from './PaperOutline';
import { SaveNote } from './SaveNote';
import { PaperSuggestions } from './PaperSuggestions';
import type { PaperPage } from './usePaperPage';

/** Connects a figure with everything that stands around it on the page. */
function useFigurePage(page: PaperPage, paper: Paper, figure: PaperFigure) {
  const router = useRouter();
  const workspace = useWorkspace();
  const composer = useComposer(paper, figure, page.charts, page.editor.change);
  const { canvasRef, ...exporting } = useCompositeExport(composer);
  const [slotToAssign, assign] = useState<number | null>(null);
  const [isCaptionOpen, setIsCaptionOpen] = useState(false);
  const [zoom, setZoom] = useState<number | null>(null);
  const fixes = useFixView(usePageFixes(composer.layout, figure, canvasRef, {
    openPanel: ({ figureId }) => router.push(chartAddress(figureId!, figure)),
    assign,
    setCaptionNote: composer.setCaptionNote,
  }), workspace);

  const closeCaption = () => {
    setIsCaptionOpen(false);
    return isCaptionOpen;
  };
  const toggleCaption = () => setIsCaptionOpen(!isCaptionOpen);
  const findDestinations = () => composerDestinations(composer, page, workspace, { toggleCaption, assign, open: router.push });
  return {
    workspace, composer, canvasRef, exporting, fixes, slotToAssign, assign, zoom, setZoom, findDestinations,
    caption: { isOpen: isCaptionOpen, open: () => setIsCaptionOpen(true), close: closeCaption, toggle: toggleCaption },
  };
}

type FigureView = ReturnType<typeof useFigurePage>;

function PageDock({ workspace, composer, fixes, caption, findDestinations }: FigureView) {
  return (
    <>
      <CaptionDrawer composer={composer} isOpen={caption.isOpen} onClose={caption.close} />
      <WorkspaceTools
        workspace={workspace}
        closeOwn={caption.close}
        ownTools={[
          { id: 'caption', name: 'Caption', icon: FileText, shortcut: 'C', isOn: caption.isOpen, onPress: caption.toggle },
          {
            id: 'fixes', name: 'Fixes', icon: ListChecks, shortcut: 'X', isOn: workspace.view.side === 'fixes', count: fixes.list.open.length,
            onPress: () => workspace.toggle('fixes'),
          },
        ]}
        findDestinations={findDestinations}
      />
    </>
  );
}

function PageBar({ editor, exporting, fixes, composer }: Pick<FigureView, 'exporting' | 'fixes' | 'composer'> & Pick<PaperPage, 'editor'>) {
  return (
    <WorkspaceBar title={<span className="truncate px-2 font-semibold">{composer.title}</span>}>
      <SaveNote state={editor.saveState} />
      <UndoButtons {...editor} />
      <ExportMenu isExporting={exporting.isExporting} onExport={exporting.exportFigure} notice={fixNotice(fixes)} />
    </WorkspaceBar>
  );
}

/** A figure on a page of the journal, with its paper, its fixes and its settings. */
export function FigurePage({ page, paper, figure }: { page: PaperPage; paper: Paper; figure: PaperFigure }) {
  const view = useFigurePage(page, paper, figure);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const { composer, workspace, fixes, assign } = view;
  const { isFocused, side } = workspace.view;
  return (
    <>
      <h1 className="sr-only">{composer.title} of {paperName(paper)}</h1>
      <WorkspaceFrame
        bar={!isFocused && <PageBar {...view} editor={page.editor} />}
        left={!isFocused && (
          <PaperOutline
            paper={paper} onChange={page.editor.change} figure={figure} layout={composer.layout} fixes={fixes.list}
            onOpenFigure={page.openFigure} onAddFigure={page.addFigure} onSuggest={() => setIsSuggesting(true)}
          />
        )}
        right={side && (
          <FigureSide side={side} onChange={workspace.toggle} fixes={fixes}>
            <FigureJournal.Provider value={composer.journalPreset}>
              <ComposerSidebar
                composer={composer}
                onPaletteChange={(paletteId) => page.editor.change(() => ({ paletteId }))}
                onMove={page.moveFigure}
                onRemove={() => page.removeFigure(figure)}
              />
            </FigureJournal.Provider>
          </FigureSide>
        )}
        dock={<PageDock {...view} />}
      >
        <ComposerStage
          composer={composer} canvasRef={view.canvasRef} zoom={view.zoom} onZoomChange={view.setZoom}
          onAssign={assign} onCaptionPress={view.caption.open} isComplete={page.isComplete}
        >
          <FixPins fixes={fixes.pins} onPress={fixes.choose} />
        </ComposerStage>
      </WorkspaceFrame>
      {fixes.linked && <FixThread id={fixes.linked} />}
      {isSuggesting && (
        <PaperSuggestions paper={paper} charts={page.charts} isComplete={page.isComplete} onOpenFigure={page.openFigure} onClose={() => setIsSuggesting(false)} />
      )}
      <AssignPanelDialog
        slotIndex={view.slotToAssign}
        charts={page.charts}
        isComplete={page.isComplete}
        onChoose={(slotIndex, source) => { composer.assign(slotIndex, source); assign(null); }}
        onClose={() => assign(null)}
      />
    </>
  );
}
