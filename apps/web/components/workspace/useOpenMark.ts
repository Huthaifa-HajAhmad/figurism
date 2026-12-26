import { useEffect } from 'react';
import { markAsOpen } from '@/lib/storage/open-work';

/** Tells the other tabs which paper or chart this page shows, so that opening a backup there does not replace it. */
export function useOpenMark(id: string | undefined) {
  useEffect(() => (id ? markAsOpen(id) : undefined), [id]);
}
