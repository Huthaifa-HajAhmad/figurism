import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { Stage } from '../Stage';

it('changes only what the screen shows, says so, and can be switched off', () => {
  const { container } = render(<Stage figure={{ width: 100, height: 100 }} zoom={100} onZoomChange={vi.fn()}><svg data-figure="" /></Stage>);
  const sheet = container.querySelector<HTMLElement>('[data-sheet]')!;
  const figure = container.querySelector('svg[data-figure]')!.outerHTML;
  fireEvent.change(screen.getByLabelText('Color vision preview'), { target: { value: 'deuteranopia' } });
  expect(sheet.style.filter).toContain(container.querySelector('filter')!.id);
  expect(screen.getByRole('status').textContent).toContain('The export keeps all colors');
  expect(container.querySelector('svg[data-figure]')!.outerHTML).toBe(figure);
  fireEvent.change(screen.getByLabelText('Color vision preview'), { target: { value: '' } });
  expect(sheet.style.filter).toBe('');
  expect(screen.queryByRole('status')).toBeNull();
});
