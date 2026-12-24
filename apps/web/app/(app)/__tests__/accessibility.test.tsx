import React from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { parseText } from '@/lib/parser/csv-parser';
import { useDataStore } from '@/stores/data-store';
import { useTemplateStore } from '@/stores/template-store';
import { findProblems } from '@/test/accessibility';
import ComposerPage from '../composer/page';
import DashboardPage from '../(pages)/dashboard/page';
import LandingPage from '../../page';
import LoginPage from '../../(auth)/login/page';
import PagesLayout from '../(pages)/layout';
import EditorClient from '../editor/EditorClient';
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
  it('name every control of the composer, its caption and its dialog', async () => {
    render(<ComposerPage />);
    fireEvent.click(screen.getByText('Caption'));
    fireEvent.click(screen.getByText('Assign Panel C'));
    fireEvent.click(screen.getByRole('tab', { name: /Template Library/ }));
    expect(await findProblems(document.body)).toEqual([]);
  });

  it('name every control of the upload page and of the personal data dialog', async () => {
    useDataStore.getState().loadData(parseText('email,dose\nana@example.org,1\nben@example.org,2'));
    render(<UploadPage />);
    fireEvent.click(screen.getByText('Review & Strip PII'));
    expect(await findProblems(document.body)).toEqual([]);
    fireEvent.click(screen.getByRole('tab', { name: 'Paste Data' }));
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
  const open = () => {
    render(<ComposerPage />);
    fireEvent.click(screen.getByText('Assign Panel C'));
    return screen.getByRole('dialog', { name: 'Assign Slot C' });
  };

  it('closes with the Escape key', () => {
    // A browser sends "cancel" to an open dialog when the user presses Escape.
    fireEvent(open(), new Event('cancel', { cancelable: true }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('offers every choice as a button, so that the keyboard can reach it', () => {
    open();
    fireEvent.click(screen.getByRole('tab', { name: /Template Library/ }));
    const choices = screen.getAllByRole('button', { name: /Use Template/ });
    fireEvent.click(choices[0]);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByText('Assign Panel C')).toBeNull();
  });
});
