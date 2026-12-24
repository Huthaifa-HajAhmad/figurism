import React from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

interface WorkspaceBarProps {
  /** The figure of a paper that the open chart belongs to, when there is one. */
  parent?: { name: string; address: string };
  /** The name of what is open. */
  title: React.ReactNode;
  /** Actions for the whole figure, such as save and export. */
  children: React.ReactNode;
}

function Step({ name, address, className = '' }: { name: string; address: string; className?: string }) {
  return (
    <span className={`flex flex-none items-center gap-1 ${className}`}>
      <Link href={address} className="max-w-48 truncate rounded-sm px-2 py-1 text-text-secondary transition-colors hover:bg-accent-light hover:text-text-primary">{name}</Link>
      <ChevronRight className="h-4 w-4 flex-none text-text-secondary" />
    </span>
  );
}

/** The bar above the figure: where the user is, and the actions for the whole figure. */
export function WorkspaceBar({ parent, title, children }: WorkspaceBarProps) {
  return (
    <header className="flex h-[54px] flex-none items-center gap-2 border-b border-border bg-canvas pl-5 pr-3.5 max-tablet:px-2">
      <Link href="/dashboard" className="text-h2 font-bold tracking-tight max-tablet:hidden">Figurism</Link>
      <nav aria-label="Where you are" className="mr-auto flex min-w-0 items-center gap-1 pl-5 text-[15px] max-tablet:pl-0">
        <Step name="Papers" address="/dashboard" className="max-tablet:hidden" />
        {parent && <Step {...parent} />}
        {title}
      </nav>
      {children}
    </header>
  );
}
