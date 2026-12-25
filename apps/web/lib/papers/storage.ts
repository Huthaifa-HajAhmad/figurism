import { createLocalCopies, type LocalCopy } from '@/lib/storage/local-copies';
import { createSyncedList } from '@/lib/storage/synced-list';
import type { Paper } from './paper';
import { MAX_PAPER_BYTES } from './schema';

export const paperCopies = createLocalCopies<Paper>('figurism_papers_v1');

const saved = createSyncedList<Paper>({
  copies: paperCopies,
  address: '/api/papers',
  one: 'paper',
  many: 'papers',
  maxBytes: MAX_PAPER_BYTES,
  fullMessage: 'The paper could not be saved: the browser storage is full. Delete old figures.',
});

export const getPapers = saved.list;
export const getPaper = saved.get;
export const savePaper = saved.save;
/** The charts of the paper stay. They are in no paper then, or in the other papers that use them. */
export const deletePaper = saved.remove;

/** True for a paper of an account that the server did not get, for example because the computer was offline. */
export const isWaitingForUpload = ({ owner, isUploaded }: LocalCopy<Paper>) => owner !== undefined && !isUploaded;
