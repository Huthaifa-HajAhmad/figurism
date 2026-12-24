import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Button } from '../Button';
import { ChoiceGroup } from '../ChoiceGroup';
import { ExportMenu } from '../ExportMenu';
import { IconButton } from '../IconButton';
import { ZoomControls } from '../ZoomControls';

afterEach(cleanup);

describe('Button', () => {
  it('does not send a form by accident', () => {
    render(<Button>Save</Button>);
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Save' }).type).toBe('button');
  });
});

describe('IconButton', () => {
  it('has a name for screen readers and a tooltip for the mouse', () => {
    render(<IconButton label="Undo" tooltip="Undo (Ctrl+Z)">icon</IconButton>);
    expect(screen.getByRole('button', { name: 'Undo' }).title).toBe('Undo (Ctrl+Z)');
  });
});

describe('ChoiceGroup', () => {
  it('names the group, marks the chosen value and reports a new one', () => {
    const onChange = vi.fn();
    render(<ChoiceGroup label="Rotation" options={[{ value: 0, label: '0°' }, { value: -45, label: '-45°' }]} value={0} onChange={onChange} />);
    expect(screen.getByRole('group', { name: 'Rotation' })).toBeTruthy();
    expect(screen.getByRole('button', { pressed: true }).textContent).toBe('0°');
    fireEvent.click(screen.getByText('-45°'));
    expect(onChange).toHaveBeenCalledWith(-45);
  });
});

describe('ZoomControls', () => {
  const limits = { min: 50, max: 120, step: 15 };

  it('stays inside its limits', () => {
    const onChange = vi.fn();
    const { rerender } = render(<ZoomControls zoom={115} onChange={onChange} {...limits} />);
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(onChange).toHaveBeenLastCalledWith(120);
    rerender(<ZoomControls zoom={60} onChange={onChange} {...limits} />);
    fireEvent.click(screen.getByRole('button', { name: 'Zoom out' }));
    expect(onChange).toHaveBeenLastCalledWith(50);
    fireEvent.click(screen.getByRole('button', { name: 'Fit the figure to the space' }));
    expect(onChange).toHaveBeenLastCalledWith(null);
  });
});

describe('ExportMenu', () => {
  it('exports with the resolution that the user chose, also the next time', () => {
    const onExport = vi.fn();
    render(<ExportMenu isExporting={false} onExport={onExport} />);
    fireEvent.click(screen.getByRole('button', { name: 'Export' }));
    fireEvent.click(screen.getByRole('button', { name: '600 DPI' }));
    fireEvent.click(screen.getByRole('button', { name: /^TIFF/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Export' }));
    fireEvent.click(screen.getByRole('button', { name: /^PNG/ }));
    expect(onExport.mock.calls).toEqual([['tiff', 600], ['png', 600]]);
  });

  it('offers every file format, and none of them during an export', () => {
    const onExport = vi.fn();
    const { rerender } = render(<ExportMenu isExporting={false} onExport={onExport} />);
    for (const format of ['PDF', 'SVG', 'PPTX', 'TIFF', 'PNG']) {
      fireEvent.click(screen.getByRole('button', { name: 'Export' }));
      fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${format}`) }));
    }
    expect(onExport.mock.calls).toEqual(['pdf', 'svg', 'pptx', 'tiff', 'png'].map((format) => [format, 300]));
    rerender(<ExportMenu isExporting onExport={onExport} />);
    expect(screen.getAllByRole<HTMLButtonElement>('button').every((button) => button.disabled)).toBe(true);
  });
});
