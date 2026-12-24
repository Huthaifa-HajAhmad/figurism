import Link from 'next/link';
import UserMenu from '@/components/auth/UserMenu';
import { MainNav } from '@/components/navigation/MainNav';

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex">
      <aside aria-label="Figurism" className="w-56 flex-shrink-0 border-r border-border h-screen sticky top-0 flex flex-col px-3 py-4">
        <Link href="/dashboard" className="mb-5 px-2.5 text-h2 font-semibold">Figurism</Link>
        <MainNav />
        <UserMenu />
      </aside>

      <main className="flex-1 min-w-0 overflow-auto min-h-screen">
        {children}
      </main>
    </div>
  );
}
