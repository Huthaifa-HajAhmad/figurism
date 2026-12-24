import React from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { OutlinePanel } from '@/components/workspace/OutlinePanel';
import type { SavedFigure } from '@/lib/figures/types';
import { JOURNAL_PRESETS } from './journal-presets';
import type { FigureEditor } from './useFigureEditor';

interface FigureOutlineProps extends Pick<FigureEditor, 'figureId' | 'journalPreset' | 'setJournalPreset'> {
  figures: SavedFigure[];
}

/** The journal of the open chart, and the other charts that are in no paper. */
export function FigureOutline({ figureId, journalPreset, setJournalPreset, figures }: FigureOutlineProps) {
  return (
    <OutlinePanel label="Unsorted charts" journal={journalPreset} journals={JOURNAL_PRESETS} onJournalChange={setJournalPreset}>
      <h2 className="px-2 pb-2 text-h2 font-semibold">Unsorted</h2>
      {figures.length === 0 && <p className="px-2 pb-2 text-sm text-text-secondary">Saved charts that are in no paper appear here.</p>}
      <ol>
        {figures.map(({ id, title }) => (
          <li key={id}>
            <Link
              href={`/editor/${id}`}
              aria-current={id === figureId ? 'page' : undefined}
              className="block truncate rounded-md px-2 py-2 text-[15px] transition-colors hover:bg-surface aria-[current=page]:bg-accent-light aria-[current=page]:font-semibold"
            >
              {title}
            </Link>
          </li>
        ))}
      </ol>
      <Link href="/upload" className="flex items-center gap-2 rounded-md px-2 py-2.5 text-[15px] font-semibold text-accent hover:bg-surface">
        <Plus className="h-[18px] w-[18px]" />
        Add a chart
      </Link>
    </OutlinePanel>
  );
}
