import React, { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import type { EditorStyles } from '@/lib/figures/types';
import { AxisRange } from '../AxisRange';

let styles: EditorStyles;
let setStyles: (styles: EditorStyles) => void;
function Range({ chartType }: { chartType: string }) {
  const [current, setCurrent] = useState<EditorStyles>({});
  [styles, setStyles] = [current, setCurrent];
  return <AxisRange axis="y" chartType={chartType} styles={current} updateStyles={(changes) => setCurrent({ ...current, ...changes })} />;
}

it('sets a limit while the user types, and an empty field is automatic again', () => {
  render(<Range chartType="scatter-plot" />);
  const field = screen.getByLabelText('Lowest Y Value') as HTMLInputElement;
  const type = (value: string) => fireEvent.change(field, { target: { value } });
  type('-');
  expect([field.value, styles.yMin]).toEqual(['-', undefined]);
  type('-2.5');
  expect(styles.yMin).toBe(-2.5);
  type('');
  expect([field.value, styles.yMin]).toEqual(['', undefined]);
});

it('follows an undo', () => {
  const { rerender } = render(<Range chartType="scatter-plot" />);
  const field = screen.getByLabelText('Highest Y Value') as HTMLInputElement;
  fireEvent.change(field, { target: { value: '7' } });
  React.act(() => setStyles({ yMax: 3 }));
  rerender(<Range chartType="scatter-plot" />);
  expect(field.value).toBe('3');
  // Also when the text is not a number at that moment.
  fireEvent.change(field, { target: { value: '-' } });
  React.act(() => setStyles({ yMax: 5 }));
  expect(field.value).toBe('5');
});

it('offers a log scale only where it keeps the meaning of the marks', () => {
  const { unmount } = render(<Range chartType="scatter-plot" />);
  fireEvent.click(screen.getByLabelText('Log Scale (Y)'));
  expect(styles.yScale).toBe('log');
  // The choice is kept, so the app does not suggest a log scale again.
  fireEvent.click(screen.getByLabelText('Log Scale (Y)'));
  expect(styles.yScale).toBe('linear');
  unmount();
  const bars = render(<Range chartType="bar-chart" />);
  expect(screen.queryByLabelText('Log Scale (Y)')).toBeNull();
  expect(screen.getByLabelText('Highest Y Value')).toBeTruthy();
  bars.unmount();
  expect(render(<Range chartType="roc-curve" />).container.textContent).toBe('');
});
