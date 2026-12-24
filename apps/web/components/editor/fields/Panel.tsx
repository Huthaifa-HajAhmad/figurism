import React from 'react';

/** Groups the controls of one topic. A line separates it from the next group. */
export function Panel({ children }: { children: React.ReactNode }) {
  return <section className="space-y-3 border-b border-border pb-5 last:border-b-0 last:pb-0">{children}</section>;
}

interface PanelHeaderProps {
  title: string;
  /** A short fact or a small button at the right side. */
  children?: React.ReactNode;
}

export function PanelHeader({ title, children }: PanelHeaderProps) {
  return (
    <div className="flex min-h-6 items-center justify-between gap-2">
      <h2 className="text-sm font-semibold">{title}</h2>
      {children && <div className="text-caption text-text-secondary">{children}</div>}
    </div>
  );
}
