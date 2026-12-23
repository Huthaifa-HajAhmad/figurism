import { NODE_GAP, NODE_SIZE, GEN_GRID } from "./types";
import type { PedigreeNode, PedigreeEdge } from "./types";

export const ROW_TOLERANCE = GEN_GRID / 2; // 60px

export interface AdjacencyMaps {
  childrenOf: Map<string, string[]>;
  parentsOf: Map<string, string[]>;
  couplesOf: Map<string, string[]>;
  twinsOf: Map<string, string[]>;
  twinTypeOf: Map<string, "m" | "d" | undefined>;
  twinGroupOf: Map<string, string | undefined>;
}

export interface FamilyGroup {
  parentIds: string[];
  childIds: string[];
}

/**
 * Standardized family grouping helper to avoid duplication.
 */
export function groupFamiliesByParents(parentsMap: Map<string, string[]>): FamilyGroup[] {
  const families = new Map<string, { parentIds: string[]; childIds: string[] }>();
  for (const [childId, pIds] of parentsMap.entries()) {
    if (pIds.length === 0) continue;
    const key = [...pIds].sort().join("_");
    if (!families.has(key)) {
      families.set(key, { parentIds: [...pIds].sort(), childIds: [] });
    }
    families.get(key)!.childIds.push(childId);
  }
  return Array.from(families.values());
}

/**
 * Builds static adjacency maps from a set of nodes and edges.
 */
export function buildAdjacency(nodes: Array<{ id: string }>, edges: PedigreeEdge[]): AdjacencyMaps {
  const nodeIds = new Set(nodes.map((n) => n.id));
  const childrenOf = new Map<string, string[]>();
  const parentsOf = new Map<string, string[]>();
  const couplesOf = new Map<string, string[]>();
  const twinsOf = new Map<string, string[]>();
  const twinTypeOf = new Map<string, "m" | "d" | undefined>();
  const twinGroupOf = new Map<string, string | undefined>();

  for (const n of nodes) {
    childrenOf.set(n.id, []);
    parentsOf.set(n.id, []);
    couplesOf.set(n.id, []);
    twinsOf.set(n.id, []);
  }

  const seenEdges = new Set<string>();
  const twinGroupMap = new Map<string, { group: string; type?: "m" | "d" }>();

  for (const e of edges) {
    if (!nodeIds.has(e.sourceId) || !nodeIds.has(e.targetId)) continue;
    if (e.sourceId === e.targetId) continue; // Skip self-loops

    const edgeKey = `${e.type}:${e.sourceId}:${e.targetId}`;
    if (seenEdges.has(edgeKey)) continue; // Skip duplicate edges
    seenEdges.add(edgeKey);

    if (e.type === "parent-child") {
      const kids = childrenOf.get(e.sourceId)!;
      if (!kids.includes(e.targetId)) kids.push(e.targetId);

      const parents = parentsOf.get(e.targetId)!;
      if (!parents.includes(e.sourceId)) parents.push(e.sourceId);

      if (e.twinGroup) {
        twinGroupMap.set(e.targetId, { group: e.twinGroup, type: e.twinType });
      }
    }
    if (e.type === "couple" || e.type === "consanguinity" || e.type === "divorced" || e.type === "separated") {
      const c1 = couplesOf.get(e.sourceId)!;
      if (!c1.includes(e.targetId)) c1.push(e.targetId);

      const c2 = couplesOf.get(e.targetId)!;
      if (!c2.includes(e.sourceId)) c2.push(e.sourceId);
    }
  }

  // Build twinsOf and twinTypeOf maps
  const groups = new Map<string, string[]>();
  for (const [nodeId, twinInfo] of twinGroupMap.entries()) {
    if (!groups.has(twinInfo.group)) {
      groups.set(twinInfo.group, []);
    }
    groups.get(twinInfo.group)!.push(nodeId);
    twinTypeOf.set(nodeId, twinInfo.type);
    twinGroupOf.set(nodeId, twinInfo.group);
  }

  for (const [, members] of groups.entries()) {
    for (const m of members) {
      twinsOf.set(m, members.filter((id) => id !== m));
    }
  }

  return { childrenOf, parentsOf, couplesOf, twinsOf, twinTypeOf, twinGroupOf };
}

/**
 * Builds node-to-generation maps using BFS and longest-path topological ordering.
 */
export function buildGenerations(nodes: Array<{ id: string }>, edges: PedigreeEdge[]): Map<string, number> {
  const { childrenOf, parentsOf, couplesOf } = buildAdjacency(nodes, edges);

  const componentOf = new Map<string, string>();
  const componentMembers = new Map<string, string[]>();
  const visitedComponents = new Set<string>();

  for (const n of nodes) {
    if (visitedComponents.has(n.id)) continue;
    const componentId = n.id;
    const members: string[] = [];
    const queue = [n.id];
    visitedComponents.add(n.id);

    let head = 0;
    while (head < queue.length) {
      const curr = queue[head]!;
      head++;
      members.push(curr);
      componentOf.set(curr, componentId);
      for (const partner of couplesOf.get(curr) ?? []) {
        const hasParentsSelf = (parentsOf.get(curr) ?? []).length > 0;
        const hasParentsPartner = (parentsOf.get(partner) ?? []).length > 0;
        const bothOrNeither = (hasParentsSelf && hasParentsPartner) || (!hasParentsSelf && !hasParentsPartner);
        if (bothOrNeither && !visitedComponents.has(partner)) {
          visitedComponents.add(partner);
          queue.push(partner);
        }
      }
    }
    componentMembers.set(componentId, members);
  }

  const compChildren = new Map<string, Set<string>>();
  const compParents = new Map<string, Set<string>>();
  const compInDegree = new Map<string, number>();

  for (const compId of componentMembers.keys()) {
    compChildren.set(compId, new Set());
    compParents.set(compId, new Set());
    compInDegree.set(compId, 0);
  }

  for (const n of nodes) {
    const parentComp = componentOf.get(n.id)!;
    for (const childId of childrenOf.get(n.id) ?? []) {
      const childComp = componentOf.get(childId)!;
      if (parentComp !== childComp) {
        if (!compChildren.get(parentComp)!.has(childComp)) {
          compChildren.get(parentComp)!.add(childComp);
          compParents.get(childComp)!.add(parentComp);
        }
      }
    }
  }

  for (const [compId, parents] of compParents.entries()) {
    compInDegree.set(compId, parents.size);
  }

  const compGen = new Map<string, number>();
  for (const compId of componentMembers.keys()) {
    compGen.set(compId, 0);
  }

  const queue: string[] = [];
  for (const [compId, inDegree] of compInDegree.entries()) {
    if (inDegree === 0) {
      queue.push(compId);
    }
  }

  let head = 0;
  const topoOrder: string[] = [];

  while (true) {
    while (head < queue.length) {
      const u = queue[head]!;
      head++;
      topoOrder.push(u);
      const uGen = compGen.get(u)!;

      for (const v of compChildren.get(u) ?? []) {
        const nextGen = uGen + 1;
        if (nextGen > compGen.get(v)!) {
          compGen.set(v, nextGen);
        }
        const newInDegree = compInDegree.get(v)! - 1;
        compInDegree.set(v, newInDegree);
        if (newInDegree === 0) {
          queue.push(v);
        }
      }
    }

    if (topoOrder.length === componentMembers.size) {
      break;
    }

    let bestCompId: string | null = null;
    let minRemainingInDegree = Infinity;
    for (const [compId, inDegree] of compInDegree.entries()) {
      if (inDegree > 0 && inDegree < minRemainingInDegree) {
        minRemainingInDegree = inDegree;
        bestCompId = compId;
      }
    }

    if (!bestCompId) break;

    let maxParentGen = -1;
    for (const parentCompId of compParents.get(bestCompId) ?? []) {
      if (topoOrder.includes(parentCompId)) {
        maxParentGen = Math.max(maxParentGen, compGen.get(parentCompId)!);
      }
    }
    compGen.set(bestCompId, maxParentGen !== -1 ? maxParentGen + 1 : 0);
    compInDegree.set(bestCompId, 0);
    queue.push(bestCompId);
  }

  for (let i = topoOrder.length - 1; i >= 0; i--) {
    const u = topoOrder[i]!;
    const uGen = compGen.get(u)!;
    for (const p of compParents.get(u) ?? []) {
      const minParentGen = uGen - 1;
      if (compGen.get(p)! < minParentGen) {
        compGen.set(p, minParentGen);
      }
    }
  }

  const genOf = new Map<string, number>();
  for (const [compId, members] of componentMembers.entries()) {
    const gen = compGen.get(compId) ?? 0;
    for (const m of members) {
      genOf.set(m, gen);
    }
  }

  // Generation alignment pass
  let changed = true;
  let iterations = 0;
  const maxIterations = nodes.length * 2;
  while (changed && iterations < maxIterations) {
    changed = false;
    for (const e of edges) {
      if (e.type === "couple" || e.type === "consanguinity" || e.type === "divorced" || e.type === "separated") {
        const genA = genOf.get(e.sourceId) ?? 0;
        const genB = genOf.get(e.targetId) ?? 0;
        if (genA !== genB) {
          const maxGen = Math.max(genA, genB);
          genOf.set(e.sourceId, maxGen);
          genOf.set(e.targetId, maxGen);
          changed = true;
        }
      }
    }
    for (const e of edges) {
      if (e.type === "parent-child") {
        const parentGen = genOf.get(e.sourceId) ?? 0;
        const childGen = genOf.get(e.targetId) ?? 0;
        if (childGen < parentGen + 1) {
          genOf.set(e.targetId, parentGen + 1);
          changed = true;
        }
      }
    }
    iterations++;
  }

  const allGens = new Set(genOf.values());
  const sortedGensList = [...allGens].sort((a, b) => a - b);
  const remap = new Map(sortedGensList.map((g, i) => [g, i]));
  for (const [id, gen] of genOf) {
    genOf.set(id, remap.get(gen)!);
  }

  return genOf;
}
