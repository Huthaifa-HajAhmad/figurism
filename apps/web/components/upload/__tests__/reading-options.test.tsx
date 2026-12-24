import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { parseText } from '@/lib/parser/csv-parser';
import { useDataStore } from '@/stores/data-store';
import { DataPreview } from '../DataPreview';

beforeEach(() => useDataStore.getState().resetData());
afterEach(cleanup);

const firstCell = () => useDataStore.getState().parsedData!.rows[0][0];

it('shows the decimal sign that was found, and reads the table again with another one', async () => {
  useDataStore.getState().loadData(parseText('level;n\n1,234;1\n5,678;2'));
  render(<DataPreview />);
  const select = screen.getByLabelText('Decimal sign') as HTMLSelectElement;
  expect(select.selectedOptions[0].text).toBe('Automatic (point)');
  fireEvent.change(select, { target: { value: ',' } });
  await waitFor(() => expect(firstCell()).toBe(1.234));
  // Pasted text has no encoding.
  expect(screen.queryByLabelText('Text encoding')).toBeNull();
});

it('does not offer to read the original again after personal data was stripped', () => {
  useDataStore.getState().loadData(parseText('email;level\nann@x.org;1,5'));
  useDataStore.getState().applyPiiStripping();
  render(<DataPreview />);
  expect(screen.queryByLabelText('Decimal sign')).toBeNull();
  expect(JSON.stringify(useDataStore.getState().parsedData)).not.toContain('ann@x.org');
});
