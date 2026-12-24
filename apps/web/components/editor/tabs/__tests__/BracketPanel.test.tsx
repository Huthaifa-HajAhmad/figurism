import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { EditorStyles } from '@/lib/figures/types';
import type { BracketDraft } from '../../annotation-factory';
import { BracketPanel } from '../annotations/BracketPanel';

afterEach(cleanup);

const DATA = [['Day 1', 'WT', 1], ['Day 1', 'KO', 2], ['Day 2', 'WT', 3], ['Day 2', 'KO', 4]].map(([day, type, value]) => ({ day, type, value }));

function open(styles: EditorStyles, mappings: Record<string, string>, draft: Partial<BracketDraft> = {}) {
  const [addAnnotations, updateStyles, updateDraft] = [vi.fn(), vi.fn(), vi.fn()];
  render(
    <BracketPanel
      chartType="bar-chart" annotations={[]} acceptTest={vi.fn()} data={DATA} headers={['day', 'type', 'value']} mappings={mappings} styles={styles} addAnnotations={addAnnotations} updateStyles={updateStyles}
      draft={{ group1: '', group2: '', label: '', elevation: 30, ...draft }} updateDraft={updateDraft}
    />
  );
  return { addAnnotations, updateStyles, updateDraft, add: screen.getByText<HTMLButtonElement>('+ Add P-Value Bracket') };
}
const PLAIN = { x: 'day', y: 'value' };

it('chooses no test for the user', () => {
  const { add, updateStyles } = open({}, PLAIN);
  expect(screen.getByLabelText<HTMLSelectElement>('Statistical Test').value).toBe('');
  expect(add.disabled).toBe(true);
  fireEvent.change(screen.getByLabelText('Statistical Test'), { target: { value: 'welch' } });
  expect(updateStyles).toHaveBeenCalledWith({ groupTest: 'welch' });
});

it('adds a calculated bracket without asking for a label', () => {
  const { add, addAnnotations } = open({ groupTest: 'welch' }, PLAIN, { label: '***' });
  expect(screen.queryByLabelText('Significance Notation')).toBeNull();
  fireEvent.click(add);
  expect(addAnnotations.mock.calls[0][0][0]).toMatchObject({ group1: 'Day 1', group2: 'Day 2', label: '', isCalculated: true });
});

it('still accepts a label typed by hand, and does not call it calculated', () => {
  const { add, addAnnotations } = open({ groupTest: 'welch' }, PLAIN, { label: '***', isTyped: true });
  fireEvent.click(add);
  expect(addAnnotations.mock.calls[0][0][0]).toMatchObject({ label: '***' });
  expect(addAnnotations.mock.calls[0][0][0].isCalculated).toBeUndefined();
});

it('offers only single bars for a test, because a category holds several groups', () => {
  open({ groupTest: 'welch' }, { ...PLAIN, group: 'type' });
  const names = [...screen.getByLabelText<HTMLSelectElement>('Group 1 (Left)').options].map((option) => option.value);
  expect(names).toEqual(['Day 1 (WT)', 'Day 1 (KO)', 'Day 2 (WT)', 'Day 2 (KO)']);
});

it('offers a correction only for tests that need one', () => {
  open({ groupTest: 'mann-whitney' }, PLAIN);
  expect(screen.getByLabelText('Correction for Many Tests')).toBeTruthy();
  cleanup();
  open({ groupTest: 'anova' }, PLAIN);
  expect(screen.queryByLabelText('Correction for Many Tests')).toBeNull();
});

it('names the bars as the chart does when one column has both roles', () => {
  open({ groupTest: 'welch' }, { ...PLAIN, group: 'day' });
  expect([...screen.getByLabelText<HTMLSelectElement>('Group 1 (Left)').options].map((option) => option.value)).toEqual(['Day 1', 'Day 2']);
});
