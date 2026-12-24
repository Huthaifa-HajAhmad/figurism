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

describe('MarksTab for a chart with groups', () => {
  const notes = (groupCount: number) =>
    render(<MarksTab chartType="bar-chart" styles={{}} updateStyles={() => {}} groupCount={groupCount} />).queryAllByText(/share a color/);

  it('says when there are more groups than different colors', () => {
    expect(notes(9)).toHaveLength(0);
    expect(notes(100)).toHaveLength(1);
  });
});
