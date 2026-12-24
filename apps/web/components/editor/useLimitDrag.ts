import { useRef } from 'react';
import { findLimit, type MovableLimit } from '@/components/charts/row-marks';
import type { FigureEditor } from './useFigureEditor';

/** The lines are thin, so a press near a line counts as well. In pixels of the screen. */
const REACH = 6;

type Point = { clientX: number; clientY: number };

/** The movable line under the mouse. */
function findLine(canvas: Element, { clientX: x, clientY: y }: Point): SVGLineElement | undefined {
  return [...canvas.querySelectorAll<SVGLineElement>('.threshold')].find((line) => {
    const { left, right, top, bottom } = line.getBoundingClientRect();
    return findLimit(line) && x > left - REACH && x < right + REACH && y > top - REACH && y < bottom + REACH;
  });
}

/** Reads the value of the axis at the mouse. The browser knows how the drawing is moved and enlarged. */
function readValue(line: SVGLineElement, { valueAt }: MovableLimit, { clientX, clientY }: Point): number {
  const point = new DOMPoint(clientX, clientY).matrixTransform(line.getScreenCTM()!.inverse());
  // Two digits are enough for a limit, and nobody can aim better with a mouse.
  return Math.max(0, Math.round(valueAt(point) * 100) / 100);
}

/** Lets the user pull the limit lines of a figure. One movement is one step for undo. */
export function useLimitDrag(canvasRef: React.RefObject<HTMLElement | null>, updateStyles: FigureEditor['updateStyles']) {
  const dragged = useRef<{ setting: MovableLimit['setting']; movement: string } | null>(null);
  const hasMoved = useRef(false);

  const onPointerDown = (event: React.PointerEvent) => {
    hasMoved.current = false;
    const line = findLine(canvasRef.current!, event);
    dragged.current = line ? { setting: findLimit(line)!.setting, movement: `pull ${event.timeStamp}` } : null;
    if (line) event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: React.PointerEvent) => {
    const canvas = canvasRef.current!;
    if (!dragged.current) {
      const near = findLine(canvas, event);
      canvas.style.cursor = near ? (findLimit(near)!.setting === 'thresholdX' ? 'ew-resize' : 'ns-resize') : '';
      return;
    }
    const { setting, movement } = dragged.current;
    // The chart draws itself again during the movement, so the line is a new element each time.
    const line = [...canvas.querySelectorAll<SVGLineElement>('.threshold')].find((item) => findLimit(item)?.setting === setting);
    if (!line) return;
    hasMoved.current = true;
    updateStyles({ [setting]: readValue(line, findLimit(line)!, event) }, movement);
  };

  const onPointerUp = () => {
    dragged.current = null;
  };

  return {
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp },
    /** True for the click that ends a movement. It must not open any settings. */
    endedNow: () => hasMoved.current,
  };
}
