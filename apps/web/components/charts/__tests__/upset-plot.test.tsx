import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { Row } from '@/lib/charts/values';
import type { EditorStyles } from '@/lib/figures/types';
import { smallestText } from '@/lib/charts/print-scale';
import { textWidth } from '../chart-notes';
import { UpsetPlot } from '../renderers/UpsetPlot';

afterEach(cleanup);

const lists = (entries: Record<string, string>): Row[] => Object.entries(entries).flatMap(([list, genes]) => [...genes].map((gene) => ({ gene, list })));

function draw(data: Row[], styles?: EditorStyles, size = { width: 336, height: 320 }, journalPreset?: string) {
  const { container } = render(<UpsetPlot data={data} config={{ mappings: { item: 'gene', set: 'list' } }} styles={styles} {...size} journalPreset={journalPreset} />);
  const all = (selector: string) => [...container.querySelectorAll<SVGElement>(selector)];
  return {
    all, textsOf: (selector: string) => all(selector).map((node) => node.textContent), notes: all('.note').map((note) => note.dataset.text),
    message: container.querySelector('.message')?.textContent,
  };
}
const number = (element: Element, name: string) => Number(element.getAttribute(name));

/** The four sides of a mark or a text in the figure. jsdom cannot measure text, so its width is the guess that the chart makes. */
function boxOf(element: SVGElement) {
  const [, left, top] = /translate\(([-\d.]+),([-\d.]+)\)/.exec(element.closest('g[transform^="translate"]')!.getAttribute('transform')!)!.map(Number);
  const at = (name: string) => number(element, name);
  if (element.tagName === 'circle') return { left: left + at('cx') - at('r'), right: left + at('cx') + at('r'), top: top + at('cy') - at('r'), bottom: top + at('cy') + at('r') };
  if (element.tagName === 'rect') return { left: left + at('x'), right: left + at('x') + at('width'), top: top + at('y'), bottom: top + at('y') + at('height') };
  const width = textWidth([element.textContent!], at('font-size'));
  const start = { middle: width / 2, end: width, start: 0 }[element.getAttribute('text-anchor') ?? 'start']!;
  // A title that stands upright.
  if (element.getAttribute('transform')) return { left: left + at('y') - at('font-size'), right: left + at('y') + 3, top: top - at('x') - width / 2, bottom: top - at('x') + width / 2 };
  return { left: left + at('x') - start, right: left + at('x') - start + width, top: top + at('y') - at('font-size'), bottom: top + at('y') };
}
/** Three lists with many entries, written as one entry for each number. */
const large = (sizes: Record<string, number>): Row[] => Object.entries(sizes).flatMap(([list, count]) => Array.from({ length: count }, (_, i) => ({ gene: i, list })));
const manyLists = Array.from({ length: 12 }, (_, l) => ['a', `b${l}`].map((gene) => ({ gene, list: `List ${l + 1}` }))).flat();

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
    const { all, textsOf } = draw(data);
    const members = all('.member');
    // One mark for each list of each combination: 2 + 1 + 1 + 2 + 3.
    expect(members).toHaveLength(9);
    expect(all('.no-member')).toHaveLength(15 - 9);
    const first = all('.overlap-bar')[0];
    const center = number(first, 'x') + number(first, 'width') / 2;
    // The largest combination is in the two lists of the first and the second row, and its dots stand beside their names.
    const rowOf = (name: string) => number(all('.set-bar')[textsOf('.set-name').indexOf(name)], 'y') + number(all('.set-bar')[0], 'height') / 2;
    const dots = members.filter((mark) => Math.abs(number(mark, 'cx') - center) < 0.01).map((mark) => number(mark, 'cy'));
    expect(dots).toHaveLength(2);
    [rowOf('Early'), rowOf('Late')].forEach((place, i) => expect(dots[i]).toBeCloseTo(place));
    const line = all('.member-line')[0];
    expect([number(line, 'y1'), number(line, 'y2')]).toEqual(dots);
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

  describe.each([[{ width: 336, height: 320 }], [{ width: 220, height: 200 }], [{ width: 500, height: 420 }]])('in a figure of %o', (size) => {
    it.each([
      ['short lists', data, undefined],
      ['short lists for a journal with large text', data, 'ajhg'],
      ['a long column name', data.map(({ gene, list }) => ({ gene_symbol: gene, list })), 'ajhg'],
      ['large lists', large({ A: 7000, B: 5000, C: 1000 }), undefined],
      ['many lists', manyLists, undefined],
      ['long names of lists', lists({ 'Long treatment condition A': 'abcdef', 'Long treatment condition B': 'cdefg', 'Long treatment condition C': 'fgh' }), 'ajhg'],
    ])('keeps everything inside and readable: %s', (_name, rows, journal) => {
      const { container } = render(<UpsetPlot data={rows} config={{ mappings: { item: Object.keys(rows[0])[0], set: 'list' } }} {...size} journalPreset={journal} />);
      const all = (selector: string) => [...container.querySelectorAll<SVGElement>(selector)];
      if (container.querySelector('.message')) return expect(container.querySelector('.message')!.textContent).toMatch(/lists need a larger panel/);
      const [, , width, height] = container.querySelector('svg')!.getAttribute('viewBox')!.split(' ').map(Number);
      for (const element of all('.overlap-bar, .overlap-count, .member, .no-member, .set-bar, .set-size, .size-title, .axis-title')) {
        const box = boxOf(element);
        expect(box.left, element.outerHTML).toBeGreaterThanOrEqual(0);
        expect(box.top, element.outerHTML).toBeGreaterThanOrEqual(0);
        expect(box.right, element.outerHTML).toBeLessThanOrEqual(width);
        expect(box.bottom, element.outerHTML).toBeLessThanOrEqual(height);
      }
      const [yTitle, xTitle] = all('.axis-title').map(boxOf);
      expect(Math.max(...all('.member').map((dot) => boxOf(dot).bottom))).toBeLessThan(xTitle.top);
      expect(number(all('.axis-title')[0], 'font-size')).toBeGreaterThanOrEqual(smallestText(journal));
      // The numbers of the axis stand beside its title, and not on each other.
      const ticks = all('.y-axis .tick').map((tick) => ({ y: Number(/,([-\d.]+)/.exec(tick.getAttribute('transform')!)![1]), text: tick.textContent! }));
      const plotLeft = Number(/translate\(([-\d.]+)/.exec(all('g[transform]')[0].getAttribute('transform')!)![1]);
      expect(plotLeft - 9 - textWidth(ticks.map(({ text }) => text))).toBeGreaterThanOrEqual(yTitle.right);
      ticks.slice(1).forEach(({ y }, i) => expect(Math.abs(y - ticks[i].y)).toBeGreaterThanOrEqual(11));
      expect(Math.max(...all('.set-bar').map((bar) => number(bar, 'width')))).toBeGreaterThanOrEqual(15);
    });
  });

  it('keeps the title of the list sizes inside a narrow figure with a wide margin', () => {
    const names = lists({ 'Long treatment condition A': 'abcdef', 'Long treatment condition B': 'bcdef' });
    const { all, message } = draw(names, { marginRight: 60 }, { width: 158, height: 320 });
    if (!message) expect(boxOf(all('.size-title')[0]).right).toBeLessThanOrEqual(158);
  });

  it.each([[314, 314], [220, 200], [600, 400]])('keeps the title of the combinations inside a figure of %i × %i', (width, height) => {
    const rows = data.map(({ gene, list }) => ({ gene, experimental_condition_of_the_study: list }));
    const { container } = render(<UpsetPlot data={rows} config={{ mappings: { item: 'gene', set: 'experimental_condition_of_the_study' } }} width={width} height={height} />);
    const title = [...container.querySelectorAll<SVGElement>('.axis-title')].at(-1)!;
    const [, , right] = container.querySelector('svg')!.getAttribute('viewBox')!.split(' ').map(Number);
    expect(title.textContent).toMatch(/^Combinations/);
    expect(boxOf(title).left).toBeGreaterThanOrEqual(0);
    expect(boxOf(title).right).toBeLessThanOrEqual(right);
  });

  it('draws a few lists also in a small panel of a paper', () => {
    const four = lists({ A: 'abcdef', B: 'cdefg', C: 'fgh', D: 'ah' });
    expect(draw(four, undefined, { width: 220, height: 200 }).message).toBeUndefined();
  });

  it('asks for a larger panel when the lists have no room', () => {
    expect(draw(manyLists, undefined, { width: 220, height: 180 }).message).toBe('12 lists need a larger panel.');
    cleanup();
    expect(draw(manyLists).message).toBeUndefined();
  });

  it('counts all names that lost their end, also after the note took its room', () => {
    const three = lists({ 'A very long list name that definitely needs three or more lines to wrap completely': 'abcd', 'Two line list name with 32 chars': 'bcd', 'Another two line list name 32 ch': 'cde' });
    for (let height = 200; height <= 340; height += 10) {
      const { textsOf, notes, message } = draw(three, undefined, { width: 336, height });
      const count = textsOf('.set-name').filter((name) => name!.endsWith('…')).length;
      if (!message) expect(notes.find((note) => note!.includes('shortened'))?.split(' ')[0]).toBe(count > 0 ? String(count) : undefined);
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
