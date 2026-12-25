import React from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { parseText } from '@/lib/parser/csv-parser';
import { useDataStore } from '@/stores/data-store';
import { useTemplateStore } from '@/stores/template-store';
import { findProblems } from '@/test/accessibility';
import { openPaper, paperWith, savedChart, storeInBrowser } from '@/test/papers';
import DashboardPage from '../(pages)/dashboard/page';
import LandingPage from '../../page';
import LoginPage from '../../(auth)/login/page';
import PagesLayout from '../(pages)/layout';
import EditorClient from '../editor/EditorClient';
import TableOnePage from '../(pages)/table-one/page';
import TemplatesPage from '../(pages)/templates/page';
import UploadPage from '../(pages)/upload/page';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => '/dashboard' }));
vi.mock('next-auth/react', () => ({ useSession: () => ({ data: null }), signIn: vi.fn(), signOut: vi.fn() }));

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 401 })));
  useDataStore.getState().resetData();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('the editor', () => {
  it.each(['bar-chart', 'volcano-plot', 'heatmap', 'pedigree-tree', 'mutation-lollipop', 'kaplan-meier'])(
    'names every control for %s',
    async (chartType) => {
      useTemplateStore.setState({ selectedTemplateId: chartType, columnMappings: {}, figureTitle: 'T' });
      render(<EditorClient />);
      const problems: string[] = [];
      const parts = within(screen.getByRole('tablist', { name: 'Figure settings' })).getAllByRole('tab').map((tab) => tab.textContent!);
      expect(parts).toHaveLength(5);
      for (const name of [...parts, /^Fixes/]) {
        fireEvent.click(screen.getByRole('tab', { name }));
        expect(screen.getByRole('tab', { name }).getAttribute('aria-selected')).toBe('true');
        problems.push(...(await findProblems(document.body)));
      }
      expect(problems).toEqual([]);
    }
  );

  it('has one heading that says what the page is', () => {
    render(<EditorClient />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Figure editor');
  });
});

describe('the other pages', () => {
  it('name every control of a figure on its page, its fixes, its caption and its window for panels', async () => {
    await openPaper(paperWith({ layoutGrid: '1x3' }));
    fireEvent.click(screen.getByText('Caption'));
    const problems = await findProblems(document.body);
    fireEvent.keyDown(document.body, { key: 'x' });
    await screen.findByText('3 things to fix', { selector: 'h2' });
    problems.push(...(await findProblems(document.body)));
    fireEvent.click(screen.getByText('Choose panel C'));
    fireEvent.click(screen.getByRole('tab', { name: /Examples/ }));
    expect([...problems, ...(await findProblems(document.body))]).toEqual([]);
  });

  it('name every control of the library with papers and charts, and of the window for a new paper', async () => {
    storeInBrowser([paperWith()], [savedChart('a')]);
    render(<PagesLayout><DashboardPage /></PagesLayout>);
    await screen.findByRole('heading', { name: 'Unsorted' });
    const problems = await findProblems(document.body);
    fireEvent.click(screen.getByRole('button', { name: 'New paper' }));
    expect([...problems, ...(await findProblems(document.body))]).toEqual([]);
  });

  it('name every control of the upload page and of the personal data dialog', async () => {
    useDataStore.getState().loadData(parseText('email,dose\nana@example.org,1\nben@example.org,2'));
    render(<UploadPage />);
    fireEvent.click(screen.getByText('Review & Strip PII'));
    expect(await findProblems(document.body)).toEqual([]);
    fireEvent.click(screen.getByRole('tab', { name: 'Paste Data' }));
    expect(await findProblems(document.body)).toEqual([]);
  });

  it('name every control of Table 1', async () => {
    useDataStore.getState().loadData(parseText('patient_id,arm,sex,age\nP1,A,f,41\nP1,A,m,52\nP2,B,f,47\nP3,B,m,58'));
    render(<PagesLayout><TableOnePage /></PagesLayout>);
    expect(screen.getByRole('table', { name: /^Table 1/ })).toBeTruthy();
    expect(await findProblems(document.body)).toEqual([]);
  });

  it.each([['dashboard', DashboardPage], ['templates', TemplatesPage]])('name every control of the %s', async (_, Page) => {
    render(<PagesLayout><Page /></PagesLayout>);
    expect(await findProblems(document.body)).toEqual([]);
  });
});

// The settings of the server cannot be read in the imitated browser. The login page needs only this answer.
vi.mock('@/lib/auth', () => ({ isSignInAvailable: true }));

it.each([['first', LandingPage], ['login', LoginPage]])('the %s page has names for everything', async (_, Page) => {
  render(<Page />);
  expect(await findProblems(document.body)).toEqual([]);
});

describe('the dialog that assigns a panel', () => {
  const open = async () => {
    await openPaper(paperWith({ layoutGrid: '1x3' }));
    fireEvent.click(screen.getByText('Choose panel C'));
    return screen.getByRole('dialog', { name: 'Choose panel C' });
  };

  it('closes with the Escape key', async () => {
    // A browser sends "cancel" to an open dialog when the user presses Escape.
    fireEvent(await open(), new Event('cancel', { cancelable: true }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('offers every choice as a button, so that the keyboard can reach it', async () => {
    await open();
    fireEvent.click(screen.getByRole('tab', { name: /Examples/ }));
    const choices = screen.getAllByRole('button', { name: /\(example\)$/ });
    fireEvent.click(choices[0]);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByText('Choose panel C')).toBeNull();
  });
});
