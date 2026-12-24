import React, { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it } from 'vitest';
import type { EditorStyles } from '@/lib/figures/types';
import { LollipopMarks } from '../LollipopMarks';

let styles: EditorStyles;

function Tab() {
  const [current, setCurrent] = useState<EditorStyles>({});
  styles = current;
  return <LollipopMarks styles={current} updateStyles={(changes) => setCurrent({ ...current, ...changes })} />;
}

beforeEach(() => { render(<Tab />); });
afterEach(cleanup);

it('sets and removes the length of the protein', () => {
  fireEvent.click(screen.getByLabelText('Set the protein length'));
  fireEvent.change(screen.getByLabelText('Length in amino acids'), { target: { value: '393' } });
  expect(styles.proteinLength).toBe(393);
  fireEvent.change(screen.getByLabelText('Length in amino acids'), { target: { value: '0' } });
  expect(styles.proteinLength).toBe(393);
  fireEvent.click(screen.getByLabelText('Set the protein length'));
  expect(styles.proteinLength).toBeUndefined();
});

it('says which domain has no borders yet', () => {
  fireEvent.change(screen.getByLabelText('Protein Domains'), { target: { value: 'DNA binding 102-292\nOD' } });
  expect(styles.proteinDomains).toContain('DNA binding');
  expect(screen.getByRole('status').textContent).toMatch(/borders are missing: OD$/);
  fireEvent.change(screen.getByLabelText('Protein Domains'), { target: { value: 'OD 325-356' } });
  expect(screen.queryByRole('status')).toBeNull();
});
