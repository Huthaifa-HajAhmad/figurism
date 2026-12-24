import React from 'react';
import { Button } from '@/components/ui/Button';
import { TEST_NAMES } from '@/lib/charts/bracket-tests';
import type { TestChoice, TestSuggestion } from '@/lib/charts/suggest-test';

interface TestSuggestionBoxProps {
  suggestion: TestSuggestion;
  /** True when the user already chose a test, so this is a warning about it. */
  isWarning: boolean;
  onAccept: (choice: TestChoice) => void;
}

function titleOf({ question, choices }: TestSuggestion, isWarning: boolean): string {
  if (isWarning) return 'This test may not fit';
  if (question) return 'A question about your study';
  return choices.length > 0 ? 'Suggested test' : 'No test suggested';
}

/** One suggested test with the facts that led to it. It never shows a result, because a p-value must not decide about the test. */
export function TestSuggestionBox({ suggestion, isWarning, onAccept }: TestSuggestionBoxProps) {
  const { reason, question, choices, unknown } = suggestion;
  const title = titleOf(suggestion, isWarning);
  const tone = isWarning ? 'border-warning-border bg-warning-light' : 'border-border bg-accent-light';
  return (
    <section aria-label={title} className={`space-y-2 rounded-md border p-3 text-xs ${tone}`}>
      <h3 className="font-semibold">{title}{!isWarning && !question && choices.length > 0 && `: ${TEST_NAMES[choices[0].test]}`}</h3>
      <p>{reason}</p>
      {question && <p className="font-semibold">{question}</p>}
      {choices.map((choice) => (
        <Button key={choice.test} className="h-auto min-h-8 w-full whitespace-normal py-1" onClick={() => onAccept(choice)}>
          {choice.answer ? `${choice.answer}: use` : 'Use'} {TEST_NAMES[choice.test]}
        </Button>
      ))}
      {unknown && <p className="text-text-secondary">{unknown}</p>}
    </section>
  );
}
