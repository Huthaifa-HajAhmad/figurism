import React, { useCallback, useRef } from 'react';
import { findVisibleBox, threadPath, useEveryPicture, writeAttributes } from '@/components/workspace/thread';

interface RowThreadProps {
  /** The number of the row that the table shows. */
  row: number;
  mark: Element;
}

/** The ring around a mark, or nothing when the mark is not visible. */
function ringAround(box: DOMRect | null): Record<string, number> {
  if (!box) return { width: 0, height: 0 };
  return { x: box.left - 4, y: box.top - 4, width: box.width + 8, height: box.height + 8, rx: Math.min(14, box.width / 2 + 4, box.height / 2 + 4) };
}

/** A ring around a mark, and a thin line to its row in the table. It lies above the page and is not part of the figure. */
export function RowThread({ row, mark }: RowThreadProps) {
  const path = useRef<SVGPathElement>(null);
  const ring = useRef<SVGRectElement>(null);
  useEveryPicture(useCallback(() => {
    const line = findVisibleBox(document.querySelector(`#figure-table [data-row="${row}"]`));
    const table = document.getElementById('figure-table')?.getBoundingClientRect();
    const box = findVisibleBox(mark);
    writeAttributes(path.current!, { d: line && table && box ? threadPath(line, table, box) : '' });
    writeAttributes(ring.current!, ringAround(box));
  }, [row, mark]));

  return (
    <svg aria-hidden="true" className="pointer-events-none fixed inset-0 z-[5] h-full w-full fill-none">
      <path ref={path} className="stroke-accent" strokeWidth={1.5} />
      <rect ref={ring} className="stroke-text-primary" strokeWidth={1.6} />
    </svg>
  );
}
