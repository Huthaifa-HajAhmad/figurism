import React from 'react';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ChartProps } from '../renderers/BarChart';
import { BarChart } from '../renderers/BarChart';
import { CompositionBreakdown } from '../renderers/CompositionBreakdown';
import { BoxPlot } from '../renderers/BoxPlot';
import { EmbeddingPlot } from '../renderers/EmbeddingPlot';
import { EnrichmentDotPlot } from '../renderers/EnrichmentDotPlot';
import { ForestPlot } from '../renderers/ForestPlot';
import { KaplanMeier } from '../renderers/KaplanMeier';
import { LineChart } from '../renderers/LineChart';
import { ManhattanPlot } from '../renderers/ManhattanPlot';
import { MutationLollipop } from '../renderers/MutationLollipop';
import { RadarChart } from '../renderers/RadarChart';
import { RocCurve } from '../renderers/RocCurve';
import { ScatterPlot } from '../renderers/ScatterPlot';
import { ViolinPlot } from '../renderers/ViolinPlot';
import { VolcanoPlot } from '../renderers/VolcanoPlot';

function textOf(Chart: React.ComponentType<ChartProps>, data: object[], mappings: Record<string, string>) {
  const { container } = render(<Chart data={data} config={{ mappings }} width={600} height={400} />);
  return [...container.querySelectorAll('text')].map((node) => node.textContent).join('|');
}

type Case = [string, React.ComponentType<ChartProps>, Record<string, string>, (value: unknown, index: number) => object];

const notesOf = (Chart: React.ComponentType<ChartProps>, data: object[], mappings: Record<string, string>) => {
  const { container } = render(<Chart data={data} config={{ mappings }} width={600} height={400} />);
  return { container, notes: [...container.querySelectorAll<SVGElement>('.note')].map((note) => note.dataset.text) };
};

/** These charts draw one mark for each value, so a limit can stand at its own place. */
const MARK_CHARTS: Case[] = [
  ['scatter', ScatterPlot, { x: 'x', y: 'v' }, (v, x) => ({ x, v })],
  ['line', LineChart, { x: 'x', y: 'v' }, (v, x) => ({ x, v })],
  ['PCA', EmbeddingPlot, { dim1: 'x', dim2: 'v' }, (v, x) => ({ x, v })],
  ['enrichment', EnrichmentDotPlot, { pathway: 'p', ratio: 'v' }, (v, x) => ({ p: `Pathway ${x}`, v })],
  ['volcano', VolcanoPlot, { x: 'log2fc', y: 'v' }, (v, x) => ({ log2fc: x, v })],
  ['Manhattan', ManhattanPlot, { chromosome: 'c', position: 'x', pvalue: 'v' }, (v, x) => ({ c: 1, x, v })],
  ['lollipop', MutationLollipop, { pos: 'x', count: 'v' }, (v, x) => ({ x, v, protein_length: 5 })],
];

/** These charts calculate a mean, a box, a shape or an area, which needs exact values. */
const SUMMARY_CHARTS: Case[] = [
  ['bar', BarChart, { x: 'g', y: 'v' }, (v) => ({ g: 'a', v })],
  ['box', BoxPlot, { x: 'g', y: 'v' }, (v) => ({ g: 'a', v })],
  ['violin', ViolinPlot, { group: 'g', value: 'v' }, (v) => ({ g: 'a', v })],
  ['forest', ForestPlot, { study: 'g', effect: 'x', ci_lower: 'lo', ci_upper: 'v' }, (v, i) => ({ g: `Study ${i}`, x: 0.1, lo: -1, v })],
  ['ROC', RocCurve, { fpr: 'x', tpr: 'v' }, (v) => ({ x: 0.5, v })],
  ['composition', CompositionBreakdown, { category: 'g', segment: 's', value: 'v' }, (v, i) => ({ g: `cohort ${i}`, s: 'A', v })],
  ['radar', RadarChart, { axis: 'g', series: 's', value: 'v' }, (v, i) => ({ g: `metric ${i}`, s: 'A', v })],
];

const VALUES = [0.5, 0.25, 0.75, null, 'NA'];

describe('rows without a usable value', () => {
  it.each([...MARK_CHARTS, ...SUMMARY_CHARTS])('are counted in the figure: %s', (_name, Chart, mappings, toRow) => {
    const { notes } = notesOf(Chart, VALUES.map(toRow), mappings);
    expect(notes).toHaveLength(1);
    expect(notes[0]).toMatch(/^2 rows without a usable value in .*"v" are left out$/);
    expect(notesOf(Chart, VALUES.slice(0, 3).map(toRow), mappings).notes).toEqual([]);
  });
});

describe('a value such as "<0.001"', () => {
  const values = [0.5, 0.25, 0.75, '<0.001'];

  it.each(MARK_CHARTS)('is drawn at its limit, and the figure says so: %s', (_name, Chart, mappings, toRow) => {
    const drawn = notesOf(Chart, values.map(toRow), mappings);
    const exact = notesOf(Chart, [0.5, 0.25, 0.75, 0.001].map(toRow), mappings);
    const places = (container: HTMLElement) => [...container.querySelectorAll('circle')].map((c) => `${c.getAttribute('cx')},${c.getAttribute('cy')}`);
    expect(places(drawn.container)).toHaveLength(4);
    expect(places(drawn.container)).toEqual(places(exact.container));
    expect(drawn.notes).toEqual(['1 value ("<0.001") is drawn at its limit']);
    expect(exact.notes).toEqual([]);
  });

  it.each(SUMMARY_CHARTS)('is not part of a calculation, and the figure says so: %s', (_name, Chart, mappings, toRow) => {
    expect(notesOf(Chart, values.map(toRow), mappings).notes).toEqual(['1 row with only a limit ("<0.001") is left out']);
  });

  it('is not part of the mean of repeated measurements in a line chart', () => {
    const data = [{ x: 1, v: 40 }, { x: 1, v: 60 }, { x: 2, v: 30 }, { x: 2, v: '<20' }];
    const { container, notes } = notesOf(LineChart, data, { x: 'x', y: 'v' });
    expect(container.querySelectorAll('circle')).toHaveLength(2);
    expect(notes).toEqual(['1 row with only a limit ("<20") is left out']);
  });
});

describe('limits in a volcano plot', () => {
  const colorOf = (x: unknown, p: unknown) => {
    const { container } = notesOf(VolcanoPlot, [{ x, p }], { x: 'x', y: 'p' });
    return container.querySelector('circle')!.getAttribute('fill');
  };
  const GREY = '#BDC3C7';

  it('count as significant only when every value within the limit is', () => {
    expect(colorOf(3, '<0.001')).not.toBe(GREY);
    expect(colorOf(3, '<0.05')).not.toBe(GREY);
    expect(colorOf(3, '<0.1')).toBe(GREY);
    expect(colorOf(3, '>0.05')).toBe(GREY);
    expect(colorOf(3, '>0.01')).toBe(GREY);
  });

  it('do the same for the fold change on both sides', () => {
    expect(colorOf('>3', 0.001)).not.toBe(GREY);
    expect(colorOf('<3', 0.001)).toBe(GREY);
    expect(colorOf('<-3', 0.001)).not.toBe(GREY);
    expect(colorOf('>-3', 0.001)).toBe(GREY);
  });

  it('work the other way round for a column with logarithms', () => {
    const fill = (p: string) => notesOf(VolcanoPlot, [{ x: 3, neg_log10_p: p }], { x: 'x', y: 'neg_log10_p' }).container.querySelector('circle')!.getAttribute('fill');
    expect(fill('>10')).not.toBe(GREY);
    expect(fill('<10')).toBe(GREY);
  });
});

it('counts the values of a radar chart that have no metric or group', () => {
  const data = [...['a', 'b', 'c'].map((m) => ({ m, s: 'A', v: 1 })), { m: '', s: 'A', v: 2 }, { m: 'a', s: null, v: 3 }];
  expect(notesOf(RadarChart, data, { axis: 'm', series: 's', value: 'v' }).notes).toEqual(['2 values without a metric or group name are left out']);
});

describe('values without a group name', () => {
  // Merged cells in Excel give such a table: only the first row of each group has the name.
  const merged = [['Control', 10], [null, 20], [null, 30], ['Treated', 40], [null, 50]].map(([g, v]) => ({ g, v }));

  it.each([
    ['bar', BarChart, { x: 'g', y: 'v' }], ['box', BoxPlot, { x: 'g', y: 'v' }], ['violin', ViolinPlot, { group: 'g', value: 'v' }],
  ] as [string, React.ComponentType<ChartProps>, Record<string, string>][])('are mentioned in the figure: %s', (_name, Chart, mappings) => {
    expect(textOf(Chart, merged, mappings)).toContain('3 values without a group name are left out');
    expect(textOf(Chart, [{ g: 'a', v: 1 }, { g: 'b', v: null }], mappings)).not.toContain('without a group name');
  });
});

describe('KaplanMeier', () => {
  it('says how many patients are left out', () => {
    const data = [{ t: 1, e: 1, g: 'A' }, { t: 2, e: 0, g: 'B' }, { t: 3, e: 1, g: '' }, { t: 4, e: null, g: 'A' }];
    expect(textOf(KaplanMeier, data, { time: 't', event: 'e', group: 'g' })).toContain('2 patients without a time, event or group are left out');
  });

  it('draws one curve when the user wants no groups', () => {
    const data = [{ time: 1, event: 1, group: 'A' }, { time: 2, event: 0, group: 'B' }];
    expect(textOf(KaplanMeier, data, { time: 'time', event: 'event', group: '' })).toContain('All patients (n = 2)');
  });
});

it('names a group without values in the legend of the radar chart', () => {
  const data = ['speed', 'cost', 'accuracy'].flatMap((m) => [{ m, s: 'ours', v: 0.5 }, { m, s: 'baseline', v: null }]);
  expect(textOf(RadarChart, data, { axis: 'm', series: 's', value: 'v' })).toContain('baseline (no values)');
});

it('names the groups without values in the radar chart itself when all panels share one legend', () => {
  const data = ['speed', 'cost', 'accuracy'].flatMap((m) => [{ m, s: 'ours', v: 0.5 }, { m, s: 'baseline', v: null }]);
  const config = { mappings: { axis: 'm', series: 's', value: 'v' } };
  const { container } = render(<RadarChart data={data} config={config} styles={{ groupColors: { ours: '#000000' } }} width={600} height={400} />);
  expect(container.textContent).toContain('No values: baseline');
});
