import { createSyncedList } from '@/lib/storage/synced-list';
import type { Paper } from './paper';

const saved = createSyncedList<Paper>({
  localKey: 'figurism_papers_v1',
  address: '/api/papers',
  one: 'paper',
  many: 'papers',
  fullMessage: 'The paper could not be saved: the browser storage is full. Delete old figures.',
});

export const getPapers = saved.list;
export const getPaper = saved.get;
export const savePaper = (paper: Paper) => saved.save(paper);
/** The charts of the paper stay. They are in no paper then, or in the other papers that use them. */
export const deletePaper = saved.remove;
