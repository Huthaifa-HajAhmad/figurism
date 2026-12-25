import React from 'react';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ChartProps } from '../renderers/BarChart';
import { BarChart } from '../renderers/BarChart';
import { BoxPlot } from '../renderers/BoxPlot';
import { ForestPlot } from '../renderers/ForestPlot';
import { Heatmap } from '../renderers/Heatmap';
import { KaplanMeier } from '../renderers/KaplanMeier';
import { LineChart } from '../renderers/LineChart';
import { ManhattanPlot } from '../renderers/ManhattanPlot';
import { MutationLollipop } from '../renderers/MutationLollipop';
import { RocCurve } from '../renderers/RocCurve';
import { ScatterPlot } from '../renderers/ScatterPlot';
import { ViolinPlot } from '../renderers/ViolinPlot';
import { VolcanoPlot } from '../renderers/VolcanoPlot';

type Mappings = Record<string, string>;

function draw(Chart: React.ComponentType<ChartProps>, data: object[], mappings: Mappings = {}, extra: Partial<ChartProps> = {}) {
  const { container } = render(<Chart data={data} config={{ mappings }} width={600} height={400} {...extra} />);
  const numbers = (selector: string, attribute: string) =>
    [...container.querySelectorAll(selector)].map((mark) => Number(mark.getAttribute(attribute)));
  const texts = [...container.querySelectorAll('text')].map((node) => node.textContent);
  return { container, numbers, texts, html: container.innerHTML };
}

const empty = null;

describe('every chart', () => {
  it.each([
    ['bar', BarChart, [{ x: 'a', y: 1 }, { x: 'b', y: empty }, { x: 'c', y: 'NA' }], { x: 'x', y: 'y' }, '.bar', 1],
    ['scatter', ScatterPlot, [{ x: 1, y: 1 }, { x: 2, y: empty }, { x: '', y: 3 }], { x: 'x', y: 'y' }, 'circle', 1],
    ['volcano', VolcanoPlot, [{ x: 1, p: 0.1 }, { x: 2, p: 'NA' }], { x: 'x', y: 'p' }, 'circle', 1],
    ['Manhattan', ManhattanPlot, [{ c: 1, b: 5, p: 0.1 }, { c: 1, b: 9, p: empty }], { chromosome: 'c', position: 'b', pvalue: 'p' }, 'circle', 1],
    ['lollipop', MutationLollipop, [{ pos: 5, count: 2 }, { pos: empty, count: 2 }, { pos: 9, count: '' }], { pos: 'pos', count: 'count' }, '.lollipop-head', 1],
    ['forest', ForestPlot, [{ study: 'a', e: 2, l: 1, u: 3 }, { study: 'b', e: empty, l: 1, u: 2 }], { study: 'study', effect: 'e', ci_lower: 'l', ci_upper: 'u' }, '.effect', 1],
    ['heatmap', Heatmap, [{ r: 'a', c: 'x', v: 1 }, { r: 'b', c: 'y', v: empty }], { row: 'r', col: 'c', value: 'v' }, '.cell', 1],
  ] as [string, React.ComponentType<ChartProps>, object[], Mappings, string, number][])(
    'leaves out rows without a value instead of drawing them as zero: %s',
    (_name, Chart, data, mappings, mark, count) => {
      const { container, html } = draw(Chart, data, mappings);
      expect(container.querySelectorAll(mark)).toHaveLength(count);
      expect(html).not.toMatch(/NaN|Infinity/);
    }
  );

  it.each([
    ['volcano', VolcanoPlot], ['Manhattan', ManhattanPlot], ['survival', KaplanMeier], ['ROC', RocCurve],
    ['forest', ForestPlot], ['lollipop', MutationLollipop], ['heatmap', Heatmap], ['violin', ViolinPlot],
  ] as [string, React.ComponentType<ChartProps>][])(
    'explains what is missing when the needed columns are not chosen: %s',
    (_name, Chart) => {
      expect(draw(Chart, [{ foo: 1 }]).texts.join(' ')).toMatch(/choose/i);
    }
  );
});

describe('BarChart', () => {
  it('draws negative values below the zero line', () => {
    const { numbers } = draw(BarChart, [{ x: 'up', y: 10 }, { x: 'down', y: -10 }], { x: 'x', y: 'y' });
    const [up, down] = numbers('.bar', 'height');
    expect(down).toBeCloseTo(up);
    const [topOfUp, topOfDown] = numbers('.bar', 'y');
    expect(topOfDown).toBeCloseTo(topOfUp + up);
  });

  it('draws the mean of repeated categories and says so', () => {
    const { numbers, texts } = draw(
      BarChart, [{ x: 'a', y: 2 }, { x: 'a', y: 4 }, { x: 'b', y: 3 }], { x: 'x', y: 'y' }
    );
    const [a, b] = numbers('.bar', 'height');
    expect(a).toBeCloseTo(b);
    expect(texts).toContain('Mean y');
  });

  it('does not make room for a threshold that is switched off', () => {
    const data = [{ x: 'a', y: 0.5 }];
    const [without] = draw(BarChart, data, { x: 'x', y: 'y' }).numbers('.bar', 'height');
    const [hidden] = draw(BarChart, data, { x: 'x', y: 'y' }, { styles: { thresholdY: 1.3, showThresholds: false } }).numbers('.bar', 'height');
    expect(hidden).toBeCloseTo(without);
  });
});

describe('BoxPlot', () => {
  it('keeps outliers inside the plot', () => {
    const data = [1, 2, 3, 4, 5, 6, 7, 8, 9, 100].map((y) => ({ x: 'a', y }));
    const { numbers } = draw(BoxPlot, data, { x: 'x', y: 'y' });
    const [outlier] = numbers('.outlier', 'cy');
    expect(outlier).toBeGreaterThanOrEqual(0);
  });
});

describe('LineChart', () => {
  const data = [
    { t: 2, y: 4, g: 'A' }, { t: 1, y: 2, g: 'A' }, { t: 1, y: -5, g: 'B' }, { t: 2, y: -6, g: 'B' },
  ];

  it('draws one line per group, ordered by x, and names the groups', () => {
    const { container, texts } = draw(LineChart, data, { x: 't', y: 'y', color: 'g' });
    const lines = [...container.querySelectorAll('.line')];
    expect(lines).toHaveLength(2);
    for (const line of lines) {
      const xs = [...line.getAttribute('d')!.matchAll(/[ML]([\d.]+)/g)].map((match) => Number(match[1]));
      expect(xs).toEqual([...xs].sort((a, b) => a - b));
    }
    expect(texts).toEqual(expect.arrayContaining(['A', 'B', 't', 'y']));
  });

  it.each([
    ['names with an order', ['Week 8', 'Baseline', 'Week 4'], ['Baseline', 'Week 4', 'Week 8']],
    ['other names, which stay as in the table', ['South', 'North', 'East'], ['South', 'North', 'East']],
  ])('goes from left to right when a line lacks a point: %s', (_, names, expected) => {
    const [first, second, third] = names;
    const rows = [{ t: first, y: 1, g: 'A' }, { t: second, y: 2, g: 'A' }, { t: third, y: 3, g: 'B' }, { t: first, y: 4, g: 'B' }, { t: second, y: 5, g: 'B' }];
    const { container, texts } = draw(LineChart, rows, { x: 't', y: 'y', color: 'g' });
    expect(texts.filter((text) => names.includes(text!))).toEqual(expected);
    for (const line of container.querySelectorAll('.line')) {
      const xs = [...line.getAttribute('d')!.matchAll(/[ML]([\d.]+)/g)].map((match) => Number(match[1]));
      expect(xs).toEqual([...xs].sort((a, b) => a - b));
    }
  });

  it('keeps negative values inside the plot', () => {
    const { container } = draw(LineChart, data, { x: 't', y: 'y', color: 'g' });
    const ys = [...container.querySelectorAll('.line')].flatMap((line) =>
      [...line.getAttribute('d')!.matchAll(/,([\d.]+)/g)].map((match) => Number(match[1]))
    );
    expect(Math.max(...ys)).toBeLessThanOrEqual(400);
  });

  it('uses the colours that the user picked', () => {
    const { container } = draw(LineChart, data, { x: 't', y: 'y' }, { styles: { colors: ['#123456'] } });
    expect(container.querySelector('.line')!.getAttribute('stroke')).toBe('#123456');
  });
});

describe('VolcanoPlot', () => {
  const genes = [
    { name: 'UP', fc: 3, q: 1e-10 }, { name: 'SAME', fc: 0.1, q: 1 }, { name: 'ZERO', fc: -3, q: 0 },
  ];
  const mappings = { x: 'fc', y: 'q', label: 'name' };

  it('reads the chosen columns and puts smaller p-values higher, also a p-value of 0', () => {
    const [up, same, zero] = draw(VolcanoPlot, genes, mappings).numbers('circle', 'cy');
    expect(zero).toBeLessThan(up);
    expect(up).toBeLessThan(same);
  });

  it('names the column that is really shown', () => {
    expect(draw(VolcanoPlot, genes, mappings).texts).toContain('-log10(q)');
  });

  it('does not transform values that are already -log10', () => {
    const data = [{ fc: 1, nlp: 10 }, { fc: 1, nlp: 5 }, { fc: 1, nlp: 0 }];
    const [ten, five, zero] = draw(VolcanoPlot, data, { x: 'fc', y: 'nlp' }).numbers('circle', 'cy');
    expect(five - ten).toBeCloseTo(zero - five);
  });

  it('labels only genes that pass both limits', () => {
    const { texts } = draw(VolcanoPlot, genes, mappings);
    expect(texts).toContain('UP');
    expect(texts).not.toContain('SAME');
  });

  it('puts a pinned label on its point', () => {
    const { numbers } = draw(VolcanoPlot, genes, mappings, {
      annotations: [{ id: '1', type: 'callout', featureId: 'UP', dx: 10, dy: 10 }],
    });
    expect(numbers('.annotation-callout circle', 'cy')[0]).toBeCloseTo(numbers('circle', 'cy')[0]);
  });

  it('hides the limits when they are switched off', () => {
    expect(draw(VolcanoPlot, genes, mappings).container.querySelectorAll('.threshold')).toHaveLength(3);
    const off = draw(VolcanoPlot, genes, mappings, { styles: { showThresholds: false } });
    expect(off.container.querySelectorAll('.threshold')).toHaveLength(0);
  });
});

describe('ManhattanPlot', () => {
  const variants = [
    { chrom: '10', bp: 100, p: 0.5 }, { chrom: '2', bp: 900, p: 1e-9 }, { chrom: '2', bp: 100, p: 0.1 },
    { chrom: 'X', bp: 50, p: 0.01 }, { chrom: '1', bp: 10, p: 0 },
  ];
  const mappings = { chromosome: 'chrom', position: 'bp', pvalue: 'p' };

  it('orders chromosomes by number and labels them', () => {
    const { container } = draw(ManhattanPlot, variants, mappings);
    const labels = [...container.querySelectorAll('.x-axis text')].map((node) => node.textContent);
    expect(labels).toEqual(['1', '2', '10', 'X']);
  });

  it('places variants by their position in the genome', () => {
    const [ten, twoLate, twoEarly, x, one] = draw(ManhattanPlot, variants, mappings).numbers('circle', 'cx');
    expect([one, twoEarly, twoLate, ten, x]).toEqual([one, twoEarly, twoLate, ten, x].sort((a, b) => a - b));
    expect(twoLate - twoEarly).toBeGreaterThan(50);
  });

  it('keeps the significance line inside the plot when no variant reaches it', () => {
    const { numbers } = draw(ManhattanPlot, [{ chrom: '1', bp: 1, p: 0.5 }], mappings);
    for (const y of numbers('.threshold', 'y1')) expect(y).toBeGreaterThanOrEqual(0);
  });
});

describe('KaplanMeier', () => {
  it('reads the chosen columns and draws a curve that goes down', () => {
    const data = [{ m: 1, dead: 1, arm: 'A' }, { m: 2, dead: 0, arm: 'A' }, { m: 3, dead: 1, arm: 'A' }, { m: 2, dead: 0, arm: 'B' }];
    const { container, texts } = draw(KaplanMeier, data, { time: 'm', event: 'dead', group: 'arm' });
    expect(container.querySelectorAll('.survival-curve')).toHaveLength(2);
    expect(container.querySelectorAll('.censored')).toHaveLength(2);
    expect(texts).toEqual(expect.arrayContaining(['A (n = 3)', 'B (n = 1)', 'm', 'Survival probability']));
  });
});

describe('Heatmap', () => {
  const data = [{ gene: 'G1', sample: 'S1', z: -2 }, { gene: 'G2', sample: 'S1', z: 2 }];

  it('puts samples on the x axis and genes on the y axis, and shows the colour scale', () => {
    // "x" is left over from another chart and must be ignored.
    const { container, texts } = draw(Heatmap, data, { row: 'gene', col: 'sample', value: 'z', x: 'gene' });
    const xLabels = [...container.querySelectorAll('.x-axis text')].map((node) => node.textContent);
    expect(xLabels).toEqual(['S1']);
    expect(container.querySelector('.color-legend')).not.toBeNull();
    expect(texts).toContain('z');
  });

  it('puts the first row at the top, where the row tree also starts', () => {
    const [first, second] = draw(Heatmap, data, { row: 'gene', col: 'sample', value: 'z' }).numbers('.cell', 'y');
    expect(first).toBeLessThan(second);
  });
});

describe('ViolinPlot', () => {
  it('shows single points when a group is too small for an outline', () => {
    const data = [{ g: 'a', v: 1 }, { g: 'a', v: 1 }, { g: 'b', v: 1 }, { g: 'b', v: 2 }, { g: 'b', v: 4 }];
    const { container } = draw(ViolinPlot, data, { group: 'g', value: 'v' });
    expect(container.querySelectorAll('.violin')).toHaveLength(1);
    expect(container.querySelectorAll('.small-group-point')).toHaveLength(2);
  });
});

describe('ForestPlot', () => {
  it('marks effects at their value and prints the interval', () => {
    const data = [{ study: 'S', or: 2, lo: 1, hi: 4 }];
    const { container, texts, numbers } = draw(ForestPlot, data, { study: 'study', effect: 'or', ci_lower: 'lo', ci_upper: 'hi' });
    expect(numbers('.no-effect', 'x1')[0]).toBeCloseTo(numbers('.interval', 'x1')[0]);
    expect(texts).toContain('2.00 (1.00–4.00)');
    expect(container.querySelectorAll('.effect')).toHaveLength(1);
  });

  it('uses a linear axis with "no effect" at 0 when limits are negative', () => {
    const data = [{ study: 'S', beta: -0.5, lo: -1, hi: 0 }];
    const { numbers } = draw(ForestPlot, data, { study: 'study', effect: 'beta', ci_lower: 'lo', ci_upper: 'hi' });
    expect(numbers('.no-effect', 'x1')[0]).toBeCloseTo(numbers('.interval', 'x2')[0]);
  });

  describe('when all values are positive, they can be ratios or differences', () => {
    const data = [{ study: 'S', effect: 3, ci_lower: 1, ci_upper: 5 }];
    /** The place of a value on a linear axis from 0 to 5, as a part of its width. */
    const shareOfAxis = (numbers: (selector: string, attribute: string) => number[]) => {
      const [zero, low, high] = [numbers('.no-effect', 'x1')[0], numbers('.interval', 'x1')[0], numbers('.interval', 'x2')[0]];
      return (low - zero) / (high - zero);
    };

    it('puts "no effect" at 0 on a linear axis for differences', () => {
      const { numbers, texts } = draw(ForestPlot, data, {}, { styles: { effectKind: 'difference' } });
      expect(shareOfAxis(numbers)).toBeCloseTo(1 / 5);
      expect(texts.join(' ')).not.toMatch(/ratios/i);
    });

    it('puts "no effect" at 1 for ratios', () => {
      const { numbers, texts } = draw(ForestPlot, data, {}, { styles: { effectKind: 'ratio' } });
      expect(numbers('.no-effect', 'x1')[0]).toBeCloseTo(numbers('.interval', 'x1')[0]);
      expect(texts.join(' ')).not.toMatch(/ratios/i);
    });

    it('says in the figure that it reads them as ratios until the user chooses', () => {
      expect(draw(ForestPlot, data).texts).toContain('Values are read as ratios (no effect = 1)');
    });
  });

  it('does not mention the kind of effect when negative values leave no doubt', () => {
    const data = [{ study: 'S', effect: -1, ci_lower: -2, ci_upper: 1 }];
    expect(draw(ForestPlot, data).texts.join(' ')).not.toMatch(/are read as/);
  });

  it('explains why values of 0 or less cannot be ratios', () => {
    const data = [{ study: 'S', effect: 0.5, ci_lower: 0, ci_upper: 2 }];
    const { container, html } = draw(ForestPlot, data, {}, { styles: { effectKind: 'ratio' } });
    expect(container.querySelector('.message')!.textContent).toMatch(/ratios must be above 0/i);
    expect(html).not.toMatch(/NaN|Infinity/);
  });
});

describe('RocCurve', () => {
  it('draws one curve with its own area for every model', () => {
    const data = [{ m: 'good', f: 0, t: 1 }, { m: 'random', f: 0.5, t: 0.5 }];
    const { container, texts } = draw(RocCurve, data, { fpr: 'f', tpr: 't', group: 'm' });
    expect(container.querySelectorAll('.roc-curve')).toHaveLength(2);
    expect(texts).toEqual(expect.arrayContaining(['good (AUC = 1.00)', 'random (AUC = 0.50)']));
  });
});

describe('MutationLollipop', () => {
  const variants = [{ pos: 10, count: 3, region: 'Kinase' }, { pos: 40, count: 1, region: 'Kinase' }, { pos: 80, count: 1 }];

  it('draws the domains from the data, not those of TP53', () => {
    const { texts } = draw(MutationLollipop, variants, { pos: 'pos', count: 'count', domain: 'region' });
    expect(texts).toContain('Kinase');
    expect(texts.join()).not.toMatch(/DBD|TAD|PRD|Tetramer/);
  });

  it('does not call a mutation "missense" when its type is unknown', () => {
    expect(draw(MutationLollipop, variants, { pos: 'pos', count: 'count' }).texts.join()).not.toMatch(/missense/i);
  });
});

describe('gene names in the volcano plot', () => {
  const boxes = (genes: { gene: string; fc: number; p: number }[], width: number) => {
    const { container } = draw(VolcanoPlot, genes, { x: 'fc', y: 'p', label: 'gene' }, { width, height: 220 });
    return genes.map(({ gene }) => {
      const text = [...container.querySelectorAll('text')].find((node) => node.textContent === gene)!;
      const x = Number(text.getAttribute('x'));
      const textLength = gene.length * 6.6;
      const left = text.getAttribute('text-anchor') === 'end' ? x - textLength : x;
      return { left, right: left + textLength, y: Number(text.getAttribute('y')) };
    });
  };

  it('stay inside the figure when the gene is at the right edge', () => {
    const [box] = boxes([{ gene: 'LONGGENE1', fc: 4, p: 1e-8 }], 320);
    expect(box!.right).toBeLessThanOrEqual(320 - 65);
    const [atEdge] = boxes([{ gene: 'EGFR', fc: 4.75, p: 1e-8 }], 600);
    expect(atEdge!.right).toBeLessThanOrEqual(600 - 65 - 4);
  });

  it('do not cover each other when two genes are close together', () => {
    const [a, b] = boxes([{ gene: 'BRCA1', fc: 2, p: 1e-8 }, { gene: 'EGFR', fc: 2.1, p: 1.2e-8 }], 500);
    const apart = a!.right <= b!.left || b!.right <= a!.left || Math.abs(a!.y - b!.y) >= 11;
    expect(apart).toBe(true);
  });
});

describe('grid lines', () => {
  it('do not draw a second, dashed frame around the plot', () => {
    const { container } = draw(BarChart, [{ x: 'a', y: 1 }], { x: 'x', y: 'y' });
    expect(container.querySelector('.grid line')).not.toBeNull();
    expect(container.querySelector('.grid .domain')).toBeNull();
  });
});
