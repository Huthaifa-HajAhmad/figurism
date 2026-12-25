// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const nextAuth = vi.hoisted(() => vi.fn(() => ({ handlers: {}, auth: vi.fn(), signIn: vi.fn(), signOut: vi.fn() })));
vi.mock('next-auth', () => ({ default: nextAuth }));
vi.mock('next-auth/providers/google', () => ({ default: (options: unknown) => ({ id: 'google', options }) }));
vi.mock('@auth/prisma-adapter', () => ({ PrismaAdapter: vi.fn() }));
vi.mock('../prisma', () => ({ default: {} }));

async function loadAuthConfig() {
  vi.resetModules();
  nextAuth.mockClear();
  const authModule = await import('../auth');
  const config = (nextAuth.mock.calls as unknown[][])[0][0] as { secret?: string; providers: unknown[]; callbacks: { jwt: (session: object) => Promise<unknown> } };
  return { config, isSignInAvailable: authModule.isSignInAvailable };
}

beforeEach(() => {
  for (const name of ['AUTH_SECRET', 'NEXTAUTH_SECRET', 'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'DATABASE_URL', 'HAS_ACCOUNTS']) {
    vi.stubEnv(name, '');
  }
});
afterEach(() => vi.unstubAllEnvs());

it('never falls back to a publicly known secret in production', async () => {
  vi.stubEnv('NODE_ENV', 'production');
  expect((await loadAuthConfig()).config.secret).toBeUndefined();
});

it('uses the configured secret', async () => {
  vi.stubEnv('NODE_ENV', 'production');
  vi.stubEnv('AUTH_SECRET', 'from-env');
  expect((await loadAuthConfig()).config.secret).toBe('from-env');
});

it('offers Google sign-in only when its credentials and the database are configured', async () => {
  const without = await loadAuthConfig();
  expect(without.config.providers).toHaveLength(0);
  expect(without.isSignInAvailable).toBe(false);

  vi.stubEnv('GOOGLE_CLIENT_ID', 'id');
  vi.stubEnv('GOOGLE_CLIENT_SECRET', 'secret');
  // Without a database, the same person would get a new id at every sign-in, and their work would seem to be gone.
  expect(await loadAuthConfig()).toMatchObject({ isSignInAvailable: false, config: { providers: [] } });

  vi.stubEnv('DATABASE_URL', 'postgresql://test');
  // The privacy page was built without accounts, so nobody may sign in, although the keys are there now.
  expect(await loadAuthConfig()).toMatchObject({ isSignInAvailable: false, config: { providers: [] } });

  vi.stubEnv('HAS_ACCOUNTS', 'true');
  const withCredentials = await loadAuthConfig();
  expect(withCredentials.config.providers).toHaveLength(1);
  expect(withCredentials.isSignInAvailable).toBe(true);
});

it('ends a session from an earlier build when this build has no accounts', async () => {
  for (const name of ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'DATABASE_URL']) vi.stubEnv(name, 'set');
  const session = { token: { id: 'ann' } };
  expect(await (await loadAuthConfig()).config.callbacks.jwt(session)).toBeNull();
  vi.stubEnv('HAS_ACCOUNTS', 'true');
  expect(await (await loadAuthConfig()).config.callbacks.jwt(session)).toEqual({ id: 'ann' });
});
