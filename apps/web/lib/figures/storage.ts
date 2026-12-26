import { isShownTo } from '@/lib/storage/current-user';
import { createSyncedList, type SavePlace } from '@/lib/storage/synced-list';
import { listDrafts, readDraft, removeDraft, type Draft } from './drafts';
import { MAX_FIGURE_BYTES } from './limits';
import { figureCopies } from './local-copies';
import { moveTables } from './move-tables';
import { splitFigure } from './table-content';
import { keepTableFor, loadFigure, readTable } from './tables';
import type { ChartRecord, SavedFigure } from './types';
import { forgetOldTables, forgetTables } from './unused-tables';

/** The server gets the table only when it asks for it. Most changes of a chart change no table. */
async function packFigure({ id, title, templateId, journalPreset, updatedAt, editorState, tableId, tableFacts, table }: ChartRecord, isComplete: boolean) {
  const packed = { id, title, templateId, journalPreset, updatedAt, editorState, tableId, tableFacts };
  if (!isComplete) return packed;
  const content = await readTable({ tableId, table });
  return content && { ...packed, table: content };
}

const saved = createSyncedList<ChartRecord>({
  copies: figureCopies,
  address: '/api/figures',
  one: 'figure',
  many: 'figures',
  maxBytes: MAX_FIGURE_BYTES,
  pack: packFigure,
  needsReview: ({ tableFacts }) => !tableFacts.isPersonalDataReviewed,
  fullMessage: 'The figure could not be saved: the browser storage is full. Delete old figures or use a smaller dataset.',
});

export const createFigureId = () => `fig_${Math.random().toString(36).substring(2, 9)}_${Date.now().toString(36)}`;

export interface FigureList {
  figures: ChartRecord[];
  /** False when the server could not be asked, so a signed-in user may have more figures than these. */
  isComplete: boolean;
  /** Changes in this browser that were never saved. */
  drafts: Draft[];
  /** The person whose charts these are, null for a guest, and undefined when the server did not say it. */
  userId: string | null | undefined;
}

/** Lists the charts without their tables. */
export async function getSavedFigures(): Promise<FigureList> {
  await moveTables();
  void forgetOldTables();
  const before = figureCopies.read().map(({ tableId }) => tableId);
  const { items, isComplete, userId } = await saved.list();
  // The list drops copies of charts that were deleted on another computer.
  void forgetTables(before);
  return { figures: items, isComplete, drafts: listDrafts().filter((draft) => isShownTo(draft, userId)), userId };
}

/** A chart with its table. Null when one of them cannot be found. */
export async function getFigureById(id: string): Promise<SavedFigure | null> {
  const record = await saved.get(id);
  return record && loadFigure(record);
}

/** The time of the stored version. It needs no table, so it is also known when the table cannot be loaded. */
export const getFigureTime = async (id: string): Promise<string | null> => (await saved.get(id))?.updatedAt ?? null;

export interface SaveResult {
  /** The stored chart. Its time is later than "version" when the account already had a later one, which stays. */
  figure: ChartRecord;
  place: SavePlace;
  /** The time of the version that was sent. */
  version: string;
}

/** Saves in this browser and, for signed-in users, on the server. Throws when neither worked. */
export async function saveFigure(figure: SavedFigure): Promise<SaveResult> {
  const record = splitFigure(figure);
  // The table comes first: a chart must never point to a table that is not there.
  const before = figureCopies.find(record.id);
  const { item, place, version } = await keepTableFor({ tableId: record.tableId, owner: before?.owner }, record.table, (isKept) =>
    saved.save(isKept ? { ...record, table: undefined } : record));
  void forgetTables([record.tableId, ...(before ? [before.tableId] : [])]);
  return { figure: item, place, version };
}

export async function deleteFigure(id: string): Promise<void> {
  const tables = [figureCopies.find(id), readDraft(id)].flatMap((stored) => stored?.tableId ?? []);
  await saved.remove(id);
  removeDraft(id);
  await forgetTables(tables);
}

export async function duplicateFigure(id: string): Promise<ChartRecord | null> {
  // With its table: the original can be deleted before the server has the copy.
  const original = await getFigureById(id);
  if (!original) return null;
  const now = new Date().toISOString();
  return (await saveFigure({ ...original, id: createFigureId(), title: `${original.title} (Copy)`, createdAt: now, updatedAt: now })).figure;
}
