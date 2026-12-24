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
