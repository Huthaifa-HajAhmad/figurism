import { describe, expect, it } from 'vitest';
import { FIRST_VIEW, goBack, openPart, openRow, toggleFocus, toggleTool, type WorkspaceView } from '../workspace-view';

const LAPTOP = 1280;
const DESKTOP = 1440;
const WIDE = 1920;
const view = (changes: Partial<WorkspaceView>): WorkspaceView => ({ ...FIRST_VIEW, ...changes });

describe('the tools around the figure', () => {
  it('start with the settings open', () => {
    expect(FIRST_VIEW).toMatchObject({ side: 'settings', isTableOpen: false, isFocused: false });
  });

  it('close when their button is pressed again', () => {
    expect(toggleTool(FIRST_VIEW, 'settings', DESKTOP).side).toBeNull();
    expect(toggleTool(FIRST_VIEW, 'fixes', DESKTOP).side).toBe('fixes');
  });

  it('give their place to the table, and get it back when the table closes', () => {
    const withTable = toggleTool(toggleTool(FIRST_VIEW, 'fixes', DESKTOP), 'table', DESKTOP);
    expect(withTable).toMatchObject({ isTableOpen: true, side: null });
    expect(toggleTool(withTable, 'table', DESKTOP)).toMatchObject({ isTableOpen: false, side: 'fixes' });
  });

  it('stay next to the table when the screen is wide', () => {
    expect(toggleTool(FIRST_VIEW, 'table', WIDE)).toMatchObject({ isTableOpen: true, side: 'settings' });
  });

  it('close the table when a small screen has no space for both', () => {
    const table = view({ isTableOpen: true, side: null });
    expect(toggleTool(table, 'settings', DESKTOP)).toMatchObject({ isTableOpen: true, side: 'settings' });
    expect(toggleTool(table, 'settings', LAPTOP)).toMatchObject({ isTableOpen: false, side: 'settings' });
  });
});

describe('focus', () => {
  it('also closes the settings beside a part', () => {
    expect(toggleFocus(view({ side: null, isPartFloating: true }))).toMatchObject({ isFocused: true, isPartFloating: false });
  });

  it('hides everything and brings the same tools back', () => {
    const before = view({ isTableOpen: true, side: null });
    const focused = toggleFocus(before);
    expect(focused).toMatchObject({ isFocused: true, isTableOpen: false, side: null });
    expect(toggleFocus(focused)).toMatchObject({ isFocused: false, isTableOpen: true, side: null });
  });
});

describe('the settings of a pressed part', () => {
  it('show in the panel when it is open', () => {
    expect(openPart(FIRST_VIEW, 'axes')).toMatchObject({ part: 'axes', isPartFloating: false });
  });

  it('float next to the part when the panel is closed', () => {
    expect(openPart(view({ side: null }), 'axes')).toMatchObject({ part: 'axes', isPartFloating: true });
    expect(openPart(view({ side: 'fixes' }), 'marks')).toMatchObject({ part: 'marks', isPartFloating: true });
  });

  it('stop floating when the panel opens', () => {
    const floating = openPart(view({ side: null }), 'axes');
    expect(toggleTool(floating, 'settings', DESKTOP)).toMatchObject({ part: 'axes', isPartFloating: false });
  });
});

it('a row opens the table when it is closed', () => {
  expect(openRow(FIRST_VIEW, 4, DESKTOP)).toMatchObject({ isTableOpen: true, side: null, row: 4 });
  const withBoth = view({ isTableOpen: true });
  expect(openRow(withBoth, 4, DESKTOP)).toMatchObject({ isTableOpen: true, side: 'settings', row: 4 });
});

describe('the Escape key', () => {
  it('closes one thing at a time, the newest first', () => {
    const start = view({ isTableOpen: true, side: null, row: 3, isPartFloating: true });
    const noPart = goBack(start, DESKTOP);
    expect(noPart).toMatchObject({ isPartFloating: false, row: null, isTableOpen: true });
    const noTable = goBack(noPart, DESKTOP);
    expect(noTable.isTableOpen).toBe(false);
    expect(goBack(noTable, DESKTOP)).toBe(noTable);
  });

  it('leaves the focus', () => {
    expect(goBack(toggleFocus(FIRST_VIEW), DESKTOP)).toMatchObject({ isFocused: false, side: 'settings' });
  });
});
