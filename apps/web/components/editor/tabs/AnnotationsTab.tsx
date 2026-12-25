import React from 'react';
import { hasFeaturePoints, hasGrid, isComparison, isPedigree } from '@/lib/charts/chart-kind';
import type { AnnotationDrafts } from '../useAnnotationDrafts';
import type { FigureEditor } from '../useFigureEditor';
import { AnnotationList } from './annotations/AnnotationList';
import { BracketPanel } from './annotations/BracketPanel';
import { GridPanel } from './annotations/GridPanel';
import { PanelLetter } from './annotations/PanelLetter';
import { PinPanel } from './annotations/PinPanel';
import { TextLabelPanel } from './annotations/TextLabelPanel';
import { ThresholdPanel } from './annotations/ThresholdPanel';

export function AnnotationsTab({ editor, drafts }: { editor: FigureEditor; drafts: AnnotationDrafts }) {
  const { chartType } = editor;
  return (
    <div className="space-y-5">
      {isComparison(chartType) && (
        <BracketPanel {...editor} draft={drafts.bracket} updateDraft={drafts.updateBracket} />
      )}
      {hasFeaturePoints(chartType) && (
        <>
          <PinPanel {...editor} chosenFeature={drafts.pinnedFeature} onChooseFeature={drafts.setPinnedFeature} />
          <ThresholdPanel {...editor} />
        </>
      )}
      {hasGrid(chartType) && <GridPanel {...editor} />}
      <TextLabelPanel
        placeholder={isPedigree(chartType) ? 'e.g. Proband: c.5266dupC' : 'e.g. Treated (+Inhibitor)'}
        draft={drafts.textLabel}
        updateDraft={drafts.updateTextLabel}
        addAnnotations={editor.addAnnotations}
      />
      {editor.annotations.length > 0 && <AnnotationList {...editor} />}
      <PanelLetter {...editor} />
    </div>
  );
}
