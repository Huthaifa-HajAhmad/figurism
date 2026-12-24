import React, { useEffect, useRef } from 'react';

interface RowThreadProps {
  /** The number of the row that the table shows. */
  row: number;
  mark: Element;
}

const isInside = (y: number, { top, bottom }: DOMRect) => y > top && y < bottom;

/** The path from the edge of the table to the mark. On a small screen the table stands below the figure. */
function threadPath(row: DOMRect, table: DOMRect, mark: DOMRect): string {
  const [markX, markY] = [(mark.left + mark.right) / 2, (mark.top + mark.bottom) / 2];
  if (table.top > mark.bottom) return `M${table.width / 2} ${table.top} L${markX} ${mark.bottom}`;
  const rowY = (row.top + row.bottom) / 2;
  const middle = (table.right + mark.left) / 2;
  return `M${table.right} ${rowY} C${middle} ${rowY} ${middle} ${markY} ${mark.left} ${markY}`;
}

/** A ring around a mark, and a thin line to its row in the table. It lies above the page and is not part of the figure. */
export function RowThread({ row, mark }: RowThreadProps) {
  const path = useRef<SVGPathElement>(null);
  const ring = useRef<SVGRectElement>(null);

  // The table scrolls and the figure moves while the line is visible, so it is measured again for every picture.
  useEffect(() => {
    let request = 0;
    const draw = () => {
      const table = document.getElementById('figure-table')?.getBoundingClientRect();
      const line = document.querySelector(`#figure-table [data-row="${row}"]`)?.getBoundingClientRect();
      const box = mark.getBoundingClientRect();
      const isVisible = table && line && isInside((line.top + line.bottom) / 2, table);
      path.current!.setAttribute('d', isVisible ? threadPath(line, table, box) : '');
      const edges = { x: box.left - 4, y: box.top - 4, width: box.width + 8, height: box.height + 8, rx: Math.min(14, box.width / 2 + 4, box.height / 2 + 4) };
      for (const [name, value] of Object.entries(edges)) ring.current!.setAttribute(name, String(value));
      request = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(request);
  }, [row, mark]);

  return (
    <svg aria-hidden="true" className="pointer-events-none fixed inset-0 z-[5] h-full w-full fill-none">
      <path ref={path} className="stroke-accent" strokeWidth={1.5} />
      <rect ref={ring} className="stroke-text-primary" strokeWidth={1.6} />
    </svg>
  );
}
