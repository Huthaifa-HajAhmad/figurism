'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ScatterChart, LayoutDashboard, LayoutPanelTop, Table2 } from 'lucide-react';

const PAGES = [
  { href: '/dashboard', name: 'Dashboard', icon: LayoutDashboard },
  { href: '/templates', name: 'Templates', icon: ScatterChart },
  { href: '/composer', name: 'Manuscript Composer', icon: LayoutPanelTop },
  { href: '/upload', name: 'Datasets', icon: Table2 },
];

export function MainNav() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="flex-1 flex flex-col gap-1">
      {PAGES.map(({ href, name, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={path === href ? 'page' : undefined}
          className="flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm font-medium text-text-secondary transition-colors hover:bg-surface hover:text-text-primary aria-[current=page]:bg-accent-light aria-[current=page]:text-text-primary"
        >
          <Icon className="w-4 h-4" />
          {name}
        </Link>
      ))}
    </nav>
  );
}
