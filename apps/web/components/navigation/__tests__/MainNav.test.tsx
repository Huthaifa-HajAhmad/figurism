import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { MainNav } from '../MainNav';

const path = vi.hoisted(() => ({ current: '/dashboard' }));
vi.mock('next/navigation', () => ({ usePathname: () => path.current }));

afterEach(cleanup);

it('marks the page that is open', () => {
  path.current = '/composer';
  render(<MainNav />);
  expect(screen.getByRole('link', { current: 'page' }).textContent).toBe('Manuscript Composer');
});

it('marks nothing on a page that is not in the menu', () => {
  path.current = '/editor/123';
  render(<MainNav />);
  expect(screen.queryByRole('link', { current: 'page' })).toBeNull();
});
