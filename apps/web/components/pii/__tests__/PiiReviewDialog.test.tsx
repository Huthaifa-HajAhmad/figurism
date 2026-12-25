import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { parseText } from '@/lib/parser/csv-parser';
import { useDataStore } from '@/stores/data-store';
import { PiiReviewDialog } from '../PiiReviewDialog';

const noop = () => {};
const box = (name: string) => screen.getByLabelText<HTMLInputElement>(name);

beforeEach(() => useDataStore.getState().resetData());
afterEach(cleanup);

it('does not use the choice for one table in the next one', () => {
  useDataStore.getState().loadData(parseText('email,score\njane@x.org,1'));
  const { rerender } = render(<PiiReviewDialog isOpen onClose={noop} />);
  fireEvent.click(box('Strip email'));
  expect(box('Strip email').checked).toBe(false);

  rerender(<PiiReviewDialog isOpen={false} onClose={noop} />);
  useDataStore.getState().loadData(parseText('email,dose\nben@x.org,2'));
  rerender(<PiiReviewDialog isOpen onClose={noop} />);
  expect(box('Strip email').checked).toBe(true);
});

it('says that a drawing cannot stay when a column of its table is stripped', () => {
  useDataStore.getState().loadData({
    ...parseText('email,score\njane@x.org,1'),
    canvasData: { nodes: [], edges: [], annotations: [{ id: 'a', nodeId: '', text: 'Jane Doe' }] } as never,
  });
  render(<PiiReviewDialog isOpen onClose={noop} />);
  fireEvent.click(box('Strip Texts in the drawing'));
  expect(screen.queryByText('Stays unchanged')).toBeNull();
  expect(screen.getByText(/repeats values of the table/)).toBeTruthy();

  fireEvent.click(box('Strip email'));
  expect(screen.getAllByText('Stays unchanged')).toHaveLength(2);
});

it('decides about parents together with the column of their numbers', () => {
  useDataStore.getState().loadData(parseText('patient_id,father_id,affected\nH4471,,no\nH4472,H4471,yes'));
  render(<PiiReviewDialog isOpen onClose={noop} />);
  expect(box('Strip father_id').disabled).toBe(true);
  expect(screen.getByText(/same numbers as in patient_id/)).toBeTruthy();

  fireEvent.click(box('Strip patient_id'));
  expect(box('Strip father_id').checked).toBe(false);
  fireEvent.click(screen.getByText('Strip Selected Columns'));
  expect(useDataStore.getState().parsedData?.rows).toEqual([['H4471', null, 'no'], ['H4472', 'H4471', 'yes']]);
});
