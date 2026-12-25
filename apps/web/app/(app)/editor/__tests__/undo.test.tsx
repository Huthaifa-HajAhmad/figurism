import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useDataStore } from '@/stores/data-store';
import { useTemplateStore } from '@/stores/template-store';
import EditorClient from '../EditorClient';

const storage = vi.hoisted(() => ({
  createFigureId: () => 'new', getFigureById: vi.fn(), getSavedFigures: async () => ({ figures: [], isComplete: true }), saveFigure: vi.fn(),
}));
vi.mock('@/lib/figures/storage', () => storage);

beforeEach(() => {
  useDataStore.setState({ parsedData: null });
  useTemplateStore.setState({ selectedTemplateId: 'bar-chart', columnMappings: {}, figureTitle: 'First title' });
});

const button = (name: string) => screen.getByRole('button', { name }) as HTMLButtonElement;
const openTab = (name: string) => fireEvent.click(screen.getByText(name));
const slotSelects = () => [...document.querySelectorAll('aside select')] as HTMLSelectElement[];
const change = (element: Element, value: string) => fireEvent.change(element, { target: { value } });
const ctrl = (key: string, target: Element | Window = window, extra = {}) => fireEvent.keyDown(target, { key, ctrlKey: true, ...extra });

function rename(title: string) {
  fireEvent.click(screen.getByTitle('Click to rename figure'));
  const input = screen.getByPlaceholderText('Figure Title...');
  change(input, title);
  fireEvent.keyDown(input, { key: 'Enter' });
}

describe('undo and redo in the editor', () => {
  it('leave the page as it is while a window is open above it', () => {
    render(<><EditorClient /><dialog><button>Close window</button></dialog></>);
    rename('Second title');
    ctrl('z', screen.getByText('Close window'));
    expect(screen.getByText('Second title')).toBeTruthy();
    ctrl('z');
    expect(screen.getByText('First title')).toBeTruthy();
  });

  it('are switched off until there is something to undo or redo', () => {
    render(<EditorClient />);
    expect(button('Undo').disabled).toBe(true);
    expect(button('Redo').disabled).toBe(true);
    rename('Second title');
    expect(button('Undo').disabled).toBe(false);
    fireEvent.click(button('Undo'));
    expect(screen.getByText('First title')).toBeTruthy();
    expect(button('Undo').disabled).toBe(true);
    fireEvent.click(button('Redo'));
    expect(screen.getByText('Second title')).toBeTruthy();
  });

  it('keep title, column choices and annotations in one order', () => {
    render(<EditorClient />);
    change(slotSelects()[2]!, 'category');
    rename('Second title');
    openTab('Annotations');
    fireEvent.click(screen.getByText('**'));
    fireEvent.click(screen.getByText('+ Add P-Value Bracket'));

    ctrl('z');
    expect(screen.queryByText(/Active Annotations/)).toBeNull();
    expect(screen.getByText('Second title')).toBeTruthy();
    ctrl('z');
    expect(screen.getByText('First title')).toBeTruthy();
    openTab('Data');
    expect(slotSelects()[2]!.value).toBe('category');
    ctrl('z');
    expect(slotSelects()[2]!.value).toBe('value');
  });

  it('bring back everything that a new chart type removed, in one step', () => {
    render(<EditorClient />);
    openTab('Annotations');
    fireEvent.click(screen.getByText('**'));
    fireEvent.click(screen.getByText('+ Add P-Value Bracket'));
    openTab('Data');
    change(slotSelects()[0]!, 'line-chart');
    ctrl('z');
    expect(slotSelects()[0]!.value).toBe('bar-chart');
    openTab('Annotations');
    expect(screen.getByText('Active Annotations (1)')).toBeTruthy();
  });

  it('treat one slider movement as one step', () => {
    render(<EditorClient />);
    openTab('Margins');
    const slider = () => document.querySelector('aside input[type=range]') as HTMLInputElement;
    for (const value of ['50', '55', '60', '70']) change(slider(), value);
    expect(slider().value).toBe('70');
    ctrl('z');
    expect(slider().value).toBe('45');
  });

  it('do not count a click that changes nothing', () => {
    render(<EditorClient />);
    openTab('Axes & Ticks');
    fireEvent.click(screen.getByText('Auto'));
    expect(button('Undo').disabled).toBe(true);
  });

  it.each([['Z', { shiftKey: true }], ['y', {}]])('redo with Ctrl + %s', (key, extra) => {
    render(<EditorClient />);
    rename('Second title');
    ctrl('z');
    ctrl(key, window, extra);
    expect(screen.getByText('Second title')).toBeTruthy();
  });

  it('leave the keys to the browser while the user types in a text field', () => {
    render(<EditorClient />);
    rename('Second title');
    openTab('Axes & Ticks');
    const notHandled = ctrl('z', screen.getByPlaceholderText('e.g. Log2 Fold Change'));
    expect(notHandled).toBe(true);
    expect(screen.getByText('Second title')).toBeTruthy();
  });

  it('work while a slider has the focus', () => {
    render(<EditorClient />);
    rename('Second title');
    openTab('Margins');
    ctrl('z', document.querySelector('aside input[type=range]')!);
    expect(screen.getByText('First title')).toBeTruthy();
  });

  it('cannot go back to the state before a saved figure was opened', async () => {
    storage.getFigureById.mockResolvedValue({
      id: 'fig_1', title: 'Saved', templateId: 'bar-chart', journalPreset: 'ajhg', createdAt: '', updatedAt: '',
      dataSnapshot: { headers: ['a', 'b'], rows: [['x', 1]] }, editorState: { columnMappings: {}, styles: {}, zoom: 100 },
    });
    render(<EditorClient figureId="fig_1" />);
    await waitFor(() => expect(screen.getByRole('button', { name: /Saved/ })).toBeTruthy());
    expect(button('Undo').disabled).toBe(true);
  });
});

it('a new column removes the limits that fitted to the old one, and one undo brings both back', () => {
  render(<EditorClient />);
  openTab('Axes & Ticks');
  const highest = () => screen.getByLabelText('Highest Y Value') as HTMLInputElement;
  change(highest(), '7');
  openTab('Data');
  const [, , ySelect] = slotSelects();
  const [before, other] = [ySelect!.value, [...ySelect!.options].find(({ value, selected }) => value && !selected)!.value];
  change(ySelect!, other);
  openTab('Axes & Ticks');
  expect(highest().value).toBe('');
  ctrl('z');
  expect(highest().value).toBe('7');
  openTab('Data');
  expect(slotSelects()[2]!.value).toBe(before);
});
