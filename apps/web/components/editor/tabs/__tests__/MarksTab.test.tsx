import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { PedigreeTree } from '@/components/charts/renderers/PedigreeTree';
import { MarksTab } from '../MarksTab';

afterEach(cleanup);

describe('MarksTab for a family tree', () => {
  it('shows the symbol size that the chart really draws', () => {
    const chart = render(<PedigreeTree data={[{ individualId: 'I-1', sex: 'male' }]} config={{}} styles={{}} />);
    const drawn = chart.container.querySelector('.pedigree-nodes rect')!.getAttribute('width');
    const tab = render(<MarksTab chartType="pedigree-tree" styles={{}} updateStyles={() => {}} />);
    expect((tab.container.querySelector('input[type=range]') as HTMLInputElement).value).toBe(drawn);
  });
});

it('MarksTab says that genotypes are hidden when the family tree file hides them', () => {
  const canvasData = { nodes: [], edges: [], settings: { config: { showGenotypes: false } } };
  const isChecked = (styles: object) =>
    (render(<MarksTab chartType="pedigree-tree" styles={styles} updateStyles={() => {}} canvasData={canvasData} />)
      .container.querySelector('input[type=checkbox]') as HTMLInputElement).checked;
  expect(isChecked({})).toBe(false);
  expect(isChecked({ showGenotypes: true })).toBe(true);
});

describe('MarksTab for a chart with groups', () => {
  const role = (count: number) => ({ slot: 'x', column: 'arm', names: Array.from({ length: count }, (_, i) => `Group ${i}`), hasColors: true });
  const notes = (groupCount: number) =>
    render(<MarksTab chartType="bar-chart" styles={{}} updateStyles={() => {}} roles={[role(groupCount)]} />).queryAllByText(/share a color/);

  it('says when there are more groups than different colors', () => {
    expect(notes(9)).toHaveLength(0);
    expect(notes(100)).toHaveLength(1);
  });
});
