import { describe, expect, it } from 'vitest';
import { completeMappings } from '../column-matching';
import { TemplateRegistry } from '../registry';

const volcano = TemplateRegistry.getById('volcano-plot')!;
const columns = [
  { name: 'log2FoldChange', inferredType: 'numerical' as const },
  { name: 'padj', inferredType: 'numerical' as const },
  { name: 'gene_symbol', inferredType: 'genomic_id' as const },
];

describe('completeMappings', () => {
  it('fills the roles that the user did not choose', () => {
    expect(completeMappings(volcano, columns, {})).toEqual({ x: 'log2FoldChange', y: 'padj', label: 'gene_symbol' });
  });

  it('keeps the choice of the user', () => {
    expect(completeMappings(volcano, columns, { y: 'log2FoldChange' }).y).toBe('log2FoldChange');
  });

  it('keeps an optional role empty when the user emptied it', () => {
    expect(completeMappings(volcano, columns, { label: '' }).label).toBe('');
  });

  it('forgets roles of another chart and columns that the data does not have', () => {
    const result = completeMappings(volcano, columns, { color: 'padj', x: 'deleted_column' });
    expect(result).not.toHaveProperty('color');
    expect(result.x).toBe('log2FoldChange');
  });
});
