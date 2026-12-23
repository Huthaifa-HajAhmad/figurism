import React from 'react';
import { render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { CanvasData } from '@/components/charts/pedigree/types';
import { useDataStore } from '@/stores/data-store';
import { PedigreeTree } from '../renderers/PedigreeTree';

const person = (label: string, x: number): CanvasData['nodes'][number] => ({
  id: label, type: 'female', label, age: '', x, y: 100, affected: false, carrier: false, deceased: false, proband: false,
});
const family = (...names: string[]): CanvasData => ({ nodes: names.map((name, index) => person(name, 100 + index * 100)), edges: [], annotations: [] });
const rows = [{ individualId: 'Ada', sex: 'female' }, { individualId: 'Bea', sex: 'female' }];
const names = (container: HTMLElement) => [...container.querySelectorAll('.pedigree-nodes text')].map((node) => node.textContent);

afterEach(() => useDataStore.setState({ parsedData: null }));

describe('where a family tree takes its people from', () => {
  it('never shows the family that is open in the editor instead of its own data', () => {
    useDataStore.setState({
      parsedData: { headers: [], rows: [], rowCount: 0, columns: [], parseErrors: [], canvasData: family('Other 1', 'Other 2') },
    });
    const { container } = render(<PedigreeTree data={rows} config={{}} />);
    expect(names(container)).toEqual(['Ada', 'Bea']);
  });

  it('uses the saved positions that belong to its own data', () => {
    const { container } = render(<PedigreeTree data={rows} config={{ canvasData: family('Ada', 'Bea') }} />);
    expect(container.querySelector('.pedigree-nodes > g')!.getAttribute('transform')).toBe('translate(100, 100)');
  });
});
