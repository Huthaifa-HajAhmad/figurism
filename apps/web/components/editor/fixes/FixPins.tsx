import React from 'react';
import { NUMBER_CLASS } from './FixNumber';
import type { Fix } from './useFixes';

/** How far the number stands from its place, in pixels of the screen. */
const SHIFTS = { above: '0, -15px', below: '0, 15px', right: '16px, 0' };

/** The numbers of the list, at their places in the figure. They stand above the figure, so an exported file has none. */
export function FixPins({ fixes, onPress }: { fixes: Fix[]; onPress: (id: string) => void }) {
  return fixes.map(({ id, number, name, spot }) => spot && (
    <button
      key={id}
      type="button"
      data-pin={id}
      aria-label={`${number} to fix: ${name}`}
      onClick={() => onPress(id)}
      // The sheet is enlarged, and the number should keep its size.
      style={{ left: spot.x, top: spot.y, transform: `translate(-50%, -50%) scale(calc(1 / var(--shown-scale))) translate(${SHIFTS[spot.side]})` }}
      className={`absolute z-[1] shadow-[0_0_0_2px_#fff] transition-colors hover:bg-text-primary ${NUMBER_CLASS}`}
    >
      {number}
    </button>
  ));
}
