import { describe, expect, it } from 'vitest';
import { createPanel, createPaperFigure, type PanelRef } from '@/lib/papers/paper';
import { savedChart } from '@/test/papers';
import { assignPanel, layOutFigure, removePanel, setCaptionNote, swapPanels } from '../composition';

const panel = (id: string, slotIndex: number): PanelRef => ({ id, slotIndex });
const places = (panels: PanelRef[]) => Object.fromEntries(panels.map(({ id, slotIndex }) => [id, slotIndex]));

const first = panel('first', 0);
const second = panel('second', 1);

it('a new panel replaces only the panel in the same slot', () => {
  expect(places(assignPanel([first, second], panel('new', 1)))).toEqual({ first: 0, new: 1 });
  expect(places(assignPanel([first], panel('new', 3)))).toEqual({ first: 0, new: 3 });
});

it('the other panels stay in their slots when one is removed', () => {
  expect(places(removePanel([first, second], 0))).toEqual({ second: 1 });
});

it('two panels change places, and a panel can also move into an empty slot', () => {
  expect(places(swapPanels([first, second, panel('third', 2)], 0, 1))).toEqual({ first: 1, second: 0, third: 2 });
  expect(places(swapPanels([first], 0, 2))).toEqual({ first: 2 });
  expect(places([first, second])).toEqual({ first: 0, second: 1 });
});

it('a note belongs to one panel', () => {
  expect(setCaptionNote([first, second], 'second', 'Two groups').map((item) => item.captionNote)).toEqual([undefined, 'Two groups']);
});

describe('layOutFigure', () => {
  const paper = { journal: 'ajhg', paletteId: null } as const;
  const figure = createPaperFigure({
    layoutGrid: '1x2',
    panels: [createPanel(2, { exampleId: 'heatmap' }), createPanel(1, { chartId: 'a' }), createPanel(0, { chartId: 'gone' })],
  });

  it('draws the saved chart with its own table and settings', () => {
    const chart = savedChart('a', { templateId: 'bar-chart', editorState: { columnMappings: { x: 'dose' }, styles: { fontSize: 9 }, zoom: 100 } });
    expect(layOutFigure(paper, figure, [chart]).visiblePanels).toMatchObject([
      { slotIndex: 1, letter: 'B', figureId: 'a', title: 'Chart a', data: [{ dose: 1, effect: 2 }, { dose: 3, effect: 4 }], columnMappings: { x: 'dose' }, styles: { fontSize: 9 } },
    ]);
  });

  it('says which charts do not exist any more, and how many panels the layout hides', () => {
    expect(layOutFigure(paper, figure, [savedChart('a')])).toMatchObject({ lostSlots: [0], hiddenCount: 1 });
  });

  it('has the width of the column that the journal prints', () => {
    const widthOf = (columns: 'one' | 'two') => Math.round(layOutFigure(paper, { ...figure, columns }, []).canvasWidth / (96 / 25.4));
    expect([widthOf('one'), widthOf('two')]).toEqual([85, 174]);
  });

  it('gives a chart the same table every time, so that it does not draw itself again', () => {
    const charts = [savedChart('a')];
    const [before, after] = ['', 'A note.'].map((captionNote) =>
      layOutFigure(paper, { ...figure, panels: figure.panels.map((item) => ({ ...item, captionNote })) }, charts).visiblePanels[0]
    );
    expect(after.data).toBe(before.data);
    expect(after.styles).toBe(before.styles);
  });

  it('keeps the positions of a family tree, and marks example data', () => {
    const canvasData = { nodes: [], edges: [], annotations: [] };
    const tree = savedChart('a', { templateId: 'pedigree-tree', dataSnapshot: { headers: [], rows: [], canvasData, isExample: true } });
    expect(layOutFigure(paper, figure, [tree]).visiblePanels[0]).toMatchObject({ canvasData, isExample: true, title: 'Chart a (example)' });
  });
});
