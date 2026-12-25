import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { Row } from '@/lib/charts/values';
import type { EditorStyles } from '@/lib/figures/types';
import { UpsetPlot } from '../renderers/UpsetPlot';

afterEach(cleanup);

const lists = (entries: Record<string, string>): Row[] => Object.entries(entries).flatMap(([list, genes]) => [...genes].map((gene) => ({ gene, list })));

function draw(data: Row[], styles?: EditorStyles, size = { width: 336, height: 320 }) {
  const { container } = render(<UpsetPlot data={data} config={{ mappings: { item: 'gene', set: 'list' } }} styles={styles} {...size} />);
  const all = (selector: string) => [...container.querySelectorAll<SVGElement>(selector)];
  return {
    all, textsOf: (selector: string) => all(selector).map((node) => node.textContent), notes: all('.note').map((note) => note.dataset.text),
    message: container.querySelector('.message')?.textContent,
  };
}
const number = (element: Element, name: string) => Number(element.getAttribute(name));

describe('UpsetPlot', () => {
  const data = lists({ Early: 'abcdef', Late: 'cdefg', Both: 'fgh' });

  it('draws a bar with its number for each combination, the largest first', () => {
    const { all, textsOf } = draw(data);
    expect(textsOf('.overlap-count')).toEqual(['3', '2', '1', '1', '1']);
    const heights = all('.overlap-bar').map((bar) => number(bar, 'height'));
    expect(heights[0] / heights[1]).toBeCloseTo(1.5);
    expect(heights[1] / heights[2]).toBeCloseTo(2);
    // Entries are counted, so the axis has only whole numbers.
    expect(textsOf('.y-axis .tick')).toEqual(['0', '1', '2', '3']);
  });

  it('marks the lists of each combination below its bar', () => {
    const { all } = draw(data);
    const members = all('.member');
    // One mark for each list of each combination: 2 + 1 + 1 + 2 + 3.
    expect(members).toHaveLength(9);
    expect(all('.no-member')).toHaveLength(15 - 9);
    const first = all('.overlap-bar')[0];
    const center = number(first, 'x') + number(first, 'width') / 2;
    expect(members.filter((mark) => Math.abs(number(mark, 'cx') - center) < 0.01)).toHaveLength(2);
    // A line connects several lists.
    expect(all('.member-line')).toHaveLength(3);
  });

  it('shows the size of every list', () => {
    const { all, textsOf } = draw(data);
    expect(textsOf('.set-size')).toEqual(['6', '5', '3']);
    const widths = all('.set-bar').map((bar) => number(bar, 'width'));
    expect(widths[0] / widths[2]).toBeCloseTo(2);
    expect(textsOf('.set-name')).toEqual(['Early', 'Late', 'Both']);
  });

  it('says how the entries are counted', () => {
    expect(draw(data).notes).toContain('Each entry of "gene" counts once, in the exact combination of its lists');
  });

  it('leaves out small combinations without room, and says how many', () => {
    const many = Array.from({ length: 255 }, (_, i) => [...(i + 1).toString(2).padStart(8, '0')].flatMap((bit, s) => (bit === '1' ? [{ gene: `g${i}`, list: `List ${s}` }] : []))).flat();
    const { all, notes } = draw(many, { maxOverlaps: 500 });
    const shown = all('.overlap-bar').length;
    expect(shown).toBeLessThan(40);
    expect(shown).toBeGreaterThan(5);
    expect(notes.some((note) => note!.startsWith(`${255 - shown} of 255 combinations are left out`))).toBe(true);
    cleanup();
    expect(draw(many, { maxOverlaps: 4 }).all('.overlap-bar')).toHaveLength(4);
  });

  it('keeps all marks inside the figure, and the bars above the lists', () => {
    const long = lists({ 'Genes that are higher after the treatment with the drug': 'abcdef', 'Lower genes': 'cdefg' });
    for (const size of [{ width: 336, height: 320 }, { width: 220, height: 180 }, { width: 700, height: 420 }]) {
      const { all } = draw(long, undefined, size);
      const lowestBar = Math.max(...all('.overlap-bar').map((bar) => number(bar, 'y') + number(bar, 'height')));
      expect(Math.min(...all('.member').map((mark) => number(mark, 'cy') - number(mark, 'r')))).toBeGreaterThan(lowestBar);
      expect(Math.min(...all('.overlap-bar').map((bar) => number(bar, 'height')))).toBeGreaterThan(0);
      cleanup();
    }
  });

  it('says when a name of a list has no room', () => {
    const long = lists({ ['A very long name of a list of genes with many words '.repeat(4)]: 'abcdef', Late: 'cdefg' });
    expect(draw(long).notes).toContain('1 name is shortened, because the rows are too low');
  });

  it('explains what is missing instead of drawing an empty chart', () => {
    expect(draw(lists({ A: 'abc' })).message).toBe('An overlap needs at least two lists. "list" names only one.');
    cleanup();
    expect(draw(Array.from({ length: 30 }, (_, i) => ({ gene: 'a', list: `L${i}` }))).message).toBe('Choose another column for the lists: "list" names 30, and at most 12 fit below each other.');
    cleanup();
    expect(draw([{ gene: '', list: '' }]).message).toBe('No row has a name in "gene" and in "list".');
    cleanup();
    expect(draw([{ other: 1 }]).message).toBe('Choose the columns for the entries, such as genes, and for the lists that they are in.');
  });
});
