import { listDrafts } from '@/lib/figures/drafts';
import { figureCopies } from '@/lib/figures/local-copies';
import { getSavedFigures } from '@/lib/figures/storage';
import { isTableSound } from '@/lib/figures/tables';
import type { ChartRecord } from '@/lib/figures/types';
import type { Paper } from '@/lib/papers/paper';
import { getPapers, paperCopies } from '@/lib/papers/storage';
import { isShownTo } from '@/lib/storage/current-user';
import { readChart, readPaper } from './backup-schema';
import type { Work } from './backup-file';

/** A chart can have a saved version, unsaved changes, or both. They belong together, because the unsaved changes hide the saved version. */
export interface Versions<Item> {
  saved?: Item;
  draft?: Item;
}

export interface Compared<Item> {
  id: string;
  title: string;
  /** "foreign": this browser has a version of another account, which the user cannot see. It must stay as it is, also when the user has an own version. */
  status: 'new' | 'same' | 'different' | 'foreign';
  here: Versions<Item>;
  file: Versions<Item>;
  /** True when only the unsaved changes are different. */
  isSavedSame: boolean;
  /** What was stored in this browser when it was compared, see `stampsHere`. */
  stamp: string | undefined;
}

export interface ComparedWork {
  papers: Compared<Paper>[];
  charts: Compared<ChartRecord>[];
  /** Tables of charts in this browser that are lost or damaged here, but not in the file. */
  lostTables: string[];
  /** The person who was signed in, null for a guest, and undefined when the server did not say it. */
  userId: string | null | undefined;
}

/** The times of everything in this browser, also of work that the user cannot see. Another time means that it was changed. */
export function stampsHere(): Map<string, string> {
  const stamps = new Map<string, string>();
  for (const { id, updatedAt } of [...paperCopies.read(), ...figureCopies.read(), ...listDrafts()]) {
    stamps.set(id, `${stamps.get(id) ?? ''}${updatedAt};`);
  }
  return stamps;
}

interface StateHere {
  stamps: Map<string, string>;
  foreignIds: Set<string>;
}

/** "before" are the stamps from before the lists were loaded. A change that came while they loaded must count as a change. */
function readStateHere(before: Map<string, string>, userId: string | null | undefined): StateHere {
  const isForeign = (item: { owner?: string }) => !isShownTo(item, userId);
  return {
    // Loading the lists removes what was deleted on another computer. That is no change by the user.
    stamps: new Map([...stampsHere().keys()].flatMap((id) => (before.has(id) ? [[id, before.get(id)!]] : []))),
    foreignIds: new Set([...paperCopies.read(), ...figureCopies.read(), ...listDrafts()].filter(isForeign).map(({ id }) => id)),
  };
}

/** Gives the fields one order, because it can differ although the content is the same. */
const sorted = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(sorted);
  if (typeof value !== 'object' || value === null) return value;
  return Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1)).map(([key, part]) => [key, sorted(part)]));
};

/** The content without its times. The decision about personal data does not count either, because it is made again for each file. */
function contentOf<Item extends Paper | ChartRecord>(item: Item | undefined, read: (value: unknown) => Item | null): string | null {
  const known = item && read(item);
  if (!known) return null;
  const facts = 'tableFacts' in known ? { tableFacts: { ...known.tableFacts, isPersonalDataReviewed: undefined } } : {};
  return JSON.stringify(sorted({ ...known, ...facts, createdAt: undefined, updatedAt: undefined }));
}

const byId = <Item extends { id: string }>(items: Item[]) => new Map(items.map((item) => [item.id, item]));

function compareItems<Item extends Paper | ChartRecord>(file: Versions<Item[]>, here: Versions<Item[]>, read: (value: unknown) => Item | null, { stamps, foreignIds }: StateHere): Compared<Item>[] {
  const [fileSaved, fileDrafts, hereSaved, hereDrafts] = [file.saved, file.draft, here.saved, here.draft].map((items) => byId(items ?? []));
  return [...new Set([...fileSaved.keys(), ...fileDrafts.keys()])].map((id) => {
    const inFile = { saved: fileSaved.get(id), draft: fileDrafts.get(id) };
    const inBrowser = { saved: hereSaved.get(id), draft: hereDrafts.get(id) };
    const isSavedSame = contentOf(inFile.saved, read) === contentOf(inBrowser.saved, read);
    const isSame = isSavedSame && contentOf(inFile.draft, read) === contentOf(inBrowser.draft, read);
    const isHere = Boolean(inBrowser.saved ?? inBrowser.draft);
    const status = foreignIds.has(id) ? 'foreign' : !isHere ? 'new' : isSame ? 'same' : 'different';
    return { id, title: (inFile.draft ?? inFile.saved)!.title, status, here: inBrowser, file: inFile, isSavedSame, stamp: stamps.get(id) };
  });
}

/** Finds what a backup would add to this browser, and what is different. It changes nothing. */
export async function compareWork(work: Work): Promise<ComparedWork> {
  const before = stampsHere();
  const [papers, { figures, drafts }] = await Promise.all([getPapers(), getSavedFigures()]);
  const state = readStateHere(before, papers.userId);
  const lostTables: string[] = [];
  for (const id of new Set([...figures, ...drafts].map(({ tableId }) => tableId))) {
    if (work.tables[id] && !(await isTableSound(id, work.tables[id]))) lostTables.push(id);
  }
  return {
    papers: compareItems({ saved: work.papers }, { saved: papers.items }, readPaper, state),
    charts: compareItems({ saved: work.charts, draft: work.drafts }, { saved: figures, draft: drafts }, readChart, state),
    lostTables,
    userId: papers.userId,
  };
}
