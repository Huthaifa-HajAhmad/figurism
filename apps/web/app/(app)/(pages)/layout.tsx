import Link from 'next/link';
import UserMenu from '@/components/auth/UserMenu';
import { LegalLinks } from '@/components/legal/LegalLinks';
import { MainNav } from '@/components/navigation/MainNav';

/** The frame of the pages that show no single figure. A page with a figure has its own bar. */
export default function PagesLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="sticky top-0 z-20 flex h-[54px] items-center gap-6 overflow-x-clip border-b border-border bg-canvas pl-5 pr-3.5">
        <Link href="/dashboard" className="text-h2 font-bold tracking-tight">Figurism</Link>
        <MainNav />
        <UserMenu />
      </header>
      {children}
      <footer className="border-t border-border px-5 py-6"><LegalLinks /></footer>
    </>
  );
}
