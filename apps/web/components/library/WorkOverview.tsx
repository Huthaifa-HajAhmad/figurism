import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Badge } from '@/components/ui/Badge';
import type { StoredBackup } from '@/lib/backup/backup-history';
import type { WorkItem, WorkState } from '@/lib/backup/work-status';
import { askToKeepWork } from '@/lib/storage/keep-storage';
import { countOf } from './count-of';

const STATES: Record<WorkState, { label: string; tone: React.ComponentProps<typeof Badge>['tone'] }> = {
  unsaved: { label: 'Not saved', tone: 'warning' },
  browser: { label: 'Only in this browser', tone: 'neutral' },
  backup: { label: 'In a backup', tone: 'success' },
  account: { label: 'In your account', tone: 'success' },
};

const KINDS: Record<StoredBackup['kind'], string> = { download: 'Downloaded', snapshot: 'Automatic', opened: 'Opened here' };

const LIST_CLASS = 'mt-2 max-h-80 divide-y divide-border overflow-y-auto';
const ROW_CLASS = 'flex flex-wrap items-center gap-3 py-2';

function WorkRow({ item: { title, address, kind, changedAt, status, isInBackup } }: { item: WorkItem }) {
  const { label, tone } = STATES[status];
  return (
    <li className={ROW_CLASS}>
      <Link href={address} className="min-w-0 flex-1 truncate font-medium hover:text-accent">{title}</Link>
      <span className="text-xs text-text-secondary">{kind === 'paper' ? 'Paper' : 'Chart'}, changed {new Date(changedAt).toLocaleString()}</span>
      <Badge tone={tone}>{status === 'unsaved' && isInBackup ? 'Not saved, but in a backup' : label}</Badge>
    </li>
  );
}

const count = (number: number, one: string) => `${number} ${one}${number === 1 ? '' : 's'}`;

function BackupRow({ backup: { kind, at, name, isIncomplete, papers, charts, drafts } }: { backup: StoredBackup }) {
  return (
    <li className={ROW_CLASS}>
      <span className="min-w-0 flex-1 truncate font-medium">{name}</span>
      <span className="text-xs text-text-secondary">
        {KINDS[kind]}, {new Date(at).toLocaleString()}, {count(papers, 'paper')}, {count(charts, 'chart')}, {count(drafts, 'unsaved change')}
      </span>
      {isIncomplete && <Badge tone="warning">Not complete</Badge>}
    </li>
  );
}

function KeepingNote() {
  const [isKept, setIsKept] = useState<boolean | null>(null);
  useEffect(() => {
    let isLeft = false;
    askToKeepWork().then((answer) => { if (!isLeft) setIsKept(answer); }, (err) => console.warn('The browser did not say whether it keeps the work:', err));
    return () => { isLeft = true; };
  }, []);
  if (isKept === null) return null;
  return (
    <p className="text-text-secondary">
      {isKept
        ? 'The browser agreed not to clear this work by itself when the disk is nearly full. You can still delete it with the website data.'
        : 'The browser can clear this work by itself when the disk is nearly full. A backup protects you from that.'}
    </p>
  );
}

interface WorkOverviewProps {
  items: WorkItem[];
  work: { papers: unknown[]; charts: unknown[]; drafts: unknown[] };
  backups: StoredBackup[];
}

/** Everything that the user has, with the place where it is saved, and the backups that this browser knows of. */
export function WorkOverview({ items, work, backups }: WorkOverviewProps) {
  return (
    <details className="mx-12 mb-7 rounded-md border border-border p-4 text-sm max-tablet:mx-5">
      <summary className="cursor-pointer">
        <span className="font-semibold">Your work in this browser</span>
        <span className="ml-2 text-text-secondary">
          {countOf(work.papers, 'paper')}, {countOf(work.charts, 'chart')} and {countOf(work.drafts, 'unsaved change')}.{' '}
          {backups.length > 0 ? `Last backup: ${new Date(backups[0].at).toLocaleString()}.` : 'No backup yet.'}
        </span>
      </summary>
      <div className="mt-4 space-y-4">
        <ul aria-label="Papers and charts" className={LIST_CLASS}>{items.map((item) => <WorkRow key={item.id} item={item} />)}</ul>
        {backups.length > 0 && (
          <div>
            <h2 className="font-semibold">Backups</h2>
            <p className="text-text-secondary">Files that this browser saved or opened. Figurism cannot see whether a file is still there.</p>
            {/* It holds no links, so the keyboard can only scroll it when the list itself takes the focus. */}
            <ul aria-label="Backups" tabIndex={0} className={LIST_CLASS}>{backups.map((backup) => <BackupRow key={backup.kind + backup.name + backup.at} backup={backup} />)}</ul>
          </div>
        )}
        <KeepingNote />
      </div>
    </details>
  );
}
