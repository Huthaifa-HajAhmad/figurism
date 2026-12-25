import { groupFamiliesByParents, type FamilyGroup } from "@/lib/pedigree/layout-shared";
import { layoutLabels } from "./person-labels";
import { notesHeight } from "./notes";
import { isSameRow } from "./rows";
import { assignTracks } from "./tracks";
import { TWIN_DROP, type PedigreeEdge, type PedigreeNode, type People } from "@/lib/pedigree/types";

/** The distances between parallel lines: between couples, and between groups of brothers and sisters. */
const LOOP_STEP = 8;
const BAR_STEP = 12;
/** The distance from the lowest label of the parents to the line of the couple, and to the bar of the children. */
const LOOP_GAP = 12;
const BAR_GAP = 22;
/** How far above the bar the line from the parents turns to the side, when the parents are not above their children. */
const STEP_HEIGHT = 15;
/** The line of a consanguineous couple is double. Each line has this distance from the middle. */
export const DOUBLE_LINE = 3.5;

/** A couple with other people between them. Their line runs below these people. */
export interface Loop {
  edge: PedigreeEdge;
  left: PedigreeNode;
  right: PedigreeNode;
  /** The height of the person that the couple starts with. It tells the generation. */
  rowY: number;
  /** Lines of couples that overlap run below each other. The first track is 0. */
  track: number;
  /** The height of the line below the people. */
  y: number;
}

/** The lines from the parents to their children: down from the parents, a bar over the children, and down to each child. */
export interface Family {
  key: string;
  parents: PedigreeNode[];
  children: PedigreeNode[];
  /** Children of one pregnancy, two or more in each group. */
  twins: PedigreeNode[][];
  /** The line between the parents. */
  couple?: PedigreeEdge;
  loop?: Loop;
  /** The height of the parents, which tells the generation. */
  rowY: number;
  startX: number;
  startY: number;
  barLeft: number;
  barRight: number;
  barY: number;
  /** How much further down the children must stand, so that the labels of their parents fit above the bar. */
  missingRoom: number;
  /** Set when the parents stand to the left or to the right of all their children. */
  stepY?: number;
}

export interface Tree extends People {
  loops: Loop[];
  families: Family[];
}

export const isCouple = (edge: PedigreeEdge) => edge.type !== "parent-child";

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
const parentKey = (parentIds: string[]) => [...parentIds].sort().join("|");

/** The parents of every child, one entry for each group of brothers and sisters. A file can name a parent twice, or one who is not in the tree. */
function groupFamilies(edges: PedigreeEdge[], byId: Map<string, PedigreeNode>): FamilyGroup[] {
  const parentsOf = new Map<string, Set<string>>();
  for (const { type, sourceId, targetId } of edges) {
    if (type === "parent-child" && byId.has(sourceId)) parentsOf.set(targetId, (parentsOf.get(targetId) ?? new Set()).add(sourceId));
  }
  return groupFamiliesByParents(new Map([...parentsOf].map(([id, parents]) => [id, [...parents]])));
}

/** The people of the same generation who stand between two others. */
function findBetween(a: PedigreeNode, b: PedigreeNode, nodes: PedigreeNode[]): PedigreeNode[] {
  if (!isSameRow(a.y, b.y)) return [];
  const [from, to] = [Math.min(a.x, b.x) + 5, Math.max(a.x, b.x) - 5];
  return nodes.filter((node) => node.id !== a.id && node.id !== b.id && isSameRow(node.y, a.y) && node.x > from && node.x < to);
}

/** The lowest point of these people, with their labels and the notes below them. */
function findBottom(members: PedigreeNode[], people: People): number {
  const { config } = people;
  return Math.max(...members.map((node) => {
    const labelsEnd = node.y + config.nodeSize / 2 + layoutLabels(node, config).height;
    return labelsEnd + notesHeight(node, "below", people);
  }));
}

/** Children of one pregnancy hang on one line, so their place on the bar is the middle between them. */
function placeOnBar(children: PedigreeNode[], edges: PedigreeEdge[]): { twins: PedigreeNode[][]; xs: number[] } {
  const ids = new Set(children.map(({ id }) => id));
  const groupOf = new Map(edges.filter((edge) => edge.type === "parent-child" && edge.twinGroup && ids.has(edge.targetId)).map((edge) => [edge.targetId, edge.twinGroup]));
  const groups = new Map<string, PedigreeNode[]>();
  for (const child of children) {
    const group = groupOf.get(child.id);
    if (group) groups.set(group, [...(groups.get(group) ?? []), child]);
  }
  const twins = [...groups.values()].filter((members) => members.length > 1);
  const others = children.filter((child) => !twins.some((members) => members.includes(child)));
  return { twins, xs: [...others.map(({ x }) => x), ...twins.map((members) => mean(members.map(({ x }) => x)))] };
}

function findLoops(people: People, byId: Map<string, PedigreeNode>): Loop[] {
  const candidates = people.edges.filter(isCouple).flatMap((edge) => {
    const [a, b] = [byId.get(edge.sourceId), byId.get(edge.targetId)];
    if (!a || !b) return [];
    const between = findBetween(a, b, people.nodes);
    const [left, right] = a.x <= b.x ? [a, b] : [b, a];
    return between.length > 0 ? [{ edge, left, right, rowY: a.y, bottom: findBottom([a, b, ...between], people) }] : [];
  });
  return candidates.map(({ edge, left, right, rowY, bottom }) => {
    const spans = candidates
      .filter((other) => isSameRow(other.left.y, rowY) && isSameRow(other.right.y, rowY))
      .map((other) => ({ key: other.edge.id, from: other.left.x, to: other.right.x }))
      .sort((a, b) => b.from - a.from || a.to - b.to);
    const track = assignTracks(spans, -5).get(edge.id)!;
    return { edge, left, right, rowY, track, y: bottom + LOOP_GAP + track * LOOP_STEP };
  });
}

/** Bars over different families that overlap run above each other. Gives the track of this family, and the last track of the row. */
function findBarTrack({ nodes, edges }: People, byId: Map<string, PedigreeNode>, key: string, childY: number) {
  const inRow = new Set(nodes.filter((node) => isSameRow(node.y, childY)).map(({ id }) => id));
  const spans = groupFamilies(edges.filter((edge) => inRow.has(edge.targetId)), byId)
    .map(({ parentIds, childIds }) => {
      const parents = findPeople(parentIds, byId);
      const middle = parents.length === 2 ? [mean(parents.map(({ x }) => x))] : parents.slice(0, 1).map(({ x }) => x);
      const xs = [...placeOnBar(findPeople(childIds, byId), edges).xs, ...middle];
      return { key: parentKey(parentIds), from: Math.min(...xs), to: Math.max(...xs) };
    })
    .sort((a, b) => a.from - b.from || a.to - b.to);
  const tracks = assignTracks(spans, 5);
  return { track: tracks.get(key) ?? 0, lastTrack: Math.max(0, ...tracks.values()) };
}

const findPeople = (ids: string[], byId: Map<string, PedigreeNode>) => ids.flatMap((id) => byId.get(id) ?? []);

/** The line that leaves the parents: from the symbol of a single parent, or from the middle of the line between two. */
function findStart(people: People, loops: Loop[], parents: PedigreeNode[], bottom: number) {
  const [left, right] = [...parents].sort((a, b) => a.x - b.x);
  if (!right) return { startX: left.x, startY: left.y + people.config.nodeSize / 2 };
  const ids = parents.map(({ id }) => id);
  const couple = people.edges.find((edge) => isCouple(edge) && ids.includes(edge.sourceId) && ids.includes(edge.targetId));
  const loop = loops.find(({ edge }) => edge === couple);
  const hasPeopleBetween = findBetween(left, right, people.nodes).length > 0;
  const besideY = mean([left.y, right.y]) + (couple?.type === "consanguinity" ? DOUBLE_LINE : 0);
  return { couple, loop, startX: mean([left.x, right.x]), startY: loop?.y ?? (hasPeopleBetween ? bottom + LOOP_GAP : besideY) };
}

function describeFamily(people: People, byId: Map<string, PedigreeNode>, loops: Loop[], { parentIds, childIds }: FamilyGroup): Family[] {
  const [parents, children] = [findPeople(parentIds, byId), findPeople(childIds, byId)];
  if (parents.length === 0 || children.length === 0) return [];
  const { nodes, edges, config } = people;
  const rowY = parents[0].y;
  const key = parentKey(parentIds);

  const between = parents.length === 2 ? findBetween(parents[0], parents[1], nodes) : [];
  const bottom = findBottom([...parents, ...between], people);
  const start = findStart(people, loops, parents, bottom);

  const { twins, xs } = placeOnBar(children, edges);
  const [barLeft, barRight] = [Math.min(...xs), Math.max(...xs)];
  const { track, lastTrack } = findBarTrack(people, byId, key, children[0].y);
  const lastLoop = Math.max(0, ...loops.filter(({ left, right }) => isSameRow(left.y, rowY) && isSameRow(right.y, rowY)).map((loop) => loop.track));
  const twinDrop = (child: PedigreeNode) => (twins.some((members) => members.includes(child)) ? TWIN_DROP : 0);
  const drop = Math.max(config.sibshipDropHeight, ...children.map((child) => {
    const height = notesHeight(child, "above", people);
    return height > 0 ? height + 4 + twinDrop(child) : 0;
  }));
  const childTop = Math.min(...children.map(({ y }) => y)) - config.nodeSize / 2;
  const barY = Math.max(childTop - drop - track * BAR_STEP, bottom + BAR_GAP + lastLoop * LOOP_STEP + (lastTrack - track) * BAR_STEP);

  // An only child of a single parent needs no extra step: the bar itself leads to the side.
  const isOnlyPair = parents.length === 1 && children.length === 1;
  const isAside = !isOnlyPair && (start.startX < barLeft || start.startX > barRight);
  return [{
    key, parents, children, twins, rowY, ...start, barLeft, barRight, barY,
    stepY: isAside ? barY - STEP_HEIGHT : undefined,
    missingRoom: Math.max(0, barY + drop - childTop),
  }];
}

/** Finds all lines between the people. "only" picks some of the children, for example one generation. */
export function describeTree(people: People, only: (child: PedigreeNode) => boolean = () => true): Tree {
  const byId = new Map(people.nodes.map((node) => [node.id, node]));
  const loops = findLoops(people, byId);
  const groups = groupFamilies(people.edges, byId).map(({ parentIds, childIds }) => ({
    parentIds,
    childIds: findPeople(childIds, byId).filter(only).map(({ id }) => id),
  }));
  return { ...people, loops, families: groups.flatMap((group) => describeFamily(people, byId, loops, group)) };
}
