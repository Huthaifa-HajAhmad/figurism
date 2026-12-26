import React from 'react';
import { Button } from '@/components/ui/Button';
import { useSnapshots } from '@/components/snapshots/useSnapshots';
import type { BackupSuggestion as Suggestion } from '@/lib/backup/work-status';
import { canUseFolders } from '@/lib/snapshots/folder';

function describe({ count, lastBackup }: Suggestion): string {
  const [what, verb, its] = count === 1 ? ['1 paper or chart', 'is', 'its'] : [`${count} papers and charts`, 'are', 'their'];
  if (!lastBackup) return `${what} ${verb} in no backup yet.`;
  return `${what} ${verb} not in a backup in ${its} present version. Your last backup is from ${new Date(lastBackup).toLocaleDateString()}.`;
}

/** Suggests a backup and gives the reason. Automatic snapshots make it unnecessary, and they report their problems themselves. */
export function BackupSuggestion({ suggestion, onDownload, onDismiss }: { suggestion: Suggestion; onDownload: () => void; onDismiss: () => void }) {
  const snapshots = useSnapshots();
  // Undefined: the browser is still looking for the settings, unless it cannot make snapshots at all.
  if (snapshots || (snapshots === undefined && canUseFolders())) return null;
  return (
    <section aria-label="Suggestion" className="mx-12 mb-7 flex flex-wrap items-center gap-3 rounded-md border border-border bg-accent-subtle p-4 text-sm max-tablet:mx-5">
      <p className="min-w-0 flex-1">{describe(suggestion)} If this browser loses its data, this work is gone.</p>
      <Button onClick={onDownload}>Make a backup</Button>
      <Button variant="quiet" onClick={onDismiss}>Not now</Button>
    </section>
  );
}
