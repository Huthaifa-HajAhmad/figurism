import React from 'react';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PedigreeTree } from '../../renderers/PedigreeTree';
import type { CanvasData, PedigreeNode } from '../types';

const person = (id: string, x: number, y: number, extra: Partial<PedigreeNode> = {}): PedigreeNode => ({
  id, type: 'male', x, y, label: id, age: '50y', condition: 'Long QT', genotype: 'wt',
  affected: false, carrier: false, deceased: false, proband: false, ...extra,
});

/** A couple with one child. A third person far to the right makes the tree wide. */
const wideFamily: CanvasData = {
  nodes: [person('F', 0, 100), person('M', 100, 100, { type: 'female' }), person('C', 50, 260), person('Far', 2040, 100)],
  edges: [
    { id: 'couple', type: 'couple', sourceId: 'F', targetId: 'M' },
    { id: 'p1', type: 'parent-child', sourceId: 'F', targetId: 'C' },
    { id: 'p2', type: 'parent-child', sourceId: 'M', targetId: 'C' },
  ],
  annotations: [{ id: 'a', nodeId: 'M', text: 'Below the labels', position: 'below' } as never],
};

const draw = () => render(<PedigreeTree data={[]} config={{ canvasData: wideFamily }} styles={{}} />).container;
const top = (element: Element) => Number(element.getAttribute('transform')!.match(/-?[\d.]+/g)![1]);
const lowestLabel = (element: Element) =>
  top(element) + Math.max(...[...element.querySelectorAll('text')].map((text) => Number(text.getAttribute('y'))));

describe('a family tree wider than the page, which is drawn with larger labels', () => {
  it('starts the bar to the children below the labels of the parents', () => {
    const container = draw();
    const mother = container.querySelector('[aria-label="female: M"]')!;
    const barYs = [...container.querySelectorAll('.pedigree-sibship-layer path')]
      .flatMap((path) => [...path.getAttribute('d')!.matchAll(/[ML] (-?[\d.]+) (-?[\d.]+)/g)])
      .map((match) => Number(match[2]))
      .filter((y) => y > 100);
    expect(Math.min(...barYs)).toBeGreaterThan(lowestLabel(mother));
  });

  it('puts notes below the labels', () => {
    const container = draw();
    const note = [...container.querySelectorAll('text')].find((text) => text.textContent === 'Below the labels')!;
    const noteTop = Number(note.getAttribute('y')) - 12;
    expect(noteTop).toBeGreaterThan(lowestLabel(container.querySelector('[aria-label="female: M"]')!));
  });
});

describe('long notes next to the first and the last person', () => {
  const long = 'Diagnosed with bilateral breast carcinoma at forty two';
  const note = (nodeId: string, position: string, text = long) => ({ id: nodeId + position, nodeId, text, position, fontSize: 12 }) as never;
  const family = (annotations: never[]): CanvasData => ({ nodes: [person('F', 100, 100), person('M', 220, 100)], edges: [], annotations });
  const drawNotes = (annotations: never[]) => {
    const { container } = render(<PedigreeTree data={[]} config={{ canvasData: family(annotations) }} styles={{}} />);
    const [left, top, width, height] = container.querySelector('svg')!.getAttribute('viewBox')!.split(' ').map(Number);
    return { container, left, top, right: left + width, bottom: top + height };
  };

  it('are inside the figure on all sides', () => {
    const { container, left, right, top, bottom } = drawNotes([note('F', 'left'), note('M', 'right'), ...Array.from({ length: 6 }, (_, i) => [note('F', 'above', `a${i}`), note('F', 'below', `b${i}`)]).flat()]);
    const notes = [...container.querySelectorAll('text')].filter((node) => node.textContent === long || /^[ab]\d$/.test(node.textContent!));
    expect(notes).toHaveLength(14);
    for (const node of notes) {
      const [x, y] = ['x', 'y'].map((name) => Number(node.getAttribute(name)));
      expect(x).toBeGreaterThan(left);
      expect(x + node.textContent!.length * 12 * 0.6).toBeLessThan(right);
      expect(y - 12).toBeGreaterThan(top);
      expect(y).toBeLessThan(bottom);
    }
    // The number of the generation stands to the left of the note.
    const generation = [...container.querySelectorAll('.generation-labels text')][0];
    expect(Number(generation.getAttribute('x')) + 10).toBeLessThan(Number(notes[0].getAttribute('x')));
  });

  it('do not change the size of a figure in which they already fit', () => {
    expect(drawNotes([note('M', 'right', 'dx 48')])).toMatchObject((({ left, right, top, bottom }) => ({ left, right, top, bottom }))(drawNotes([])));
  });
});
