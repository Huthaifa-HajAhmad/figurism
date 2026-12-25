import React, { useMemo } from 'react';
import { readSettingFacts, suggestSettings } from '@/components/fixes/setting-suggestions';
import { Button } from '@/components/ui/Button';
import type { FigureEditor } from './useFigureEditor';

/** Settings that fit the table better, each with its reason. Nothing changes until the user accepts one. */
export function SettingSuggestions({ chartType, data, mappings, styles, answerSuggestion }: Pick<FigureEditor, 'chartType' | 'data' | 'mappings' | 'styles' | 'answerSuggestion'>) {
  const facts = useMemo(() => readSettingFacts(chartType, data, mappings, styles.maxPathways), [chartType, data, mappings, styles.maxPathways]);
  const suggestions = suggestSettings(facts, styles);
  if (suggestions.length === 0) return null;
  return (
    <section aria-labelledby="setting-suggestions" className="mt-6">
      <h3 id="setting-suggestions" className="text-[15px] font-semibold">Suggestions</h3>
      <p className="mt-1 text-sm text-text-secondary">The figure is correct without them. You decide.</p>
      <ul className="-mx-1.5 mt-3 grid gap-2">
        {suggestions.map(({ id, name, reason, action, styles: accepted }) => (
          <li key={id} className="rounded-[11px] bg-accent-light px-3 py-3">
            <h4 className="text-[15px] font-semibold">{name}</h4>
            <p className="mb-2.5 mt-0.5 break-words text-sm">{reason}</p>
            <div className="flex flex-wrap gap-1">
              <Button size="md" className="!px-3" aria-label={`${action}: ${name}`} onClick={() => answerSuggestion(id, accepted)}>{action}</Button>
              <Button size="md" variant="quiet" className="!px-3" aria-label={`No, thanks: ${name}`} onClick={() => answerSuggestion(id)}>No, thanks</Button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
