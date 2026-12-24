import React from 'react';

const SMALLEST = 24;
const LARGEST = 64;
const STEP = 3;
const limit = (share: number) => Math.min(LARGEST, Math.max(SMALLEST, share));

interface DividerProps {
  /** The width of the table in percent of the window. */
  share: number;
  onChange: (share: number) => void;
}

/** The line between the table and the figure. The mouse can pull it, and the arrow keys move it. */
export function Divider({ share, onChange }: DividerProps) {
  const pull = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) onChange(limit((event.clientX / window.innerWidth) * 100));
  };
  const press = (event: React.KeyboardEvent) => {
    const steps: Record<string, number> = { ArrowLeft: -STEP, ArrowRight: STEP };
    if (!steps[event.key]) return;
    event.preventDefault();
    onChange(limit(share + steps[event.key]));
  };
  return (
    <div
      role="separator"
      tabIndex={0}
      aria-label="Width of the table"
      aria-orientation="vertical"
      aria-valuemin={SMALLEST}
      aria-valuemax={LARGEST}
      aria-valuenow={Math.round(share)}
      onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
      onPointerMove={pull}
      onKeyDown={press}
      className="-ml-px w-2 flex-none cursor-col-resize touch-none border-l border-border transition-colors hover:border-l-2 hover:border-accent max-tablet:hidden"
    />
  );
}
