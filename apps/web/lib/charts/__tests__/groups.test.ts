import { describe, expect, it } from 'vitest';
import { chartGroups, namedRoles } from '../groups';

describe('chartGroups', () => {
  it('reads the names that a chart shows in different colours', () => {
    const rows = [{ day: 1, level: 2, arm: 'Drug' }, { day: 1, level: 3, arm: 'Placebo' }, { day: 2, level: 3, arm: 'Drug' }];
    expect(chartGroups('line-chart', rows, { x: 'day', y: 'level', color: 'arm' })).toEqual(['Drug', 'Placebo']);
    expect(chartGroups('box-plot', rows, { x: 'arm', y: 'level' })).toEqual(['Drug', 'Placebo']);
  });

  it('knows the groups of the radar chart and the parts of the composition chart', () => {
    const rows = [{ metric: 'Speed', method: 'A', n: 1 }, { metric: 'Speed', method: 'B', n: 2 }];
    expect(chartGroups('radar-comparison', rows, { axis: 'metric', series: 'method', value: 'n' })).toEqual(['A', 'B']);
    expect(chartGroups('composition-breakdown', rows, { category: 'metric', segment: 'method', value: 'n' })).toEqual(['A', 'B']);
  });

  it('uses the groups of a bar chart, or its categories when it has no groups', () => {
    const rows = [{ dose: 'low', arm: 'Drug', level: 1 }, { dose: 'high', arm: 'Drug', level: 2 }];
    expect(chartGroups('bar-chart', rows, { x: 'dose', y: 'level', group: 'arm' })).toEqual(['Drug']);
    expect(chartGroups('bar-chart', rows, { x: 'dose', y: 'level', group: '' })).toEqual(['low', 'high']);
  });

  it('leaves out a group that has no value, because the chart does not show it', () => {
    const rows = [{ arm: 'Drug', level: 1 }, { arm: 'Placebo', level: null }, { arm: '', level: 3 }];
    expect(chartGroups('violin-plot', rows, { group: 'arm', value: 'level' })).toEqual(['Drug']);
    const patients = [{ t: 1, dead: 1, arm: 'Drug' }, { t: 2, dead: 'unknown', arm: 'Placebo' }];
    expect(chartGroups('kaplan-meier', patients, { time: 't', event: 'dead', group: 'arm' })).toEqual(['Drug']);
  });

  it('leaves out a method that has values only for a metric without a name', () => {
    const rows = [{ metric: 'Speed', method: 'A', n: 1 }, { metric: '', method: 'B', n: 2 }];
    expect(chartGroups('radar-comparison', rows, { axis: 'metric', series: 'method', value: 'n' })).toEqual(['A']);
  });

  it('has no groups for a survival curve without an event column, because nothing can be drawn', () => {
    expect(chartGroups('kaplan-meier', [{ t: 1, arm: 'Drug' }], { time: 't', group: 'arm' })).toEqual([]);
  });

  it('keeps a group with only limits when the chart draws them, and not when it calculates with them', () => {
    const rows = [{ day: 1, arm: 'Drug', level: 5 }, { day: 1, arm: 'Placebo', level: '<2' }];
    expect(chartGroups('line-chart', rows, { x: 'day', y: 'level', color: 'arm' })).toEqual(['Drug', 'Placebo']);
    expect(chartGroups('box-plot', rows, { x: 'arm', y: 'level' })).toEqual(['Drug']);
  });

  it('leaves out a group that the line chart does not draw either', () => {
    // Drug has two values for one day, so the lines show means, and a mean needs exact values.
    const repeated = [{ day: 1, arm: 'Drug', level: 10 }, { day: 1, arm: 'Drug', level: 20 }, { day: 1, arm: 'Placebo', level: '<2' }];
    expect(chartGroups('line-chart', repeated, { x: 'day', y: 'level', color: 'arm' })).toEqual(['Drug']);
    const noDay = [{ day: 1, arm: 'Drug', level: 10 }, { day: null, arm: 'Placebo', level: 5 }];
    expect(chartGroups('line-chart', noDay, { x: 'day', y: 'level', color: 'arm' })).toEqual(['Drug']);
  });

  it('leaves out rows that the chart cannot draw: negative parts and times, and bars without a name', () => {
    const parts = [{ c: 'A', s: 'x', n: 4 }, { c: 'A', s: 'y', n: -3 }, { c: '', s: 'z', n: 2 }];
    expect(chartGroups('composition-breakdown', parts, { category: 'c', segment: 's', value: 'n' })).toEqual(['x']);
    const patients = [{ t: 1, dead: 1, arm: 'Drug' }, { t: -2, dead: 0, arm: 'Placebo' }];
    expect(chartGroups('kaplan-meier', patients, { time: 't', event: 'dead', group: 'arm' })).toEqual(['Drug']);
    const bars = [{ dose: 'low', arm: 'Drug', level: -1 }, { dose: '', arm: 'Placebo', level: 2 }];
    expect(chartGroups('bar-chart', bars, { x: 'dose', y: 'level', group: 'arm' })).toEqual(['Drug']);
  });

  it('gives the kinds of change of an oncoprint, and not the words for no change', () => {
    const rows = [['Missense; Gain', 'S1'], ['WT', 'S2'], ['NA', 'S3'], ['Deletion', 'S3']].map(([change, sample]) => ({ sample, gene: 'TP53', change }));
    const mappings = { sample: 'sample', gene: 'gene', change: 'change' };
    expect(chartGroups('oncoprint', rows, mappings)).toEqual(['Missense', 'Gain', 'Deletion']);
    expect(chartGroups('oncoprint', rows, { sample: 'sample' })).toEqual([]);
    // The chart draws nothing then, so there is nothing to color.
    expect(chartGroups('oncoprint', Array.from({ length: 30 }, (_, i) => ({ sample: 'S1', gene: 'A', change: `p.R${i}H` })), mappings)).toEqual([]);
    expect(namedRoles('oncoprint', rows, mappings)).toEqual([{ slot: 'change', column: 'change', names: ['Missense', 'Gain', 'Deletion'], hasColors: true }]);
  });

  it('is empty for charts without coloured groups', () => {
    expect(chartGroups('volcano-plot', [{ x: 1 }], { x: 'x' })).toEqual([]);
    expect(chartGroups('scatter-plot', [{ a: 1, b: 2 }], { x: 'a', y: 'b' })).toEqual([]);
  });
});

describe('namedRoles', () => {
  it('leaves out a category that the composition chart does not draw', () => {
    const rows = [{ c: 'Negative', s: 'S1', v: -5 }, { c: 'Positive', s: 'S1', v: 10 }];
    expect(namedRoles('composition-breakdown', rows, { category: 'c', segment: 's', value: 'v' })[0].names).toEqual(['Positive']);
  });

  it('lists a group without values where the radar chart keeps its place', () => {
    const rows = [{ s: 'Empty', a: 'm1', v: null }, { s: 'Real', a: 'm1', v: 1 }];
    expect(namedRoles('radar-comparison', rows, { series: 's', axis: 'a', value: 'v' })[0].names).toEqual(['Empty', 'Real']);
  });

  it('gives one list when both roles use the same column', () => {
    const rows = [{ arm: 'Drug', v: 1 }, { arm: 'Placebo', v: 2 }];
    const list = { column: 'arm', names: ['Drug', 'Placebo'], hasColors: true };
    expect(namedRoles('bar-chart', rows, { x: 'arm', group: 'arm', y: 'v' })).toEqual([{ slot: 'x', ...list }]);
    expect(namedRoles('composition-breakdown', rows, { category: 'arm', segment: 'arm', value: 'v' })).toEqual([{ slot: 'category', ...list }]);
  });
});
