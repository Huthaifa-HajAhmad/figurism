import { breakIntoLines, splitWords } from "../chart-notes";
import { layoutLabels } from "./person-labels";
import { isSameRow } from "./rows";
import { NODE_GAP, type CanvasConfig, type PedigreeAnnotation, type PedigreeNode, type People } from "@/lib/pedigree/types";

type Side = PedigreeAnnotation["position"];

const PADDING_X = 7;
const PADDING_Y = 4;
/** The distance between a note and the symbol, its labels or the next note. */
const GAP = 4;
const LINE_HEIGHT = 1.2;
const LETTER_WIDTH = 0.62;
const WIDEST_TEXT = 160;

interface NoteBox {
  annotation: PedigreeAnnotation;
  lines: string[];
  fontSize: number;
  width: number;
  height: number;
}

/** A note with the place of its box. x and y are the top left corner. */
export interface PlacedNote extends NoteBox {
  x: number;
  y: number;
}

/** The place of the first line inside the box, and the distance between two lines. */
export const noteLines = ({ fontSize }: NoteBox) => ({ x: PADDING_X, y: PADDING_Y + fontSize * 0.78, step: fontSize * LINE_HEIGHT });

/** A file can hold notes that are hidden or have no text. */
const isShown = ({ hidden, text }: PedigreeAnnotation) => !hidden && Boolean(text?.trim());

/** The space for the text of a note before it reaches the next person of the same generation. */
function findRoomToNeighbour(node: PedigreeNode, side: Side, { nodes, config }: People): number {
  const distances = nodes.filter((other) => other.id !== node.id && isSameRow(other.y, node.y)).map((other) => other.x - node.x);
  const isBeside = side === "left" || side === "right";
  const onThisSide = distances.filter((distance) => !isBeside || distance > 0 === (side === "right")).map(Math.abs);
  return Math.max(NODE_GAP, Math.min(...onThisSide) - (isBeside ? config.nodeSize : 0)) - 2 * PADDING_X;
}

const findRoom = (node: PedigreeNode, side: Side, people: People) =>
  Math.min(WIDEST_TEXT * people.config.labelScale, findRoomToNeighbour(node, side, people));

/** How much larger the notes can get before a word has to be broken. */
export function findLargestNoteScale(people: People): number {
  const byId = new Map(people.nodes.map((node) => [node.id, node]));
  return Math.min(...people.annotations.filter(isShown).flatMap((note) => {
    const node = byId.get(note.nodeId ?? "");
    // One letter more than the longest word, because the number of letters in a line is rounded down.
    const letters = 1 + Math.max(...note.text.split("\n").flatMap(splitWords).map((word) => word.length));
    return node ? [findRoomToNeighbour(node, note.position, people) / (letters * (note.fontSize || 12) * LETTER_WIDTH)] : [];
  }));
}

function measureNote(annotation: PedigreeAnnotation, room: number, config: CanvasConfig): NoteBox {
  const fontSize = (annotation.fontSize || 12) * config.labelScale;
  const text = annotation.uppercase ?? config.annUppercase ? annotation.text.toUpperCase() : annotation.text;
  const lines = text.split("\n").flatMap((line) => breakIntoLines(line, room, fontSize * LETTER_WIDTH));
  const longest = Math.max(...lines.map((line) => line.length));
  return {
    annotation, lines, fontSize,
    width: Math.max(24, longest * fontSize * LETTER_WIDTH) + PADDING_X * 2,
    height: fontSize * (1 + (lines.length - 1) * LINE_HEIGHT) + PADDING_Y * 2,
  };
}

const notesOn = (node: PedigreeNode, side: Side, people: People) =>
  people.annotations
    .filter((note) => isShown(note) && note.nodeId === node.id && note.position === side)
    .map((note) => measureNote(note, findRoom(node, side, people), people.config));

/** The height of all notes above or below a person, with the space around them. */
export const notesHeight = (node: PedigreeNode, side: "above" | "below", people: People) =>
  notesOn(node, side, people).reduce((sum, { height }) => sum + GAP + height, 0);

/** Notes on the same side of a person stand next to each other, the first one closest to the symbol. */
function placeOnSide(node: PedigreeNode, side: Side, people: People): PlacedNote[] {
  const half = people.config.nodeSize / 2;
  let distance = half + (side === "below" ? layoutLabels(node, people.config).height : 0);
  return notesOn(node, side, people).map((note) => {
    const { width, height, annotation } = note;
    distance += GAP;
    const start = distance;
    distance += side === "above" || side === "below" ? height : width;
    const place = {
      above: { x: -width / 2, y: -distance },
      below: { x: -width / 2, y: start },
      left: { x: -distance, y: -height / 2 },
      right: { x: start, y: -height / 2 },
    }[side];
    return { ...note, x: node.x + place.x + (annotation.offsetX ?? 0), y: node.y + place.y + (annotation.offsetY ?? 0) };
  });
}

/** Finds the place of every note that is shown. A note without a person brings its own place. */
export function placeNotes(people: People): PlacedNote[] {
  const free = people.annotations
    .filter((note) => isShown(note) && !note.nodeId)
    .map((note) => measureNote(note, WIDEST_TEXT * people.config.labelScale, people.config))
    .map((note) => ({ ...note, x: (note.annotation.x ?? 0) - note.width / 2, y: (note.annotation.y ?? 0) - note.height / 2 }));
  const sides: Side[] = ["above", "below", "left", "right"];
  return [...free, ...people.nodes.flatMap((node) => sides.flatMap((side) => placeOnSide(node, side, people)))];
}
