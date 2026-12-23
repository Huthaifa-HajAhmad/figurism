import { describe, expect, it } from 'vitest';
import { computeCrossingXCoordinates } from '../canvasUtils';
import { computeFamilyChildYOffset } from '../SibshipGroup';
import type { PedigreeEdge, PedigreeNode } from '../types';

const person = (id: string, x: number, y: number): PedigreeNode => ({
  id, type: 'male', x, y, label: id, age: '', affected: false, carrier: false, deceased: false, proband: false,
});

const [father, between, mother] = [person('F', 100, 100), person('B', 200, 100), person('M', 300, 100)];
const child = person('C', 200, 140);

describe('a couple with another person between them', () => {
  it('moves children down when they are too close to the parents, like for any other couple', () => {
    const near = computeFamilyChildYOffset(['F', 'M'], ['C'], [father, mother, child], [], 44, false);
    const far = computeFamilyChildYOffset(['F', 'M'], ['C'], [father, between, mother, child], [], 44, false);
    expect(near.get('C')).toBeGreaterThan(0);
    expect(far.get('C')).toBeGreaterThanOrEqual(near.get('C')!);
  });

  it('finds the line to the children, so that another couple line can jump over it', () => {
    const edges: PedigreeEdge[] = [
      { id: 'loop', type: 'couple', sourceId: 'X', targetId: 'Y' },
      { id: 'couple', type: 'couple', sourceId: 'F', targetId: 'M' },
      { id: 'p1', type: 'parent-child', sourceId: 'F', targetId: 'C' },
      { id: 'p2', type: 'parent-child', sourceId: 'M', targetId: 'C' },
    ];
    const nodes = [person('X', 20, 100), father, between, mother, person('Y', 400, 100), person('C', 200, 300)];
    const crossings = [140, 160, 180, 200, 220].flatMap((y) => computeCrossingXCoordinates(edges[0], y, 20, 400, edges, nodes));
    expect(crossings).toContain(200);
  });
});
