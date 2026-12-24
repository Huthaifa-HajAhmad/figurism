import React from 'react';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ChartProps } from '../renderers/BarChart';
import { KaplanMeier } from '../renderers/KaplanMeier';
import { LineChart } from '../renderers/LineChart';
import { ManhattanPlot } from '../renderers/ManhattanPlot';
import { RocCurve } from '../renderers/RocCurve';

function draw(Chart: React.ComponentType<ChartProps>, data: object[], mappings: Record<string, string>) {
  const { container } = render(<Chart data={data} config={{ mappings }} width={600} height={400} />);
  const texts = [...container.querySelectorAll('text')].map((node) => node.textContent);
  return { container, texts, text: texts.join(' ') };
}

// Leaving out the rows that do not fit would draw a convincing figure with a wrong result.
describe('ManhattanPlot', () => {
  const mappings = (pvalue: string) => ({ chromosome: 'chr', position: 'pos', pvalue });
  const variants = (column: string, values: number[]) => values.map((value, i) => ({ chr: '1', pos: i + 1, [column]: value }));

  it('draws values that already are -log10(p) as they are', () => {
    const { container, texts } = draw(ManhattanPlot, variants('neg_log10_p', [0.5, 0.9, 7.5, 12, 30]), mappings('neg_log10_p'));
    const heights = [...container.querySelectorAll('circle')].map((point) => Number(point.getAttribute('cy')));
    expect(heights).toHaveLength(5);
    expect(heights).toEqual([...heights].sort((a, b) => b - a));
    expect(texts).toContain('neg_log10_p');
  });

  it('refuses a p-value column with values above 1', () => {
    const { container, text } = draw(ManhattanPlot, variants('p', [0.5, 7.5]), mappings('p'));
    expect(container.querySelectorAll('circle')).toHaveLength(0);
    expect(text).toMatch(/"p" .*not p-values/);
  });
});

describe('RocCurve', () => {
  it('refuses percentages instead of giving a wrong area', () => {
    const data = [{ f: 0, t: 0 }, { f: 10, t: 80 }, { f: 100, t: 100 }];
    const { text } = draw(RocCurve, data, { fpr: 'f', tpr: 't' });
    expect(text).not.toMatch(/AUC/);
    expect(text).toMatch(/between 0 and 1/);
  });
});

describe('KaplanMeier', () => {
  it('refuses three event codes, because the third can be a competing event', () => {
    const data = [0, 1, 2, 0, 1].map((event, i) => ({ time: i + 1, event }));
    const { container, text } = draw(KaplanMeier, data, { time: 'time', event: 'event' });
    expect(container.querySelectorAll('.survival-curve')).toHaveLength(0);
    expect(text).toMatch(/"event"/);
  });
});

describe('LineChart', () => {
  const line = (dates: string[]) => draw(LineChart, dates.map((day, i) => ({ day, value: i + 1 })), { x: 'day', y: 'value' });
  const positions = (container: HTMLElement) =>
    [...container.querySelectorAll('circle')].map((point) => Number(point.getAttribute('cx')));

  it('reads day/month/year when one of the dates shows that order', () => {
    const { container } = line(['05/01/2024', '20/01/2024', '05/02/2024']);
    const [first, second, third] = positions(container);
    // 15 of the 31 days lie between the first and the second date.
    expect((second - first) / (third - first)).toBeCloseTo(15 / 31, 2);
  });

  it('reads month/day/year when one of the dates shows that order', () => {
    const { container } = line(['01/05/2024', '01/20/2024', '02/05/2024']);
    const [first, second, third] = positions(container);
    expect((second - first) / (third - first)).toBeCloseTo(15 / 31, 2);
  });

  it('refuses dates that can be read in two ways', () => {
    const { container, text } = line(['05/01/2024', '06/02/2024']);
    expect(positions(container)).toEqual([]);
    expect(text).toMatch(/05\/01\/2024/);
  });
});
