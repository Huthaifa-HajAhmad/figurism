import React from 'react';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PedigreeTree } from '@/components/charts/renderers/PedigreeTree';
import { MarksTab } from '../MarksTab';

describe('MarksTab for a family tree', () => {
  it('shows the symbol size that the chart really draws', () => {
    const chart = render(<PedigreeTree data={[{ individualId: 'I-1', sex: 'male' }]} config={{}} styles={{}} />);
    const drawn = chart.container.querySelector('.pedigree-nodes rect')!.getAttribute('width');
    const tab = render(<MarksTab chartType="pedigree-tree" styles={{}} updateStyles={() => {}} />);
    expect((tab.container.querySelector('input[type=range]') as HTMLInputElement).value).toBe(drawn);
  });
});
