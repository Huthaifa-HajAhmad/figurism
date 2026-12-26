import { describe, expect, it } from 'vitest';
import type { EditorStyles } from '@/lib/figures/types';
import { readSettingFacts, suggestSettings } from '../setting-suggestions';

type Row = Record<string, unknown>;

const suggest = (chartType: string, data: Row[], mappings: Record<string, string>, styles: EditorStyles = {}) =>
  suggestSettings(readSettingFacts(chartType, data, mappings), styles);
const scatter = (values: unknown[]) => values.map((titer, i) => ({ age: 20 + i, titer }));
const XY = { x: 'age', y: 'titer' };
const groups = (sizes: Record<string, number>): Row[] =>
  Object.entries(sizes).flatMap(([arm, size]) => Array.from({ length: size }, (_, i) => ({ arm, size: 10 + i })));
const BARS = { x: 'arm', y: 'size' };

describe('a log axis', () => {
  const wide = [2, 15, 160, 900, 7000, 40000];

  it('is suggested when the values cover several powers of ten, with numbers from the table', () => {
    const [found] = suggest('scatter-plot', scatter(wide), XY);
    expect(found).toMatchObject({ id: 'log-y:titer', styles: { yScale: 'log' } });
    expect(found.reason).toContain('"titer" goes from 2 to 40000');
    expect(found.reason).toContain('20,000 times');
  });

  it('is not suggested where it cannot work or is not needed', () => {
    expect(suggest('scatter-plot', scatter([0, ...wide]), XY)).toEqual([]);
    expect(suggest('scatter-plot', scatter([-3, ...wide]), XY)).toEqual([]);
    expect(suggest('scatter-plot', scatter([10, 20, 30, 40, 50]), XY)).toEqual([]);
    // Evenly spread values from almost 0 to 1000. Only the smallest one is far below the others.
    expect(suggest('scatter-plot', scatter(Array.from({ length: 1000 }, (_, i) => i + 0.5)), XY)).toEqual([]);
    expect(suggest('scatter-plot', scatter(wide), XY, { yMin: 0 })).toEqual([]);
    expect(suggest('scatter-plot', scatter(wide), XY, { yScale: 'log' })).toEqual([]);
    // A bar starts at 0, and a logarithm has no 0.
    expect(suggest('bar-chart', wide.map((size, i) => ({ arm: `Gene ${'abcdef'[i]}`, size })), BARS)).toEqual([]);
  });

  it('is not suggested for values that are logarithms already', () => {
    expect(suggest('scatter-plot', wide.map((log10_titer, age) => ({ age, log10_titer })), { x: 'age', y: 'log10_titer' })).toEqual([]);
  });
});

describe('the order of groups', () => {
  const data = groups({ 'Drug A': 12, Placebo: 12 });

  it('puts the control first and names it in the reason', () => {
    const [found, ...others] = suggest('box-plot', data, BARS);
    expect(others).toEqual([]);
    expect(found).toMatchObject({ id: 'order-x:arm', styles: { nameOrder: { x: ['Placebo', 'Drug A'] } } });
    expect(found.reason).toContain('"Placebo"');
  });

  it('keeps the order of other roles, and never changes an order of the user', () => {
    expect(suggest('box-plot', data, BARS, { nameOrder: { group: ['a'], x: [] } })[0].styles.nameOrder).toEqual({ group: ['a'], x: ['Placebo', 'Drug A'] });
    expect(suggest('box-plot', data, BARS, { nameOrder: { x: ['Drug A', 'Placebo'] } })).toEqual([]);
  });

  it('says nothing when the order is right already', () => {
    expect(suggest('box-plot', groups({ Placebo: 12, 'Drug A': 12 }), BARS)).toEqual([]);
  });
});

describe('single values', () => {
  it('are suggested for small groups', () => {
    const [found] = suggest('bar-chart', groups({ Liver: 3, Kidney: 12 }), BARS);
    expect(found).toMatchObject({ id: 'points:bar-chart', styles: { showPoints: true } });
    expect(found.reason).toContain('The smallest group has 3 values');
  });

  it('are not suggested for large groups, for one value in each bar, or against the choice of the user', () => {
    expect(suggest('bar-chart', groups({ Liver: 12, Kidney: 12 }), BARS)).toEqual([]);
    expect(suggest('bar-chart', groups({ Liver: 1, Kidney: 1 }), BARS)).toEqual([]);
    expect(suggest('bar-chart', groups({ Liver: 3, Kidney: 3 }), BARS, { showPoints: false })).toEqual([]);
    expect(suggest('bar-chart', groups({ Liver: 3, Kidney: 3 }), BARS, { showPoints: true })).toEqual([]);
  });
});

it('leaves out what the user dismissed', () => {
  const data = groups({ 'Drug A': 3, Placebo: 3 });
  expect(suggest('bar-chart', data, BARS).map(({ id }) => id)).toEqual(['order-x:arm', 'points:bar-chart']);
  expect(suggest('bar-chart', data, BARS, { dismissedSuggestions: ['order-x:arm'] }).map(({ id }) => id)).toEqual(['points:bar-chart']);
});

describe('a log axis for the values that the chart draws', () => {
  const ids = (chartType: string, data: Row[], mappings: Record<string, string>, styles?: EditorStyles) => suggest(chartType, data, mappings, styles).map(({ id }) => id);
  const wide = [1, 10, 100, 1000, 10000];

  it('needs numbers on the x axis of a line chart', () => {
    const line = (xs: unknown[]) => ids('line-chart', xs.map((dose, i) => ({ dose, crp: 10 + i })), { x: 'dose', y: 'crp' });
    expect(line(wide)).toEqual(['log-x:dose']);
    expect(line(['Baseline', ...wide])).toEqual([]);
    expect(line(['<0.1', ...wide])).toEqual([]);
  });

  it('ignores limits, because the real value is not known', () => {
    const values = ['<0.01', '<0.01', 500, 600, 700, 800, 550, 650];
    expect(ids('scatter-plot', scatter(values), XY)).toEqual([]);
    expect(ids('box-plot', values.map((titer) => ({ arm: 'A', titer })), { x: 'arm', y: 'titer' }, { showPoints: true })).toEqual([]);
  });

  it('ignores rows that are not in the figure', () => {
    const rows = [{ age: '', titer: 0.001 }, { age: '', titer: 0.002 }, ...scatter([10, 12, 14, 16, 18])];
    expect(ids('scatter-plot', rows, XY)).toEqual([]);
  });

  it('reads the ratios of pathways as the chart does', () => {
    const of = (ratios: unknown[]) => ids('enrichment-dot-plot', ratios.map((ratio, i) => ({ term: `Pathway ${i}`, ratio })), { pathway: 'term', ratio: 'ratio' });
    expect(of(['1/10000', '1/1000', '1/100', '1/10', '1/2'])).toEqual(['log-x:ratio']);
    expect(of(['0/100', 0.001, 0.01, 0.1, 1, 2])).toEqual([]);
    expect(of([...Array.from({ length: 15 }, (_, i) => 0.2 + i / 50), ...Array.from({ length: 15 }, (_, i) => (i + 1) / 10000)])).toEqual([]);
  });

  it('is not suggested for a logarithm with a short name', () => {
    for (const name of ['log2fc', 'log10titer', 'lfc']) expect(ids('scatter-plot', wide.map((value, age) => ({ age, [name]: value })), { x: 'age', y: name })).toEqual([]);
  });

  it('does not come back after the user switched it off', () => {
    expect(ids('scatter-plot', scatter(wide), XY, { yScale: 'linear' })).toEqual([]);
  });
});

it('reads the points of a line chart as the chart does', () => {
  const line = (rows: [unknown, unknown][]) => suggest('line-chart', rows.map(([day, titer]) => ({ day, titer })), { x: 'day', y: 'titer' });
  const rest: [unknown, unknown][] = [[10, 2], [100, 3], [1000, 4], [10000, 5], [100000, 6]];
  expect(line([[0, 'NA'], ...rest]).map(({ id }) => id)).toEqual(['log-x:day']);
  expect(line([[1, 'NA'], ...rest])[0].reason).toContain('"day" goes from 10 to 100000');
  expect(line([[0, 1], ...rest])).toEqual([]);
});

it('does not count a limit of a ratio as an exact value', () => {
  const of = (ratios: unknown[]) => suggest('enrichment-dot-plot', ratios.map((ratio, i) => ({ term: `Pathway ${i}`, ratio })), { pathway: 'term', ratio: 'ratio' });
  expect(of(['<0.001', 0.1, 0.5, 1, 10])).toEqual([]);
  expect(of(['<0.0001', 0.001, 0.01, 0.1, 1, 10])[0].reason).toContain('goes from 0.001 to 10');
});

describe('rows that the chart leaves out', () => {
  const idsOf = (chartType: string, rows: Row[], mappings: Record<string, string>, styles?: EditorStyles) =>
    suggestSettings(readSettingFacts(chartType, rows, mappings, styles?.maxPathways), styles ?? {}).map(({ id }) => id).filter((id) => id.startsWith('log'));
  const drawn = [10, 12, 14, 16, 18, 11].map((titer, i) => ({ arm: 'A', day: i + 3, titer }));
  const nameless = [0.001, 0.002].map((titer, i) => ({ arm: '', day: i + 1, titer }));

  it('do not count without the name of their group', () => {
    expect(idsOf('violin-plot', [...nameless, ...drawn], { group: 'arm', value: 'titer' })).toEqual([]);
    expect(idsOf('line-chart', [...nameless, ...drawn], { x: 'day', y: 'titer', color: 'arm' })).toEqual([]);
  });

  it('count when no row has a group, because the chart then draws one line', () => {
    const rows = [1, 10, 100, 1000, 10000].map((titer, day) => ({ arm: '', day, titer }));
    expect(idsOf('line-chart', rows, { x: 'day', y: 'titer', color: 'arm' })).toEqual(['log-y:titer']);
  });

  it('follow the number of pathways that the user chose', () => {
    const rows = [0.4, 0.35, 0.3, 0.25, 0.2, 0.0001, 0.0002, 0.0005, 0.001, 0.002].map((ratio, i) => ({ term: `Pathway ${i}`, ratio }));
    const mappings = { pathway: 'term', ratio: 'ratio' };
    expect(idsOf('enrichment-dot-plot', rows, mappings)).toEqual(['log-x:ratio']);
    expect(idsOf('enrichment-dot-plot', rows, mappings, { maxPathways: 5 })).toEqual([]);
  });
});

it('suggests nothing for a violin plot without any group name, because it draws nothing', () => {
  const nameless = [0.001, 0.01, 0.1, 1, 10, 100, 1000, 10000].map((titer) => ({ arm: '', titer }));
  expect(suggest('violin-plot', nameless, { group: 'arm', value: 'titer' })).toEqual([]);
});
