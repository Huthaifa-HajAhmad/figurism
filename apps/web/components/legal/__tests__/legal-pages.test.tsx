import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { findProblems } from '@/test/accessibility';

const auth = vi.hoisted(() => ({ isSignInAvailable: false }));
const site = vi.hoisted(() => ({ SITE_DETAILS: {} as Record<string, string | null>, ACCOUNT_DETAILS: {} as Record<string, string | null>, IS_CHECKED_BY_LAWYER: true }));
vi.mock('@/lib/auth', () => auth);
vi.mock('@/lib/legal/site-details', () => site);
vi.mock('next/navigation', () => ({ usePathname: () => '/privacy' }));
vi.mock('next-auth/react', () => ({ useSession: () => ({ data: null }) }));

import PagesLayout from '@/app/(app)/(pages)/layout';
import PrivacyPage from '@/app/(app)/(pages)/privacy/page';
import TermsPage from '@/app/(app)/(pages)/terms/page';
import LoginPage from '@/app/(auth)/login/page';
import LandingPage from '@/app/page';

const { SITE_DETAILS, ACCOUNT_DETAILS } = await vi.importActual<typeof import('@/lib/legal/site-details')>('@/lib/legal/site-details');
const fill = (details: object) => Object.fromEntries(Object.keys(details).map((name) => [name, `the ${name}`]));

beforeEach(() => {
  auth.isSignInAvailable = false;
  Object.assign(site, { SITE_DETAILS: fill(SITE_DETAILS), ACCOUNT_DETAILS: fill(ACCOUNT_DETAILS), IS_CHECKED_BY_LAWYER: true });
});
afterEach(cleanup);

const textOf = (Page: () => React.ReactNode) => {
  cleanup();
  return render(<Page />).container.textContent!;
};

it('is a draft while a fact is missing or nobody has checked it', () => {
  for (const Page of [PrivacyPage, TermsPage]) {
    expect(textOf(Page)).not.toMatch(/draft|missing/);
    site.IS_CHECKED_BY_LAWYER = false;
    expect(textOf(Page)).toContain('This page is a draft');
    site.IS_CHECKED_BY_LAWYER = true;
    site.SITE_DETAILS.operator = null;
    expect(textOf(Page)).toMatch(/This page is a draft.*\[missing: person or institution\]/);
    site.SITE_DETAILS.operator = 'the operator';
  }
});

it('shows every fact of the website, so that no fact is asked for without need', () => {
  auth.isSignInAvailable = true;
  const text = textOf(PrivacyPage) + textOf(TermsPage);
  for (const fact of [...Object.values(site.SITE_DETAILS), ...Object.values(site.ACCOUNT_DETAILS)]) expect(text).toContain(fact);
});

it('speaks about accounts only when users can sign in, and needs the facts about them only then', () => {
  site.ACCOUNT_DETAILS.backupTime = null;
  expect(textOf(PrivacyPage)).not.toMatch(/When you sign in|session-token|draft/);
  auth.isSignInAvailable = true;
  expect(textOf(PrivacyPage)).toMatch(/draft.*When you sign in.*\[missing: storage time of backups\].*session-token/);
});

it('names everything that an account stores, and what signing out and deleting remove', () => {
  auth.isSignInAvailable = true;
  const text = textOf(PrivacyPage);
  expect(text).toMatch(/its title, settings, labels and table, and the name of the file/);
  expect(text).toMatch(/When you sign out, .* all remembered column names/);
  expect(text).toMatch(/This deletes your profile and sign-in data/);
});

it.each([
  ['the pages with the top bar', () => <PagesLayout>{null}</PagesLayout>], ['the first page', LandingPage], ['the login page', LoginPage],
])('is linked on %s', (_, Page) => {
  render(<Page />);
  expect(screen.getByRole('link', { name: 'Privacy' }).getAttribute('href')).toBe('/privacy');
  expect(screen.getByRole('link', { name: 'Terms of use' }).getAttribute('href')).toBe('/terms');
});

it.each([['privacy', PrivacyPage], ['terms', TermsPage]])('can be read with a screen reader: %s', async (_, Page) => {
  render(<PagesLayout><Page /></PagesLayout>);
  expect(await findProblems(document.body)).toEqual([]);
});

it('says that a backup file holds the research data and is not sent to us', () => {
  expect(textOf(PrivacyPage)).toMatch(/backup file.*not encrypted.*never sent to us/);
});
