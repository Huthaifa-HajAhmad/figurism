import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { EditorStyles } from '@/lib/figures/types';
import { KaplanMeier } from '../renderers/KaplanMeier';

afterEach(cleanup);

const mappings = { time: 'm', event: 'dead', group: 'arm' };
const study = [
  { m: 2, dead: 1, arm: 'A' }, { m: 6, dead: 0, arm: 'A' }, { m: 10, dead: 1, arm: 'A' },
  { m: 1, dead: 1, arm: 'B' }, { m: 3, dead: 1, arm: 'B' },
];

function draw(data: object[], styles: EditorStyles = {}) {
  const { container } = render(<KaplanMeier data={data} config={{ mappings }} styles={styles} width={600} height={400} />);
  const texts = (selector: string) => [...container.querySelectorAll(selector)].map((node) => node.textContent);
  return { container, texts, text: texts('text').join('|') };
}

describe('numbers at risk', () => {
  it('stand below the axis, for each group and at each tick', () => {
    const { container, texts } = draw(study);
    const ticks = texts('.x-axis .tick text').map(Number);
    expect(texts('.risk-table text')[0]).toBe('Number at risk');
    const rows = [...container.querySelectorAll('.risk-row')].map((row) => [...row.querySelectorAll('text')].map((t) => t.textContent));
    const atRisk = (times: number[]) => ticks.map((tick) => String(times.filter((time) => time >= tick).length));
    expect(rows).toEqual([['A', ...atRisk([2, 6, 10])], ['B', ...atRisk([1, 3])]]);
  });

  it('fit into the figure', () => {
    const { container } = draw(study);
    const margin = Number(/translate\([\d.]+,\s*([\d.]+)\)/.exec(container.querySelector('svg > g')!.getAttribute('transform')!)![1]);
    const lowest = Math.max(...[...container.querySelectorAll('.risk-table text')].map((node) => Number(node.getAttribute('y'))));
    expect(margin + lowest).toBeLessThan(400);
  });

  it('can be switched off', () => {
    expect(draw(study, { showRiskTable: false }).container.querySelector('.risk-table')).toBeNull();
  });
});

describe('the log-rank test', () => {
  it('is shown only when the user asks for it', () => {
    expect(draw(study).text).not.toMatch(/log-rank/i);
    expect(draw(study, { showLogRank: true }).text).toMatch(/Log-rank test: χ² = [\d.]+, df = 1, p = 0\.\d+/);
  });

  it('writes very small p-values as a limit', () => {
    const rows = [...Array(20)].flatMap((_, i) => [{ m: i + 1, dead: 1, arm: 'A' }, { m: i + 101, dead: 1, arm: 'B' }]);
    expect(draw(rows, { showLogRank: true }).text).toContain('p < 0.001');
  });

  it('explains why there is no result', () => {
    expect(draw(study.slice(0, 3), { showLogRank: true }).text).toContain('Log-rank test: needs two groups and an event');
  });
});

it('leaves out patients without a group instead of inventing a name for them', () => {
  const { text, container } = draw([...study, { m: 4, dead: 1, arm: '' }]);
  expect(container.querySelectorAll('.survival-curve')).toHaveLength(2);
  expect(text).not.toContain('All patients');
});
