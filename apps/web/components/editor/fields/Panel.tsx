import React from 'react';
import type { LucideIcon } from 'lucide-react';

/** Groups the controls of one topic. A line separates it from the next group. */
export function Panel({ children }: { children: React.ReactNode }) {
  return <section className="space-y-3 border-b border-border pb-5 last:border-b-0 last:pb-0">{children}</section>;
}

interface PanelHeaderProps {
  title: string;
  icon?: LucideIcon;
  /** A short fact or a small button at the right side. */
  children?: React.ReactNode;
}

export function PanelHeader({ title, icon: Icon, children }: PanelHeaderProps) {
  return (
    <div className="flex min-h-6 items-center justify-between gap-2">
      <h2 className="flex items-center gap-1.5 text-sm font-semibold">
        {Icon && <Icon className="w-4 h-4 text-text-secondary" />}
        {title}
      </h2>
      {children && <span className="text-caption text-text-secondary">{children}</span>}
    </div>
  );
}
