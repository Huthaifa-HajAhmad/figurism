import { useMemo } from 'react';
import { readGroupFacts } from '@/lib/charts/group-facts';
import { suggestTest, type TestChoice } from '@/lib/charts/suggest-test';
import type { FigureAnnotation } from '@/lib/figures/types';
import { createBracket } from '../../annotation-factory';
import type { FigureEditor } from '../../useFigureEditor';

type SuggestionSource = Pick<FigureEditor, 'chartType' | 'data' | 'mappings' | 'styles' | 'annotations' | 'acceptTest'>;

const connects = (annotation: FigureAnnotation, names: string[]) =>
  annotation.type === 'bracket' && names.includes(annotation.group1) && names.includes(annotation.group2);

/** The suggestion for the table of a figure, and what happens when the user accepts it. */
export function useTestSuggestion({ chartType, data, mappings, styles, annotations, acceptTest }: SuggestionSource, elevation: number) {
  const facts = useMemo(() => readGroupFacts(chartType, data, mappings), [chartType, data, mappings]);
  const accept = (choice: TestChoice) => {
    const names = facts!.groups.map(({ name }) => name);
    // Two groups have only one comparison. With more groups, the user decides which pairs answer the question of the study.
    const isOpen = names.length === 2 && !annotations.some((annotation) => connects(annotation, names));
    acceptTest(choice, isOpen ? [createBracket({ group1: names[0], group2: names[1], label: '', elevation }, true)] : []);
  };
  return {
    suggestion: facts && suggestTest(facts, styles.groupTest),
    foundSubject: facts?.subjects?.column,
    accept,
  };
}
