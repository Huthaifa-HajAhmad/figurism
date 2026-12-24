import { describe, expect, it } from 'vitest';
import { clusterRows, treeSegments, type ClusterNode } from '../clustering';

const heights = (node: ClusterNode): number[] =>
  node.children ? [...node.children.flatMap(heights), node.height].sort((a, b) => a - b) : [];

// Heights calculated with SciPy 1.x: scipy.cluster.hierarchy.linkage(pdist(rows, distance), linkage).
const rows = [[1, 2, 3], [1.5, 2.2, 2.9], [8, 8, 1], [7, 9, 2], [4, 0, 6]];

describe('clusterRows', () => {
  it.each([
    ['euclidean', 'average', [0.547723, 1.732051, 4.620071, 9.493083]],
    ['euclidean', 'complete', [0.547723, 1.732051, 4.690416, 10.29563]],
    ['correlation', 'average', [0, 0.039231, 0.672673, 1.797095]],
    ['correlation', 'complete', [0, 0.039231, 0.672673, 1.907841]],
  ] as const)('matches SciPy for %s distance and %s linkage', (distance, linkage, expected) => {
    const tree = clusterRows(rows, distance, linkage)!;
    heights(tree).forEach((height, i) => expect(height).toBeCloseTo(expected[i], 5));
  });

  it('puts similar rows next to each other and keeps the order of the table where it can', () => {
    expect(clusterRows([[0], [10], [1], [11]], 'euclidean', 'average')!.leaves).toEqual([0, 2, 1, 3]);
  });

  it('compares rows only where both have a value, and never reads an empty cell as zero', () => {
    // Shared cells differ by 3 in one of two columns. Scaled to three columns: sqrt(9 * 3 / 2).
    const tree = clusterRows([[1, 5, null], [1, 8, 100]], 'euclidean', 'average')!;
    expect(tree.height).toBeCloseTo(Math.sqrt(13.5), 6);
  });

  it('gives no tree when two rows cannot be compared', () => {
    expect(clusterRows([[1, null], [null, 1]], 'euclidean', 'average')).toBeNull();
    // A row without any variation has no correlation with others.
    expect(clusterRows([[1, 1, 1], [1, 2, 3]], 'correlation', 'average')).toBeNull();
  });

  it('gives no tree for a single row', () => {
    expect(clusterRows([[1, 2]], 'euclidean', 'average')).toBeNull();
  });
});

describe('treeSegments', () => {
  it('draws each join as a bracket above the middle of its two branches', () => {
    const tree = clusterRows([[0], [1], [5]], 'euclidean', 'complete')!;
    // Rows 0 and 1 join at 1, and row 2 joins at 5. All heights are shares of the highest join.
    expect(treeSegments(tree)).toEqual([
      { x1: 1 / 6, y1: 0, x2: 1 / 6, y2: 0.2 },
      { x1: 0.5, y1: 0, x2: 0.5, y2: 0.2 },
      { x1: 1 / 6, y1: 0.2, x2: 0.5, y2: 0.2 },
      { x1: expect.closeTo(1 / 3, 6), y1: 0.2, x2: expect.closeTo(1 / 3, 6), y2: 1 },
      { x1: 5 / 6, y1: 0, x2: 5 / 6, y2: 1 },
      { x1: expect.closeTo(1 / 3, 6), y1: 1, x2: 5 / 6, y2: 1 },
    ]);
  });
});

it('has no tree when the distances are too large for a computer', () => {
  expect(clusterRows([[1e200, 1], [-1e200, 2], [3, 4]], 'euclidean', 'average')).toBeNull();
});
