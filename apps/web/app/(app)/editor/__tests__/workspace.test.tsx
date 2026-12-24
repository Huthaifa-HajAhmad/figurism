import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useDataStore } from '@/stores/data-store';
import { useTemplateStore } from '@/stores/template-store';
import { findProblems } from '@/test/accessibility';
import EditorClient from '../EditorClient';

const storage = vi.hoisted(() => ({ createFigureId: () => 'new', getFigureById: vi.fn(), getSavedFigures: vi.fn(), saveFigure: vi.fn() }));
vi.mock('@/lib/figures/storage', () => storage);
const push = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  storage.getSavedFigures.mockResolvedValue({ figures: [{ id: 'fig_2', title: 'Other figure' }], isComplete: true });
  storage.saveFigure.mockImplementation(async (figure) => ({ figure, place: 'browser' }));
  useDataStore.setState({ parsedData: null });
  useTemplateStore.setState({ selectedTemplateId: 'bar-chart', columnMappings: {}, figureTitle: 'T' });
});
afterEach(cleanup);

const press = (key: string) => fireEvent.keyDown(document.body, { key });
const settings = () => screen.queryByRole('complementary', { name: 'Fixes and settings' });
const table = () => screen.queryByRole('region', { name: 'Table of this figure' });
const goTo = () => screen.getByRole('combobox', { name: /^Go to/ });
const list = () => screen.queryByRole('navigation', { name: 'Unsorted charts' });

describe('the tools around the figure', () => {
  it('come and go with one key, and the figure stays', async () => {
    render(<EditorClient />);
    await waitFor(() => expect(document.querySelector('svg[data-figure]')).toBeTruthy());
    expect(settings()).toBeTruthy();
    expect(list()).toBeTruthy();
    press('t');
    expect(table()).toBeTruthy();
    expect(list()).toBeNull();
    press('f');
    expect([table(), settings(), list(), screen.queryByRole('button', { name: 'Export' })]).toEqual([null, null, null, null]);
    expect(document.querySelector('svg[data-figure]')).toBeTruthy();
    press('Escape');
    expect(table()).toBeTruthy();
  });

  it('show the figure with the text size of its journal', async () => {
    useTemplateStore.setState({ selectedTemplateId: 'volcano-plot' });
    render(<EditorClient />);
    await waitFor(() => expect(document.querySelector('svg[data-figure]')).toBeTruthy());
    const svg = document.querySelector('svg[data-figure]')!;
    const units = Number(svg.getAttribute('viewBox')!.split(' ')[2]);
    // The first journal of this chart is AJHG, which prints one unit with 0.8 pt. A pixel has 0.75 pt.
    expect((0.75 * Number(svg.getAttribute('width'))) / units).toBeCloseTo(0.8, 2);
  });

  it('open the settings beside the part that the user presses', async () => {
    render(<EditorClient />);
    press('s');
    await waitFor(() => expect(document.querySelector('.x-axis')).toBeTruthy());
    fireEvent.click(document.querySelector('.x-axis text')!);
    const window = screen.getByRole('region', { name: 'Settings of the chosen part' });
    expect(window.textContent).toContain('X Axis');
    expect(document.activeElement).toBe(window);
    expect(await findProblems(document.body)).toEqual([]);
    fireEvent.keyDown(window.querySelector('input[type=text]')!, { key: 'Escape' });
    expect(screen.queryByRole('region', { name: 'Settings of the chosen part' })).toBeNull();
  });

  it('leave the keyboard in the list of parts, where the arrow keys move', () => {
    render(<EditorClient />);
    press('s');
    const tab = screen.getByRole('tab', { name: 'Data' });
    tab.focus();
    fireEvent.click(tab);
    fireEvent.keyDown(tab, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Axes & Ticks', selected: true }));
  });

  it('ask first when "Upload your data" would lose a change', async () => {
    render(<EditorClient />);
    fireEvent.click(screen.getByTitle('Click to rename figure'));
    fireEvent.change(screen.getByPlaceholderText('Figure Title...'), { target: { value: 'New name' } });
    fireEvent.keyDown(screen.getByPlaceholderText('Figure Title...'), { key: 'Enter' });
    press('x');
    fireEvent.click(await screen.findByRole('button', { name: 'Upload your data' }));
    expect(push).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: 'Save this figure first?' })).toBeTruthy();
  });

  it('are reachable by name with "Go to"', async () => {
    render(<EditorClient />);
    press('/');
    fireEvent.change(goTo(), { target: { value: 'AJHG (174' } });
    expect(await findProblems(document.body)).toEqual([]);
    fireEvent.keyDown(goTo(), { key: 'Enter' });
    expect((screen.getByLabelText('Journal') as HTMLSelectElement).value).toBe('ajhg_2col');
  });

  it('do not react to single keys after the user switched them off', () => {
    localStorage.setItem('figurism_single_keys_off', 'true');
    render(<EditorClient />);
    press('t');
    expect(table()).toBeNull();
  });
});

describe('opening another figure', () => {
  const rename = () => {
    fireEvent.click(screen.getByTitle('Click to rename figure'));
    const field = screen.getByPlaceholderText('Figure Title...');
    fireEvent.change(field, { target: { value: 'New name' } });
    fireEvent.keyDown(field, { key: 'Enter' });
  };
  const openOther = async () => fireEvent.click(await screen.findByRole('link', { name: 'Other figure' }));

  it('asks first when changes are not saved', async () => {
    render(<EditorClient />);
    rename();
    await openOther();
    expect(screen.getByRole('dialog', { name: 'Save this figure first?' })).toBeTruthy();
    expect(push).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Save and leave'));
    await waitFor(() => expect(push).toHaveBeenCalledWith('/editor/fig_2'));
    expect(storage.saveFigure.mock.calls[0][0].title).toBe('New name');
  });

  it('does not ask when nothing would be lost', async () => {
    render(<EditorClient />);
    rename();
    fireEvent.click(screen.getByText('Save Figure'));
    await screen.findByText('Saved in this browser');
    await openOther();
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
