import { describe, it, expect } from 'vitest';
import { getQuickRecommendations } from '../recommender';
import type { ColumnProfile } from '../../parser/types';

describe('AI Multi-Template Recommender', () => {
  it('ranks Clinical Pedigree Tree #1 for Pedigree PRO family columns', async () => {
    const pedigreeCols: ColumnProfile[] = [
      { name: 'individualId', inferredType: 'text', confidence: 1, uniqueCount: 5, nullCount: 0, totalCount: 5, sampleValues: ['I-1', 'I-2'] },
      { name: 'sex', inferredType: 'categorical', confidence: 1, uniqueCount: 2, nullCount: 0, totalCount: 5, sampleValues: ['male', 'female'] },
      { name: 'affected', inferredType: 'boolean', confidence: 1, uniqueCount: 2, nullCount: 0, totalCount: 5, sampleValues: [true, false] },
      { name: 'genotype', inferredType: 'text', confidence: 1, uniqueCount: 3, nullCount: 0, totalCount: 5, sampleValues: ['wt', 'c.5266dupC'] },
      { name: 'proband', inferredType: 'boolean', confidence: 1, uniqueCount: 2, nullCount: 0, totalCount: 5, sampleValues: [true, false] },
    ];

    const result = await getQuickRecommendations(pedigreeCols, 5, 'brca1-family.ppro');
    expect(result.recommendations.length).toBeGreaterThan(0);
    expect(result.recommendations[0].templateId).toBe('pedigree-tree');
    expect(result.recommendations[0].badge).toBe('1st');
    expect(result.recommendations[0].suggestedMappings).toHaveProperty('individualId');
    expect(result.recommendations[0].suggestedMappings).toHaveProperty('sex');
    expect(result.recommendations[0].suggestedMappings).toHaveProperty('affected');
  });

  it('ranks Mutation Lollipop Plot #1 for variant recurrence columns', async () => {
    const mutationCols: ColumnProfile[] = [
      { name: 'pos', inferredType: 'numerical', confidence: 1, uniqueCount: 10, nullCount: 0, totalCount: 10, sampleValues: [175, 248] },
      { name: 'count', inferredType: 'numerical', confidence: 1, uniqueCount: 8, nullCount: 0, totalCount: 10, sampleValues: [48, 62] },
      { name: 'hgvsp', inferredType: 'genomic_id', confidence: 1, uniqueCount: 10, nullCount: 0, totalCount: 10, sampleValues: ['p.R175H'] },
      { name: 'mutation_type', inferredType: 'categorical', confidence: 1, uniqueCount: 3, nullCount: 0, totalCount: 10, sampleValues: ['missense'] },
    ];

    const result = await getQuickRecommendations(mutationCols, 10, 'tp53-variants.csv');
    expect(result.recommendations.length).toBeGreaterThan(0);
    expect(result.recommendations[0].templateId).toBe('mutation-lollipop');
    expect(result.recommendations[0].badge).toBe('1st');
    expect(result.recommendations[0].suggestedMappings).toHaveProperty('pos');
    expect(result.recommendations[0].suggestedMappings).toHaveProperty('count');
  });

  it('ranks Volcano Plot #1 for RNA-seq differential expression columns', async () => {
    const diffExpCols: ColumnProfile[] = [
      { name: 'gene_symbol', inferredType: 'genomic_id', confidence: 1, uniqueCount: 100, nullCount: 0, totalCount: 100, sampleValues: ['TP53'] },
      { name: 'log2FoldChange', inferredType: 'numerical', confidence: 1, uniqueCount: 95, nullCount: 0, totalCount: 100, sampleValues: [2.3] },
      { name: 'pvalue', inferredType: 'numerical', confidence: 1, uniqueCount: 99, nullCount: 0, totalCount: 100, sampleValues: [0.0001] },
      { name: 'padj', inferredType: 'numerical', confidence: 1, uniqueCount: 98, nullCount: 0, totalCount: 100, sampleValues: [0.001] },
    ];

    const result = await getQuickRecommendations(diffExpCols, 100, 'deseq2.csv');
    expect(result.recommendations.length).toBeGreaterThan(0);
    expect(result.recommendations[0].templateId).toBe('volcano-plot');
    expect(result.recommendations[0].badge).toBe('1st');
  });
});
