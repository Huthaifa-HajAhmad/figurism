import React from 'react';

/** The panel at the right side. On a small screen it stands below the figure. */
export function SidePanel({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <aside
      id="side-panel"
      aria-label={label}
      style={{ viewTransitionName: 'side' }}
      className="flex w-[322px] flex-none flex-col overflow-hidden border-l border-border bg-canvas max-laptop:w-[290px] max-tablet:h-[44vh] max-tablet:w-full max-tablet:border-l-0 max-tablet:border-t"
    >
      {children}
    </aside>
  );
}
