import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { getTemplateDefaultData } from '@/lib/sample-data/template-defaults';
import { templates } from '@/lib/templates/registry';
import { ChartRenderer } from '../ChartRenderer';

afterEach(cleanup);

describe('the exported element of every chart', () => {
  it.each(templates.map(({ id, name }) => [id, name]))('%s is an image with a description', async (id, name) => {
    render(<ChartRenderer templateId={id} data={getTemplateDefaultData(id)} config={{ title: 'My title', mappings: {} }} />);
    const image = await screen.findByRole('img', { name: (label) => label.startsWith(`${name}: My title.`) });
    expect(image.matches('svg[data-figure]')).toBe(true);
  });
});
