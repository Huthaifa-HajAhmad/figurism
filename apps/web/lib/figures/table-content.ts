import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';
import type { ChartRecord, SavedFigure, TableContent } from './types';

/** The text that is stored. The order of the fields is fixed, so the same table always gives the same text. */
export const writeTableText = ({ headers, rows, canvasData }: TableContent) => JSON.stringify({ headers, rows, canvasData });

/** The checksum (SHA-256) of a table is its id: the same table has the same id everywhere, and no other table has it. */
export const checksumOf = (text: string) => bytesToHex(sha256(utf8ToBytes(text)));

/** Reading a large table takes some milliseconds, and the editor asks after every change. */
const knownIds = new WeakMap<TableContent['rows'], Pick<TableContent, 'headers' | 'canvasData'> & { id: string }>();

export function rememberTableId({ headers, rows, canvasData }: TableContent, id: string): void {
  knownIds.set(rows, { headers, canvasData, id });
}

export function tableIdOf(table: TableContent): string {
  const known = knownIds.get(table.rows);
  if (known && known.headers === table.headers && known.canvasData === table.canvasData) return known.id;
  const id = checksumOf(writeTableText(table));
  rememberTableId(table, id);
  return id;
}

/** Takes the table out of a chart. */
export function splitFigure({ dataSnapshot, ...figure }: SavedFigure): ChartRecord & { table: TableContent } {
  const { headers, rows, canvasData, fileName, isPersonalDataReviewed, isExample, isCut, chosenTypes } = dataSnapshot;
  const table = { headers, rows, canvasData };
  return { ...figure, tableId: tableIdOf(table), tableFacts: { fileName, isPersonalDataReviewed, isExample, isCut, chosenTypes }, table };
}

/** Puts the table back into a chart. */
export function joinFigure(record: ChartRecord, content: TableContent): SavedFigure {
  const { id, title, templateId, journalPreset, createdAt, updatedAt, editorState, tableId, tableFacts } = record;
  rememberTableId(content, tableId);
  return { id, title, templateId, journalPreset, createdAt, updatedAt, editorState, dataSnapshot: { ...content, ...tableFacts } };
}

/** Charts of an earlier version of the app hold their table themselves. */
export const upgradeRecord = <Stored extends ChartRecord>(stored: Stored | (Omit<Stored, keyof ChartRecord> & SavedFigure)): Stored =>
  ('dataSnapshot' in stored ? splitFigure(stored) : stored) as Stored;
