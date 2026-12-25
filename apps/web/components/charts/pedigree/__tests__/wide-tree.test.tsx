import React from 'react';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { getTemplateDefaultData } from '@/lib/sample-data/template-defaults';
import type { FigureAnnotation } from '@/lib/figures/types';
import { PedigreeTree } from '../../renderers/PedigreeTree';
import type { CanvasData, PedigreeAnnotation, PedigreeNode } from '@/lib/pedigree/types';

/** 5 pt, the smallest text that Nature Genetics prints, in pixels. */
const FIVE_POINTS = 5 * (96 / 72);
const COLUMN = { width: 336, height: 336 };

const person = (id: string, x: number, y: number, extra: Partial<PedigreeNode> = {}): PedigreeNode => ({
  id, type: 'male', x, y, label: id, age: '50y', condition: 'Long QT', genotype: 'wt',
  affected: false, carrier: false, deceased: false, proband: false, ...extra,
});
const note = (nodeId: string, position: PedigreeAnnotation['position'], text: string): PedigreeAnnotation => ({
  id: `${nodeId}${position}${text}`, nodeId, text, position, fontSize: 12, color: '#111827',
});

const draw = (canvasData: CanvasData, size = { width: 692, height: 461 }, annotations: FigureAnnotation[] = [], styles = {}) =>
  render(<PedigreeTree data={[]} config={{ canvasData, title: 'Family' }} styles={styles} annotations={annotations} {...size} />).container;

const numbers = (element: Element, name = 'transform') => element.getAttribute(name)!.match(/-?[\d.]+/g)!.map(Number);
/** The tree is drawn in its own units. This gives the factor between a unit and a pixel, and the place of the tree. */
const placeOfTree = (container: HTMLElement) => {
  const [x, y, scale] = numbers(container.querySelector('.pedigree-tree')!);
  return { x, y, scale };
};
const smallestText = (container: HTMLElement) =>
  Math.min(...[...container.querySelectorAll('.pedigree-tree text')].map((text) => Number(text.getAttribute('font-size')))) * placeOfTree(container).scale;
const lowestLabel = (element: Element) =>
  numbers(element)[1] + Math.max(...[...element.querySelectorAll('text')].map((text) => Number(text.getAttribute('y'))));

/** A couple with one child. A third person far to the right makes the tree wide. */
const wideFamily: CanvasData = {
  nodes: [person('F', 0, 100), person('M', 140, 100, { type: 'female' }), person('C', 70, 260), person('Far', 2040, 100)],
  edges: [
    { id: 'couple', type: 'couple', sourceId: 'F', targetId: 'M' },
    { id: 'p1', type: 'parent-child', sourceId: 'F', targetId: 'C' },
    { id: 'p2', type: 'parent-child', sourceId: 'M', targetId: 'C' },
  ],
  annotations: [note('M', 'below', 'Below')],
};

describe('a family tree that is much wider than the figure', () => {
  it('has labels that are large enough to print', () => {
    expect(smallestText(draw(wideFamily))).toBeGreaterThanOrEqual(FIVE_POINTS);
  });

  it('starts the bar to the children below the labels and notes of the parents', () => {
    const container = draw(wideFamily);
    const barYs = [...container.querySelectorAll('.pedigree-sibship-layer path')]
      .flatMap((path) => [...path.getAttribute('d')!.matchAll(/[ML] (-?[\d.]+) (-?[\d.]+)/g)])
      .map((match) => Number(match[2]))
      .filter((y) => y > 100);
    const noteY = Number(container.querySelector('.pedigree-notes tspan')!.getAttribute('y'));
    expect(noteY).toBeGreaterThan(lowestLabel(container.querySelector('[aria-label="female: M"]')!));
    expect(Math.min(...barYs)).toBeGreaterThan(noteY);
  });

  it('does not enlarge labels until they cover each other', () => {
    const names = Array.from({ length: 20 }, (_, i) => person(`Person ${i} of the family`, 100 + i * 150, 100, { condition: undefined }));
    const container = draw({ nodes: names, edges: [] });
    const widest = Math.max(...[...container.querySelectorAll('.pedigree-nodes text')].map((text) => text.textContent!.length * Number(text.getAttribute('font-size')) * 0.55));
    expect(widest).toBeLessThanOrEqual(150);
  });
});

it('the example tree has printable labels in one journal column', () => {
  const data = getTemplateDefaultData('pedigree-tree');
  const mappings = Object.fromEntries(Object.keys(data[1]!).map((key) => [key, key]));
  const { container } = render(<PedigreeTree data={data} config={{ title: 'Family', mappings }} styles={{}} {...COLUMN} />);
  expect(smallestText(container)).toBeGreaterThanOrEqual(FIVE_POINTS);
});

describe('long notes next to a person', () => {
  const long = 'Diagnosed with bilateral breast carcinoma at forty two, no further tests';
  const family = (annotations: PedigreeAnnotation[]): CanvasData => ({ nodes: [person('F', 100, 100), person('M', 220, 100)], edges: [], annotations });

  it('get several lines, so that the tree keeps its size', () => {
    const withNote = draw(family([note('M', 'right', long)]));
    expect(placeOfTree(withNote).scale).toBe(placeOfTree(draw(family([]))).scale);
    const lines = [...withNote.querySelectorAll('.pedigree-notes tspan')];
    expect(lines.length).toBeGreaterThan(2);
    expect(lines.map((line) => line.textContent).join(' ')).toBe(long);
  });

  it('keep the line breaks of the file', () => {
    const lines = draw(family([note('M', 'right', 'BRCA1\nBRCA2')])).querySelectorAll('.pedigree-notes tspan');
    expect([...lines].map((line) => line.textContent)).toEqual(['BRCA1', 'BRCA2']);
  });

  it('are inside the figure on all sides', () => {
    const short = Array.from({ length: 6 }, (_, i) => [note('F', 'above', `a${i}`), note('F', 'below', `b${i}`)]).flat();
    const container = draw(family([note('F', 'left', long), note('M', 'right', long), ...short]), COLUMN);
    const { x, y, scale } = placeOfTree(container);
    const lines = [...container.querySelectorAll('.pedigree-notes tspan')];
    expect(lines.length).toBeGreaterThan(14);
    for (const line of lines) {
      const fontSize = Number(line.parentElement!.getAttribute('font-size'));
      const [left, bottom] = ['x', 'y'].map((name) => Number(line.getAttribute(name)));
      expect(x + left * scale).toBeGreaterThan(0);
      expect(x + (left + line.textContent!.length * fontSize * 0.6) * scale).toBeLessThan(COLUMN.width);
      expect(y + (bottom - fontSize) * scale).toBeGreaterThan(0);
      expect(y + bottom * scale).toBeLessThan(COLUMN.height);
    }
    // The number of the generation stands to the left of the note.
    const generation = container.querySelector('.generation-labels text')!;
    expect(Number(generation.getAttribute('x')) + 10).toBeLessThan(Math.min(...lines.map((line) => Number(line.getAttribute('x')))));
  });

  it('above a child stay below the bar that connects the children', () => {
    const container = draw({ ...wideFamily, annotations: [note('C', 'above', long)] });
    const noteTop = Number(container.querySelector('.pedigree-notes rect')!.getAttribute('y'));
    const child = numbers(container.querySelector('[aria-label="male: C"]')!)[1];
    expect(noteTop).toBeGreaterThan(lowestLabel(container.querySelector('[aria-label="female: M"]')!));
    expect(noteTop).toBeLessThan(child);
  });
});

describe('the texts around a family tree', () => {
  const label = { id: 't', type: 'text', text: 'Added in the editor', xPercent: 50, yPercent: 90 } as const;
  const family: CanvasData = { nodes: [person('F', 100, 100)], edges: [], annotations: [note('F', 'right', 'From the file')] };

  it('hold the label of the editor at the place that the user chose, also for a tree from a file', () => {
    const texts = [...draw(family, COLUMN, [label], { showLegend: false }).querySelectorAll('text')];
    expect(texts.map((text) => text.textContent)).toContain('From the file');
    const added = texts.find((text) => text.textContent === label.text)!;
    const frame = numbers(added.closest('g[transform]')!);
    expect(frame[0] + Number(added.getAttribute('x'))).toBeCloseTo(COLUMN.width / 2, -1);
    expect(frame[1] + Number(added.getAttribute('y'))).toBeGreaterThan(COLUMN.height * 0.8);
  });

  it('have the same size in every figure, like the title of the other charts', () => {
    const title = (size: typeof COLUMN) => [...draw(wideFamily, size).querySelectorAll('text')].find((text) => text.textContent === 'Family')!;
    expect(title(COLUMN).getAttribute('font-size')).toBe('12');
    expect(title({ width: 692, height: 461 }).getAttribute('font-size')).toBe('12');
    expect(title(COLUMN).closest('.pedigree-tree')).toBeNull();
  });
});

it('a line that runs below other people does not cross the names of the couple', () => {
  const container = draw({
    nodes: [person('F', 100, 100), person('B', 200, 100), person('M', 300, 100)],
    edges: [{ id: 'couple', type: 'couple', sourceId: 'F', targetId: 'M' }],
  });
  const covered = [...container.querySelectorAll('.label-background')].map((rect) => rect.parentElement!.getAttribute('aria-label'));
  expect(covered).toEqual(['male: F', 'male: M']);
});
