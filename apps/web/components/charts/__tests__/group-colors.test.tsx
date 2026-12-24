import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { groupColor } from '../chart-frame';
import { BarChart } from '../renderers/BarChart';

afterEach(cleanup);
const names = (count: number) => Array.from({ length: count }, (_, i) => `Group ${i + 1}`);

it.each([undefined, { colors: ['#111111', '#EE0000'] }])('gives each of nine groups its own colour (%o)', (styles) => {
  const data = names(9).map((group, i) => ({ arm: 'A', group, level: i + 1 }));
  const config = { mappings: { x: 'arm', y: 'level', group: 'group' } };
  const { container } = render(<BarChart data={data} config={config} styles={styles} width={600} height={400} />);
  const fills = [...container.querySelectorAll('.bar')].map((bar) => bar.getAttribute('fill'));
  expect(new Set(fills).size).toBe(9);
});

it('always has a colour, also for more groups than there are different colours', () => {
  const colorOf = groupColor();
  for (const [i, name] of names(500).entries()) expect(colorOf(name, i)).toMatch(/^#/);
});
