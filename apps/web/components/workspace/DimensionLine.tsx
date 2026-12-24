import React from 'react';

/** A line as in a technical drawing: it shows how wide the figure is when a journal prints it. */
export function DimensionLine({ width, children }: { width: number; children: React.ReactNode }) {
  return (
    <div style={{ width }} className="mt-3 flex items-center gap-2 whitespace-nowrap text-xs text-text-secondary">
      <span className="h-[7px] flex-1 border-l border-current bg-[linear-gradient(currentColor,currentColor)] bg-[length:100%_1px] bg-center bg-no-repeat" />
      {children}
      <span className="h-[7px] flex-1 border-r border-current bg-[linear-gradient(currentColor,currentColor)] bg-[length:100%_1px] bg-center bg-no-repeat" />
    </div>
  );
}
