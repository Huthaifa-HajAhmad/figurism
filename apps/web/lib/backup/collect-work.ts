import { getSavedFigures } from '@/lib/figures/storage';
import { checksumOf, writeTableText } from '@/lib/figures/table-content';
import { readTable } from '@/lib/figures/tables';
import type { ChartRecord, TableContent } from '@/lib/figures/types';
import { getPapers } from '@/lib/papers/storage';
import type { Work } from './backup-file';
import { findDamagedLists } from './damaged-lists';

export interface CollectedWork {
  work: Work;
  /** The titles of charts that are not in "work", because their table is lost or damaged. */
  missing: string[];
  /** False when the server did not answer, so an account can hold more work than this. */
  isComplete: boolean;
  /** The person whose work this is, null for a guest, and undefined when that is not sure. */
  userId: string | null | undefined;
  /** Lists that this browser cannot read, for example "charts". What was in them is not in "work". */
  damaged: string[];
}

/** What only this browser needs. JSON leaves out fields that are undefined. */
const LOCAL_FIELDS = { owner: undefined, isUploaded: undefined, table: undefined };

/** The id of a table is its checksum, so a damaged table does not fit its id. A backup with such a table could not be opened. */
async function readSoundTable(chart: ChartRecord): Promise<TableContent | null> {
  const table = await readTable(chart);
  return table && checksumOf(writeTableText(table)) === chart.tableId ? table : null;
}

/** Reads all work that this user may see, with its tables. */
export async function collectWork(): Promise<CollectedWork> {
  const [papers, saved] = await Promise.all([getPapers(), getSavedFigures()]);
  const tables: Record<string, TableContent> = {};
  /** A chart and its unsaved changes can have the same title. */
  const missing = new Set<string>();

  /** Reads one table after the other, and gives the charts whose table is there. */
  async function withTables(charts: ChartRecord[]): Promise<ChartRecord[]> {
    const complete: ChartRecord[] = [];
    for (const chart of charts) {
      const table = tables[chart.tableId] ?? (await readSoundTable(chart));
      if (table) {
        tables[chart.tableId] = table;
        complete.push({ ...chart, ...LOCAL_FIELDS });
      } else {
        missing.add(chart.title.trim() || 'Untitled chart');
      }
    }
    return complete;
  }

  const charts = await withTables(saved.figures);
  const drafts = await withTables(saved.drafts);
  return {
    work: { papers: papers.items.map((paper) => ({ ...paper, ...LOCAL_FIELDS })), charts, drafts, tables },
    missing: [...missing],
    isComplete: papers.isComplete && saved.isComplete,
    // Another person can sign in between the two answers. Then this is the work of nobody in particular.
    userId: papers.userId === saved.userId ? papers.userId : undefined,
    damaged: findDamagedLists(),
  };
}
