import { useRef } from 'react';
import { findLimit, findName, type MovableLimit } from '@/components/charts/movable-parts';
import type { FigureEditor } from './useFigureEditor';

/** The lines are thin, so a press near a line counts as well. In pixels of the screen. */
const REACH = 6;

type Point = { clientX: number; clientY: number };
/** What the user holds: it follows the mouse. */
type Pull = (point: Point) => void;
type Actions = Pick<FigureEditor, 'updateStyles' | 'moveNames'>;

const findLines = (canvas: Element) => [...canvas.querySelectorAll<SVGLineElement>('.threshold')];

/** The movable line under the mouse. */
function findLine(canvas: Element, { clientX: x, clientY: y }: Point): SVGLineElement | undefined {
  return findLines(canvas).find((line) => {
    const { left, right, top, bottom } = line.getBoundingClientRect();
    return findLimit(line) && x > left - REACH && x < right + REACH && y > top - REACH && y < bottom + REACH;
  });
}

/** Changes a place on the screen into a place in the drawing. The browser knows how the drawing is moved and enlarged. */
const toDrawing = ({ clientX, clientY }: Point, toScreen: DOMMatrix) =>
  new DOMPoint(clientX, clientY).matrixTransform(toScreen.inverse());

/** Reads the value of the axis at the mouse. */
function readValue(line: SVGLineElement, { valueAt }: MovableLimit, point: Point): number {
  // Two digits are enough for a limit, and nobody can aim better with a mouse.
  return Math.max(0, Math.round(valueAt(toDrawing(point, line.getScreenCTM()!)) * 100) / 100);
}

function pullLine(canvas: Element, line: SVGLineElement, { updateStyles }: Actions, movement: string): Pull {
  const { setting } = findLimit(line)!;
  return (point) => {
    // The chart draws itself again during the movement, so the line is a new element each time.
    const shown = findLines(canvas).find((item) => findLimit(item)?.setting === setting);
    if (shown) updateStyles({ [setting]: readValue(shown, findLimit(shown)!, point) }, movement);
  };
}

function pullName(text: SVGTextElement, start: Point, { moveNames }: Actions, movement: string): Pull {
  const { owner, point: [pointX, pointY] } = findName(text)!;
  const { x, width } = text.getBBox();
  // The text itself is replaced during the movement, so its place on the screen is read only once.
  const toScreen = text.getScreenCTM()!;
  const from = toDrawing(start, toScreen);
  const [offsetX, offsetY] = [x + width / 2 - pointX, Number(text.getAttribute('y')) - pointY];
  return (point) => {
    const to = toDrawing(point, toScreen);
    moveNames([{ owner, offset: [offsetX + to.x - from.x, offsetY + to.y - from.y], width }], movement);
  };
}

function cursorAt(canvas: Element, event: React.PointerEvent): string {
  if (findName(event.target as Element)) return 'grab';
  const line = findLine(canvas, event);
  if (!line) return '';
  return findLimit(line)!.setting === 'thresholdX' ? 'ew-resize' : 'ns-resize';
}

/** Lets the user pull the limit lines and the names of a figure. One movement is one step for undo. */
export function useFigureDrag(canvasRef: React.RefObject<HTMLElement | null>, actions: Actions) {
  const pull = useRef<Pull | null>(null);
  const hasMoved = useRef(false);

  const onPointerDown = (event: React.PointerEvent) => {
    hasMoved.current = false;
    // The right button opens the menu of the browser.
    if (event.button !== 0) return;
    const canvas = canvasRef.current!;
    const movement = `pull ${event.timeStamp}`;
    const target = event.target as Element;
    const line = findLine(canvas, event);
    if (findName(target)) pull.current = pullName(target as SVGTextElement, event, actions, movement);
    else pull.current = line ? pullLine(canvas, line, actions, movement) : null;
    if (!pull.current) return;
    // Without this, the browser marks the text.
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: React.PointerEvent) => {
    if (!pull.current) {
      canvasRef.current!.style.cursor = cursorAt(canvasRef.current!, event);
      return;
    }
    hasMoved.current = true;
    pull.current(event);
  };

  const onPointerUp = () => {
    pull.current = null;
  };

  return {
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp },
    /** True for the click that ends a movement. It must not open any settings. */
    endedNow: () => hasMoved.current,
  };
}
