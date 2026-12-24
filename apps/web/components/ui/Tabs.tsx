'use client';

import React from 'react';

const LOOKS = {
  line: {
    list: 'border-b border-border',
    tab: 'border-b-2 border-transparent text-text-secondary hover:text-text-primary aria-selected:border-accent aria-selected:text-text-primary',
  },
  pills: {
    list: 'flex-wrap gap-0.5',
    tab: 'h-8 rounded-sm px-2.5 text-xs hover:bg-surface aria-selected:bg-accent aria-selected:text-text-inverse',
  },
};

interface TabListProps<Id extends string> {
  /** Connects the tabs to the TabPanel with the same name. */
  name: string;
  /** What the tabs are about, for screen readers. */
  label: string;
  tabs: readonly { id: Id; content: React.ReactNode }[];
  /** Null while no tab is open. */
  active: Id | null;
  /** Lines stand above a panel. Pills also work in a small bar. */
  look?: keyof typeof LOOKS;
  onChange: (id: Id) => void;
  className?: string;
  tabClassName?: string;
}

/** The position that a key moves to, or null when the key has no meaning here. */
function nextPosition(key: string, position: number, count: number): number | null {
  if (key === 'ArrowRight') return (position + 1) % count;
  if (key === 'ArrowLeft') return (position - 1 + count) % count;
  if (key === 'Home') return 0;
  return key === 'End' ? count - 1 : null;
}

export function TabList<Id extends string>({
  name, label, tabs, active, look = 'line', onChange, className = '', tabClassName = '',
}: TabListProps<Id>) {
  const openPosition = tabs.findIndex((tab) => tab.id === active);
  const move = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const position = nextPosition(event.key, Math.max(0, openPosition), tabs.length);
    if (position === null) return;
    event.preventDefault();
    onChange(tabs[position].id);
    event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')[position].focus();
  };

  return (
    <div role="tablist" aria-label={label} onKeyDown={move} className={`flex ${LOOKS[look].list} ${className}`}>
      {tabs.map(({ id, content }, position) => (
        <button
          key={id}
          type="button"
          role="tab"
          id={`${name}-tab-${id}`}
          aria-controls={active === null ? undefined : `${name}-panel`}
          aria-selected={active === id}
          tabIndex={position === Math.max(0, openPosition) ? 0 : -1}
          onClick={() => onChange(id)}
          className={`font-semibold transition-colors ${LOOKS[look].tab} ${tabClassName}`}
        >
          {content}
        </button>
      ))}
    </div>
  );
}

interface TabPanelProps {
  name: string;
  active: string;
  className?: string;
  children: React.ReactNode;
}

/** The content of the open tab. */
export function TabPanel({ name, active, className, children }: TabPanelProps) {
  return (
    <div role="tabpanel" id={`${name}-panel`} aria-labelledby={`${name}-tab-${active}`} className={className}>
      {children}
    </div>
  );
}
