import type { PedigreeNode, PedigreeEdge, CanvasData } from "./types";
import { NODE_GAP, GEN_GRID, NODE_SIZE } from "./types";
import { buildAdjacency, buildGenerations } from "./layout-shared";

export function computeAutoLayout(
  nodes: PedigreeNode[],
  edges: PedigreeEdge[]
): CanvasData {
  if (nodes.length === 0) {
    return { nodes: [], edges: [], annotations: [] };
  }

  // 1. Ensure all nodes have IDs
  const nodeMap = new Map<string, PedigreeNode>();
  nodes.forEach((n, idx) => {
    const id = n.id || `n_${idx + 1}`;
    nodeMap.set(id, { ...n, id });
  });

  // 2. Derive edges if missing
  const derivedEdges: PedigreeEdge[] = [...edges];
  const seenEdgeKeys = new Set<string>(
    edges.map((e) => `${e.type}:${e.sourceId}:${e.targetId}`)
  );

  nodeMap.forEach((n) => {
    if (n.paternalId && nodeMap.has(n.paternalId)) {
      const k = `parent-child:${n.paternalId}:${n.id}`;
      if (!seenEdgeKeys.has(k)) {
        derivedEdges.push({
          id: `e_${derivedEdges.length + 1}`,
          type: "parent-child",
          sourceId: n.paternalId,
          targetId: n.id,
        });
        seenEdgeKeys.add(k);
      }
    }
    if (n.maternalId && nodeMap.has(n.maternalId)) {
      const k = `parent-child:${n.maternalId}:${n.id}`;
      if (!seenEdgeKeys.has(k)) {
        derivedEdges.push({
          id: `e_${derivedEdges.length + 1}`,
          type: "parent-child",
          sourceId: n.maternalId,
          targetId: n.id,
        });
        seenEdgeKeys.add(k);
      }
    }
    if (n.paternalId && n.maternalId && nodeMap.has(n.paternalId) && nodeMap.has(n.maternalId)) {
      const k1 = `couple:${n.paternalId}:${n.maternalId}`;
      const k2 = `couple:${n.maternalId}:${n.paternalId}`;
      const k3 = `consanguinity:${n.paternalId}:${n.maternalId}`;
      const k4 = `consanguinity:${n.maternalId}:${n.paternalId}`;
      if (!seenEdgeKeys.has(k1) && !seenEdgeKeys.has(k2) && !seenEdgeKeys.has(k3) && !seenEdgeKeys.has(k4)) {
        derivedEdges.push({
          id: `e_${derivedEdges.length + 1}`,
          type: "couple",
          sourceId: n.paternalId,
          targetId: n.maternalId,
        });
        seenEdgeKeys.add(k1);
      }
    }
    if (n.spouseId && nodeMap.has(n.spouseId)) {
      const k1 = `couple:${n.id}:${n.spouseId}`;
      const k2 = `couple:${n.spouseId}:${n.id}`;
      if (!seenEdgeKeys.has(k1) && !seenEdgeKeys.has(k2)) {
        derivedEdges.push({
          id: `e_${derivedEdges.length + 1}`,
          type: "couple",
          sourceId: n.id,
          targetId: n.spouseId,
        });
        seenEdgeKeys.add(k1);
      }
    }
  });

  // 3. Compute topological generation numbers
  const genOf = buildGenerations(Array.from(nodeMap.values()), derivedEdges);
  const genGroups = new Map<number, PedigreeNode[]>();

  nodeMap.forEach((n) => {
    const gen = genOf.get(n.id) ?? (n.generation ? n.generation - 1 : 0);
    n.generation = gen + 1;
    if (!genGroups.has(gen)) genGroups.set(gen, []);
    genGroups.get(gen)!.push(n);
  });

  const sortedGens = Array.from(genGroups.keys()).sort((a, b) => a - b);
  const adj = buildAdjacency(Array.from(nodeMap.values()), derivedEdges);

  // 4. Assign positions row by row
  const startY = 80;
  const startX = 100;

  sortedGens.forEach((gen) => {
    const rowNodes = genGroups.get(gen)!;
    const y = startY + gen * GEN_GRID;

    // Group spouses together
    const visited = new Set<string>();
    const orderedNodes: PedigreeNode[] = [];

    rowNodes.forEach((node) => {
      if (visited.has(node.id)) return;
      visited.add(node.id);
      orderedNodes.push(node);

      // Add couple partners
      const partners = adj.couplesOf.get(node.id) ?? [];
      partners.forEach((pId) => {
        const partnerNode = nodeMap.get(pId);
        if (partnerNode && !visited.has(partnerNode.id) && genOf.get(partnerNode.id) === gen) {
          visited.add(partnerNode.id);
          orderedNodes.push(partnerNode);
        }
      });
    });

    orderedNodes.forEach((node, idx) => {
      node.x = startX + idx * NODE_GAP;
      node.y = y;
    });
  });

  return {
    nodes: Array.from(nodeMap.values()),
    edges: derivedEdges,
    annotations: [],
  };
}
