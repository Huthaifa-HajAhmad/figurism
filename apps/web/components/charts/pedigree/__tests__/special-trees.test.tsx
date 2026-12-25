import React from 'react';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PedigreeTree } from '../../renderers/PedigreeTree';
import { crossingsOfDrop } from '../crossings';
import { fitTree } from '../fit-tree';
import { drawFamily } from '../family-path';
import { describeTree } from '../tree-geometry';
import { DEFAULT_CANVAS_CONFIG, type CanvasData, type PedigreeAnnotation, type PedigreeEdge, type PedigreeNode, type People } from '@/lib/pedigree/types';

const person = (id: string, x: number, y: number, extra: Partial<PedigreeNode> = {}): PedigreeNode => ({
  id, type: 'male', x, y, label: id, age: '', affected: false, carrier: false, deceased: false, proband: false, ...extra,
});
const child = (sourceId: string, targetId: string, extra: Partial<PedigreeEdge> = {}): PedigreeEdge => ({
  id: `${sourceId}-${targetId}`, type: 'parent-child', sourceId, targetId, ...extra,
});
const note = (nodeId: string, position: PedigreeAnnotation['position'], text: string): PedigreeAnnotation => ({
  id: `${nodeId}${position}`, nodeId, text, position, fontSize: 12, color: '#111827',
});
const people = (nodes: PedigreeNode[], edges: PedigreeEdge[] = [], annotations: PedigreeAnnotation[] = []): People => ({
  nodes, edges, annotations, config: DEFAULT_CANVAS_CONFIG,
});
const COLUMN = { width: 336, height: 336 };
const draw = (canvasData: CanvasData, size = COLUMN) =>
  render(<PedigreeTree data={[]} config={{ canvasData }} styles={{}} {...size} />).container;

describe('the symbols of a tree', () => {
  const details = { age: '50y', condition: 'Long QT', genotype: 'wt' };
  /** One child in each generation. */
  const line = (generations: number) => people(
    Array.from({ length: generations }, (_, i) => person(`P${i}`, 100, 100 + i * 140, details)),
    Array.from({ length: generations - 1 }, (_, i) => child(`P${i}`, `P${i + 1}`))
  );

  it.each([
    ['one person', 1, { width: 120, height: 90 }, 20],
    ['eight generations in one journal column', 8, COLUMN, 7],
    ['eight generations in a small preview', 8, { width: 200, height: 150 }, 3.5],
  ])('do not shrink much to make place for larger labels: %s', (_name, generations, size, pixels) => {
    expect(fitTree(line(generations), size, {}, []).scale * DEFAULT_CANVAS_CONFIG.nodeSize).toBeGreaterThan(pixels);
  });
});

describe('the legend of a small figure', () => {
  const family: CanvasData = {
    nodes: [person('F', 100, 100, { stillbirth: true }), person('M', 220, 100)],
    edges: [{ id: 'c', type: 'consanguinity', sourceId: 'F', targetId: 'M' }],
  };

  it.each([80, 100, 120, 125])('breaks long names into lines at a width of %i pixels', (width) => {
    const items = [...draw(family, { width, height: 200 }).querySelectorAll('.pedigree-publication-legend > g')];
    const texts = items.map((item) => [...item.querySelectorAll(':scope > text tspan')].map((line) => line.textContent!));
    expect(texts.map((lines) => lines.join('').replace(/ /g, ''))).toEqual(['Male', 'Female', 'Consanguineous', 'Stillbirth(SB)']);
    expect(Math.max(...texts.flat().map((text) => text.length)) * 11 * 0.5 + 19).toBeLessThan(width);
  });

  it('shows a stillbirth with a smaller symbol than a person who died', () => {
    const container = draw({ nodes: [person('F', 100, 100, { stillbirth: true }), person('M', 220, 100, { deceased: true })], edges: [] });
    const sizeOf = (name: string) => {
      const item = [...container.querySelectorAll('.pedigree-publication-legend > g')].find((entry) => entry.textContent!.includes(name))!;
      return Number(item.querySelector('rect')!.getAttribute('width'));
    };
    expect(sizeOf('Stillbirth')).toBeLessThan(sizeOf('Deceased'));
  });
});

describe('notes', () => {
  it('keep whole words when the labels of a wide tree get larger', () => {
    const wide = people([person('F', 0, 100), person('M', 100, 100), person('Far', 2500, 100)], [], [note('F', 'below', 'Diagnosed with bilateral breast cancer')]);
    const { lines } = fitTree(wide, COLUMN, {}, []).notes[0];
    expect(lines.join(' ')).toBe('Diagnosed with bilateral breast cancer');
  });

  it('without text leave no white box behind', () => {
    const missing = { ...note('F', 'above', ''), text: undefined } as unknown as PedigreeAnnotation;
    const container = draw({ nodes: [person('F', 100, 100)], edges: [], annotations: [note('F', 'below', ' '), missing] });
    expect(container.querySelector('.pedigree-notes')!.children).toHaveLength(0);
  });

  it('above a twin stay below the point where the lines to the twins part', () => {
    const twin = { twinGroup: 't' };
    const { tree, notes } = fitTree(
      people([person('F', 160, 100), person('A', 120, 260), person('B', 200, 260)], [child('F', 'A', twin), child('F', 'B', twin)], [note('A', 'above', 'Note')]),
      { width: 692, height: 461 }, {}, []
    );
    expect(tree.families[0].barY + 16).toBeLessThan(notes[0].y);
  });
});

it('ignores a label size in the file, because the size follows from the figure', () => {
  const nodes = [person('A', 0, 100), person('B', 110, 100), person('Far', 2000, 100)];
  const font = (settings: CanvasData['settings']) => draw({ nodes, edges: [], settings }).querySelector('.pedigree-nodes text')!.getAttribute('font-size');
  expect(font({ config: { labelScale: 3 } })).toBe(font({}));
});

describe('the parents of a child', () => {
  const pair = [person('F', 100, 100), person('C', 100, 240)];

  it.each([
    ['listed twice', [child('F', 'C'), { ...child('F', 'C'), id: 'again' }]],
    ['listed with a person who is not in the tree', [child('F', 'C'), child('Ghost', 'C')]],
  ])('are read as one parent when one is %s', (_name, edges) => {
    const [family] = describeTree(people(pair, edges)).families;
    expect(family).toMatchObject({ parents: [{ id: 'F' }], startY: 122 });
    expect(draw({ nodes: pair, edges }).querySelectorAll('.label-background')).toHaveLength(1);
  });

  it('do not make other lines jump where there is no line', () => {
    const tree = describeTree(people([person('F', 100, 100), person('C', 300, 240), person('P', 200, 100), person('D', 200, 300)], [child('F', 'C'), child('P', 'D')]));
    const [family] = tree.families;
    expect(crossingsOfDrop(tree, 200, 122, 278)).toEqual([family.barY]);
  });
});

it('connects all identical triplets, in any order of the file', () => {
  const group = { twinGroup: 't', twinType: 'm' } as const;
  const tree = describeTree(people(
    [person('F', 200, 100), person('Middle', 200, 260), person('Left', 100, 260), person('Right', 300, 260)],
    ['Middle', 'Left', 'Right'].map((id) => child('F', id, group))
  ));
  expect(drawFamily(tree, tree.families[0])).toMatch(/M 150 [\d.]+ L 250 [\d.]+/);
});

it('a line that goes down jumps only over lines that are drawn', () => {
  const tree = describeTree(people(
    [person('F', 50, 100), person('M', 150, 100, { type: 'female' }), person('A', 300, 300), person('B', 400, 300), person('P', 200, 100), person('D', 200, 300)],
    [{ id: 'FM', type: 'consanguinity', sourceId: 'F', targetId: 'M' }, child('F', 'A'), child('M', 'A'), child('F', 'B'), child('M', 'B'), child('P', 'D')]
  ));
  const family = tree.families.find(({ stepY }) => stepY !== undefined)!;
  expect(family.barLeft).toBeGreaterThan(200);
  expect(crossingsOfDrop(tree, 200, 122, 278)).toEqual([family.stepY]);
});

it('"n = 1234" in a note stays together when the texts grow', () => {
  const tree = people([person('F', 0, 0), person('M', 100, 0), person('Far', 2500, 0)], [], [note('F', 'below', 'n = 1234')]);
  expect(fitTree(tree, COLUMN, {}, []).notes[0].lines).toEqual(['n = 1234']);
});
