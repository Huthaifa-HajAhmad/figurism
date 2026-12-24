import { findNames, type MovableName } from '@/components/charts/movable-parts';
import { findMarks } from '@/components/charts/row-marks';
import { PIXELS_PER_POINT } from '@/lib/charts/resolve-dimensions';
import type { NameMove } from '@/components/editor/name-moves';
import { findFreePlace, isCovering, moveBox, type Box, type Dot, type Surroundings } from './name-room';

/** A place in the figure for the number of a check. In pixels of the figure before the zoom. */
export interface Spot { x: number; y: number; side: 'above' | 'below' | 'right' }

export interface NameOnMark { text: string; spot: Spot; move: NameMove | null }

/** What the checks need to know about the drawing. */
export interface DrawingFacts {
  /** The text that stands in place of the chart when a column is missing. */
  message: string | null;
  notes: string[];
  axisTitles: { axis: 'x' | 'y'; text: string; spot: Spot }[];
  /** How many table rows have a mark of their own. */
  markCount: number;
  covering: NameOnMark[];
  hasNames: boolean;
  /** In points, as printed. Null while the figure has no size, for example in a hidden page. */
  smallestText: { points: number; spot: Spot } | null;
  cutOff: { text: string; spot: Spot }[];
}

/** Room for a number above its place, in pixels. */
const PIN_ROOM = 26;

interface Text { element: SVGTextElement; content: string; box: DOMRect }

function readTexts(svg: SVGSVGElement): Text[] {
  return [...svg.querySelectorAll('text')].flatMap((element) => {
    const content = element.textContent!.trim();
    return content ? [{ element, content, box: element.getBoundingClientRect() }] : [];
  });
}

/** How much larger an element is on the screen. A turned text needs both parts of its matrix. */
function scaleOf(element: SVGGraphicsElement): number {
  const { a, b } = element.getScreenCTM()!;
  return Math.hypot(a, b);
}

/** Measures a drawing on the screen. "shown" is its enlargement there. */
function createRuler(svg: SVGSVGElement, printedWidth: number) {
  const paper = svg.getBoundingClientRect();
  const shown = paper.width / printedWidth || 1;
  /** A text can reach out of the paper, but its number stays on it. */
  const placeAt = (x: number, y: number, side: Spot['side']): Spot => ({
    x: Math.min(Math.max(x - paper.left, 0), paper.width) / shown, y: Math.min(Math.max(y - paper.top, 0), paper.height) / shown, side,
  });
  /** A number beside a text covers less than one above it, but the title of an axis has more space above. */
  const spotAt = ({ left, right, top, bottom }: Box, isBeside = false): Spot => {
    if (isBeside) return placeAt(right, (top + bottom) / 2, 'right');
    const isHigh = top - paper.top < PIN_ROOM;
    return placeAt((left + right) / 2, isHigh ? bottom : top, isHigh ? 'below' : 'above');
  };
  /** The size of a text on paper. */
  const pointsOf = (element: SVGTextElement) =>
    (parseFloat(getComputedStyle(element).fontSize) * scaleOf(element)) / shown / PIXELS_PER_POINT;
  return { paper, spotAt, pointsOf };
}

type Ruler = ReturnType<typeof createRuler>;

/** The box of a text has empty space above and below the letters. */
function boxOfLetters({ left, right, top, bottom }: DOMRect): Box {
  const space = (bottom - top) * 0.18;
  return { left, right, top: top + space, bottom: bottom - space };
}

const dotOf = (mark: Element): Dot => {
  const { left, top, width, height } = mark.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2, r: width / 2 };
};

function createMove(element: SVGTextElement, { owner, point }: MovableName, [x, y]: readonly [number, number]): NameMove {
  const box = element.getBBox();
  return { owner, width: box.width, offset: [box.x + box.width / 2 + x - point[0], Number(element.getAttribute('y')) + y - point[1]] };
}

/** The names that stand on a mark or on another text, each with a movement to a free place. */
function readCovering(names: ReturnType<typeof findNames>, texts: Text[], marks: Element[], { paper, spotAt }: Ruler): NameOnMark[] {
  const boxes = new Map(texts.map(({ element, box }) => [element, boxOfLetters(box)]));
  const dots = names.length > 0 ? marks.map(dotOf) : [];
  return names.flatMap(({ element, name }) => {
    const box = boxes.get(element);
    if (!box) return [];
    const others = [...boxes].flatMap(([other, place]) => (other === element ? [] : [place]));
    const surroundings: Surroundings = { dots, texts: others, paper };
    if (!isCovering(box, surroundings)) return [];
    const scale = scaleOf(element);
    const step = findFreePlace(box, surroundings, scale);
    // The next name must not take the same free place.
    if (step) boxes.set(element, moveBox(box, [step[0] * scale, step[1] * scale]));
    return [{ text: element.textContent!, spot: spotAt(box, true), move: step && createMove(element, name, step) }];
  });
}

/** A letter may touch the edge. More than this many pixels outside means that a part is missing. */
const EDGE = 1.5;

function readSizes(texts: Text[], { paper, spotAt, pointsOf }: Ruler): Pick<DrawingFacts, 'smallestText' | 'cutOff'> {
  const sizes = texts.map(({ element, box }) => ({ points: pointsOf(element), box }));
  const smallest = sizes.reduce((least, next) => (next.points < least.points ? next : least), sizes[0]);
  const isCut = ({ left, right, top, bottom }: Box) =>
    left < paper.left - EDGE || right > paper.right + EDGE || top < paper.top - EDGE || bottom > paper.bottom + EDGE;
  return {
    smallestText: smallest ? { points: smallest.points, spot: spotAt(smallest.box, true) } : null,
    cutOff: texts.filter(({ box }) => isCut(box)).map(({ content, box }) => ({ text: content, spot: spotAt(box) })),
  };
}

/** Reads the finished drawing, so that every chart is checked in the same way. */
export function readDrawing(svg: SVGSVGElement, printedWidth: number): DrawingFacts {
  const texts = readTexts(svg);
  const marks = [...findMarks(svg).values()];
  const names = findNames(svg);
  const ruler = createRuler(svg, printedWidth);
  const isLaidOut = ruler.paper.width > 0;
  const textOf = (note: Element) => (note as SVGTextElement).dataset.text ?? note.textContent!;
  return {
    message: svg.querySelector('.message')?.textContent ?? null,
    notes: [...svg.querySelectorAll('.note')].map(textOf),
    axisTitles: [...svg.querySelectorAll('.axis-title')].map((title) => ({
      // The title of the vertical axis is the one that is turned.
      axis: title.hasAttribute('transform') ? 'y' : 'x', text: title.textContent!, spot: ruler.spotAt(title.getBoundingClientRect()),
    })),
    markCount: marks.length,
    hasNames: names.length > 0,
    covering: isLaidOut ? readCovering(names, texts, marks, ruler) : [],
    ...(isLaidOut ? readSizes(texts, ruler) : { smallestText: null, cutOff: [] }),
  };
}
