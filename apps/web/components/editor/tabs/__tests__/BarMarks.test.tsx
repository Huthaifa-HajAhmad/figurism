import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { MarksTab } from '../MarksTab';
import { BracketPanel } from '../annotations/BracketPanel';

afterEach(cleanup);

it('lets the user pick the kind of error bar for a bar chart only', () => {
  const updateStyles = vi.fn();
  const { rerender } = render(<MarksTab chartType="bar-chart" styles={{}} updateStyles={updateStyles} />);
  fireEvent.change(screen.getByLabelText('Error Bars'), { target: { value: 'sem' } });
  expect(updateStyles).toHaveBeenCalledWith({ errorBars: 'sem' });
  rerender(<MarksTab chartType="box-plot" styles={{}} updateStyles={updateStyles} />);
  expect(screen.queryByLabelText('Error Bars')).toBeNull();
});

it('asks for the meaning of the errors when they come from a column', () => {
  render(<MarksTab chartType="bar-chart" styles={{}} updateStyles={vi.fn()} errorColumn="spread" />);
  const field = screen.getByLabelText('Meaning of "spread"') as HTMLSelectElement;
  expect(field.options[0].text).toBe('Not stated');
});

it('offers categories and single bars for a bracket when bars are grouped', () => {
  const data = [{ dose: 'low', drug: 'A', value: 1 }, { dose: 'low', drug: 'B', value: 2 }, { dose: 'high', drug: 'A', value: 2 }];
  render(
    <BracketPanel chartType="bar-chart" annotations={[]} acceptTest={vi.fn()} styles={{}} updateStyles={vi.fn()}
      data={data} headers={['dose', 'drug', 'value']} mappings={{ x: 'dose', y: 'value', group: 'drug' }}
      addAnnotations={vi.fn()} updateDraft={vi.fn()} draft={{ group1: '', group2: '', label: '*', elevation: 30 }}
    />
  );
  expect([...screen.getByLabelText<HTMLSelectElement>('Group 1 (Left)').options].map((option) => option.value)).toEqual([
    'low', 'high', 'low (A)', 'low (B)', 'high (A)',
  ]);
});
