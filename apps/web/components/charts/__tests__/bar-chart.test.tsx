import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { EditorStyles, FigureAnnotation } from '@/lib/figures/types';
import { BarChart } from '../renderers/BarChart';

afterEach(cleanup);

function draw(data: object[], mappings: Record<string, string>, styles: EditorStyles = {}, annotations?: FigureAnnotation[]) {
  const { container } = render(
    <BarChart data={data} config={{ mappings }} styles={styles} annotations={annotations} width={600} height={400} />
  );
  const numbers = (selector: string, attribute: string) =>
    [...container.querySelectorAll(selector)].map((mark) => Number(mark.getAttribute(attribute)));
  const colors = [...container.querySelectorAll('.bar')].map((bar) => bar.getAttribute('fill'));
  const text = [...container.querySelectorAll('text')].map((node) => node.textContent).join('|');
  return { container, numbers, colors, text };
}

const doses = [
  { dose: 'low', drug: 'A', value: 1 }, { dose: 'low', drug: 'B', value: 2 },
  { dose: 'high', drug: 'A', value: 3 }, { dose: 'high', drug: 'B', value: 4 },
];
const grouped = { x: 'dose', y: 'value', group: 'drug' };

describe('grouped bars', () => {
  it('stand next to each other, with one colour for each group and a legend', () => {
    const { numbers, colors, container } = draw(doses, grouped);
    const [lowA, lowB, highA] = numbers('.bar', 'x');
    const [width] = numbers('.bar', 'width');
    expect(lowB).toBeGreaterThanOrEqual(lowA + width - 0.01);
    expect(highA - lowB).toBeGreaterThan(lowB - lowA);
    expect(colors[0]).toBe(colors[2]);
    expect(colors[0]).not.toBe(colors[1]);
    expect([...container.querySelectorAll('.legend-item')].map((item) => item.textContent)).toEqual(['A', 'B']);
  });

  it('leave a gap for a combination that is not in the data', () => {
    expect(draw(doses.slice(0, 3), grouped).colors).toHaveLength(3);
  });

  it('leave out rows without a group, because the legend cannot name them', () => {
    expect(draw([...doses, { dose: 'low', drug: '', value: 9 }], grouped).colors).toHaveLength(4);
  });

  it('can be connected by a bracket inside one category', () => {
    const bracket: FigureAnnotation = { id: 'b', type: 'bracket', group1: 'low (A)', group2: 'low (B)', yElevation: 30, label: '*' };
    const { container, numbers } = draw(doses, grouped, {}, [bracket]);
    const [start] = container.querySelector('.annotation-bracket path')!.getAttribute('d')!.match(/[\d.]+/)!;
    expect(Number(start)).toBeCloseTo(numbers('.bar', 'x')[0] + numbers('.bar', 'width')[0] / 2);
  });
});

describe('error bars', () => {
  const values = [2, 4, 4, 4, 5, 5, 7, 9].map((value) => ({ g: 'a', value }));
  const mappings = { x: 'g', y: 'value' };

  it('are not drawn until the user picks a kind', () => {
    expect(draw(values, mappings).container.querySelector('.error-bar')).toBeNull();
  });

  it('reach one SD up and down from the mean', () => {
    const { numbers } = draw(values, mappings, { errorBars: 'sd' });
    const pixelsPerUnit = numbers('.bar', 'height')[0] / 5;
    expect(numbers('.error-bar line', 'y2')[0] - numbers('.error-bar line', 'y1')[0]).toBeCloseTo(2 * 2.13809 * pixelsPerUnit, 1);
  });

  it.each([['sd', 'Mean ± SD, n = 8 per bar'], ['sem', 'Mean ± SEM, n = 8 per bar'], ['ci95', 'Mean with 95% CI, n = 8 per bar']] as const)(
    'say in the figure what they show: %s', (errorBars, note) => {
      expect(draw(values, mappings, { errorBars }).text).toContain(note);
    }
  );

  it('write n at every bar when the bars have different numbers of values', () => {
    const { text, container } = draw([...values, { g: 'b', value: 3 }, { g: 'b', value: 5 }, { g: 'b', value: null }], mappings, { errorBars: 'sd' });
    expect(text).toContain('Mean ± SD, n above each bar');
    expect([...container.querySelectorAll('.bar-n')].map((label) => label.textContent)).toEqual(['8', '2']);
  });

  it('are left out for a single value, and the figure says why', () => {
    const { text, container } = draw(doses, grouped, { errorBars: 'sem' });
    expect(container.querySelector('.error-bar')).toBeNull();
    expect(text).toContain('No error bars: every bar has one value');
  });

  it('stay inside the plot, also below zero', () => {
    const { numbers } = draw([{ g: 'a', value: -5 }, { g: 'a', value: 20 }], mappings, { errorBars: 'ci95' });
    expect(Math.min(...numbers('.error-bar line', 'y1'))).toBeGreaterThanOrEqual(0);
    expect(Math.max(...numbers('.error-bar line', 'y2'))).toBeLessThanOrEqual(400 - 45 - 55);
  });
});

describe('errors from a column of the table', () => {
  const means = [{ arm: 'Control', level: 10, sd: 2 }, { arm: 'Drug', level: 20, sd: 4 }];
  const columns = { x: 'arm', y: 'level', yError: 'sd' };
  const drawErrors = (data: object[], styles: EditorStyles = {}, mappings: Record<string, string> = columns) => {
    const { container } = render(<BarChart data={data} config={{ mappings }} styles={styles} width={600} height={400} />);
    const bars = [...container.querySelectorAll('.bar')].map((bar) => Number(bar.getAttribute('height')));
    const lengths = [...container.querySelectorAll('.error-bar')].map((mark) => {
      const line = mark.querySelector('line')!;
      return Math.abs(Number(line.getAttribute('y2')) - Number(line.getAttribute('y1')));
    });
    return { bars, lengths, notes: [...container.querySelectorAll<SVGElement>('.note')].map((note) => note.dataset.text) };
  };

  it('are drawn on both sides of the value, and the figure names the column', () => {
    const { bars, lengths, notes } = drawErrors(means);
    // The bar of 10 has an error of 2 on each side, so the mark is 4 long.
    expect(lengths[0] / bars[0]).toBeCloseTo(4 / 10);
    expect(lengths[1] / bars[1]).toBeCloseTo(8 / 20);
    expect(notes).toEqual(['Value ± "sd"']);
  });

  it.each([['sd', 'Value ± SD, from "sd"'], ['sem', 'Value ± SEM, from "sd"'], ['ci95', 'Value with 95% CI, from "sd"']] as const)(
    'have the meaning that the user gives them: %s', (errorBars, note) => {
      const { lengths, notes } = drawErrors(means, { errorBars });
      expect(lengths).toEqual(drawErrors(means).lengths);
      expect(notes).toEqual([note]);
    }
  );

  it('are missing where the column has no usable number, and the figure says so', () => {
    const { lengths, notes } = drawErrors([...means, { arm: 'A', level: 5, sd: null }, { arm: 'B', level: 5, sd: -1 }]);
    expect(lengths).toHaveLength(2);
    expect(notes).toEqual(['Value ± "sd", 2 bars without an error']);
  });

  it('are not drawn when a bar has several rows, because the error of their mean is not known', () => {
    const { lengths, notes } = drawErrors([...means, { arm: 'Drug', level: 30, sd: 5 }]);
    expect(lengths).toHaveLength(0);
    expect(notes).toEqual(['No error bars: with errors from "sd", each bar needs exactly one row']);
  });
});
