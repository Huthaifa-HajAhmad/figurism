import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { EditorStyles } from '@/lib/figures/types';
import { breakIntoLines, textWidth } from '../chart-notes';
import type { ChartProps } from '../renderers/BarChart';
import { BarChart } from '../renderers/BarChart';
import { CompositionBreakdown } from '../renderers/CompositionBreakdown';
import { KaplanMeier } from '../renderers/KaplanMeier';
import { LineChart } from '../renderers/LineChart';
import { MutationLollipop } from '../renderers/MutationLollipop';
import { RocCurve } from '../renderers/RocCurve';
import { RadarChart } from '../renderers/RadarChart';
import { ScatterPlot } from '../renderers/ScatterPlot';

afterEach(cleanup);

const CHARTS: [string, React.ComponentType<ChartProps>, Record<string, string>][] = [
  ['survival', KaplanMeier, { time: 'x', event: 'e', group: 'g' }],
  ['scatter', ScatterPlot, { x: 'x', y: 'y', color: 'g' }],
  ['line', LineChart, { x: 'x', y: 'y', color: 'g' }],
  ['bar', BarChart, { x: 'c', y: 'y', group: 'g' }],
  ['composition', CompositionBreakdown, { category: 'c', segment: 'g', value: 'y' }],
  ['lollipop', MutationLollipop, { pos: 'x', count: 'y', mutation_type: 'g' }],
  ['radar', RadarChart, { axis: 'c', series: 'g', value: 'y' }],
];
const NAMES = {
  short: ['Drug', 'Placebo'],
  usual: ['Variant carrier', 'Non-carrier'],
  long: ['Pathogenic variant carrier (BRCA1)', 'Family member without the variant', 'Not tested'],
  unbroken: ['BRCA1_pathogenic_variant_carrier_with_high_risk_in_family', 'Control'],
  wide: ['Carrier of a pathogenic variant in BRCA1 or BRCA2 with a positive family history', 'Control'],
};
const rowsFor = (names: string[]) => names.flatMap((g, i) => [1, 2, 3].map((k) => ({ g, x: k, y: k + i, c: `c${k}`, e: k % 2 })));

/** The place of an element inside the figure, from the translate() of all groups around it. */
function placeOf(node: Element) {
  let [left, top] = [Number(node.getAttribute('x') ?? 0), Number(node.getAttribute('y') ?? 0)];
  for (let parent = node.closest('g'); parent; parent = parent.parentElement!.closest('g')) {
    const [, x, y] = /translate\(([-\d.]+),\s*([-\d.]+)\)/.exec(parent.getAttribute('transform') ?? '') ?? [0, 0, 0];
    [left, top] = [left + Number(x), top + Number(y)];
  }
  return { left, top };
}

function draw(Chart: React.ComponentType<ChartProps>, mappings: Record<string, string>, names: string[], width = 321, styles: EditorStyles = {}) {
  return render(<Chart data={rowsFor(names)} config={{ title: 'Title', mappings }} styles={styles} width={width} height={width} />).container;
}

/** The lines of a text. A text without line breaks has one. */
const linesOf = (text: Element): Element[] => (text.querySelector('tspan') ? [...text.querySelectorAll('tspan')] : [text]);
const legendOf = (container: Element) => [...container.querySelectorAll('.legend-item text')];

describe.each(CHARTS)('the legend of a one-column figure: %s', (_name, Chart, mappings) => {
  it.each(Object.entries(NAMES).flatMap(([kind, names]) => [314, 321, 336].map((width) => [kind, width, names] as const)))(
    'shows %s names completely at %i pixels', (_kind, width, names) => {
      const container = draw(Chart, mappings, [...names], width);
      const texts = legendOf(container);
      expect(texts).toHaveLength(names.length);
      texts.forEach((text, i) => {
        const written = linesOf(text).map((line) => line.textContent).join('');
        expect(written.replace(/ /g, '')).toContain(names[i].replace(/ /g, ''));
        for (const line of linesOf(text)) {
          const { left } = placeOf(line);
          expect(left).toBeGreaterThanOrEqual(0);
          expect(left + textWidth([line.textContent!])).toBeLessThanOrEqual(width);
        }
      });
    }
  );
});

describe('a legend without room on the right side', () => {
  const [, Scatter, mappings] = CHARTS[1];
  const topOfPlot = (container: Element) => placeOf(container.querySelector('.grid')!).top;

  it('stands between the title and the plot', () => {
    const container = draw(Scatter, mappings, NAMES.long);
    const title = [...container.querySelectorAll('text')].find((node) => node.textContent === 'Title')!;
    for (const line of legendOf(container).flatMap(linesOf)) {
      expect(placeOf(line).top - 9).toBeGreaterThan(Number(title.getAttribute('y')));
      expect(placeOf(line).top).toBeLessThan(topOfPlot(container));
    }
  });

  it('does not cover the notes', () => {
    const data = [...rowsFor(NAMES.long), { g: 'Not tested', x: null, y: 1 }];
    const { container } = render(<Scatter data={data} config={{ mappings }} width={321} height={321} />);
    const notes = [...container.querySelectorAll('.note tspan')].map((line) => placeOf(line).top);
    expect(notes.length).toBeGreaterThan(0);
    expect(Math.min(...legendOf(container).flatMap(linesOf).map((line) => placeOf(line).top)) - 9).toBeGreaterThanOrEqual(Math.max(...notes));
  });

  it('stays on the right side when there is room', () => {
    const container = draw(Scatter, mappings, NAMES.long, 700);
    for (const text of legendOf(container)) expect(placeOf(text).top).toBeGreaterThan(topOfPlot(container));
  });
});

it('keeps the legend of many groups inside the height of the figure', () => {
  const [, Scatter, mappings] = CHARTS[1];
  const container = draw(Scatter, mappings, Array.from({ length: 20 }, (_, i) => `G${i}`));
  expect(Math.max(...legendOf(container).map((text) => placeOf(text).top))).toBeLessThan(321);
});

describe('the texts of a survival curve in one column', () => {
  const [, , mappings] = CHARTS[0];

  it.each(['usual', 'long', 'unbroken', 'wide'] as const)('show %s names completely in the table, and do not cover its numbers', (kind) => {
    const container = draw(KaplanMeier, mappings, NAMES[kind]);
    [...container.querySelectorAll('.risk-row')].forEach((row, i) => {
      const texts = [...row.querySelectorAll('text')];
      const names = texts.filter((text) => text.getAttribute('text-anchor') !== 'middle');
      expect(names.map((name) => name.textContent).join('').replace(/ /g, '')).toBe(NAMES[kind][i].replace(/ /g, ''));
      for (const name of names) {
        const width = textWidth([name.textContent!], 10);
        const start = placeOf(name).left - (name.getAttribute('text-anchor') === 'end' ? width : 0);
        expect(start).toBeGreaterThanOrEqual(0);
        expect(start + width).toBeLessThanOrEqual(321);
        const sameLine = texts.filter((text) => !names.includes(text) && placeOf(text).top === placeOf(name).top);
        for (const count of sameLine) expect(placeOf(count).left).toBeGreaterThan(start + width);
      }
    });
    const plot = Number(/H([\d.]+)/.exec(container.querySelector('.x-axis .domain')!.getAttribute('d')!)?.[1] ?? 0);
    expect(plot).toBeGreaterThan(321 * 0.45);
    const lowest = Math.max(...[...container.querySelectorAll('.risk-table text')].map((text) => placeOf(text).top));
    expect(lowest).toBeLessThan(321);
  });

  it('leave room for the title of the y axis between the legend and the table', () => {
    const container = draw(KaplanMeier, mappings, NAMES.long);
    const title = [...container.querySelectorAll('text')].find((text) => text.textContent === 'Survival probability')!;
    // The text is turned by 90 degrees, so its x is the distance from the top of the plot, with a minus sign.
    const middle = -Number(title.getAttribute('x'));
    const half = textWidth(['Survival probability'], Number(title.getAttribute('font-size'))) / 2;
    expect(middle - half).toBeGreaterThanOrEqual(-0.01);
    const plotTop = placeOf(container.querySelector('.grid')!).top;
    expect(plotTop + middle + half).toBeLessThan(placeOf(container.querySelector('.risk-row text')!).top - 9);
  });

  it('break the result of the log-rank test into lines', () => {
    const container = draw(KaplanMeier, mappings, NAMES.usual, 321, { showLogRank: true });
    const text = container.querySelector<SVGElement>('.note[data-text^="Log-rank"]')!;
    expect(text.dataset.text).toMatch(/^Log-rank test: χ² = .*, df = 1, p = /);
    for (const line of linesOf(text)) expect(placeOf(line).left - textWidth([line.textContent!], 10)).toBeGreaterThanOrEqual(0);
  });
});

it('keeps a value on the same line as its name', () => {
  expect(breakIntoLines('Carrier (AUC = 0.79)', 80)).toEqual(['Carrier', '(AUC = 0.79)']);
});

it('makes a large title of the y axis smaller when it is longer than the figure is high', () => {
  const [, Scatter, mappings] = CHARTS[1];
  const container = draw(Scatter, mappings, NAMES.long, 321, { yAxisTitle: 'Normalized expression', yAxisFontSize: 20 });
  const title = [...container.querySelectorAll('text')].find((text) => text.textContent === 'Normalized expression')!;
  const half = textWidth(['Normalized expression'], Number(title.getAttribute('font-size'))) / 2;
  expect(-Number(title.getAttribute('x')) - half).toBeGreaterThanOrEqual(-0.01);
});

describe('the names of the curves in a ROC figure', () => {
  const rows = (names: readonly string[]) => names.flatMap((g) => [[0, 0], [0.2, 0.7], [1, 1]].map(([x, y]) => ({ g, x, y })));
  const drawRoc = (names: readonly string[]) =>
    render(<RocCurve data={rows(names)} config={{ mappings: { fpr: 'x', tpr: 'y', group: 'g' } }} width={321} height={321} />).container;

  it('stand in the plot when they fit, and in the legend when they are too long', () => {
    expect(legendOf(drawRoc(['CADD', 'REVEL']))).toHaveLength(0);
    cleanup();
    const container = drawRoc(NAMES.long);
    expect(legendOf(container).map((text) => text.textContent)[2]).toBe('Not tested (AUC = 0.75)');
    expect(container.textContent!.match(/AUC/g)).toHaveLength(3);
  });
});
