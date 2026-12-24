import React from 'react';
import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { TemplateRegistry } from '@/lib/templates/registry';
import { TemplateGallery } from '../TemplateGallery';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

it('puts every template below one heading, so that a screen reader can jump over the list', () => {
  render(<TemplateGallery />);
  expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual(['All templates']);
  expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(TemplateRegistry.getAll().length);
});
