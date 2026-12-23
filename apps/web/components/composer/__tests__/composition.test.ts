import { describe, expect, it } from 'vitest';
import type { CompositePanelSlot, SavedFigure } from '@/lib/figures/types';
import {
  assignPanel, createInitialComposition, createPanelFromFigure, removePanel, setCaptionNote, swapPanels,
} from '../composition';

const panel = (id: string, slotIndex: number, letter: string): CompositePanelSlot => ({
  id, slotIndex, letter, templateId: 'bar-chart', data: [], columnMappings: {}, styles: {},
});
const places = (panels: CompositePanelSlot[]) =>
  Object.fromEntries(panels.map(({ id, slotIndex, letter }) => [id, `${slotIndex}${letter}`]));

const first = panel('first', 0, 'A');
const second = panel('second', 1, 'B');

describe('assignPanel', () => {
  it('replaces only the panel in the same slot', () => {
    expect(places(assignPanel([first, second], panel('new', 1, 'B')))).toEqual({ first: '0A', new: '1B' });
  });

  it('fills an empty slot', () => {
    expect(places(assignPanel([first], panel('new', 3, 'D')))).toEqual({ first: '0A', new: '3D' });
  });
});

describe('removePanel', () => {
  it('leaves the other panels in their slots', () => {
    expect(places(removePanel([first, second], 0))).toEqual({ second: '1B' });
  });
});

describe('swapPanels', () => {
  it('exchanges the slots, and the letters follow the slots', () => {
    const third = panel('third', 2, 'C');
    expect(places(swapPanels([first, second, third], 0, 1))).toEqual({ first: '1B', second: '0A', third: '2C' });
  });

  it('moves a panel into an empty slot', () => {
    expect(places(swapPanels([first], 0, 2))).toEqual({ first: '2C' });
  });

  it('does not change the panels it received', () => {
    swapPanels([first, second], 0, 1);
    expect(places([first, second])).toEqual({ first: '0A', second: '1B' });
  });
});

describe('setCaptionNote', () => {
  it('changes the note of one panel', () => {
    const notes = setCaptionNote([first, second], 'second', 'Two groups').map((item) => item.captionNote);
    expect(notes).toEqual([undefined, 'Two groups']);
  });
});

describe('createPanelFromFigure', () => {
  it('takes over the table, the column choices and the styles of a saved figure', () => {
    const figure: SavedFigure = {
      id: 'f1', title: 'Expression', templateId: 'bar-chart', journalPreset: 'ajhg', createdAt: '', updatedAt: '',
      dataSnapshot: { headers: ['gene', 'level'], rows: [['TP53', 2]] },
      editorState: { columnMappings: { x: 'gene', y: 'level' }, styles: { fontSize: 9 }, zoom: 100 },
    };
    expect(createPanelFromFigure(figure, 2)).toMatchObject({
      slotIndex: 2, letter: 'C', figureId: 'f1', title: 'Expression', templateId: 'bar-chart',
      data: [{ gene: 'TP53', level: 2 }], columnMappings: { x: 'gene', y: 'level' }, styles: { fontSize: 9 }, annotations: [],
    });
  });
});

describe('createInitialComposition', () => {
  it('starts with two panels that are marked as examples', () => {
    const { panels } = createInitialComposition();
    expect(panels.map(({ templateId, slotIndex, letter }) => [templateId, slotIndex, letter])).toEqual([
      ['volcano-plot', 0, 'A'], ['box-plot', 1, 'B'],
    ]);
    expect(panels.every(({ title }) => title?.includes('example'))).toBe(true);
  });
});

describe('a saved family tree', () => {
  it('keeps its positions and relations in a panel', () => {
    const canvasData = { nodes: [], edges: [], annotations: [] };
    const figure: SavedFigure = {
      id: 'f', title: 'Family', templateId: 'pedigree-tree', journalPreset: 'ajhg', createdAt: '', updatedAt: '',
      dataSnapshot: { headers: [], rows: [], canvasData },
      editorState: { columnMappings: {}, styles: {}, zoom: 100 },
    };
    expect(createPanelFromFigure(figure, 0).canvasData).toBe(canvasData);
  });
});
