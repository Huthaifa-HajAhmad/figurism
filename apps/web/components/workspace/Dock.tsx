import React from 'react';
import type { LucideIcon } from 'lucide-react';

export interface DockTool {
  id: string;
  name: string;
  icon: LucideIcon;
  /** The single key that does the same. */
  shortcut?: string;
  /** Undefined for a button that opens a window and does not stay pressed. */
  isOn?: boolean;
  /** A small number, for example how many things are open. */
  count?: number;
  onPress: () => void;
}

/** The bar below the figure. It calls everything that is not the figure. */
export function Dock({ tools }: { tools: DockTool[] }) {
  return (
    <div
      role="group"
      aria-label="Tools"
      style={{ viewTransitionName: 'dock' }}
      className="flex max-w-full gap-0.5 overflow-x-auto rounded-[13px] bg-surface-elevated p-[5px] shadow-float"
    >
      {tools.map(({ id, name, icon: Icon, shortcut, isOn, count, onPress }) => (
        <button
          key={id}
          type="button"
          aria-pressed={isOn}
          aria-keyshortcuts={shortcut}
          title={shortcut && `${name} (${shortcut})`}
          onClick={onPress}
          className="flex h-[42px] flex-none items-center gap-2 rounded-[9px] px-[13px] text-[15px] font-semibold transition-colors hover:bg-accent-subtle aria-pressed:bg-accent-light aria-pressed:text-accent-hover"
        >
          <Icon className="h-[18px] w-[18px]" />
          <span className="dock-word">{name}</span>
          {!!count && <span className="rounded-sm bg-warning-light px-[7px] text-xs text-warning">{count}</span>}
          {shortcut && <kbd className="dock-key rounded-xs bg-surface px-1.5 font-mono text-caption font-medium text-text-secondary">{shortcut}</kbd>}
        </button>
      ))}
    </div>
  );
}
