import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createPaperFigure, figureAddress } from '@/lib/papers/paper';
import { goTo } from '@/test/address';
import { paperWith, storeInBrowser } from '@/test/papers';
import PaperFigurePage from '../page';

vi.mock('next/navigation', async () => (await import('@/test/address')).navigation);

beforeEach(() => vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 401 }))));
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

const findHeading = (name: string) => screen.findByRole('heading', { level: 1, name });

it('is built without knowing the paper', () => {
  window.history.replaceState(null, '', '/papers/p/f');
  expect(renderToString(<PaperFigurePage />)).toContain('Loading the paper…');
});

it('follows the address to another figure and to another paper', async () => {
  const first = { ...paperWith(), title: 'First' };
  first.figures.push(createPaperFigure());
  const second = { ...paperWith(), title: 'Second' };
  storeInBrowser([first, second]);
  window.history.replaceState(null, '', figureAddress(first, first.figures[0]));
  render(<PaperFigurePage />);
  await findHeading('Figure 1 of First');
  fireEvent.change(screen.getByLabelText('Title of the paper'), { target: { value: 'Renamed' } });

  await goTo(figureAddress(first, first.figures[1]));
  await findHeading('Figure 2 of Renamed');
  await goTo(figureAddress(second, second.figures[0]));
  await findHeading('Figure 1 of Second');
});
