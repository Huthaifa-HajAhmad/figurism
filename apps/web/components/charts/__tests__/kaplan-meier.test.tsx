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

describe('the certainty of the curves', () => {
  it('is shown only when the user asks for it', () => {
    const { container, text } = draw(study);
    expect(container.querySelector('.confidence-band, .median-line')).toBeNull();
    expect(text).not.toMatch(/confidence|Median/);
  });

  it('shows one band for each group and says what it is', () => {
    const { container, texts } = draw(study, { showConfidenceBand: true });
    expect(container.querySelectorAll('.confidence-band')).toHaveLength(2);
    expect(texts('.note').join(' ')).toContain('Areas show the 95% confidence interval');
    for (const band of container.querySelectorAll('.confidence-band')) expect(band.getAttribute('d')).not.toContain('NaN');
  });

  it('writes the median with its interval, and "not reached" when most patients had no event', () => {
    const rows = [...study, ...[4, 5, 6, 7].map((m) => ({ m, dead: m === 4 ? 1 : 0, arm: 'C' }))];
    const { container } = draw(rows, { showMedianSurvival: true });
    const note = container.querySelector<SVGElement>('.note')!.dataset.text!;
    expect(note).toBe('Median survival: A 10 (95% CI 2 to not reached); B 2 (95% CI 1 to not reached); C not reached (95% CI 4 to not reached)');
    // One line at 50% and one line down for each of the two groups that reached it.
    expect(container.querySelectorAll('.median-line')).toHaveLength(3);
  });

  it('has nothing to show without an event', () => {
    const { container, texts } = draw([{ m: 3, dead: 0, arm: 'A' }, { m: 5, dead: 0, arm: 'A' }, { m: 5, dead: 'alive', arm: 'A' }], { showConfidenceBand: true, showMedianSurvival: true });
    expect(texts('.note').join(' ')).toContain('Median survival: not reached');
    expect(container.querySelector('.median-line')).toBeNull();
  });
});
