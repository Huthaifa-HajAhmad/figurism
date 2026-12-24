import React from 'react';
import { render, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { COMPOSER_EXAMPLES } from '@/lib/sample-data/composer-examples';
import { ChartRenderer } from '../ChartRenderer';

/** The smallest and largest text of a new figure, in points. */
const RANGES: Record<string, [number, number]> = {
  nature_genetics: [5, 7], nature_genetics_2col: [5, 7], cell_genomics_1_5col: [6, 8],
  gim: [7, 9], ajhg: [8, 10], ajmg_2col: [8, 10], bmc: [8, 10], bmc_2col: [8, 10], plos: [8, 12], plos_2col: [8, 12],
};

/** Names and genotypes of a family stand next to each other. At 8 pt they would touch, most of all in one column. */
const SMALLEST_IN_TREE = { oneColumn: 5, wide: 7.8 };

/** The size of a text in print. A text can stand in groups that change its size, and the viewBox changes it too. */
function printedSize(text: Element, svg: SVGSVGElement): number {
  let size = Number(text.closest('[font-size]')!.getAttribute('font-size'));
  for (let parent = text.parentElement; parent && parent !== (svg as Element); parent = parent.parentElement) {
    size *= Number(parent.getAttribute('transform')?.match(/scale\(([\d.]+)\)/)?.[1] ?? 1);
  }
  const [, , width] = svg.getAttribute('viewBox')!.split(' ').map(Number);
  return (size * Number(svg.getAttribute('width')) * 0.75) / width;
}

describe.each(COMPOSER_EXAMPLES.map((example) => [example.templateId, example] as const))('a new %s', (templateId, { data, columnMappings }) => {
  it.each(Object.entries(RANGES))('has texts that fit to %s', async (journalPreset, [smallest, largest]) => {
    const inTree = SMALLEST_IN_TREE[journalPreset.includes('col') ? 'wide' : 'oneColumn'];
    const limit = templateId === 'pedigree-tree' ? Math.min(smallest, inTree) : smallest;
    const config = { title: 'A title', mappings: columnMappings };
    const { container } = render(<ChartRenderer templateId={templateId} data={data} config={config} styles={{}} journalPreset={journalPreset} />);
    await waitFor(() => { if (!container.querySelector('svg text')) throw new Error('not drawn yet'); });
    const svg = container.querySelector<SVGSVGElement>('[data-figure]')!;
    const wrong = [...svg.querySelectorAll('text')].filter((text) => text.textContent)
      .map((text) => [text.textContent, Number(printedSize(text, svg).toFixed(2))] as const)
      .filter(([, size]) => size < limit - 0.05 || size > largest + 0.05);
    expect(wrong).toEqual([]);
  });
});
