import { describe, it, expect } from 'vitest';
import { generateRggalignScript } from '../code-generator/r-ggalign';
import { generatePythonMarsileaScript } from '../code-generator/python-marsilea';

describe('generateRggalignScript', () => {
  it('generates valid R code with ggalign quad_layout and aligned dendrograms', () => {
    const code = generateRggalignScript({
      title: 'Differential Gene Expression Heatmap',
      fileName: 'expression_matrix.csv',
      colorLow: '#0D7377',
      colorHigh: '#E07A5F',
      valKey: 'Log2FC',
      hasTopDendrogram: true,
      hasLeftDendrogram: true,
    });

    expect(code).toContain('library(ggalign)');
    expect(code).toContain('library(ggplot2)');
    expect(code).toContain('quad_layout(mat)');
    expect(code).toContain('align_dendro("top"');
    expect(code).toContain('align_dendro("left"');
    expect(code).toContain('scale_fill_gradient2(');
    expect(code).toContain('ggsave("figure_ggalign.pdf"');
    expect(code).toContain('Differential Gene Expression Heatmap');
  });
});

describe('generatePythonMarsileaScript', () => {
  it('generates valid Python code with marsilea and matplotlib', () => {
    const code = generatePythonMarsileaScript({
      title: 'Genomic Variant Heatmap',
      fileName: 'variant_counts.csv',
      hasTopDendrogram: true,
      hasLeftDendrogram: true,
    });

    expect(code).toContain('import marsilea as ms');
    expect(code).toContain('import matplotlib.pyplot as plt');
    expect(code).toContain('ms.Heatmap(');
    expect(code).toContain('h.add_dendrogram("top"');
    expect(code).toContain('h.add_dendrogram("left"');
    expect(code).toContain('plt.savefig("figure_marsilea.pdf"');
    expect(code).toContain('Genomic Variant Heatmap');
  });
});
