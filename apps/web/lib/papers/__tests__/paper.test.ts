import { describe, expect, it } from 'vitest';
import { addFigure, createFigureOfChart, createPanel, createPaper, createPaperFigure, findChart, findUnsorted, moveFigure, sizeOf } from '../paper';
import { paperSchema } from '../schema';

const charts = ['a', 'b', 'c'].map((id) => ({ id, journalPreset: id === 'b' ? 'ajhg_2col' : 'ajhg' }));
const paper = addFigure(createPaper('One', 'ajhg'), createFigureOfChart(charts[0], 300));

describe('a paper', () => {
  it('starts with one empty figure, which the first chart replaces', () => {
    const empty = createPaper('New', 'gim');
    expect(empty.figures).toHaveLength(1);
    const one = addFigure(empty, createFigureOfChart(charts[0], 300));
    expect(one.figures).toHaveLength(1);
    expect(addFigure(one, createFigureOfChart(charts[1], 300)).figures.map(({ columns }) => columns)).toEqual(['one', 'two']);
    expect(paperSchema.safeParse(one).success).toBe(true);
  });

  it('gives a figure another number when it moves, and nothing moves out of the list', () => {
    const [first, second] = [createPaperFigure(), createPaperFigure()];
    expect(moveFigure([first, second], first.id, 1)).toEqual([second, first]);
    expect(moveFigure([first, second], first.id, -1)).toEqual([first, second]);
  });

  it('decides the printed size together with the columns of the figure', () => {
    expect([sizeOf('gim', { columns: 'one' }), sizeOf('gim', { columns: 'two' })]).toEqual(['gim', 'gim_2col']);
  });
});

describe('the charts of the user', () => {
  it('are unsorted until a figure of a paper shows them, also when that figure has a deleted chart', () => {
    expect(findUnsorted([paper], charts).map(({ id }) => id)).toEqual(['b', 'c']);
    const withDeleted = addFigure(paper, createPaperFigure({ panels: [createPanel(0, { chartId: 'gone' }), createPanel(1, { chartId: 'c' })] }));
    expect(findUnsorted([withDeleted], charts).map(({ id }) => id)).toEqual(['b']);
    expect(findUnsorted([], charts)).toEqual(charts);
  });

  it('know their paper and the number of their figure', () => {
    expect(findChart([createPaper('Empty', 'gim'), paper], 'a')).toMatchObject({ paper: { title: 'One' }, number: 1 });
    expect(findChart([paper], 'b')).toBeNull();
    expect(findChart([paper], undefined)).toBeNull();
  });
});
