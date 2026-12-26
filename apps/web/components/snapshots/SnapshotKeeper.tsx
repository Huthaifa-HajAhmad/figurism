'use client';

import { useEffect } from 'react';
import { KEEP_WORK_NOW } from '@/lib/figures/account-work';
import { canUseFolders } from '@/lib/snapshots/folder';
import { saveSnapshot } from '@/lib/snapshots/snapshots';

/** How often the page looks for changes. In milliseconds. */
const LOOK_EVERY = 60_000;

const save = (options?: { isLeaving: boolean }) => {
  saveSnapshot(options).catch((err) => console.warn('Snapshots do not work in this browser:', err));
};

/** Saves automatic snapshots while any page of the app is open. It shows nothing itself: `SnapshotStatus` does. */
export function SnapshotKeeper() {
  useEffect(() => {
    if (!canUseFolders()) return;
    save();
    const timer = setInterval(save, LOOK_EVERY);
    const saveWhenHidden = () => {
      if (document.visibilityState !== 'hidden') return;
      // The page keeps the last change for a moment before it stores it.
      window.dispatchEvent(new Event(KEEP_WORK_NOW));
      save({ isLeaving: true });
    };
    document.addEventListener('visibilitychange', saveWhenHidden);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', saveWhenHidden);
    };
  }, []);
  return null;
}
