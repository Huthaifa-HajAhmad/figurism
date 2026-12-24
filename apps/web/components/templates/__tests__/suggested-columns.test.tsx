import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { TemplateRegistry } from '@/lib/templates/registry';
import { useTemplateStore } from '@/stores/template-store';
import { TemplateCard } from '../TemplateCard';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

it('opens a suggested figure with the columns that its reason names', () => {
  const template = TemplateRegistry.getById('box-plot')!;
  render(<TemplateCard template={template} reason="It has two groups." mappings={{ x: 'treatment', y: 'volume' }} isPossible />);
  fireEvent.click(screen.getByRole('button'));
  expect(useTemplateStore.getState()).toMatchObject({ selectedTemplateId: 'box-plot', columnMappings: { x: 'treatment', y: 'volume' } });
});
