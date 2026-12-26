import { hasDamagedDraft } from '@/lib/figures/drafts';
import { figureCopies } from '@/lib/figures/local-copies';
import { paperCopies } from '@/lib/papers/storage';

/** What this browser stored but cannot read any more. The app shows such work as if it were not there. */
export function findDamagedLists(): string[] {
  return [
    ...(paperCopies.isDamaged() ? ['papers'] : []),
    ...(figureCopies.isDamaged() ? ['charts'] : []),
    ...(hasDamagedDraft() ? ['unsaved changes'] : []),
  ];
}
