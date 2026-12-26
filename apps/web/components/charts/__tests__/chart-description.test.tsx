import React from 'react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { getTemplateDefaultData } from '@/lib/sample-data/template-defaults';
import { templates } from '@/lib/templates/registry';
import { ChartRenderer } from '../ChartRenderer';

afterEach(cleanup);

describe('the exported element of every chart', () => {
  it.each(templates.map(({ id, name }) => [id, name]))('%s is an image with a description', async (id, name) => {
    render(<ChartRenderer templateId={id} data={getTemplateDefaultData(id)} config={{ title: 'My title', mappings: {} }} />);
    const image = await screen.findByRole('img', { name: (label) => label.startsWith(`${name}: My title.`) });
    expect(image.matches('svg[data-figure]')).toBe(true);
  });
});

describe('the description follows what is really drawn', () => {
  const read = async (id: string, data: object[], mappings: Record<string, string>, styles = {}) => {
    render(<ChartRenderer templateId={id} data={data} config={{ title: 'T', mappings }} styles={styles} />);
    const image = await screen.findByRole('img');
    await waitFor(() => expect(image.children.length).toBeGreaterThan(0));
    return image.getAttribute('aria-label')!;
  };
  const radar = { axis: 'm', series: 's', value: 'v' };

  it('reads the message, and no groups, when there is no chart', async () => {
    const text = await read('radar-comparison', [{ m: 'a', s: 'Model A', v: 1 }, { m: 'b', s: 'Model A', v: 1 }], radar);
    expect(text).toMatch(/^Radar[^:]*: T\. A radar chart needs at least 3 distinct metrics\.$/);
  });

  it('reads the notes and the test result of the figure', async () => {
    const patients = [[1, 1, 'A'], [2, 0, 'A'], [3, 1, 'B'], [4, 1, 'B'], [5, 1, '']].map(([t, e, g]) => ({ t, e, g }));
    const text = await read('kaplan-meier', patients, { time: 't', event: 'e', group: 'g' }, { showLogRank: true });
    expect(text).toContain('Groups: A, B.');
    expect(text).toContain('1 patient without a time, event or group is left out.');
    expect(text).toMatch(/Log-rank test: χ² = [\d.]+, df = 1, p = [\d.]+\./);
  });

  it('names only the kinds of change that an oncoprint draws', async () => {
    const changes = [['S1', 'B', 'Missense'], ['S2', 'B', 'Missense'], ['S1', 'A', 'Fusion']].map(([sample, gene, change]) => ({ sample, gene, change }));
    const mappings = { sample: 'sample', gene: 'gene', change: 'change' };
    expect(await read('oncoprint', changes, mappings, { maxGenes: 1 })).toContain('Groups: Missense.');
    cleanup();
    expect(await read('oncoprint', changes, mappings)).toContain('Groups: Missense, Fusion.');
    cleanup();
    // In a paper, one legend can explain all panels.
    expect(await read('oncoprint', changes, mappings, { maxGenes: 1, groupColors: { Missense: '#123456' } })).toContain('Groups: Missense.');
  });
});
