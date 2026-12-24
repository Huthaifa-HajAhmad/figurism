import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { listDrafts, writeDraft } from '@/lib/figures/drafts';
import { findProblems } from '@/test/accessibility';
import DashboardPage from '../(pages)/dashboard/page';

it('lists unsaved changes, and discards them only after a question', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 401 })));
  writeDraft({
    id: 'fig_new', title: 'Dose response', templateId: 'bar-chart', journalPreset: 'ajhg', createdAt: '2026-01-01T10:00:00.000Z', updatedAt: '2026-01-01T10:00:00.000Z',
    dataSnapshot: { headers: ['a'], rows: [['x']] }, editorState: { columnMappings: {}, styles: {}, zoom: 100 },
  });
  render(<DashboardPage />);
  const link = await screen.findByRole('link', { name: 'Continue with Dose response' });
  expect(link.getAttribute('href')).toBe('/editor/fig_new');
  expect(await findProblems(document.body)).toEqual([]);

  const ask = vi.spyOn(window, 'confirm').mockReturnValue(false);
  const discard = screen.getByRole('button', { name: 'Discard the changes of Dose response' });
  fireEvent.click(discard);
  expect(listDrafts()).toHaveLength(1);
  ask.mockReturnValue(true);
  fireEvent.click(discard);
  expect(listDrafts()).toEqual([]);
  await waitFor(() => expect(screen.queryByText('Dose response')).toBeNull());
});
