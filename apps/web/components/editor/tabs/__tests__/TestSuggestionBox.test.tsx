import React from 'react';
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it } from 'vitest';
import type { Row } from '@/lib/charts/values';
import { parseText } from '@/lib/parser/csv-parser';
import { useDataStore } from '@/stores/data-store';
import { useTemplateStore } from '@/stores/template-store';
import { useAnnotationDrafts } from '../../useAnnotationDrafts';
import { useFigureEditor } from '../../useFigureEditor';
import { AnnotationsTab } from '../AnnotationsTab';

afterEach(cleanup);
beforeEach(() => localStorage.clear());

const VALUES: Record<string, number[]> = { before: [5.1, 4.9, 6.2, 5.8, 6.0], after: [7.1, 6.8, 7.9, 8.4, 6.5], followup: [5.5, 6.1, 5.9, 6.6, 6.4] };
const table = (groups: string[], subjects?: string[]): Row[] =>
  groups.flatMap((visit) => VALUES[visit].map((crp, i) => ({ visit, crp, ...(subjects ? { patient_id: subjects[i] } : {}) })));
const PATIENTS = ['P1', 'P2', 'P3', 'P4', 'P5'];

/** The real editor with its undo history, and the tab with the suggestion. */
function open(rows: Row[]) {
  const headers = Object.keys(rows[0]);
  useDataStore.getState().loadData(parseText([headers, ...rows.map((row) => headers.map((header) => row[header]))].map((cells) => cells.join(',')).join('\n')));
  useTemplateStore.getState().selectTemplate({ id: 'box-plot', name: 'Box Plot' }, { x: 'visit', y: 'crp' });
  let editor!: ReturnType<typeof useFigureEditor>;
  function Page() {
    editor = useFigureEditor();
    return <AnnotationsTab editor={editor} drafts={useAnnotationDrafts()} />;
  }
  render(<Page />);
  return { figure: () => editor.figure, undo: () => act(() => editor.undo()), change: (...args: Parameters<typeof editor.updateStyles>) => act(() => editor.updateStyles(...args)) };
}

it('suggests a paired test with its reason, and one click adds it with a bracket', () => {
  const { figure, undo } = open(table(['before', 'after'], PATIENTS));
  expect(screen.getByRole('region', { name: 'Suggested test' }).textContent).toContain('The same 5 entries of "patient_id"');
  // No p-value may be visible before the user decides.
  expect(document.body.textContent).not.toMatch(/p [=<] 0/);

  fireEvent.click(screen.getByRole('button', { name: 'Use paired t-test' }));
  expect(figure().styles).toMatchObject({ groupTest: 'paired-t', testSubject: 'patient_id' });
  expect(figure().annotations).toMatchObject([{ type: 'bracket', group1: 'before', group2: 'after', isCalculated: true, label: '' }]);
  expect(screen.queryByRole('region', { name: 'Suggested test' })).toBeNull();

  undo();
  expect(figure().styles.groupTest).toBeUndefined();
  expect(figure().annotations).toEqual([]);
  expect(screen.getByRole('region', { name: 'Suggested test' })).toBeTruthy();
});

it('asks when only the user knows the answer', () => {
  const { figure } = open(table(['before', 'after']));
  const box = screen.getByRole('region', { name: 'A question about your study' });
  expect(box.textContent).toContain('Were the same subjects measured each time?');
  fireEvent.click(screen.getByRole('button', { name: "No: use Welch's t-test" }));
  expect(figure().styles).toMatchObject({ groupTest: 'welch' });
});

it('leaves the pairs of several groups to the user, and says what to do next', () => {
  const { figure } = open(table(['before', 'after', 'followup'], PATIENTS));
  fireEvent.click(screen.getByRole('button', { name: 'Use paired t-test' }));
  expect(figure().annotations).toEqual([]);
  expect(screen.getByText(/Add a bracket for each pair of groups/)).toBeTruthy();
});

it('does not add a second bracket to the same groups', () => {
  const { figure, change } = open(table(['before', 'after'], PATIENTS));
  fireEvent.click(screen.getByRole('button', { name: 'Use paired t-test' }));
  change({ groupTest: 'welch' });
  expect(screen.getByRole('region', { name: 'This test may not fit' }).textContent).toContain('patient_id');
  // The name of the better test must not stand behind these words.
  expect(screen.getByRole('heading', { name: 'This test may not fit' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Use paired t-test' }));
  expect(figure().annotations).toHaveLength(1);
});

it('says why no test fits, and offers none', () => {
  open([{ visit: 'before', crp: 1 }, { visit: 'after', crp: 2 }]);
  const box = screen.getByRole('region', { name: 'No test suggested' });
  expect(box.textContent).toContain('only one value');
  expect(box.querySelector('button')).toBeNull();
});

it('takes the subjects from the table when the user chooses a paired test in the list', () => {
  const { figure } = open(table(['before', 'after'], PATIENTS));
  fireEvent.change(screen.getByLabelText('Statistical Test'), { target: { value: 'wilcoxon' } });
  expect(figure().styles).toMatchObject({ groupTest: 'wilcoxon', testSubject: 'patient_id' });
  expect(screen.getByLabelText<HTMLSelectElement>('Column with the Subjects').value).toBe('patient_id');
});

it('forgets the column with the subjects when the chart uses it for something else', () => {
  open(table(['before', 'after'], PATIENTS));
  const { result } = renderHook(() => useFigureEditor());
  act(() => result.current.updateStyles({ groupTest: 'paired-t', testSubject: 'patient_id' }));
  act(() => result.current.setColumnMapping('y', 'crp'));
  expect(result.current.styles.testSubject).toBe('patient_id');
  act(() => result.current.setColumnMapping('x', 'patient_id'));
  expect(result.current.styles.testSubject).toBeUndefined();
});

it('forgets the column with the subjects together with the chart', () => {
  open(table(['before', 'after'], PATIENTS));
  const { result } = renderHook(() => useFigureEditor());
  act(() => result.current.updateStyles({ groupTest: 'paired-t', testSubject: 'patient_id' }));
  act(() => result.current.changeChartType('violin-plot'));
  expect(result.current.styles.testSubject).toBeUndefined();
});
