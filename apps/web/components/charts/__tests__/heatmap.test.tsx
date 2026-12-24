import React from 'react';
import * as d3 from 'd3';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { getPalette } from '@/lib/color/palettes';
import type { EditorStyles } from '@/lib/figures/types';
import { Heatmap } from '../renderers/Heatmap';

afterEach(cleanup);

const mappings = { row: 'gene', col: 'sample', value: 'z' };

/** Turns a small table such as { G1: [1, 2] } into one record for each cell. */
const records = (table: Record<string, (number | null)[]>) =>
  Object.entries(table).flatMap(([gene, values]) => values.map((z, i) => ({ gene, sample: `S${i + 1}`, z })));

function draw(data: object[], styles: EditorStyles = {}) {
  const { container } = render(<Heatmap data={data} config={{ mappings }} styles={styles} width={600} height={400} />);
  const labels = (axis: string) => [...container.querySelectorAll(`.${axis} .tick text`)].map((node) => node.textContent);
  const text = [...container.querySelectorAll('text')].map((node) => node.textContent).join('|');
  return { container, labels, text };
}

const mixed = records({ G1: [0, 9, 1], G2: [10, 1, 10], G3: [1, 8, 0], G4: [9, 0, 11] });

describe('grouping of similar rows and columns', () => {
  it('is off until the user switches it on', () => {
    const { container, labels } = draw(mixed);
    expect(labels('y-axis')).toEqual(['G1', 'G2', 'G3', 'G4']);
    expect(container.querySelector('.row-tree, .column-tree')).toBeNull();
  });

  it('orders the rows and columns, draws both trees and names the method', () => {
    const { container, labels, text } = draw(mixed, { clusterRows: true, clusterColumns: true });
    expect(labels('y-axis')).toEqual(['G1', 'G3', 'G2', 'G4']);
    expect(labels('x-axis')).toEqual(['S1', 'S3', 'S2']);
    expect(container.querySelectorAll('.row-tree line')).toHaveLength(9);
    expect(container.querySelectorAll('.column-tree line')).toHaveLength(6);
    expect(text).toContain('Rows and columns grouped: Euclidean distance, average linkage');
  });

  it('uses the method that the user picked', () => {
    const { text } = draw(mixed, { clusterRows: true, clusterDistance: 'correlation', clusterLinkage: 'complete' });
    expect(text).toContain('Rows grouped: 1 − Pearson correlation, complete linkage');
  });

  it('leaves rows and columns without any value out of the tree, and puts them at the end', () => {
    const table = { Empty: [null, null, null, null], G1: [0, null, 9, 1], G2: [10, null, 1, 10], G3: [1, null, 8, 0], G4: [9, null, 0, 11] };
    const { container, labels, text } = draw(records(table), { clusterRows: true, clusterColumns: true });
    expect(labels('y-axis')).toEqual(['G1', 'G3', 'G2', 'G4', 'Empty']);
    expect(labels('x-axis')).toEqual(['S1', 'S4', 'S3', 'S2']);
    expect(text).toContain('Rows and columns grouped');
    // The tree ends at the last row that it groups.
    const plotHeight = Number(/,([\d.]+)\)/.exec(container.querySelector('.x-axis')!.getAttribute('transform')!)![1]);
    const ends = [...container.querySelectorAll('.row-tree line')].map((line) => Number(line.getAttribute('y2')));
    expect(Math.max(...ends)).toBeLessThan(plotHeight * 0.8);
  });

  it('says so when the rows cannot be compared', () => {
    const { container, labels, text } = draw(records({ G1: [1, null], G2: [null, 2] }), { clusterRows: true });
    expect(container.querySelector('.row-tree')).toBeNull();
    expect(labels('y-axis')).toEqual(['G1', 'G2']);
    expect(text).toContain('Rows not grouped: some cannot be compared');
  });
});

describe('colours', () => {
  const colorOf = (container: HTMLElement, index: number) => d3.color(container.querySelectorAll('.cell')[index].getAttribute('fill')!)!.formatHex();
  const styles = { paletteId: 'blue_red' };
  const [blue, red] = [getPalette('blue_red').colors[0], getPalette('blue_red').colors.at(-1)!].map((color) => color.toLowerCase());

  it('go through the whole palette', () => {
    const { colors } = getPalette('viridis');
    const { container } = draw(records({ G1: colors.map((_, i) => i) }), { paletteId: 'viridis' });
    expect(colors.map((_, i) => colorOf(container, i))).toEqual(colors.map((color) => color.toLowerCase()));
  });

  it('have a light middle at the chosen point, and the same strength on both sides', () => {
    const { container, text } = draw(records({ G1: [-4, 0, 4, 2] }), { ...styles, colorMidpoint: 0 });
    expect([0, 1, 2].map((i) => colorOf(container, i))).toEqual([blue, '#f7f7f7', red]);
    expect(text).toContain('z');
  });

  it('do not make a small negative value look as strong as a large positive one', () => {
    const { container } = draw(records({ G1: [-1, 0, 10] }), { ...styles, colorMidpoint: 0 });
    // The scale goes from -10 to 10, so -1 is still very light.
    expect(d3.lab(colorOf(container, 0)).l).toBeGreaterThan(85);
    expect(colorOf(container, 2)).toBe(red);
  });

  it('mark cells without a value, so that they are not taken for a measurement', () => {
    const { container, text } = draw(records({ G1: [1, null], G2: [2, 3] }));
    expect(container.querySelectorAll('.missing-cell')).toHaveLength(1);
    expect(text).toContain('No value');
    expect(draw(records({ G1: [1, 2] })).text).not.toContain('No value');
  });
});

it('shows the mean of repeated cells and says so', () => {
  const { container, text } = draw([...records({ G1: [2, 8, 3] }), { gene: 'G1', sample: 'S1', z: 4 }]);
  const cells = [...container.querySelectorAll('.cell')].map((cell) => cell.getAttribute('fill'));
  expect(cells).toHaveLength(3);
  expect(cells[0]).toBe(cells[2]);
  expect(text).toContain('Mean z');
});

it('hides row names that would cover each other and gives their number', () => {
  const many = records(Object.fromEntries(Array.from({ length: 120 }, (_, i) => [`G${i}`, [i, i + 1]])));
  const { labels, text } = draw(many);
  expect(labels('y-axis')).toEqual([]);
  expect(text).toContain('gene (120)');
});

describe('rows of the table that a heatmap cannot show', () => {
  const notes = (data: object[]) => [...draw(data).container.querySelectorAll<SVGElement>('.note')].map((note) => note.dataset.text);
  const complete = [{ gene: 'G1', sample: 'S1', z: 1 }, { gene: 'G1', sample: 'S2', z: 3 }];

  it('are counted when they have only a limit or no name', () => {
    expect(notes([...complete, { gene: 'G2', sample: 'S1', z: '<0.001' }, { gene: '', sample: 'S1', z: 5 }])).toEqual([
      '1 value without a row or column name is left out',
      '1 row with only a limit ("<0.001") is left out',
    ]);
  });

  it('need no note when their cell is grey, but one when the cell shows a mean of other values', () => {
    expect(notes([...complete, { gene: 'G2', sample: 'S1', z: null }])).toEqual([]);
    expect(notes([...complete, { gene: 'G1', sample: 'S1', z: 2 }, { gene: 'G1', sample: 'S1', z: 'NA' }])).toEqual([
      '1 row without a usable value in "z" is left out',
    ]);
  });

  it('are counted when the cell shows another value or no cell belongs to them', () => {
    const note = ['1 row without a usable value in "z" is left out'];
    expect(notes([...complete, { gene: 'G1', sample: 'S1', z: 'NA' }])).toEqual(note);
    expect(notes([...complete, { gene: '', sample: 'S1', z: 'NA' }, { gene: 'G2', sample: 'S1', z: null }])).toEqual(note);
  });
});
