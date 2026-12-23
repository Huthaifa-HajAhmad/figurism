import { useState } from 'react';
import type { BracketDraft, TextDraft } from './annotation-factory';

export type AnnotationDrafts = ReturnType<typeof useAnnotationDrafts>;

/**
 * Input for annotations that are not added to the figure yet.
 * The page keeps it, not the tab: the tab disappears when the user opens another one.
 */
export function useAnnotationDrafts() {
  const [bracket, setBracket] = useState<BracketDraft>({ group1: '', group2: '', label: '', elevation: 30 });
  const [pinnedFeature, setPinnedFeature] = useState('');
  const [textLabel, setTextLabel] = useState<TextDraft>({ text: '', xPercent: 50, yPercent: 20 });

  return {
    bracket,
    updateBracket: (changes: Partial<BracketDraft>) => setBracket((current) => ({ ...current, ...changes })),
    pinnedFeature,
    setPinnedFeature,
    textLabel,
    updateTextLabel: (changes: Partial<TextDraft>) => setTextLabel((current) => ({ ...current, ...changes })),
  };
}
