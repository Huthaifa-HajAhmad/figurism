import { smallestText, unitsPerPixel } from "@/lib/charts/print-scale";
import type { EditorStyles } from "@/lib/figures/types";
import type { LegendItem } from "../chart-legend";
import { textWidth } from "../chart-notes";
import { layoutFrame, type FrameLayout } from "../frame-layout";
import { makeRoomForLabels } from "./label-room";
import { findLargestNoteScale, placeNotes, type PlacedNote } from "./notes";
import { layoutLabels } from "./person-labels";
import { isSameRow } from "./rows";
import { describeTree, type Tree } from "./tree-geometry";
import type { PedigreeNode, People } from "@/lib/pedigree/types";

const SIDE_MARGIN = 8;
/** The space above the tree when the figure has no title and no note. */
const TOP_MARGIN = 10;
/** How far the marks of a person go beyond the symbol: the arrow of the proband on the left, "SB" on the right. */
const MARK_ROOM = { left: 28, right: 18, top: 6 };
/** The space for the number of the generation, to the left of everything else. */
const NUMBER_ROOM = 34;

interface PlacedTree {
  tree: Tree;
  notes: PlacedNote[];
  box: { left: number; right: number; top: number; bottom: number };
}

export interface FittedTree extends PlacedTree {
  frame: FrameLayout;
  /** One unit of the tree in pixels, and the place of the tree in the figure. */
  scale: number;
  x: number;
  y: number;
}

function labelWidth(node: PedigreeNode, people: People): number {
  return Math.max(0, ...layoutLabels(node, people.config).labels.map(({ text, fontSize }) => textWidth([text], fontSize)));
}

/** The space that the people take with their marks, labels and notes. */
function findBox(tree: Tree, notes: PlacedNote[]): PlacedTree["box"] {
  const { nodes, loops, config } = tree;
  const { labelScale } = config;
  const half = config.nodeSize / 2;
  const widths = nodes.map((node) => labelWidth(node, tree) / 2);
  const left = Math.min(...nodes.map(({ x }, i) => x - Math.max(half + MARK_ROOM.left * labelScale, widths[i])), ...notes.map(({ x }) => x));
  return {
    left: left - NUMBER_ROOM * labelScale,
    right: Math.max(...nodes.map(({ x }, i) => x + Math.max(half + MARK_ROOM.right * labelScale, widths[i])), ...notes.map(({ x, width }) => x + width)),
    top: Math.min(...nodes.map(({ y }) => y - half - MARK_ROOM.top * labelScale), ...notes.map(({ y }) => y)),
    bottom: Math.max(
      ...nodes.map((node) => node.y + half + layoutLabels(node, config).height + 5 * labelScale),
      ...loops.map(({ y }) => y + 5),
      ...notes.map(({ y, height }) => y + height)
    ),
  };
}

function placeTree(people: People, labelScale: number): PlacedTree {
  const scaled = { ...people, config: { ...people.config, labelScale } };
  const tree = describeTree({ ...scaled, nodes: makeRoomForLabels(scaled) });
  const notes = placeNotes(tree);
  return { tree, notes, box: findBox(tree, notes) };
}

/** The labels are at most this much larger. Then a name is about as high as the symbol of its person. */
const LARGEST_LABEL_SCALE = 3.5;
/** Symbols of this size in pixels (2.6 mm) can still be told apart in print. */
const SMALLEST_SYMBOL = 10;

/** How much larger the labels can get before those of two people next to each other touch, or a word of a note has to be broken. */
function findLargestLabelScale(people: People): number {
  const { nodes } = people;
  const widths = nodes.map((node) => labelWidth(node, people));
  const scales = nodes.flatMap((node, i) =>
    nodes.flatMap((other, j) => (other.x > node.x && isSameRow(node.y, other.y) ? [(other.x - node.x) / ((widths[i] + widths[j]) / 2 + 4)] : []))
  );
  return Math.max(1, Math.min(LARGEST_LABEL_SCALE, findLargestNoteScale(people), ...scales));
}

/** Puts the tree into the middle of the frame. It is made smaller when it does not fit, but never larger. */
function fitInto(frame: FrameLayout, placed: PlacedTree): FittedTree {
  const { box } = placed;
  const [width, height] = [box.right - box.left, box.bottom - box.top];
  const scale = Math.min(1, frame.innerWidth / width, frame.innerHeight / height);
  return {
    ...placed, frame, scale,
    x: frame.margin.left + (frame.innerWidth - width * scale) / 2 - box.left * scale,
    y: frame.margin.top + (frame.innerHeight - height * scale) / 2 - box.top * scale,
  };
}

/** Larger labels make the tree smaller. That is worth it while the symbols stay large enough, or lose less than the labels win. */
function isWorthIt(before: FittedTree, after: FittedTree, journalPreset?: string): boolean {
  const labelSize = ({ scale, tree }: FittedTree) => scale * tree.config.labelScale;
  return after.scale * after.tree.config.nodeSize >= SMALLEST_SYMBOL * unitsPerPixel(journalPreset) || labelSize(after) / labelSize(before) >= before.scale / after.scale;
}

/** Makes the labels larger until they can be read in print. Larger labels need more room, so this takes a few rounds. */
function enlargeLabels(people: People, frame: FrameLayout, smallestLabel: number, largestScale: number, journalPreset?: string): FittedTree {
  let fitted = fitInto(frame, placeTree(people, 1));
  let limit = largestScale;
  for (let round = 0; round < 8; round++) {
    const { labelScale } = fitted.tree.config;
    // The search stops when it is close to the goal, so the goal is a little above the smallest size.
    const wanted = Math.min(limit, (smallestText(journalPreset) * 1.02) / (smallestLabel * fitted.scale));
    if (wanted <= labelScale * 1.01) break;
    const next = fitInto(frame, placeTree(people, wanted));
    if (isWorthIt(fitted, next, journalPreset)) fitted = next;
    else limit = Math.sqrt(labelScale * wanted); // Too large: try a step of half the size.
  }
  return fitted;
}

/** Finds the place and the size of a family tree in the figure. All sizes are in units (lib/charts/print-scale.ts). The legend goes where it leaves the larger tree. */
export function fitTree(
  people: People, size: { width: number; height: number }, styles: EditorStyles, legend: LegendItem[], journalPreset?: string
): FittedTree {
  const hasTitle = Boolean(styles.title || styles.panelLetter || styles.dataNote);
  const margins = {
    ...styles,
    marginTop: hasTitle ? styles.marginTop ?? 45 : TOP_MARGIN,
    marginLeft: SIDE_MARGIN, marginRight: SIDE_MARGIN, marginBottom: SIDE_MARGIN,
  };
  const smallestLabel = Math.min(10, ...people.nodes.flatMap((node) => layoutLabels(node, people.config).labels.map(({ fontSize }) => fontSize)));
  const largestScale = findLargestLabelScale(people);
  const [beside, above] = [false, true].map((isLegendAbove) =>
    enlargeLabels(people, layoutFrame(size, margins, { legend, isLegendAbove }), smallestLabel, largestScale, journalPreset)
  );
  return above.scale > beside.scale ? above : beside;
}
