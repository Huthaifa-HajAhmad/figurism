import React from 'react';

interface WorkspaceFrameProps {
  /** Undefined while the figure stands alone. */
  bar?: React.ReactNode;
  /** The list of figures or the table. */
  left?: React.ReactNode;
  right?: React.ReactNode;
  /** The tools that float above the lower edge of the figure's space. */
  dock: React.ReactNode;
  /** The figure. */
  children: React.ReactNode;
}

/** The frame of a page with a figure. The figure stays in the middle, everything else comes and goes. */
export function WorkspaceFrame({ bar, left, right, dock, children }: WorkspaceFrameProps) {
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-desk">
      {bar}
      <div className="flex min-h-0 flex-1 max-tablet:flex-col">
        {left}
        <div className="dock-space relative min-h-0 min-w-0 flex-1 max-tablet:order-first">
          {children}
          <div className="pointer-events-none absolute inset-x-2.5 bottom-4 z-10 flex flex-col items-center gap-2 *:pointer-events-auto max-tablet:bottom-2">
            {dock}
          </div>
        </div>
        {right}
      </div>
    </div>
  );
}
