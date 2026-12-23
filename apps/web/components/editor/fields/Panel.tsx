import React from 'react';
import type { LucideIcon } from 'lucide-react';

/** A grey box that groups the controls of one topic. */
export function Panel({ children }: { children: React.ReactNode }) {
  return <section className="space-y-3 bg-gray-50/70 p-3.5 rounded-xl border border-gray-100">{children}</section>;
}

export function PanelHeader({ title, note, icon: Icon }: { title: string; note: string; icon?: LucideIcon }) {
  const titleClass = 'text-xs font-bold text-gray-800 uppercase tracking-wide';
  return (
    <div className="flex items-center justify-between">
      {Icon ? (
        <span className={`${titleClass} flex items-center gap-1.5`}>
          <Icon className="w-3.5 h-3.5 text-[#0D7377]" />
          <span>{title}</span>
        </span>
      ) : (
        <span className={titleClass}>{title}</span>
      )}
      <span className="text-[10px] text-gray-500 font-mono">{note}</span>
    </div>
  );
}
