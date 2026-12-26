import { gzipSync, strToU8 } from 'fflate';
import { expect, it } from 'vitest';
import { splitFigure } from '@/lib/figures/table-content';
import { paperWith, savedChart } from '@/test/papers';
import { writeBackupFile, type Work } from '../backup-file';
import { readBackupFile } from '../read-backup';

const { table, ...chart } = splitFigure(savedChart('a'));
const work = (changes: Partial<Work> = {}): Work => ({ papers: [paperWith()], charts: [chart], drafts: [], tables: { [chart.tableId]: table }, ...changes });
const file = (changes?: Partial<Work>) => writeBackupFile(work(changes), new Date('2026-12-26T10:00:00Z'));
const pack = (content: unknown) => gzipSync(strToU8(JSON.stringify(content))) as Uint8Array<ArrayBuffer>;

it('reads what was written', async () => {
  const content = work();
  const backup = await readBackupFile(await writeBackupFile(content, new Date('2026-12-26T10:00:00Z')));
  expect(backup).toEqual({ createdAt: '2026-12-26T10:00:00.000Z', work: JSON.parse(JSON.stringify(content)), unreadable: [] });
});

it.each<[string, Uint8Array<ArrayBuffer>, string]>([
  ['a file of another program', new Uint8Array([1, 2, 3]), 'other-file'],
  ['an empty file', new Uint8Array(), 'other-file'],
  ['another compressed file', pack({ hello: 1 }), 'other-file'],
  ['a file that is cut off', (await file()).slice(0, 200), 'damaged'],
  ['a file of a newer version', pack({ app: 'figurism', version: 2 }), 'newer'],
  ['a backup without its lists', pack({ app: 'figurism', version: 1, createdAt: '2026-12-26T10:00:00.000Z' }), 'damaged'],
])('refuses %s', async (_, bytes, problem) => {
  expect(await readBackupFile(bytes)).toBe(problem);
});

it('finds a single changed byte', async () => {
  const bytes = await file();
  bytes[bytes.length - 6] ^= 1; // A part of the check number at the end.
  expect(await readBackupFile(bytes)).toBe('damaged');
});

it('stops when the unpacked content is too large', async () => {
  expect(await readBackupFile(gzipSync(new Uint8Array(5000)) as Uint8Array<ArrayBuffer>, 1000)).toBe('too-large');
});

it('refuses a table that does not fit its checksum', async () => {
  expect(await readBackupFile(await file({ tables: { [chart.tableId]: { ...table, rows: [[1, 99]] } } }))).toBe('damaged');
});

it('leaves out single parts that it does not understand, and names them', async () => {
  const lost = { ...chart, id: 'b', title: 'No table', tableId: 'f'.repeat(64) };
  const strange = { ...paperWith(), title: 'Strange paper', journal: 'unknown' as never };
  const backup = await readBackupFile(await file({ charts: [chart, lost], papers: [strange] }));
  expect(backup).toMatchObject({ work: { papers: [], charts: [{ id: 'a' }] }, unreadable: ['Strange paper', 'No table'] });
});

it('reads long texts, because the browser does not limit them', async () => {
  const long = 'x'.repeat(6000);
  const backup = await readBackupFile(await file({ papers: [{ ...paperWith({ captionIntroduction: long }), title: long }], charts: [{ ...chart, title: long }] }));
  expect(backup).toMatchObject({ unreadable: [], work: { papers: [{ title: long }], charts: [{ title: long }] } });
});
