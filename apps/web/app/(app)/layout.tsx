import Link from 'next/link';
import UserMenu from '@/components/auth/UserMenu';

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex">
      {/* Sidebar Navigation Skeleton */}
      <aside className="w-[260px] glass-panel border-r border-border h-screen sticky top-0 flex flex-col p-4">
        <div className="mb-8 px-4">
          <Link href="/dashboard" className="font-display text-h2 text-accent">Figurism</Link>
        </div>
        
        <nav className="flex-1 flex flex-col gap-2">
          <Link href="/dashboard" className="flex items-center gap-3 px-4 py-2 rounded-md hover:bg-surface text-text-secondary hover:text-text-primary transition-colors">
            <span>📊</span> Dashboard
          </Link>
          <Link href="/visualizations" className="flex items-center gap-3 px-4 py-2 rounded-md hover:bg-surface text-text-secondary hover:text-text-primary transition-colors">
            <span>📈</span> Visualizations
          </Link>
          <Link href="/composer" className="flex items-center gap-3 px-4 py-2 rounded-md hover:bg-surface text-text-secondary hover:text-text-primary transition-colors">
            <span>📐</span> Manuscript Composer
          </Link>
          <Link href="/upload" className="flex items-center gap-3 px-4 py-2 rounded-md hover:bg-surface text-text-secondary hover:text-text-primary transition-colors">
            <span>📁</span> Datasets
          </Link>
        </nav>
        
        <div className="mt-auto flex flex-col gap-2">
          <Link href="/settings" className="flex items-center gap-3 px-4 py-2 rounded-md hover:bg-surface text-text-secondary hover:text-text-primary transition-colors">
            <span>⚙️</span> Settings
          </Link>
          <UserMenu />
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-auto bg-canvas min-h-screen">
        {children}
      </main>
    </div>
  );
}
