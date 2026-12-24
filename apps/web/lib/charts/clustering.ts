/** How different two rows are: by their values, or only by their pattern (1 - Pearson correlation). */
export type ClusterDistance = 'euclidean' | 'correlation';
/** The distance between two groups of rows: the mean of all pairs, or the pair that is furthest apart. */
export type ClusterLinkage = 'average' | 'complete';

export interface ClusterNode {
  /** The row numbers below this node, in the order in which they are drawn. */
  leaves: number[];
  /** The distance at which the two branches join. A single row has the height 0. */
  height: number;
  children?: [ClusterNode, ClusterNode];
}

type Values = (number | null)[];

/**
 * How different two rows are. Rows with empty cells are compared only by the columns that both have,
 * scaled up to all columns (as in R). NaN means that the two rows cannot be compared.
 * Plain loops without new lists are used here, because a large table needs millions of comparisons.
 */
function euclidean(a: Values, b: Values): number {
  let [sum, shared] = [0, 0];
  for (let i = 0; i < a.length; i++) {
    const [x, y] = [a[i], b[i]];
    if (x === null || y === null) continue;
    sum += (x - y) ** 2;
    shared++;
  }
  return shared === 0 ? NaN : Math.sqrt((sum * a.length) / shared);
}

function correlationDistance(a: Values, b: Values): number {
  let [sumA, sumB, shared] = [0, 0, 0];
  for (let i = 0; i < a.length; i++) {
    const [x, y] = [a[i], b[i]];
    if (x === null || y === null) continue;
    sumA += x;
    sumB += y;
    shared++;
  }
  let [together, spreadA, spreadB] = [0, 0, 0];
  for (let i = 0; i < a.length; i++) {
    const [x, y] = [a[i], b[i]];
    if (x === null || y === null) continue;
    together += (x - sumA / shared) * (y - sumB / shared);
    spreadA += (x - sumA / shared) ** 2;
    spreadB += (y - sumB / shared) ** 2;
  }
  return 1 - together / Math.sqrt(spreadA * spreadB);
}

/** All distances between rows, or null when two rows cannot be compared or their distance is too large for a computer. */
function distanceTable(rows: Values[], kind: ClusterDistance): Float64Array[] | null {
  const distanceBetween = kind === 'euclidean' ? euclidean : correlationDistance;
  const table = rows.map(() => new Float64Array(rows.length));
  for (let a = 0; a < rows.length; a++) {
    for (let b = 0; b < a; b++) {
      const distance = distanceBetween(rows[a], rows[b]);
      if (!Number.isFinite(distance)) return null;
      table[a][b] = table[b][a] = distance;
    }
  }
  return table;
}

/** The nearest other group. For equal distances it keeps "previous", so that the search always ends. */
function findNearest(distances: Float64Array, active: Set<number>, self: number, previous?: number): number {
  let nearest = previous;
  for (const other of active) {
    if (other === self) continue;
    if (nearest === undefined || distances[other] < distances[nearest]) nearest = other;
  }
  return nearest!;
}

function join(a: ClusterNode, b: ClusterNode, height: number): ClusterNode {
  // The branch with the earliest row of the table comes first.
  const children: [ClusterNode, ClusterNode] = Math.min(...a.leaves) < Math.min(...b.leaves) ? [a, b] : [b, a];
  return { leaves: [...children[0].leaves, ...children[1].leaves], height, children };
}

/**
 * Hierarchical clustering: the two closest groups are joined again and again until one tree is left.
 * It follows chains of nearest neighbours, which gives the same tree as comparing all pairs in every
 * step (for these two linkages), but is much faster for large tables.
 */
export function clusterRows(rows: Values[], distance: ClusterDistance, linkage: ClusterLinkage): ClusterNode | null {
  const distances = rows.length > 1 ? distanceTable(rows, distance) : null;
  if (!distances) return null;

  const nodes: ClusterNode[] = rows.map((_, index) => ({ leaves: [index], height: 0 }));
  const active = new Set(nodes.keys());
  const chain: number[] = [];
  while (active.size > 1) {
    if (chain.length === 0) chain.push(active.values().next().value!);
    const current = chain[chain.length - 1];
    const previous = chain[chain.length - 2];
    const nearest = findNearest(distances[current], active, current, previous);
    if (nearest !== previous) {
      chain.push(nearest);
      continue;
    }
    chain.length -= 2;
    const [sizeA, sizeB] = [nodes[current].leaves.length, nodes[previous].leaves.length];
    nodes[previous] = join(nodes[current], nodes[previous], distances[current][previous]);
    active.delete(current);
    for (const other of active) {
      const [a, b] = [distances[current][other], distances[previous][other]];
      const joined = linkage === 'complete' ? Math.max(a, b) : (sizeA * a + sizeB * b) / (sizeA + sizeB);
      distances[previous][other] = distances[other][previous] = joined;
    }
  }
  return nodes[active.values().next().value!];
}

/** One line of a cluster tree. x runs along the matrix and y away from it, both from 0 to 1. */
export interface TreeSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export function treeSegments(root: ClusterNode): TreeSegment[] {
  const segments: TreeSegment[] = [];
  const highest = root.height || 1;
  let drawnLeaves = 0;

  /** Adds the lines below a node and returns the position of the node along the matrix. */
  const place = (node: ClusterNode): number => {
    if (!node.children) return (drawnLeaves++ + 0.5) / root.leaves.length;
    const height = node.height / highest;
    const [left, right] = node.children.map((child) => {
      const x = place(child);
      segments.push({ x1: x, y1: child.height / highest, x2: x, y2: height });
      return x;
    });
    segments.push({ x1: left, y1: height, x2: right, y2: height });
    return (left + right) / 2;
  };
  place(root);
  return segments;
}
