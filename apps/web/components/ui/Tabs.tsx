'use client';

import React from 'react';

interface TabListProps<Id extends string> {
  /** Connects the tabs to the TabPanel with the same name. */
  name: string;
  /** What the tabs are about, for screen readers. */
  label: string;
  tabs: readonly { id: Id; content: React.ReactNode }[];
  active: Id;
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
  name, label, tabs, active, onChange, className = '', tabClassName = '',
}: TabListProps<Id>) {
  const move = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const position = nextPosition(event.key, tabs.findIndex((tab) => tab.id === active), tabs.length);
    if (position === null) return;
    event.preventDefault();
    onChange(tabs[position].id);
    event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')[position].focus();
  };

  return (
    <div role="tablist" aria-label={label} onKeyDown={move} className={`flex border-b border-border ${className}`}>
      {tabs.map(({ id, content }) => (
        <button
          key={id}
          type="button"
          role="tab"
          id={`${name}-tab-${id}`}
          aria-controls={`${name}-panel`}
          aria-selected={active === id}
          tabIndex={active === id ? 0 : -1}
          onClick={() => onChange(id)}
          className={`font-semibold border-b-2 transition-colors ${tabClassName} ${
            active === id ? 'border-accent text-text-primary' : 'border-transparent text-text-secondary hover:text-text-primary'
          }`}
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
