import React from 'react';
import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import type { EditorStyles } from '@/lib/figures/types';
import { ChartRenderer } from '../ChartRenderer';
import { findNames } from '../movable-parts';

afterEach(cleanup);

const CHARTS = {
  'volcano-plot': { data: [{ x: 2, padj: 0.001, label: 'IL6' }, { x: -3, padj: 0.01, label: 'LOX' }], mappings: { x: 'x', y: 'padj', label: 'label' } },
  'mutation-lollipop': { data: [{ x: 100, y: 9, label: 'IL6' }, { x: 300, y: 8, label: 'LOX' }], mappings: { pos: 'x', count: 'y', hgvsp: 'label' } },
};

it.each(Object.keys(CHARTS) as (keyof typeof CHARTS)[])('%s writes a name where the user moved it, and leaves the other names', async (id) => {
  const placesOf = async (styles: EditorStyles) => {
    const { container } = render(<ChartRenderer templateId={id} data={CHARTS[id].data} config={{ mappings: CHARTS[id].mappings }} styles={styles} />);
    await waitFor(() => expect(findNames(container)).toHaveLength(2));
    return Object.fromEntries(findNames(container).map(({ element, name: { point } }) =>
      [element.textContent, [Number(element.getAttribute('x')) - point[0], Number(element.getAttribute('y')) - point[1]]]));
  };
  const before = await placesOf({});
  const after = await placesOf({ nameOffsets: { IL6: [5, 40] } });
  expect(after.IL6[0]).toBeCloseTo(5);
  expect(after.IL6[1]).toBeCloseTo(40);
  expect(after.LOX).toEqual(before.LOX);
});
