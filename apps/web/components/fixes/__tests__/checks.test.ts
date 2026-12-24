import { describe, expect, it, vi } from 'vitest';
import { checkFigure, isRawName, type FigureContext } from '../checks';
import type { DrawingFacts } from '../read-drawing';

const spot = { x: 0, y: 0, side: 'above' } as const;
const good: DrawingFacts = {
  message: null, notes: [], axisTitles: [{ axis: 'x', text: 'Age (years)', spot }], markCount: 4, hasNames: true, covering: [],
  smallestText: { points: 7.5, spot }, cutOff: [],
};
const context: FigureContext = { isExample: false, headers: ['age', 'dose_mg'], rowCount: 4, width: 89, journalPreset: 'nature_genetics' };
const tools = { showPart: vi.fn(), writeAxisTitle: vi.fn(), setAxisTitle: vi.fn(), showLeftOut: vi.fn(), moveNames: vi.fn(), uploadData: vi.fn() };

const check = (facts: Partial<DrawingFacts> = {}, more: Partial<FigureContext> = {}) => checkFigure({ ...good, ...facts }, { ...context, ...more }, tools);
const open = (...args: Parameters<typeof check>) => check(...args).filter(({ isOk }) => !isOk);

describe('the checks of a figure', () => {
  it('finds nothing to repair in a good figure', () => {
    expect(open()).toEqual([]);
    expect(check().find(({ id }) => id === 'width')!.text).toBe('89 mm, one column');
  });

  it('asks for real data and for missing columns, and then checks nothing else in the empty drawing', () => {
    expect(open({}, { isExample: true }).map(({ id }) => id)).toEqual(['example']);
    expect(open({ message: 'Choose the columns.', cutOff: [{ text: 'a', spot }] }).map(({ id, text }) => [id, text])).toEqual([['columns', 'Choose the columns.']]);
  });

  it('offers a readable title for the name of a column when it can write one', () => {
    const titled = (text: string) => open({ axisTitles: [{ axis: 'y', text, spot }] }, { headers: [text] })[0].actions!;
    const actions = titled('tumor_volume_mm3');
    expect(actions.map(({ label }) => label)).toEqual(['Use “Tumor volume (mm³)”', 'Write a name']);
    actions[0].run();
    expect(tools.setAxisTitle).toHaveBeenCalledWith('y', 'Tumor volume (mm³)');
    expect(titled('xq_level').map(({ label }) => label)).toEqual(['Write a name']);
  });

  it('accepts rows without a mark only when the figure mentions them, and shows them in both cases', () => {
    const [silent] = open({ markCount: 2 });
    expect(silent.text).toBe('2 rows are not in the figure, and the figure does not say so.');
    silent.actions![0].run();
    expect(tools.showLeftOut).toHaveBeenCalled();
    const said = check({ markCount: 3, notes: ['1 row without a usable value in "p" is left out'] }).find(({ id }) => id === 'rows')!;
    expect(said).toMatchObject({ isOk: true, text: '1 row is not in the figure, and the figure says so.' });
    expect(said.actions).toHaveLength(1);
    const outside = check({ markCount: 3, notes: ['1 value lies outside the y axis'] }).find(({ id }) => id === 'rows')!;
    expect(outside).toMatchObject({ isOk: true, text: '1 row is not in the figure, and the figure says so.' });
    // A box or a mean stands for many rows, so the number of marks says nothing there.
    expect(open({ markCount: 0 })).toEqual([]);
  });

  it('names the texts that cover something, and moves those that have a free place', () => {
    const move = { owner: { name: 'IL6' }, offset: [10, -20] as [number, number], width: 20 };
    const [names] = open({ covering: [{ text: 'IL6', spot, move }, { text: 'LOX', spot, move: null }] });
    expect(names.text).toContain('IL6 and LOX cover');
    names.actions![0].run();
    expect(tools.moveNames).toHaveBeenCalledWith([move]);
    expect(open({ covering: [{ text: 'LOX', spot, move: null }] })[0].actions).toEqual([]);
  });

  it('says nothing about marks that it cannot measure', () => {
    const textOf = (facts: Partial<DrawingFacts>) => check(facts).find(({ id }) => id === 'names')!.text;
    expect(textOf({})).toBe('No name covers a mark or another text.');
    expect(textOf({ markCount: 0 })).toBe('No name covers another text.');
  });

  it('wants an axis title for readers only where the title is the name of a column', () => {
    expect(open({ axisTitles: [{ axis: 'y', text: 'dose_mg', spot }] })[0].id).toBe('axis-y');
    // The chart or the user wrote this title. It is not a column.
    expect(open({ axisTitles: [{ axis: 'y', text: 'other_name', spot }] })).toEqual([]);
    expect(['log2FoldChange', 'dose_mg'].every(isRawName)).toBe(true);
    expect(['age', 'mRNA', 'pH', 'Tumor size (mm)', 'p'].some(isRawName)).toBe(false);
  });

  it('reports small texts and texts outside the page', () => {
    expect(open({ smallestText: { points: 4.96, spot }, cutOff: [{ text: 'Control', spot }, { text: 'Drug', spot }] }).map(({ text }) => text)).toEqual([
      '"Control" and 1 more are cut off at the edge.',
      'The smallest text is 4.9 pt. The limit of Nature journals is 5 pt.',
    ]);
  });

  it('compares the smallest text with the limit of the chosen journal', () => {
    const textSize = (points: number, journalPreset: string) => check({ smallestText: { points, spot } }, { journalPreset }).find(({ id }) => id === 'text-size')!;
    expect(textSize(6.4, 'ajhg_2col')).toMatchObject({ isOk: false, text: 'The smallest text is 6.4 pt. The limit of AJHG is 8 pt.' });
    expect(textSize(6.4, 'gim').isOk).toBe(false);
    expect(textSize(6.4, 'nature_genetics')).toMatchObject({ isOk: true, text: 'The smallest text is 6.4 pt. The limit of Nature journals is 5 pt.' });
    // A browser rounds the width of a drawing, so a text of 8 pt is measured a little smaller.
    expect(textSize(7.997, 'bmc')).toMatchObject({ isOk: true, text: 'The smallest text is 8.0 pt. The limit of BMC journals is 8 pt.' });
    expect(textSize(7.96, 'bmc').isOk).toBe(false);
  });
});
