import { expect, it, vi } from 'vitest';
import { forgetAccount } from '@/lib/figures/account-work';
import { rememberUserId } from '@/lib/storage/current-user';
import { snapshotSettings, type SnapshotSettings } from '../snapshot-settings';

const settings = (changes: Partial<SnapshotSettings> = {}) => ({ id: 'one', owner: null, folder: { name: 'Backups' } as never, ...changes });

it('keeps the settings, and tells all tabs about a change', async () => {
  expect(await snapshotSettings.read()).toBeNull();
  const listener = vi.fn();
  const stop = snapshotSettings.onChange(listener);
  await snapshotSettings.replace(settings());
  await vi.waitFor(() => expect(listener).toHaveBeenCalled());
  await snapshotSettings.update('one', { problem: 'failed' });
  expect(await snapshotSettings.read()).toMatchObject({ folder: { name: 'Backups' }, problem: 'failed' });
  stop();
});

it('does not bring back settings that were replaced or removed while a snapshot was written', async () => {
  await snapshotSettings.replace(settings({ id: 'two' }));
  await snapshotSettings.update('one', { problem: 'failed' });
  expect((await snapshotSettings.read())?.problem).toBeUndefined();
  await snapshotSettings.replace(null);
  await snapshotSettings.update('two', { problem: 'failed' });
  expect(await snapshotSettings.read()).toBeNull();
});

it('forgets the folder of an account that signs out, and no other', async () => {
  await snapshotSettings.replace(settings({ owner: 'ann' }));
  await forgetAccount('bob');
  expect(await snapshotSettings.read()).not.toBeNull();
  await forgetAccount('ann');
  expect(await snapshotSettings.read()).toBeNull();
  rememberUserId(undefined);
});
