import React from 'react';
import Link from 'next/link';
import { CircleCheck, Lightbulb, Plus } from 'lucide-react';
import { formatPanelLetter } from '@/components/composer/layout-math';
import type { FigureLayout } from '@/components/composer/composition';
import type { Fixes } from '@/components/fixes/fixes';
import { OutlinePanel } from '@/components/workspace/OutlinePanel';
import { chartAddress, figureAddress, JOURNALS, type Journal, type Paper, type PaperFigure } from '@/lib/papers/paper';
import type { ChangePaper } from './usePaper';

interface PaperOutlineProps {
  paper: Paper;
  onChange: ChangePaper;
  /** The figure that is open, or the figure of the open chart. */
  figure: PaperFigure;
  layout: FigureLayout;
  /** The chart that is open in the editor. */
  chartId?: string;
  /** What is to fix in the open figure. The editor checks only one chart, so it does not say that here. */
  fixes?: Fixes;
  /** Undefined where a link to the page is enough. */
  onOpenFigure?: (figureId: string) => void;
  onAddFigure: () => void;
  /** Asks the app what could be missing. Undefined in the editor, which shows only one chart. */
  onSuggest?: () => void;
}

const LINK_CLASS = 'flex items-center justify-between gap-2 rounded-md px-2 py-2 text-[15px] transition-colors hover:bg-surface aria-[current=page]:bg-accent-light aria-[current=page]:font-semibold';

function FixCount({ open, isReady }: Fixes) {
  if (!isReady) return null;
  if (open.length > 0) return <span className="flex-none text-xs font-semibold text-warning">{open.length} to fix</span>;
  return <CircleCheck role="img" aria-label="Nothing to fix" className="h-4 w-4 flex-none text-success" />;
}

/** The panels of the open figure. Each one leads to its chart. */
function PanelList({ figure, layout: { visiblePanels, hiddenCount }, chartId }: Pick<PaperOutlineProps, 'figure' | 'layout' | 'chartId'>) {
  return (
    <>
      <ol className="pb-1.5 pl-3">
        {visiblePanels.map(({ id, letter, title, figureId }) => {
          const content = <><b className="flex-none font-semibold">{formatPanelLetter(letter, figure.panelLetterFormat)}</b>{' '}<span className="truncate">{title}</span></>;
          return (
            <li key={id}>
              {figureId
                ? <Link href={chartAddress(figureId, figure)} aria-current={figureId === chartId ? 'page' : undefined} className={`${LINK_CLASS} !justify-start`}>{content}</Link>
                : <span className="flex gap-2 px-2 py-2 text-[15px] text-text-secondary">{content}</span>}
            </li>
          );
        })}
      </ol>
      {hiddenCount > 0 && (
        <p className="px-2 pb-2 text-xs text-text-secondary">
          {hiddenCount} more {hiddenCount === 1 ? 'panel is' : 'panels are'} hidden, because this layout has fewer places.
        </p>
      )}
    </>
  );
}

/** The paper around the open figure: its title, its journal and all its figures. */
export function PaperOutline({ paper, onChange, figure: open, layout, chartId, fixes, onOpenFigure, onAddFigure, onSuggest }: PaperOutlineProps) {
  const openFigure = (event: React.MouseEvent, figureId: string) => {
    // With one of these keys, the link opens in another tab.
    if (!onOpenFigure || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    onOpenFigure(figureId);
  };
  return (
    <OutlinePanel
      label="This paper"
      title={
        <textarea
          aria-label="Title of the paper"
          rows={2}
          value={paper.title}
          onChange={({ target }) => onChange(() => ({ title: target.value.replace(/\n/g, ' ') }), 'title')}
          className="mb-3 block w-full resize-none rounded-md bg-transparent px-2 py-1 text-h2 font-semibold transition-colors [field-sizing:content] hover:bg-surface"
        />
      }
      journal={paper.journal}
      journals={JOURNALS}
      onJournalChange={(journal) => onChange(() => ({ journal: journal as Journal }))}
    >
      <ol>
        {paper.figures.map((figure, index) => (
          <li key={figure.id}>
            <Link
              href={figureAddress(paper, figure)}
              onClick={(event) => openFigure(event, figure.id)}
              aria-current={figure === open && !chartId ? 'page' : undefined}
              className={LINK_CLASS}
            >
              Figure {index + 1}
              {figure === open && fixes && <FixCount {...fixes} />}
            </Link>
            {figure === open && <PanelList figure={figure} layout={layout} chartId={chartId} />}
          </li>
        ))}
      </ol>
      <button type="button" onClick={onAddFigure} className="flex w-full items-center gap-2 rounded-md px-2 py-2.5 text-[15px] font-semibold text-accent hover:bg-surface">
        <Plus className="h-[18px] w-[18px]" />
        Add a figure
      </button>
      {onSuggest && (
        <button type="button" onClick={onSuggest} className="flex w-full items-center gap-2 rounded-md px-2 py-2.5 text-[15px] font-semibold text-accent hover:bg-surface">
          <Lightbulb className="h-[18px] w-[18px]" />
          What could be missing?
        </button>
      )}
    </OutlinePanel>
  );
}
