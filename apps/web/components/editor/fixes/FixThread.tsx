import React, { useEffect, useRef } from 'react';
import { threadPath } from '@/components/workspace/thread-path';

const boxOf = (selector: string) => document.querySelector(selector)?.getBoundingClientRect();

/** A thin line from an item of the list to its number in the figure. */
export function FixThread({ id }: { id: string }) {
  const path = useRef<SVGPathElement>(null);

  // The list scrolls and the figure moves while the line is visible, so it is measured again for every picture.
  useEffect(() => {
    let request = 0;
    const draw = () => {
      const [item, panel, pin] = [boxOf(`[data-fix="${id}"]`), boxOf('#side-panel'), boxOf(`[data-pin="${id}"]`)];
      path.current!.setAttribute('d', item && panel && pin ? threadPath(item, panel, pin) : '');
      request = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(request);
  }, [id]);

  return (
    <svg aria-hidden="true" className="pointer-events-none fixed inset-0 z-[5] h-full w-full fill-none">
      <path ref={path} className="stroke-warning" strokeWidth={1.5} />
    </svg>
  );
}
