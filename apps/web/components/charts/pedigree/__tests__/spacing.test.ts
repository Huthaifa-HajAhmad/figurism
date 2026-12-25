import { describe, expect, it } from 'vitest';
import { crossingsOfLoop } from '../crossings';
import { makeRoomForLabels } from '../label-room';
import { describeTree } from '../tree-geometry';
import { DEFAULT_CANVAS_CONFIG, type PedigreeEdge, type PedigreeNode } from '@/lib/pedigree/types';

const person = (id: string, x: number, y: number): PedigreeNode => ({
  id, type: 'male', x, y, label: id, age: '', affected: false, carrier: false, deceased: false, proband: false,
});
const couple = (sourceId: string, targetId: string): PedigreeEdge => ({ id: sourceId + targetId, type: 'couple', sourceId, targetId });
const childOf = (targetId: string, ...parentIds: string[]): PedigreeEdge[] =>
  parentIds.map((sourceId) => ({ id: sourceId + targetId, type: 'parent-child', sourceId, targetId }));
const family = (nodes: PedigreeNode[], edges: PedigreeEdge[]) => ({ nodes, edges, annotations: [], config: DEFAULT_CANVAS_CONFIG });

const [father, between, mother] = [person('F', 100, 100), person('B', 200, 100), person('M', 300, 100)];

describe('a couple with another person between them', () => {
  it('moves children down when they are too close to the parents, like for any other couple', () => {
    const edges = [couple('F', 'M'), ...childOf('C', 'F', 'M')];
    const heightOfChild = (...parents: PedigreeNode[]) =>
      makeRoomForLabels(family([...parents, person('C', 200, 140)], edges)).find(({ id }) => id === 'C')!.y;
    expect(heightOfChild(father, mother)).toBeGreaterThan(140);
    expect(heightOfChild(father, between, mother)).toBeGreaterThanOrEqual(heightOfChild(father, mother));
  });

  it('finds the line to the children, so that another couple line can jump over it', () => {
    const nodes = [person('X', 20, 100), father, between, mother, person('Y', 400, 100), person('C', 200, 300)];
    const tree = describeTree(family(nodes, [couple('X', 'Y'), couple('F', 'M'), ...childOf('C', 'F', 'M')]));
    const [outer, inner] = tree.loops;
    // The outer line runs below the inner one and crosses the line that goes down to the child.
    expect(outer.y).toBeGreaterThan(inner.y);
    expect(crossingsOfLoop(tree, outer)).toEqual([200]);
  });
});

it('keeps the distance to the generations below when one generation moves down', () => {
  const nodes = [father, mother, person('C', 200, 140), person('G', 200, 300)];
  const moved = makeRoomForLabels(family(nodes, [couple('F', 'M'), ...childOf('C', 'F', 'M'), ...childOf('G', 'C')]));
  const [child, grandchild] = moved.slice(2);
  expect(grandchild.y - child.y).toBeGreaterThanOrEqual(160);
});
