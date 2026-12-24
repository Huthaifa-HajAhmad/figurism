import React, { useCallback, useRef } from 'react';
import { findVisibleBox, threadPath, useEveryPicture, writeAttributes } from '@/components/workspace/thread';

/** A thin line from an item of the list to its number in the figure. */
export function FixThread({ id }: { id: string }) {
  const path = useRef<SVGPathElement>(null);
  useEveryPicture(useCallback(() => {
    const item = findVisibleBox(document.querySelector(`[data-fix="${id}"]`));
    const pin = findVisibleBox(document.querySelector(`[data-pin="${id}"]`));
    const panel = document.getElementById('side-panel')?.getBoundingClientRect();
    writeAttributes(path.current!, { d: item && panel && pin ? threadPath(item, panel, pin) : '' });
  }, [id]));

  return (
    <svg aria-hidden="true" className="pointer-events-none fixed inset-0 z-[5] h-full w-full fill-none">
      <path ref={path} className="stroke-warning" strokeWidth={1.5} />
    </svg>
  );
}
