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
