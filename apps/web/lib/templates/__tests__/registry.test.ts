import { describe, it, expect } from 'vitest';
import { TemplateRegistry, ColumnProfile } from '../registry';
import { inferColumnTypes } from '@/lib/parser/column-inference';
import { findWideColumns } from '@/lib/parser/wide-table';

const profile = (name: string, inferredType: ColumnProfile['inferredType'], sampleValues: unknown[] = []): ColumnProfile =>
  ({ name, inferredType, confidence: 1, uniqueCount: 9, nullCount: 0, totalCount: 9, sampleValues });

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

  describe('the templates that a table could draw', () => {
    const possible = (...columns: [string, ColumnProfile['inferredType']][]) => TemplateRegistry.getPossible(columns.map(([name, inferredType]) => profile(name, inferredType))).map(({ id }) => id);

    it('have a column for every role', () => {
      expect(possible(['arm', 'categorical'], ['score', 'numerical'])).toEqual(expect.arrayContaining(['bar-chart', 'box-plot', 'violin-plot']));
      expect(possible()).toEqual([]);
    });

    it('need a different column for each role', () => {
      const ids = possible(['label', 'text'], ['note1', 'text'], ['note2', 'text'], ['val', 'numerical']);
      expect(ids).toContain('heatmap');
      for (const id of ['forest-plot', 'volcano-plot', 'scatter-plot', 'manhattan-plot', 'embedding-plot']) expect(ids).not.toContain(id);
    });

    it('find the columns also when the first one that fits is needed for another role', () => {
      // The event accepts numbers and texts, but the time accepts only numbers.
      expect(possible(['months', 'numerical'], ['status', 'categorical'])).toContain('kaplan-meier');
      expect(possible(['status', 'categorical'], ['months', 'numerical'])).toContain('kaplan-meier');
    });

    it('are found quickly in a table with hundreds of columns', () => {
      const samples = Array.from({ length: 600 }, (_, i): [string, ColumnProfile['inferredType']] => [`s${i}`, 'numerical']);
      const start = performance.now();
      expect(possible(...samples)).not.toContain('forest-plot');
      expect(performance.now() - start).toBeLessThan(500);
    });

    it('accept a few whole numbers as groups, such as 0 and 1', () => {
      const table = (codes: number[]) => TemplateRegistry.getPossible(inferColumnTypes(['treatment', 'volume'], Array.from({ length: 24 }, (_, i) => [codes[i % codes.length], 10.5 + i]))).map(({ id }) => id);
      const groups = ['box-plot', 'violin-plot', 'bar-chart'];
      expect(table([0, 1])).toEqual(expect.arrayContaining(groups));
      expect(table([1, 2, 3])).toEqual(expect.arrayContaining(groups));
      for (const id of groups) expect(table([0.5, 1.5])).not.toContain(id);
      for (const id of groups) expect(table(Array.from({ length: 24 }, (_, i) => i))).not.toContain(id);
    });

    it('need numbers or shares such as 12/345 for the ratio of a pathway', () => {
      const text = (name: string, value: string) => profile(name, 'text', [value]);
      const possible = (columns: ColumnProfile[]) => TemplateRegistry.getPossible(columns).map(({ id }) => id);
      expect(possible([text('gene', 'BRCA1'), text('comment', 'checked')])).not.toContain('enrichment-dot-plot');
      expect(possible([text('term', 'DNA repair'), text('GeneRatio', '12/345')])).toContain('enrichment-dot-plot');
    });

    it('are no family tree for measurements with fractions', () => {
      const possible = (value: number) => TemplateRegistry.getPossible(['x', 'y', 'z'].map((name) => profile(name, 'numerical', [value]))).map(({ id }) => id);
      expect(possible(1.2)).not.toContain('pedigree-tree');
      expect(possible(2)).toContain('pedigree-tree');
    });

    it('include a heatmap with a yes or no beside the genes', () => {
      const columns = [profile('gene', 'genomic_id'), profile('treated', 'boolean'), profile('expression', 'numerical')];
      expect(TemplateRegistry.getPossible(columns).map(({ id }) => id)).toContain('heatmap');
    });

    it('can use the second kind of table of a chart', () => {
      expect(possible(['risk_score', 'numerical'], ['diagnosis', 'categorical'])).toContain('roc-curve');
    });
  });

  it('leaves names such as "tumor" to tables with one column for each group', () => {
    const table = { headers: ['gene', 'normal', 'tumor'], rows: [['TP53', 1.5, 2.5], ['KRAS', 3.5, 4.5]] };
    expect(findWideColumns({ ...table, columns: inferColumnTypes(table.headers, table.rows), rowCount: 2, parseErrors: [], fileName: 'a.csv' })).toEqual([1, 2]);
  });

  it('should contain all 19 scientific templates', () => {
    const templates = TemplateRegistry.getAll();
    expect(templates).toHaveLength(19);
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
    expect(ids).toContain('oncoprint');
    expect(ids).toContain('upset-plot');
  });
});
