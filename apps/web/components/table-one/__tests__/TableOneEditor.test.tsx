import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { parseText } from '@/lib/parser/csv-parser';
import * as files from '@/lib/export/save-figure';
import { useDataStore } from '@/stores/data-store';
import { TableOneEditor } from '../TableOneEditor';

const N = 24;
const line = (i: number) => [`P${i + 101}`, i % 2 ? 'Drug' : 'Placebo', 41 + i, i % 3 ? 'female' : 'male'].join(',');
const csv = ['patient_id,arm,age_years,sex', ...Array.from({ length: N }, (_, i) => line(i))].join('\n');
const load = (text = csv) => useDataStore.getState().loadData({ ...parseText(text), isPersonalDataReviewed: true });

beforeEach(() => useDataStore.getState().resetData());
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const preview = () => screen.getByRole('table', { name: /^Table 1/ });
const headers = () => within(preview()).getAllByRole('columnheader').map((cell) => cell.textContent);
const labels = () => within(preview()).getAllByRole('rowheader').map((cell) => cell.textContent);
const choose = (name: RegExp, value: string) => fireEvent.change(screen.getByRole('combobox', { name }), { target: { value } });

it('asks for a table first', () => {
  render(<TableOneEditor />);
  expect(screen.getByRole('link', { name: 'Upload a dataset' })).toBeTruthy();
});

it('starts with a suggestion, and the user can change each part of it', () => {
  load();
  render(<TableOneEditor />);
  expect(headers()).toEqual(['Characteristic', 'Placebo(N = 12)', 'Drug(N = 12)', 'Total(N = 24)']);
  expect(labels()).toEqual(['Age (years), mean (SD)', 'Sex, n (%)', 'male', 'female']);

  choose(/Show "age_years"/, 'median-range');
  fireEvent.change(screen.getByRole('textbox', { name: 'Name of "age_years"' }), { target: { value: 'Age' } });
  fireEvent.click(screen.getByRole('checkbox', { name: 'Use "sex"' }));
  expect(labels()).toEqual(['Age, median (min–max)']);
  // The lowest and the highest age each belong to one person.
  expect(screen.getByRole('status').textContent).toMatch(/Age/);

  choose(/Groups/, '-1');
  expect(headers()).toEqual(['Characteristic', 'All participants(N = 24)']);
  expect(labels()).toContain('Drug');
});

it('warns when participants have several rows', () => {
  load(['patient_id,arm,crp', 'P1,A,1', 'P1,A,2', 'P2,B,3', 'P2,B,5'].join('\n'));
  render(<TableOneEditor />);
  expect(screen.getByText(/"patient_id" has 2 different entries in 4 rows/)).toBeTruthy();
});

it('exports the table as it is shown, and copies it', async () => {
  load();
  const download = vi.spyOn(files, 'downloadBlob').mockImplementation(() => {});
  const writeText = vi.fn(async () => {});
  vi.stubGlobal('navigator', Object.assign(Object.create(navigator), { clipboard: { writeText } }));
  render(<TableOneEditor />);
  fireEvent.change(screen.getByRole('textbox', { name: 'Title' }), { target: { value: 'Table 1. My study' } });
  fireEvent.click(screen.getByRole('button', { name: 'Word file' }));
  fireEvent.click(screen.getByRole('button', { name: 'Text file' }));
  expect(download.mock.calls.map(([, name]) => name)).toEqual(['table-1.docx', 'table-1.tsv']);
  fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
  await waitFor(() => expect(screen.getByText('Copied')).toBeTruthy());
  expect(writeText).toHaveBeenCalledWith(expect.stringMatching(/^Table 1\. My study\n[^]*Placebo \(N = 12\)/));
});

describe('copying', () => {
  const copyWith = async (clipboard: Record<string, unknown>) => {
    load();
    vi.stubGlobal('ClipboardItem', class { constructor(readonly content: Record<string, Blob>) {} });
    vi.stubGlobal('navigator', Object.assign(Object.create(navigator), { clipboard }));
    render(<TableOneEditor />);
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    await waitFor(() => expect(screen.getByText('Copied')).toBeTruthy());
  };

  it('gives Word a table and other programs a text', async () => {
    const write = vi.fn(async (_items: { content: Record<string, Blob> }[]) => {});
    await copyWith({ write });
    expect(Object.keys(write.mock.calls[0][0][0].content)).toEqual(['text/html', 'text/plain']);
  });

  it('copies the text when the browser refuses a table', async () => {
    const writeText = vi.fn(async () => {});
    await copyWith({ write: async () => { throw new Error('refused'); }, writeText });
    expect(writeText).toHaveBeenCalled();
    cleanup();
    await copyWith({ writeText });
  });
});

it('names small groups and small counts', () => {
  load(['arm,sex', ...Array.from({ length: 13 }, (_, i) => `${i < 3 ? 'A' : 'B'},${i % 5 ? 'f' : 'm'}`)].join('\n'));
  render(<TableOneEditor />);
  expect(screen.getByRole('status').textContent).toMatch(/fewer than 5 participants: A\..*Sex: m/);
});

it('works with a column that has no name', () => {
  load([',sex,age', 'A,f,40', 'A,m,50', 'B,f,60', 'B,m,70'].join('\n'));
  render(<TableOneEditor />);
  expect(headers()).toHaveLength(2);
  expect(labels()[0]).toBe('Column without a name, n (%)');
  expect(screen.getAllByRole('rowheader').every((cell) => cell.textContent)).toBe(true);
});
