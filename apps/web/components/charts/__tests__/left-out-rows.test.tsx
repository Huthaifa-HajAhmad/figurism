import React from 'react';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ChartProps } from '../renderers/BarChart';
import { BarChart } from '../renderers/BarChart';
import { BoxPlot } from '../renderers/BoxPlot';
import { KaplanMeier } from '../renderers/KaplanMeier';
import { RadarChart } from '../renderers/RadarChart';
import { ViolinPlot } from '../renderers/ViolinPlot';

function textOf(Chart: React.ComponentType<ChartProps>, data: object[], mappings: Record<string, string>) {
  const { container } = render(<Chart data={data} config={{ mappings }} width={600} height={400} />);
  return [...container.querySelectorAll('text')].map((node) => node.textContent).join('|');
}

describe('values without a group name', () => {
  // Merged cells in Excel give such a table: only the first row of each group has the name.
  const merged = [['Control', 10], [null, 20], [null, 30], ['Treated', 40], [null, 50]].map(([g, v]) => ({ g, v }));

  it.each([
    ['bar', BarChart, { x: 'g', y: 'v' }], ['box', BoxPlot, { x: 'g', y: 'v' }], ['violin', ViolinPlot, { group: 'g', value: 'v' }],
  ] as [string, React.ComponentType<ChartProps>, Record<string, string>][])('are mentioned in the figure: %s', (_name, Chart, mappings) => {
    expect(textOf(Chart, merged, mappings)).toContain('3 values without a group name are left out');
    expect(textOf(Chart, [{ g: 'a', v: 1 }, { g: 'b', v: null }], mappings)).not.toContain('left out');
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
