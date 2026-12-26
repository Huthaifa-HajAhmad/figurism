import { useEffect, useState } from 'react';
import { canUseFolders } from '@/lib/snapshots/folder';
import { snapshotSettings, type SnapshotSettings } from '@/lib/snapshots/snapshot-settings';
import { getUserId } from '@/lib/storage/current-user';

async function readOwnSettings(): Promise<SnapshotSettings | null> {
  const settings = await snapshotSettings.read();
  if (!settings) return null;
  const userId = await getUserId();
  // Another person must not see the folder. Without an answer of the server, it is most likely the same person as before.
  return userId === undefined || userId === settings.owner ? settings : null;
}

/** The settings of the automatic snapshots, null when they are off, and undefined while nothing is known or when this browser cannot make them. */
export function useSnapshots(): SnapshotSettings | null | undefined {
  const [settings, setSettings] = useState<SnapshotSettings | null | undefined>(undefined);
  useEffect(() => {
    if (!canUseFolders()) return;
    let isLeft = false;
    const read = () => {
      readOwnSettings().then((found) => { if (!isLeft) setSettings(found); }, (err) => console.warn('The settings of the snapshots could not be read:', err));
    };
    read();
    const stop = snapshotSettings.onChange(read);
    return () => {
      isLeft = true;
      stop();
    };
  }, []);
  return settings;
}
