import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readBackupFile, type Backup } from '@/lib/backup/read-backup';
import { writeDraft } from '@/lib/figures/drafts';
import { figureCopies } from '@/lib/figures/local-copies';
import { saveFigure } from '@/lib/figures/storage';
import { inTableOrder } from '@/lib/figures/table-lock';
import { tableIdOf } from '@/lib/figures/table-content';
import { dropTable } from '@/lib/figures/tables';
import { savePaper } from '@/lib/papers/storage';
import * as work from '@/lib/backup/collect-work';
import { rememberUserId, stopSaving } from '@/lib/storage/current-user';
import { tableStore } from '@/lib/storage/table-store';
import { createAccountServer, type AccountServer } from '@/test/account-server';
import { paperWith, savedChart } from '@/test/papers';
import { createFolder, keepSettingsInMemory } from '@/test/snapshot-folder';
import { snapshotSettings } from '../snapshot-settings';
import { continueSnapshots, saveSnapshot, turnOffSnapshots, turnOnSnapshots } from '../snapshots';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const START = new Date(2026, 11, 26, 10).getTime();

let server: AccountServer;
let place: ReturnType<typeof createFolder>;
let now: number;
const later = (time: number) => { now += time; };

const names = () => [...place.files.keys()].sort();
const contentOf = async (name: string) => (await readBackupFile(place.files.get(name) as Uint8Array<ArrayBuffer>) as Backup).work;
const change = async (title: string, id = 'a') => { await saveFigure(savedChart(id, { title })); };
const problem = async () => (await snapshotSettings.read())?.problem;

beforeEach(async () => {
  localStorage.clear();
  rememberUserId(undefined);
  server = createAccountServer();
  server.user = null;
  vi.stubGlobal('fetch', vi.fn(server.respond));
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  now = START;
  vi.spyOn(Date, 'now').mockImplementation(() => now);
  keepSettingsInMemory();
  place = createFolder();
});
afterEach(async () => {
  await inTableOrder(async () => {});
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('turning on', () => {
  it('saves everything at once, as an ordinary backup file', async () => {
    await savePaper(paperWith());
    await change('First');
    writeDraft(savedChart('b', { title: 'Not saved' }));
    await turnOnSnapshots(place.folder);
    expect(names()).toEqual([expect.stringMatching(/^figurism-snapshot-2026-12-26-[a-z0-9]+\.figurism$/)]);
    expect(await contentOf(names()[0])).toMatchObject({ papers: [{ title: 'My paper' }], charts: [{ title: 'First' }], drafts: [{ title: 'Not saved' }] });
    expect((await snapshotSettings.read())?.saved?.at).toBe(new Date(START).toISOString());
  });

  it('writes no empty file, but starts as soon as there is work', async () => {
    await turnOnSnapshots(place.folder);
    expect(names()).toEqual([]);
    await change('First');
    later(5 * MINUTE);
    await saveSnapshot();
    expect(names()).toHaveLength(1);
  });
});

describe('while the app is open', () => {
  beforeEach(async () => {
    await change('First');
    await turnOnSnapshots(place.folder);
  });

  it('saves a change after a pause, into the one file of this day', async () => {
    await change('Second');
    later(MINUTE);
    await saveSnapshot();
    expect((await contentOf(names()[0])).charts[0].title).toBe('First');
    later(5 * MINUTE);
    await saveSnapshot();
    expect(names()).toHaveLength(1);
    expect((await contentOf(names()[0])).charts[0].title).toBe('Second');
  });

  it('does not wait when the user leaves the page', async () => {
    await change('Second');
    later(MINUTE);
    await saveSnapshot({ isLeaving: true });
    expect((await contentOf(names()[0])).charts[0].title).toBe('Second');
  });

  it('writes nothing when nothing changed, also on another day', async () => {
    later(DAY);
    await saveSnapshot();
    expect(names()).toHaveLength(1);
  });

  it('keeps 30 days, and never removes a file that it did not make', async () => {
    const foreign = ['figurism-backup-2020-01-01.figurism', 'figurism-snapshot-2020-01-01-other.figurism', 'notes.txt'];
    for (const name of foreign) place.files.set(name, new Uint8Array(1));
    for (let day = 1; day <= 32; day++) {
      later(DAY);
      await change(`Day ${day}`);
      await saveSnapshot();
    }
    const own = names().filter((name) => !foreign.includes(name));
    expect(own).toHaveLength(30);
    expect(own[0]).toContain('2026-12-29');
    expect(names()).toEqual(expect.arrayContaining(foreign));
  });

  it('stops after it was turned off, and leaves the files', async () => {
    await turnOffSnapshots();
    await change('Second');
    later(DAY);
    await saveSnapshot();
    expect((await contentOf(names()[0])).charts[0].title).toBe('First');
    expect(await snapshotSettings.read()).toBeNull();
  });
});

describe('a good snapshot is never replaced by a worse one', () => {
  beforeEach(async () => {
    await change('Good');
    await turnOnSnapshots(place.folder);
    later(10 * MINUTE);
  });

  it('when the browser lost everything and the user starts again', async () => {
    const [good] = names();
    localStorage.clear();
    await saveSnapshot();
    expect(names()).toEqual([good]);
    await change('New start');
    later(10 * MINUTE);
    await saveSnapshot();
    expect(names()).toHaveLength(2);
    expect((await contentOf(good)).charts[0].title).toBe('Good');
  });

  it('when a table or a list cannot be read', async () => {
    const [good] = names();
    const lost = savedChart('lost', { dataSnapshot: { headers: ['x'], rows: [[7]], isPersonalDataReviewed: true } });
    await saveFigure(lost);
    await dropTable(tableIdOf(lost.dataSnapshot));
    await saveSnapshot();
    expect(names()).toEqual([good.replace('.figurism', '-incomplete.figurism'), good]);
    expect((await snapshotSettings.read())?.saved?.isIncomplete).toBe(true);
  });

  it('when the disk is full', async () => {
    const [good] = names();
    await change('Second');
    place.isFull = true;
    await saveSnapshot();
    expect((await contentOf(good)).charts[0].title).toBe('Good');
    expect(await problem()).toBe('failed');
    // A new day begins with an empty file, which must not stay.
    later(DAY);
    await saveSnapshot();
    expect(names()).toEqual([good]);
    place.isFull = false;
    later(5 * MINUTE);
    await saveSnapshot();
    expect([names().length, await problem()]).toEqual([2, undefined]);
  });
});

describe('problems', () => {
  beforeEach(async () => {
    await change('First');
    await turnOnSnapshots(place.folder);
    later(10 * MINUTE);
  });

  it('says that the browser asks for permission again, also when nothing changed, and one click continues', async () => {
    place.permission = 'prompt';
    await saveSnapshot();
    expect(await problem()).toBe('permission');
    await change('Second');
    await continueSnapshots((await snapshotSettings.read())!);
    expect(await problem()).toBeUndefined();
    expect((await contentOf(names()[0])).charts[0].title).toBe('Second');
  });

  it('stays paused when the user refuses', async () => {
    place.permission = 'prompt';
    place.answer = 'denied';
    await continueSnapshots((await snapshotSettings.read())!);
    expect(await problem()).toBe('permission');
  });

  it('forgets the question about the permission also when there is no work to save', async () => {
    place.permission = 'prompt';
    localStorage.clear();
    await saveSnapshot();
    await continueSnapshots((await snapshotSettings.read())!);
    expect(await problem()).toBeUndefined();
  });

  it('says that the folder is gone, and does not try again by itself', async () => {
    place.isGone = true;
    await change('Second');
    await saveSnapshot();
    expect(await problem()).toBe('folder');
    const collect = vi.spyOn(work, 'collectWork');
    later(DAY);
    await saveSnapshot();
    await saveSnapshot({ isLeaving: true });
    expect(collect).not.toHaveBeenCalled();
  });

  it('says that the folder is gone also when the browser finds it out while it asks', async () => {
    const settings = (await snapshotSettings.read())!;
    place.folder.requestPermission = async () => { throw new DOMException('Gone', 'NotFoundError'); };
    await continueSnapshots(settings);
    expect(await problem()).toBe('folder');
  });

  it('does not repeat a failed attempt each time when the user changes the tab', async () => {
    place.isFull = true;
    await change('Second');
    await saveSnapshot();
    const collect = vi.spyOn(work, 'collectWork');
    await saveSnapshot({ isLeaving: true });
    expect(collect).not.toHaveBeenCalled();
    later(5 * MINUTE);
    await saveSnapshot();
    expect(collect).toHaveBeenCalledTimes(1);
  });

  it('replaces an incomplete snapshot later, when everything can be read again', async () => {
    const lost = savedChart('lost', { dataSnapshot: { headers: ['x'], rows: [[8]], isPersonalDataReviewed: true } });
    await saveFigure(lost);
    const id = tableIdOf(lost.dataSnapshot);
    const text = await tableStore.read(id);
    await dropTable(id);
    await saveSnapshot();
    expect((await snapshotSettings.read())?.saved?.isIncomplete).toBe(true);
    await tableStore.write({ id, text: text!, owner: '', keptAt: now });
    later(60 * MINUTE);
    await saveSnapshot();
    expect((await snapshotSettings.read())?.saved?.isIncomplete).toBe(false);
  });
});

describe('accounts', () => {
  it('never puts the work of another person into the folder', async () => {
    server.user = 'ann';
    await change('Work of Ann');
    await turnOnSnapshots(place.folder);
    rememberUserId(undefined);
    server.user = 'bob';
    await change('Work of Bob', 'b');
    later(10 * MINUTE);
    await saveSnapshot();
    expect((await contentOf(names()[0])).charts.map(({ title }) => title)).toEqual(['Work of Ann']);
  });

  it('writes nothing when another person signs in while the work is read', async () => {
    await change('Work of a guest');
    await turnOnSnapshots(place.folder);
    await change('Changed');
    later(10 * MINUTE);
    server.figures.set('x', { ...figureCopies.read()[0], id: 'x', title: 'Work of Ann' });
    vi.stubGlobal('fetch', vi.fn(async (url: string, options?: RequestInit) => {
      server.user = url === '/api/figures' ? 'ann' : null;
      return server.respond(url, options);
    }));
    await saveSnapshot();
    expect((await contentOf(names()[0])).charts.map(({ title }) => title)).toEqual(['Work of a guest']);
  });

  it('asks the server only now and then while another person is signed in', async () => {
    await change('First');
    await turnOnSnapshots(place.folder);
    server.user = 'ann';
    await change('Second');
    later(10 * MINUTE);
    await saveSnapshot();
    server.requests.length = 0;
    later(MINUTE);
    await saveSnapshot();
    await saveSnapshot({ isLeaving: true });
    expect(server.requests).toEqual([]);
  });

  it('writes nothing when nobody knows who is signed in, or after signing out', async () => {
    await change('First');
    await turnOnSnapshots(place.folder);
    const [name] = names();
    await change('Second');
    later(10 * MINUTE);
    rememberUserId(undefined);
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('Offline'); }));
    await saveSnapshot();
    rememberUserId(null);
    stopSaving();
    await saveSnapshot();
    expect((await contentOf(name)).charts[0].title).toBe('First');
  });

  it('marks a file as incomplete when the server did not answer', async () => {
    server.user = 'ann';
    await change('First');
    await turnOnSnapshots(place.folder);
    figureCopies.update((copy) => ({ ...copy, updatedAt: new Date(now + 1).toISOString() }));
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('Offline'); }));
    later(10 * MINUTE);
    await saveSnapshot();
    expect(names().filter((name) => name.includes('incomplete'))).toHaveLength(1);
  });
});
