/**
 * Template-Aware Default Sample Datasets
 * Provides rich, zero-empty-state default data for all scientific templates.
 */

export function getTemplateDefaultData(templateId: string): Record<string, unknown>[] {
  switch (templateId) {
    case 'pedigree-tree':
    case 'pedigree':
      return [
        {
          individualId: 'I-1',
          sex: 'male',
          affected: false,
          deceased: true,
          age: 'd.78',
          genotype: 'wt',
          label: 'Grandfather',
        },
        {
          individualId: 'I-2',
          sex: 'female',
          affected: true,
          deceased: false,
          age: '74y',
          genotype: 'c.5266dupC (+/-)',
          condition: 'Breast Ca (48y)',
          label: 'Grandmother',
        },
        {
          individualId: 'II-1',
          paternalId: 'I-1',
          maternalId: 'I-2',
          sex: 'female',
          affected: true,
          carrier: true,
          proband: true,
          age: '42y',
          genotype: 'c.5266dupC (+/-)',
          condition: 'Ovarian Ca (40y)',
          label: 'Proband',
        },
        {
          individualId: 'II-2',
          paternalId: 'I-1',
          maternalId: 'I-2',
          sex: 'male',
          affected: false,
          carrier: true,
          deceased: false,
          age: '45y',
          genotype: 'c.5266dupC (+/-)',
          label: 'Brother',
        },
        {
          individualId: 'III-1',
          paternalId: 'II-2',
          sex: 'female',
          affected: false,
          carrier: true,
          deceased: false,
          age: '18y',
          genotype: 'c.5266dupC (+/-)',
          label: 'Niece',
        },
        {
          individualId: 'III-2',
          paternalId: 'II-2',
          sex: 'male',
          affected: false,
          carrier: false,
          deceased: false,
          age: '15y',
          genotype: 'wt',
          label: 'Nephew',
        },
      ];

    case 'mutation-lollipop':
    case 'lollipop':
      return [
        { pos: 175, count: 48, hgvsp: 'p.R175H', mutation_type: 'missense', domain: 'DBD', domain_start: 102, domain_end: 292, protein_length: 393 },
        { pos: 196, count: 18, hgvsp: 'p.R196*', mutation_type: 'nonsense', domain: 'DBD', domain_start: 102, domain_end: 292, protein_length: 393 },
        { pos: 213, count: 14, hgvsp: 'p.Y213*', mutation_type: 'nonsense', domain: 'DBD', domain_start: 102, domain_end: 292, protein_length: 393 },
        { pos: 248, count: 62, hgvsp: 'p.R248Q', mutation_type: 'missense', domain: 'DBD', domain_start: 102, domain_end: 292, protein_length: 393 },
        { pos: 273, count: 55, hgvsp: 'p.R273H', mutation_type: 'missense', domain: 'DBD', domain_start: 102, domain_end: 292, protein_length: 393 },
        { pos: 282, count: 28, hgvsp: 'p.R282W', mutation_type: 'missense', domain: 'DBD', domain_start: 102, domain_end: 292, protein_length: 393 },
        { pos: 342, count: 9, hgvsp: 'p.R342fs', mutation_type: 'frameshift', domain: 'OD', domain_start: 325, domain_end: 356, protein_length: 393 },
      ];

    case 'volcano-plot':
      return [
        { gene: 'BRCA1', log2fc: 3.4, pvalue: 0.0001, padj: 0.0001 },
        { gene: 'TP53', log2fc: -2.1, pvalue: 0.003, padj: 0.004 },
        { gene: 'EGFR', log2fc: 4.8, pvalue: 0.00005, padj: 0.00008 },
        { gene: 'MYC', log2fc: 1.9, pvalue: 0.012, padj: 0.015 },
        { gene: 'VEGFA', log2fc: -1.2, pvalue: 0.045, padj: 0.052 },
        { gene: 'PTEN', log2fc: -3.8, pvalue: 0.0002, padj: 0.0003 },
        { gene: 'TNF', log2fc: 0.4, pvalue: 0.23, padj: 0.28 },
        { gene: 'GAPDH', log2fc: 0.05, pvalue: 0.88, padj: 0.91 },
      ];

    case 'manhattan-plot':
      return [
        { chromosome: '1', position: 12000000, pvalue: 0.45, rsid: 'rs101' },
        { chromosome: '1', position: 85000000, pvalue: 0.00000004, rsid: 'rs102' },
        { chromosome: '2', position: 34000000, pvalue: 0.12, rsid: 'rs201' },
        { chromosome: '2', position: 156000000, pvalue: 0.00000001, rsid: 'rs202' },
        { chromosome: '3', position: 52000000, pvalue: 0.03, rsid: 'rs301' },
        { chromosome: '4', position: 98000000, pvalue: 0.0000000008, rsid: 'rs401' },
        { chromosome: '5', position: 41000000, pvalue: 0.22, rsid: 'rs501' },
        { chromosome: '6', position: 32000000, pvalue: 0.000000002, rsid: 'rs601' },
      ];

    case 'kaplan-meier':
      // One row for each patient. event: 1 = died, 0 = censored (left the study alive).
      return [
        { time: 9, event: 0, group: 'Wildtype' },
        { time: 14, event: 1, group: 'Wildtype' },
        { time: 20, event: 0, group: 'Wildtype' },
        { time: 27, event: 1, group: 'Wildtype' },
        { time: 33, event: 0, group: 'Wildtype' },
        { time: 38, event: 1, group: 'Wildtype' },
        { time: 42, event: 0, group: 'Wildtype' },
        { time: 48, event: 0, group: 'Wildtype' },
        { time: 48, event: 0, group: 'Wildtype' },
        { time: 48, event: 0, group: 'Wildtype' },
        { time: 4, event: 1, group: 'Mutant' },
        { time: 7, event: 1, group: 'Mutant' },
        { time: 10, event: 1, group: 'Mutant' },
        { time: 13, event: 0, group: 'Mutant' },
        { time: 17, event: 1, group: 'Mutant' },
        { time: 22, event: 1, group: 'Mutant' },
        { time: 29, event: 1, group: 'Mutant' },
        { time: 35, event: 0, group: 'Mutant' },
        { time: 41, event: 1, group: 'Mutant' },
        { time: 48, event: 0, group: 'Mutant' },
      ];

    case 'box-plot':
    case 'boxplot':
      return [
        { category: 'Control', value: 12.4 },
        { category: 'Control', value: 14.1 },
        { category: 'Control', value: 13.5 },
        { category: 'Control', value: 15.2 },
        { category: 'Treated', value: 24.2 },
        { category: 'Treated', value: 26.8 },
        { category: 'Treated', value: 22.9 },
        { category: 'Treated', value: 28.1 },
      ];

    case 'forest-plot':
      return [
        { study: 'Smith et al. (2021)', or: 1.45, ciLower: 1.12, ciUpper: 1.88, weight: 24.5 },
        { study: 'Chen et al. (2022)', or: 1.62, ciLower: 1.25, ciUpper: 2.10, weight: 31.2 },
        { study: 'Garcia et al. (2023)', or: 1.28, ciLower: 0.95, ciUpper: 1.72, weight: 18.3 },
        { study: 'Overall Pooled Effect', or: 1.48, ciLower: 1.24, ciUpper: 1.76, weight: 100.0 },
      ];

    case 'roc-curve':
      return [
        { fpr: 0.0, tpr: 0.0, model: 'Multi-gene model' },
        { fpr: 0.05, tpr: 0.55, model: 'Multi-gene model' },
        { fpr: 0.12, tpr: 0.82, model: 'Multi-gene model' },
        { fpr: 0.25, tpr: 0.91, model: 'Multi-gene model' },
        { fpr: 0.50, tpr: 0.96, model: 'Multi-gene model' },
        { fpr: 1.0, tpr: 1.0, model: 'Multi-gene model' },
        { fpr: 0.0, tpr: 0.0, model: 'Single-gene model' },
        { fpr: 0.1, tpr: 0.32, model: 'Single-gene model' },
        { fpr: 0.25, tpr: 0.55, model: 'Single-gene model' },
        { fpr: 0.50, tpr: 0.78, model: 'Single-gene model' },
        { fpr: 0.75, tpr: 0.92, model: 'Single-gene model' },
        { fpr: 1.0, tpr: 1.0, model: 'Single-gene model' },
      ];

    case 'heatmap':
    case 'clustered-heatmap':
      return [
        { gene: 'BRCA1', sample: 'Tumor_1', value: 4.8 },
        { gene: 'BRCA1', sample: 'Tumor_2', value: 5.2 },
        { gene: 'BRCA1', sample: 'Normal_1', value: 1.1 },
        { gene: 'TP53', sample: 'Tumor_1', value: 0.4 },
        { gene: 'TP53', sample: 'Tumor_2', value: 0.8 },
        { gene: 'TP53', sample: 'Normal_1', value: 4.2 },
      ];

    case 'violin-plot':
      return [
        { category: 'Wildtype', value: 18.2 },
        { category: 'Wildtype', value: 19.5 },
        { category: 'Wildtype', value: 20.1 },
        { category: 'Mutant', value: 34.5 },
        { category: 'Mutant', value: 36.2 },
        { category: 'Mutant', value: 38.0 },
      ];

    case 'scatter':
    case 'scatter-plot':
      return [
        { x: 1.2, y: 15.4, label: 'Sample 1' },
        { x: 2.4, y: 22.1, label: 'Sample 2' },
        { x: 3.1, y: 28.5, label: 'Sample 3' },
        { x: 4.5, y: 35.2, label: 'Sample 4' },
        { x: 5.2, y: 44.0, label: 'Sample 5' },
      ];

    case 'embedding-plot':
      // Invented coordinates, as a PCA program would write them. The variance of an axis is the same in every row.
      return [
        ['Tissue A', -8.2, 2.1], ['Tissue A', -7.1, 3.4], ['Tissue A', -9.0, 1.2], ['Tissue A', -6.6, 1.7], ['Tissue A', -7.8, 4.3],
        ['Tissue B', 5.9, 6.2], ['Tissue B', 7.3, 5.1], ['Tissue B', 6.4, 7.8], ['Tissue B', 8.1, 6.9], ['Tissue B', 5.2, 4.6],
        ['Tissue C', 2.4, -7.5], ['Tissue C', 0.9, -8.8], ['Tissue C', 3.3, -6.1], ['Tissue C', 1.6, -5.9], ['Tissue C', 0.2, -7.0],
      ].map(([tissue, PC1, PC2], i) => ({ sample: `Sample ${i + 1}`, PC1, PC2, tissue, PC1_variance_percent: 41.5, PC2_variance_percent: 23.8 }));

    case 'enrichment-dot-plot':
      // Invented results in the format of clusterProfiler.
      return [
        ['Cell cycle checkpoint signaling', 34, 0.0000021], ['DNA replication', 28, 0.0000094], ['Chromosome segregation', 31, 0.00018],
        ['Response to oxidative stress', 22, 0.0013], ['Regulation of apoptotic process', 26, 0.0042], ['Mitochondrial translation', 14, 0.011],
        ['Extracellular matrix organization', 17, 0.019], ['Lipid catabolic process', 9, 0.036],
      ].map(([Description, Count, padj]) => ({ Description, GeneRatio: `${Count}/310`, Count, padj }));

    case 'oncoprint':
      // Invented changes. As in most tables of this kind, only what was found has a row.
      return [
        ['TP53', 'Missense', [1, 2, 4, 6, 9, 11]], ['TP53', 'Nonsense', [3, 8]], ['KRAS', 'Missense', [1, 3, 5, 7, 10]], ['PIK3CA', 'Missense', [2, 5, 12]],
        ['PTEN', 'Deletion', [4, 8]], ['PTEN', 'Frameshift', [6]], ['CDKN2A', 'Deletion', [1, 9]], ['ERBB2', 'Amplification', [2, 7]],
      ].flatMap(([gene, change, samples]) => (samples as number[]).map((i) => ({ sample: `T${String(i).padStart(2, '0')}`, gene, change })));

    case 'upset-plot':
      // Invented gene lists. Each row says that a gene is in a list.
      return [
        ['Drug A', 'abcdefghijklmnop'], ['Drug B', 'cdefghijqrstu'], ['Drug C', 'ghijkqrvw'], ['Radiation', 'jxyzab'],
      ].flatMap(([comparison, genes]) => [...genes].map((letter) => ({ gene: `Gene ${letter.toUpperCase()}`, comparison })));

    case 'line':
    case 'line-chart':
      return [
        { x: 0, y: 10, group: 'A' },
        { x: 24, y: 28, group: 'A' },
        { x: 48, y: 45, group: 'A' },
        { x: 72, y: 65, group: 'A' },
        { x: 0, y: 12, group: 'B' },
        { x: 24, y: 18, group: 'B' },
        { x: 48, y: 22, group: 'B' },
        { x: 72, y: 26, group: 'B' },
      ];

    case 'radar-comparison':
    case 'radar':
      return [
        { metric: 'Accuracy', method: 'Method A', score: 0.98 },
        { metric: 'Sensitivity', method: 'Method A', score: 0.96 },
        { metric: 'Specificity', method: 'Method A', score: 0.99 },
        { metric: 'F1-Score', method: 'Method A', score: 0.97 },
        { metric: 'AUROC', method: 'Method A', score: 0.99 },
        { metric: 'Accuracy', method: 'Method B', score: 0.93 },
        { metric: 'Sensitivity', method: 'Method B', score: 0.89 },
        { metric: 'Specificity', method: 'Method B', score: 0.95 },
        { metric: 'F1-Score', method: 'Method B', score: 0.91 },
        { metric: 'AUROC', method: 'Method B', score: 0.94 },
        { metric: 'Accuracy', method: 'Method C', score: 0.95 },
        { metric: 'Sensitivity', method: 'Method C', score: 0.92 },
        { metric: 'Specificity', method: 'Method C', score: 0.96 },
        { metric: 'F1-Score', method: 'Method C', score: 0.93 },
        { metric: 'AUROC', method: 'Method C', score: 0.96 },
      ];

    case 'composition-breakdown':
    case 'composition':
      return [
        { cohort: 'Pediatric AML', consequence: 'Missense', count: 48 },
        { cohort: 'Pediatric AML', consequence: 'Nonsense', count: 18 },
        { cohort: 'Pediatric AML', consequence: 'Frameshift', count: 22 },
        { cohort: 'Pediatric AML', consequence: 'Splice Site', count: 12 },
        { cohort: 'Adult AML', consequence: 'Missense', count: 62 },
        { cohort: 'Adult AML', consequence: 'Nonsense', count: 24 },
        { cohort: 'Adult AML', consequence: 'Frameshift', count: 15 },
        { cohort: 'Adult AML', consequence: 'Splice Site', count: 9 },
        { cohort: 'MDS', consequence: 'Missense', count: 35 },
        { cohort: 'MDS', consequence: 'Nonsense', count: 14 },
        { cohort: 'MDS', consequence: 'Frameshift', count: 8 },
        { cohort: 'MDS', consequence: 'Splice Site', count: 16 },
        { cohort: 'Control', consequence: 'Missense', count: 12 },
        { cohort: 'Control', consequence: 'Nonsense', count: 3 },
        { cohort: 'Control', consequence: 'Frameshift', count: 2 },
        { cohort: 'Control', consequence: 'Splice Site', count: 1 },
      ];

    case 'bar':
    case 'bar-chart':
    default:
      return [
        ['Control', 'Wild type', 12.4, 11.1, 13.6], ['Control', 'Knockout', 11.8, 13.0, 10.9],
        ['Drug 10uM', 'Wild type', 24.2, 21.7, 26.9], ['Drug 10uM', 'Knockout', 15.3, 13.8, 17.1],
        ['Drug 50uM', 'Wild type', 38.5, 34.9, 41.2], ['Drug 50uM', 'Knockout', 17.6, 20.4, 16.2],
      ].flatMap(([category, genotype, ...values]) => values.map((value) => ({ category, genotype, value })));
  }
}
