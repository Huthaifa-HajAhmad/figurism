import { describe, it, expect } from 'vitest';
import { TemplateRegistry, ColumnProfile } from '../registry';

describe('TemplateRegistry', () => {
  it('should load all templates successfully', () => {
    const templates = TemplateRegistry.getAll();
    expect(templates.length).toBeGreaterThan(0);
    expect(templates.some((t) => t.id === 'bar-chart')).toBe(true);
  });

  it('should get a template by id', () => {
    const template = TemplateRegistry.getById('scatter-plot');
    expect(template).toBeDefined();
    expect(template?.name).toBe('Scatter Plot');
  });

  it('should filter by category', () => {
    const uniTemplates = TemplateRegistry.getByCategory('universal');
    expect(uniTemplates.length).toBeGreaterThan(0);
    expect(uniTemplates.every(t => t.category === 'universal')).toBe(true);
  });

  it('should search templates by name or tag', () => {
    const results = TemplateRegistry.search('scatter');
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].id).toBe('scatter-plot');
    
    const tagResults = TemplateRegistry.search('matrix');
    expect(tagResults.some(t => t.id === 'heatmap')).toBe(true);
  });

  it('should rank compatible templates correctly', () => {
    const mockColumns: ColumnProfile[] = [
      { name: 'patient_group', inferredType: 'categorical', confidence: 1, uniqueCount: 2, nullCount: 0, totalCount: 10, sampleValues: ['A', 'B'] },
      { name: 'score', inferredType: 'numerical', confidence: 1, uniqueCount: 10, nullCount: 0, totalCount: 10, sampleValues: [10, 20], min: 10, max: 20, mean: 15, median: 15 },
    ];

    const results = TemplateRegistry.getCompatible(mockColumns);
    
    expect(results.length).toBeGreaterThan(0);
    const topResult = results[0];
    
    // Bar chart, box plot, or violin plot should be highly compatible
    expect(['bar-chart', 'box-plot', 'violin-plot']).toContain(topResult.template.id);
  });

  it('should contain all 17 scientific templates', () => {
    const templates = TemplateRegistry.getAll();
    expect(templates).toHaveLength(17);
    const ids = templates.map(t => t.id);
    expect(ids).toContain('volcano-plot');
    expect(ids).toContain('kaplan-meier');
    expect(ids).toContain('forest-plot');
    expect(ids).toContain('roc-curve');
    expect(ids).toContain('manhattan-plot');
    expect(ids).toContain('violin-plot');
    expect(ids).toContain('pedigree-tree');
    expect(ids).toContain('mutation-lollipop');
    expect(ids).toContain('radar-comparison');
    expect(ids).toContain('composition-breakdown');
    expect(ids).toContain('embedding-plot');
    expect(ids).toContain('enrichment-dot-plot');
  });

  it('should rank volcano plot highest for differential expression columns', () => {
    const diffExpColumns: ColumnProfile[] = [
      { name: 'gene_symbol', inferredType: 'genomic_id', confidence: 1, uniqueCount: 100, nullCount: 0, totalCount: 100, sampleValues: ['BRCA1', 'TP53'] },
      { name: 'log2FoldChange', inferredType: 'numerical', confidence: 1, uniqueCount: 100, nullCount: 0, totalCount: 100, sampleValues: [2.5, -1.8], min: -5, max: 6, mean: 0.2, median: 0.1 },
      { name: 'padj', inferredType: 'numerical', confidence: 1, uniqueCount: 100, nullCount: 0, totalCount: 100, sampleValues: [0.001, 0.04], min: 1e-10, max: 0.9, mean: 0.1, median: 0.02 },
    ];

    const results = TemplateRegistry.getCompatible(diffExpColumns);
    expect(results[0].template.id).toBe('volcano-plot');
  });

  const column = (name: string, inferredType: ColumnProfile['inferredType']): ColumnProfile =>
    ({ name, inferredType, confidence: 1, uniqueCount: 9, nullCount: 0, totalCount: 9, sampleValues: [] });

  it.each([
    ['PC1', 'PC2'], ['UMAP_1', 'UMAP_2'], ['tSNE_1', 'tSNE_2'], ['PC1 (45.2%)', 'PC2 (12.1%)'], ['Dim.1', 'Dim.2'],
  ])('finds the coordinates %s and %s', (first, second) => {
    const [best] = TemplateRegistry.getCompatible([column('sample', 'text'), column(first, 'numerical'), column(second, 'numerical'), column('cluster', 'categorical')]);
    expect(best.template.id).toBe('embedding-plot');
    expect(best.mappings).toMatchObject({ dim1: first, dim2: second, color: 'cluster', label: 'sample' });
  });

  it('still offers a scatter plot first for two plain measurements', () => {
    const ranked = TemplateRegistry.getCompatible([column('x', 'numerical'), column('y', 'numerical'), column('group', 'categorical'), column('label', 'text')]);
    const placeOf = (id: string) => ranked.findIndex(({ template }) => template.id === id);
    expect(placeOf('scatter-plot')).toBeLessThan(placeOf('embedding-plot'));
  });

  it('understands the tables of the usual enrichment programs', () => {
    const table = (...columns: [string, ColumnProfile['inferredType']][]) => {
      const [best] = TemplateRegistry.getCompatible(columns.map(([name, type]) => column(name, type)));
      expect(best.template.id).toBe('enrichment-dot-plot');
      return best.mappings;
    };
    expect(table(['ID', 'text'], ['Description', 'text'], ['GeneRatio', 'text'], ['BgRatio', 'text'], ['pvalue', 'numerical'], ['p.adjust', 'numerical'], ['qvalue', 'numerical'], ['Count', 'numerical']))
      .toEqual({ pathway: 'Description', ratio: 'GeneRatio', size: 'Count', significance: 'p.adjust' });
    expect(table(['pathway', 'text'], ['pval', 'numerical'], ['padj', 'numerical'], ['ES', 'numerical'], ['NES', 'numerical'], ['size', 'numerical']))
      .toEqual({ pathway: 'pathway', ratio: 'NES', size: 'size', significance: 'padj' });
    expect(table(['Term', 'text'], ['Overlap', 'text'], ['P-value', 'numerical'], ['Adjusted P-value', 'numerical'], ['Odds Ratio', 'numerical']))
      .toMatchObject({ pathway: 'Term', ratio: 'Odds Ratio', significance: 'Adjusted P-value' });
  });
});
