import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { parseFile, parseText } from '@/lib/parser/csv-parser';
import { useDataStore } from '@/stores/data-store';
import { DataPreview } from '../DataPreview';

beforeEach(() => useDataStore.getState().resetData());
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

const firstCell = () => useDataStore.getState().parsedData!.rows[0][0];

it('shows the decimal sign that was found, and reads the table again with another one', async () => {
  useDataStore.getState().loadData(parseText('level;n\n1,234;1\n5,678;2'));
  render(<DataPreview />);
  const select = screen.getByLabelText('Decimal sign') as HTMLSelectElement;
  expect(select.selectedOptions[0].text).toBe('Automatic (point)');
  fireEvent.change(select, { target: { value: ',' } });
  await waitFor(() => expect(firstCell()).toBe(1.234));
  // Pasted text has no encoding.
  expect(screen.queryByLabelText('Text encoding')).toBeNull();
});

it('explains why numbers stay text, until personal data was stripped', () => {
  useDataStore.getState().loadData(parseText('patient_id;level\n12,345;1\n67,890;2'));
  const { container } = render(<DataPreview />);
  expect(container.textContent).toContain('numbers such as 12,345 stay text');
  act(() => { useDataStore.getState().applyPiiStripping(); });
  expect(JSON.stringify(useDataStore.getState())).not.toContain('12,345');
  expect(container.textContent).not.toContain('Choose the decimal sign');
});

it('does not bring stripped values back when the file is still being read', async () => {
  useDataStore.getState().loadData(await parseFile(new File(['email;level\nann@x.org;1,234'], 'people.csv')));
  render(<DataPreview />);
  fireEvent.change(screen.getByLabelText('Decimal sign'), { target: { value: ',' } });
  act(() => { useDataStore.getState().applyPiiStripping(); });
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
  expect(JSON.stringify(useDataStore.getState().parsedData)).not.toContain('ann@x.org');
});

it('uses the last choice when the user changes it quickly', async () => {
  useDataStore.getState().loadData(await parseFile(new File(['level;n\n1,234;1'], 'levels.csv')));
  render(<DataPreview />);
  const select = screen.getByLabelText('Decimal sign');
  fireEvent.change(select, { target: { value: ',' } });
  fireEvent.change(select, { target: { value: '.' } });
  await waitFor(() => expect(firstCell()).toBe(1234));
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
  expect(firstCell()).toBe(1234);
});

it('keeps the table when the chosen encoding does not fit the file', async () => {
  useDataStore.getState().loadData(await parseFile(new File(['name,level\nMüller,3.14\n'], 'names.csv')));
  render(<DataPreview />);
  fireEvent.change(screen.getByLabelText('Text encoding'), { target: { value: 'utf-16le' } });
  await waitFor(() => expect(useDataStore.getState().error).toMatch(/no rows/i));
  expect(firstCell()).toBe('Müller');
  fireEvent.change(screen.getByLabelText('Text encoding'), { target: { value: 'windows-1252' } });
  await waitFor(() => expect(firstCell()).toBe('MÃ¼ller'));
  expect(useDataStore.getState().error).toBeNull();
});

it('says when the file cannot be read any more, for example because it was moved', async () => {
  useDataStore.getState().loadData(await parseFile(new File(['level;n\n1,234;1'], 'levels.csv')));
  render(<DataPreview />);
  vi.spyOn(File.prototype, 'slice').mockImplementation(() => { throw new Error('moved'); });
  fireEvent.change(screen.getByLabelText('Decimal sign'), { target: { value: ',' } });
  await waitFor(() => expect(useDataStore.getState().error).toMatch(/upload it again/i));
  expect(firstCell()).toBe('1,234');
});

it('does not offer to read the original again after personal data was stripped', () => {
  useDataStore.getState().loadData(parseText('email;level\nann@x.org;1,5'));
  useDataStore.getState().applyPiiStripping();
  render(<DataPreview />);
  expect(screen.queryByLabelText('Decimal sign')).toBeNull();
  expect(JSON.stringify(useDataStore.getState().parsedData)).not.toContain('ann@x.org');
});
