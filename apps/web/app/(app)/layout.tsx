import { SnapshotKeeper } from '@/components/snapshots/SnapshotKeeper';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <main><SnapshotKeeper />{children}</main>;
}
