import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { parseText } from '@/lib/parser/csv-parser';
import { useDataStore } from '@/stores/data-store';
import { findProblems } from '@/test/accessibility';
import { DataPreview } from '../DataPreview';

beforeEach(() => useDataStore.getState().resetData());
afterEach(cleanup);

const table = () => useDataStore.getState().parsedData!;
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const open = (text: string) => {
  useDataStore.getState().loadData(parseText(text));
  return render(<DataPreview />);
};

it('offers a new shape, shows the result first, and can go back', async () => {
  const { container } = open('Control,Drug\n1,4\n2,');
  expect(container.textContent).toContain('one column for each group or sample');
  press('Change the shape of the table');
  expect(await findProblems(container)).toEqual([]);
  expect(screen.getByRole('table', { name: 'The first rows of the new table' }).textContent).toBe('The first rows of the new tablegroupvalueControl1Drug4Control2');
  expect(screen.getByText('1 empty cell gets no row.')).toBeTruthy();
  expect(table().headers).toEqual(['Control', 'Drug']);

  fireEvent.change(screen.getByLabelText('Name of the column with the values'), { target: { value: 'level' } });
  press('Use this table');
  expect(table().headers).toEqual(['group', 'level']);
  press('Back to the original table');
  expect(table().headers).toEqual(['Control', 'Drug']);
});

it('does not accept a name twice or a single column', () => {
  open('gene,S1,S2\nA,1,4\nB,2,5');
  press('Change the shape of the table');
  const useTable = () => screen.getByRole('button', { name: 'Use this table' }) as HTMLButtonElement;
  fireEvent.change(screen.getByLabelText('Name of the column with the values'), { target: { value: 'gene' } });
  expect(screen.getByRole('alert').textContent).toContain('different name');
  expect(useTable().disabled).toBe(true);
  fireEvent.change(screen.getByLabelText('Name of the column with the values'), { target: { value: 'level' } });
  expect(useTable().disabled).toBe(false);
  fireEvent.click(screen.getByLabelText('S2'));
  expect(screen.getByRole('alert').textContent).toContain('at least two');
});

it('makes no claim about a table with different measurements, but still lets the user change it', () => {
  const { container } = open('patient_nr,age,bmi\n1,40,22\n2,50,25');
  expect(container.textContent).not.toContain('one column for each group');
  expect(screen.getByRole('button', { name: 'Change the shape of the table' })).toBeTruthy();
});

it('looks for personal data only in the new columns when the user has already decided about the others', () => {
  open('dob,Before,After\n1980-05-01,1,4\n1990-06-02,2,5');
  act(() => { useDataStore.getState().applyPiiStripping(); });
  const ages = table().rows.map(([age]) => age);
  press('Change the shape of the table');
  press('Use this table');
  expect(table().rows.map(([age]) => age)).toEqual([ages[0], ages[0], ages[1], ages[1]]);
  expect(useDataStore.getState().piiScanResult).toBeNull();
});

it('still finds personal data in the old column names', () => {
  open('gene,ann@x.org,bob@x.org\nA,1,4\nB,2,5');
  press('Change the shape of the table');
  press('Use this table');
  expect(useDataStore.getState().piiScanResult!.matches.map(({ columnName }) => columnName)).toEqual(['sample']);
});

it('keeps the new shape while the user looks at another sheet', () => {
  const sheets = ['Control,Drug\n1,4\n2,5', 'dose\n1'].map((text, index) => ({ ...parseText(text), sheetName: `Sheet ${index}` }));
  useDataStore.getState().loadData(sheets[0], sheets);
  render(<DataPreview />);
  press('Change the shape of the table');
  press('Use this table');
  expect(useDataStore.getState().sheets.map(({ headers }) => headers)).toEqual([['group', 'value'], ['dose']]);
  press('Back to the original table');
  expect(useDataStore.getState().sheets[0].headers).toEqual(['Control', 'Drug']);
});

it('forgets the original table when personal data is stripped', () => {
  open('email,S1,S2\nann@x.org,1,4\nbob@x.org,2,5');
  press('Change the shape of the table');
  press('Use this table');
  act(() => { useDataStore.getState().applyPiiStripping(); });
  expect(JSON.stringify(useDataStore.getState())).not.toContain('ann@x.org');
  expect(screen.queryByRole('button', { name: 'Back to the original table' })).toBeNull();
});
