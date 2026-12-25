import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { X } from 'lucide-react';
import { toParsedData } from '@/components/editor/useOpenedFigure';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { IconButton } from '@/components/ui/IconButton';
import { Notice } from '@/components/ui/Notice';
import type { ChartRecord } from '@/lib/figures/types';
import { chartAddress, type Paper } from '@/lib/papers/paper';
import { useDataStore } from '@/stores/data-store';
import { useTemplateStore } from '@/stores/template-store';
import { suggestForPaper, type PaperSuggestion } from './paper-suggestions';
import { chartsOf, useChartTables } from './useChartTables';

interface PaperSuggestionsProps {
  paper: Paper;
  /** All charts of the user. */
  charts: ChartRecord[];
  /** False when the charts on the server could not be loaded. */
  isComplete: boolean;
  onOpenFigure: (figureId: string) => void;
  onClose: () => void;
}

/** Large tables take a few seconds, so the window opens first and says that it is working. */
function useSuggestions(paper: Paper, library: ChartRecord[]) {
  const { charts, isLoading } = useChartTables(chartsOf(paper.figures, library));
  const [found, setFound] = useState<{ paper: Paper; library: ChartRecord[]; suggestions: PaperSuggestion[] } | null>(null);
  useEffect(() => {
    if (isLoading) return;
    // The browser needs a moment to draw the window before the work begins.
    const timer = setTimeout(() => setFound({ paper, library, suggestions: suggestForPaper(paper, charts, library) }), 50);
    return () => clearTimeout(timer);
  }, [paper, charts, library, isLoading]);
  // Suggestions for an earlier state of the paper can be wrong now.
  return found?.paper === paper && found.library === library ? found.suggestions : null;
}

const NOTHING = 'Nothing found: the groups have the same colors everywhere, no two panels show the same data, and no table needs another figure.';

function describeResult(suggestions: PaperSuggestion[] | null): string {
  if (!suggestions) return 'Reading the tables…';
  if (suggestions.length === 0) return NOTHING;
  return suggestions.length === 1 ? '1 suggestion' : `${suggestions.length} suggestions`;
}

/** The text of the button, and a longer name for screen readers, because several buttons can have the same text. */
function nameButton({ title, target }: PaperSuggestion): { text: string; label: string } {
  const text = target.kind === 'new chart' ? `Create this chart: ${target.suggestion.template.name}` : `Open ${target.name}`;
  return { text, label: target.kind === 'new chart' ? `${text}, from the table of ${target.name}` : `${text}: ${title}` };
}

/** Shows what could be missing in a paper. It opens only when the user asks, and it changes nothing by itself. */
export function PaperSuggestions({ paper, charts, isComplete, onOpenFigure, onClose }: PaperSuggestionsProps) {
  const router = useRouter();
  const suggestions = useSuggestions(paper, charts);

  const follow = ({ target }: PaperSuggestion) => {
    if (target.kind === 'chart') return router.push(chartAddress(target.chartId, target.figure));
    if (target.kind === 'figure') {
      onOpenFigure(target.figure.id);
      return onClose();
    }
    useDataStore.getState().loadData(toParsedData(target.chart.dataSnapshot));
    useTemplateStore.getState().selectTemplate(target.suggestion.template, target.suggestion.mappings);
    router.push('/editor');
  };

  return (
    <Dialog label="What could be missing" onClose={onClose} className="max-w-xl">
      <div className="flex items-start justify-between px-6 pb-2 pt-5">
        <div>
          <h2 className="text-h2 font-semibold">What could be missing</h2>
          <p className="text-sm text-text-secondary">The app compares the colors of the groups, the panels, and the tables of this paper. You decide what fits.</p>
        </div>
        <IconButton label="Close" onClick={onClose}><X className="h-5 w-5" /></IconButton>
      </div>
      <div className="max-h-96 space-y-3 overflow-y-auto p-6 pt-3">
        {!isComplete && <Notice tone="warning" role="status">The charts on the server could not be loaded, so some charts of this paper may not be compared.</Notice>}
        <p role="status" className="text-sm text-text-secondary">{describeResult(suggestions)}</p>
        {suggestions && suggestions.length > 0 && <ul className="space-y-3">
          {suggestions.map((suggestion) => (
            <li key={suggestion.id} className="rounded-md border border-border bg-surface-elevated p-3">
              <h3 className="text-sm font-semibold">{suggestion.title}</h3>
              <p className="mb-2 mt-1 text-sm text-text-secondary">{suggestion.reason}</p>
              <Button variant="secondary" aria-label={nameButton(suggestion).label} onClick={() => follow(suggestion)}>
                {nameButton(suggestion).text}
              </Button>
            </li>
          ))}
        </ul>}
      </div>
    </Dialog>
  );
}
