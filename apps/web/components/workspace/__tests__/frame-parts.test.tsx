import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Divider } from '../Divider';
import { GoTo } from '../GoTo';
import { findDestinations } from '../goto-search';
import { placeBeside, Popover } from '../Popover';
import { fitScale } from '../useStageFit';

afterEach(cleanup);

describe('the size of the figure', () => {
  const figure = { width: 300, height: 300 };

  it('fills the space and keeps room for the dock', () => {
    expect(fitScale({ width: 1000, height: 778 }, figure)).toBeCloseTo(2);
    expect(fitScale({ width: 356, height: 2000 }, figure)).toBeCloseTo(1);
  });

  it('is the printed size as long as the page has no layout', () => {
    expect(fitScale({ width: 0, height: 0 }, figure)).toBe(1);
  });
});

describe('the settings beside a part', () => {
  const stage = new DOMRect(200, 50, 800, 700);
  const box = { width: 300, height: 200 };

  const wideSheet = { left: 220, right: 980 };

  it('stand beside the sheet, near the part, when there is space', () => {
    const sheet = { left: 520, right: 680 };
    expect(placeBeside({ left: 530, right: 560, top: 200 }, { stage, sheet, box })).toEqual({ left: 8, top: 130 });
    expect(placeBeside({ left: 640, right: 660, top: 200 }, { stage, sheet: { left: 400, right: 670 }, box })).toEqual({ left: 482, top: 130 });
  });

  it('stand beside the part when the sheet fills the space', () => {
    expect(placeBeside({ left: 300, right: 340, top: 200 }, { stage, sheet: wideSheet, box })).toEqual({ left: 152, top: 130 });
    expect(placeBeside({ left: 800, right: 900, top: 200 }, { stage, sheet: wideSheet, box })).toEqual({ left: 288, top: 130 });
  });

  it('never leave the stage', () => {
    expect(placeBeside({ left: 220, right: 980, top: 740 }, { stage, sheet: wideSheet, box })).toEqual({ left: 492, top: 370 });
  });
});

describe('Go to', () => {
  const go = vi.fn();
  const destinations = [
    { name: 'My TP53 plot', detail: 'Figure', go: vi.fn() },
    { name: 'TP53', detail: 'Row 4', go },
    { name: 'Table', detail: 'Tool', go: vi.fn() },
  ];

  it('shows names that start with the text first', () => {
    expect(findDestinations(destinations, 'tp53').map(({ name }) => name)).toEqual(['TP53', 'My TP53 plot']);
    expect(findDestinations(destinations, ' tool ').map(({ name }) => name)).toEqual(['Table']);
  });

  it('works with the keyboard alone', () => {
    const onClose = vi.fn();
    render(<GoTo destinations={destinations} onClose={onClose} areKeysOn onKeysChange={vi.fn()} />);
    const field = screen.getByRole('combobox');
    fireEvent.keyDown(field, { key: 'ArrowDown' });
    expect(screen.getByRole('option', { selected: true }).textContent).toContain('TP53');
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(go).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('says when nothing fits, and lets the user switch the single keys off', () => {
    const onKeysChange = vi.fn();
    render(<GoTo destinations={destinations} onClose={vi.fn()} areKeysOn onKeysChange={onKeysChange} />);
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'xyz' } });
    expect(screen.getByRole('status').textContent).toBe('Nothing has this name.');
    fireEvent.click(screen.getByRole('checkbox'));
    expect(onKeysChange).toHaveBeenCalledWith(false);
  });
});

it('the line beside the table moves with the arrow keys and stops at its limits', () => {
  const onChange = vi.fn();
  render(<Divider share={63} onChange={onChange} />);
  fireEvent.keyDown(screen.getByRole('separator'), { key: 'ArrowRight' });
  expect(onChange).toHaveBeenLastCalledWith(64);
  fireEvent.keyDown(screen.getByRole('separator'), { key: 'ArrowLeft' });
  expect(onChange).toHaveBeenLastCalledWith(60);
});

it('a window that opens from a tab gives the keyboard back to this tab', () => {
  const parts = (isOpen: boolean) => (
    <div>
      <button role="tab">Marks</button>
      {isOpen && <Popover label="Settings" place={null} sheetRef={{ current: null }} onClose={() => {}}><input aria-label="Size" /></Popover>}
    </div>
  );
  const { rerender } = render(parts(false));
  const tab = screen.getByRole('tab');
  tab.focus();
  rerender(parts(true));
  expect(document.activeElement).toBe(tab);
  screen.getByLabelText('Size').focus();
  rerender(parts(false));
  expect(document.activeElement).toBe(tab);
});
