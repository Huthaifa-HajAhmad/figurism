import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { Row } from '@/lib/charts/values';
import type { EditorStyles } from '@/lib/figures/types';
import { Oncoprint } from '../renderers/Oncoprint';
import { findRow } from '../row-marks';

afterEach(cleanup);

const MAPPINGS = { sample: 'sample', gene: 'gene', change: 'change' };
const row = (sample: string, gene: string, change: string): Row => ({ sample, gene, change });

function draw(data: Row[], styles?: EditorStyles, size = { width: 336, height: 300 }) {
  const { container } = render(<Oncoprint data={data} config={{ mappings: MAPPINGS }} styles={styles} {...size} />);
  const all = (selector: string) => [...container.querySelectorAll<SVGElement>(selector)];
  return {
    all, texts: () => all('text').map((node) => node.textContent), notes: all('.note').map((note) => note.dataset.text),
    message: container.querySelector('.message')?.textContent,
  };
}
const number = (element: Element, name: string) => Number(element.getAttribute(name));

describe('Oncoprint', () => {
  const data = [row('S1', 'TP53', 'Missense'), row('S1', 'TP53', 'Deletion'), row('S2', 'TP53', 'Missense'), row('S2', 'KRAS', 'Missense'), row('S3', 'KRAS', 'WT'), row('S3', 'TP53', 'NA')];

  it('draws one mark for each change, connected with its row', () => {
    const { all, texts } = draw(data);
    const marks = all('.alteration');
    expect(marks).toHaveLength(4);
    expect(new Set(marks.map(findRow))).toEqual(new Set(data.slice(0, 4)));
    expect(texts()).toEqual(expect.arrayContaining(['TP53', 'KRAS', '2/2', '1/2', 'Missense', 'Deletion', 'S1', 'S2', 'S3']));
  });

  it('puts two changes of one cell below each other, so that none is hidden', () => {
    const [first, second] = draw(data.slice(0, 2)).all('.alteration');
    expect(number(first, 'x')).toBe(number(second, 'x'));
    expect(number(first, 'y') + number(first, 'height')).toBeLessThanOrEqual(number(second, 'y') + 0.001);
  });

  it('shows unchanged, unknown and missing entries in different ways, and says how', () => {
    const { all, notes } = draw(data);
    expect(all('.unchanged')).toHaveLength(1);
    expect(all('.unknown')).toHaveLength(1);
    expect(findRow(all('.unknown')[0])).toBe(data[5]);
    // S1 has no entry for KRAS.
    expect(notes).toEqual(['Gray: no change found. Line: result not known. White: not in the table', 'Numbers: samples with a change / samples with a result']);
  });

  it('does not call a sample unchanged when the table lists only changes', () => {
    const { all, notes } = draw([row('S1', 'TP53', 'Missense'), row('S2', 'KRAS', 'Missense')]);
    expect(all('.unchanged')).toHaveLength(0);
    expect(notes).toEqual(['White: not in the table', 'Numbers: samples with a change / 2 samples in the table']);
  });

  it('leaves out samples without room, and says so', () => {
    const many = Array.from({ length: 400 }, (_, i) => row(`S${i}`, i % 3 ? 'TP53' : 'KRAS', 'Missense'));
    const { all, notes, texts } = draw(many);
    const drawn = new Set(all('.alteration').map((mark) => findRow(mark)!.sample)).size;
    expect(drawn).toBeLessThan(400);
    expect(notes.some((note) => note!.startsWith(`${400 - drawn} of 400 samples are left out`))).toBe(true);
    expect(texts()).toContain('sample');
    expect(all('.alteration').every((mark) => number(mark, 'width') >= 1.5)).toBe(true);
  });

  it('shows fewer genes in a low figure', () => {
    const genes = Array.from({ length: 30 }, (_, i) => row('S1', `G${i}`, 'Missense'));
    const { all, notes } = draw([...genes, row('S2', 'G0', 'Missense')], { maxGenes: 30 }, { width: 336, height: 200 });
    const names = all('.y-axis .tick').length;
    expect(names).toBeLessThan(30);
    expect(notes).toContain(`${30 - names} genes with fewer changes are left out`);
  });

  it('explains what is missing instead of drawing an empty chart', () => {
    expect(draw([{ sample: 'S1' }]).message).toBe('Choose the columns for the sample, the gene and the kind of change.');
    expect(draw([row('S1', 'TP53', 'WT')]).message).toBe('No row has a sample, a gene and a change in "change".');
    expect(draw(Array.from({ length: 40 }, (_, i) => row(`S${i}`, 'TP53', `p.R${i}H`))).message).toBe('Choose another column for the kind of change: "change" has 40 different entries.');
  });
});

describe('long texts in an oncoprint', () => {
  const place = (node: Element) => Number(/translate\(([-\d.]+)/.exec(node.closest('svg > g')!.getAttribute('transform')!)![1]);
  const widthOf = (node: Element) => node.textContent!.length * Number(node.getAttribute('font-size')) * 0.6;

  it('keep the names of the genes away from the title of the axis, and say when a name lost its end', () => {
    const genes = Array.from({ length: 12 }, (_, i) => row('S1', i ? `G${i}` : 'GeneAlpha BetaGamma', 'Missense'));
    const { all, notes } = draw([...genes, row('S2', 'G1', 'Deletion')], undefined, { width: 336, height: 240 });
    const title = all('.axis-title').find((node) => node.textContent === 'gene')!;
    const lines = all('.y-axis .tick').flatMap((tick) => [...tick.querySelectorAll('tspan')].map((line) => line.textContent!.length * Number(tick.querySelector('text')!.getAttribute('font-size')) * 0.6));
    expect(-10 - Math.max(...lines)).toBeGreaterThan(number(title, 'y'));
    cleanup();
    const long = Array.from({ length: 15 }, (_, i) => row('S1', `SUPER_LONG_GENE_IDENTIFIER_NUMBER_${i}_EXTRA`, 'Missense'));
    expect(draw(long, undefined, { width: 336, height: 240 }).notes.join()).toMatch(/\d+ names are shortened, because the rows are too low/);
    expect(notes.join()).not.toContain('shortened');
  });

  it('keep large numbers beside the genes inside the figure', () => {
    const many = Array.from({ length: 100 }, (_, i) => row(`S${i}`, 'TP53', 'Missense'));
    const { all } = draw(many, { yTickFontSize: 16 });
    const count = all('.gene-count')[0];
    expect(place(count) + number(count, 'x') + widthOf(count)).toBeLessThanOrEqual(336);
  });

  it('turn or hide the names of the samples before they cover each other', () => {
    const angleOf = (count: number, name = 'S', styles?: EditorStyles) => {
      const samples = Array.from({ length: count }, (_, i) => row(`${name}${10 + i}`, 'TP53', 'Missense'));
      const { all, notes } = draw(samples, styles);
      const names = all('.x-axis .tick text');
      const angle = names.length === 0 ? 'hidden' : names[0].getAttribute('transform') ?? 'flat';
      expect(notes.includes(`Each column is one of ${count} samples`)).toBe(names.length === 0);
      cleanup();
      return angle;
    };
    expect(angleOf(4)).toBe('flat');
    expect(angleOf(18)).toBe('rotate(-90)');
    expect(angleOf(60)).toBe('hidden');
    expect(angleOf(10, 'TCGA-A1-A0S0-01A-11D-A142-')).toBe('hidden');
    expect(angleOf(18, 'S', { xTickFontSize: 16 })).toBe('hidden');
  });
});

it('has a legend only for the kinds that are drawn, in their usual colors', () => {
  const data = [row('S1', 'A', 'Fusion'), row('S1', 'B', 'Missense'), row('S2', 'B', 'Missense')];
  const { all } = draw(data, { maxGenes: 1, colors: ['#111111', '#222222'] });
  expect(all('.legend-item').map((item) => item.textContent)).toEqual(['Missense']);
  expect(all('.alteration')[0].getAttribute('fill')).toBe('#222222');
});

it('counts all names of genes that lost their end, also after the note took its room', () => {
  const names = ['A very long name of a gene that needs four lines or even more than that to be written beside its row of cells', ...Array.from({ length: 5 }, (_, i) => `Gene number ${i} with a longer name`)];
  for (let height = 150; height <= 300; height += 10) {
    const { all, notes, message } = draw(names.map((name) => row('S1', name, 'Missense')), undefined, { width: 336, height });
    const count = all('.y-axis .tick text').filter((name) => name.textContent!.endsWith('…')).length;
    if (!message) expect(notes.find((note) => note!.includes('shortened'))?.split(' ')[0], String(height)).toBe(count > 0 ? String(count) : undefined);
    cleanup();
  }
});
