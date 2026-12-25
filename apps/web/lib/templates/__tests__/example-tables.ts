import { range } from 'd3';
import type { Row } from '@/lib/charts/values';

/** A table as researchers have it, with the figures that an expert would accept as the first suggestion. Invented values. */
export interface ExampleTable {
  name: string;
  rows: Row[];
  /** An empty list means that no figure fits. */
  accepted: string[];
  /** Figures that must not appear at all, because their key columns are missing. */
  never?: string[];
}

/** Numbers that look random but are the same in every run. */
const noise = (seed: number) => {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value);
};
const around = (center: number, width: number, seed: number) => Number((center + (noise(seed) - 0.5) * width).toFixed(2));
const GENES = ['BRCA1', 'TP53', 'EGFR', 'MYC', 'PTEN', 'KRAS', 'VEGFA', 'TNF'];
const FAMILY_AND_GENOME = ['pedigree-tree', 'manhattan-plot', 'kaplan-meier', 'volcano-plot', 'forest-plot', 'roc-curve', 'mutation-lollipop', 'embedding-plot', 'enrichment-dot-plot', 'oncoprint', 'upset-plot'];

/** One value for each subject of each group. */
const grouped = (group: string, value: string, names: string[], count: number): Row[] =>
  names.flatMap((name, g) => range(count).map((i) => ({ [group]: name, [value]: around(10 + g * 4, 6, g * 100 + i) })));

export const EXAMPLE_TABLES: ExampleTable[] = [
  { name: 'tumor volume of two treatments', rows: grouped('treatment', 'tumor_volume', ['Vehicle', 'Drug'], 9), accepted: ['box-plot'], never: FAMILY_AND_GENOME },
  { name: 'many values in each genotype', rows: grouped('genotype', 'expression', ['AA', 'AG', 'GG'], 40), accepted: ['violin-plot', 'box-plot'], never: FAMILY_AND_GENOME },
  { name: 'one value for each hospital', rows: ['North', 'South', 'East', 'West'].map((hospital, i) => ({ hospital, admissions: 120 + i * 31 })), accepted: ['bar-chart'], never: FAMILY_AND_GENOME },
  {
    name: 'patients before and after a treatment',
    rows: ['before', 'after'].flatMap((visit, v) => range(12).map((i) => ({ patient_id: `P-${i * 7 + 3}`, visit, crp: around(20 - v * 8, 9, v * 50 + i) }))),
    accepted: ['box-plot'], never: FAMILY_AND_GENOME,
  },
  {
    name: 'mice with a number, sex and weight',
    rows: range(20).map((i) => ({ mouse_id: i + 1, sex: i % 2 ? 'F' : 'M', diet: i < 10 ? 'chow' : 'high fat', weight_g: around(i < 10 ? 24 : 31, 5, i) })),
    accepted: ['box-plot', 'bar-chart'], never: FAMILY_AND_GENOME,
  },
  {
    name: 'weight over days in two arms',
    rows: ['control', 'drug'].flatMap((arm, a) => range(0, 29, 7).map((day) => ({ day, weight: around(20 + day * (0.2 - a * 0.1), 1, day + a * 50), arm }))),
    accepted: ['line-chart'], never: FAMILY_AND_GENOME,
  },
  {
    name: 'concentration at each hour',
    rows: range(0, 25, 2).map((hour) => ({ hour, concentration: Number((50 * Math.exp(-hour / 6)).toFixed(2)) })),
    accepted: ['line-chart'], never: FAMILY_AND_GENOME,
  },
  {
    name: 'cases for each date',
    rows: range(1, 15).map((day) => ({ date: `2024-03-${String(day).padStart(2, '0')}`, cases: 10 + Math.round(noise(day) * 20) })),
    accepted: ['line-chart'], never: FAMILY_AND_GENOME,
  },
  {
    name: 'height and weight of adults',
    rows: range(40).map((i) => ({ height_cm: around(170, 30, i), weight_kg: around(70, 40, i + 60) })),
    accepted: ['scatter-plot'], never: FAMILY_AND_GENOME,
  },
  {
    name: 'age and blood pressure by sex',
    rows: range(40).map((i) => ({ age: 30 + Math.floor(noise(i) * 50), systolic_bp: around(130, 40, i + 90), sex: i % 2 ? 'female' : 'male' })),
    accepted: ['scatter-plot'], never: FAMILY_AND_GENOME,
  },
  {
    name: 'survival of patients',
    rows: range(30).map((i) => ({ patient_id: `P${100 + i}`, os_months: around(30, 50, i), os_status: i % 3 ? 1 : 0, arm: i % 2 ? 'A' : 'B' })),
    accepted: ['kaplan-meier'],
  },
  {
    name: 'survival with words for the event',
    rows: range(24).map((i) => ({ days: Math.round(200 + noise(i) * 900), death: i % 3 ? 'alive' : 'dead', treatment: i % 2 ? 'chemo' : 'surgery' })),
    accepted: ['kaplan-meier'],
  },
  {
    name: 'DESeq2 results',
    rows: GENES.map((gene, i) => ({ gene_symbol: gene, baseMean: around(900, 800, i), log2FoldChange: around(0, 6, i + 5), lfcSE: 0.2, pvalue: noise(i + 9) / 10, padj: noise(i + 9) / 5 })),
    accepted: ['volcano-plot'],
  },
  {
    name: 'GWAS results',
    rows: range(30).map((i) => ({ rsid: `rs${4400 + i}`, chromosome: String((i % 22) + 1), position: 1_000_000 * (i + 3), effect_allele: 'A', beta: around(0, 0.4, i), pvalue: noise(i) })),
    accepted: ['manhattan-plot'],
  },
  {
    name: 'odds ratios of trials',
    rows: ['Smith 2020', 'Chen 2021', 'Garcia 2022', 'Ito 2023'].map((trial, i) => ({ trial, odds_ratio: 1.2 + i / 10, lower_95: 0.9 + i / 10, upper_95: 1.6 + i / 10 })),
    accepted: ['forest-plot'],
  },
  {
    name: 'biomarker score and diagnosis',
    rows: range(40).map((i) => ({ patient_id: `P${200 + i}`, risk_score: noise(i), diagnosis: i % 3 ? 0 : 1 })),
    accepted: ['roc-curve'],
  },
  {
    name: 'mutations along a protein',
    rows: [175, 196, 213, 248, 273].map((aa_pos, i) => ({ aa_pos, count: 10 + i * 7, protein_change: `p.R${aa_pos}H`, consequence: i % 2 ? 'missense' : 'nonsense' })),
    accepted: ['mutation-lollipop'],
  },
  {
    name: 'family with parents',
    rows: [['1', '', '', 'male', 'no'], ['2', '', '', 'female', 'yes'], ['3', '1', '2', 'female', 'yes'], ['4', '1', '2', 'male', 'no']]
      .map(([individual_id, father, mother, sex, affected]) => ({ individual_id, father, mother, sex, affected })),
    accepted: ['pedigree-tree'],
  },
  {
    name: 'expression of genes in samples',
    rows: GENES.flatMap((gene, g) => ['T1', 'T2', 'T3', 'N1', 'N2', 'N3'].map((sample, s) => ({ gene, sample, expression: around(6, 8, g * 10 + s) }))),
    accepted: ['heatmap'], never: FAMILY_AND_GENOME,
  },
  {
    name: 'correlation of markers',
    rows: GENES.slice(0, 5).flatMap((marker_a, i) => GENES.slice(0, 5).map((marker_b, j) => ({ marker_a, marker_b, correlation: i === j ? 1 : around(0, 1.6, i + j) }))),
    accepted: ['heatmap'], never: FAMILY_AND_GENOME,
  },
  {
    name: 'percent of cell types in each condition',
    rows: ['healthy', 'disease'].flatMap((condition, c) => [['T cells', 50], ['B cells', 30], ['NK cells', 20]].map(([cell_type, percent]) => ({ condition, cell_type, percent: Number(percent) + (cell_type === 'T cells' ? c * 10 : cell_type === 'B cells' ? -c * 10 : 0) }))),
    accepted: ['composition-breakdown'], never: FAMILY_AND_GENOME,
  },
  {
    name: 'performance of models',
    rows: ['XGBoost', 'Logistic'].flatMap((model, m) => ['accuracy', 'sensitivity', 'specificity', 'auc'].map((metric, i) => ({ metric, model, score: around(0.85 - m * 0.1, 0.1, i) }))),
    accepted: ['radar-comparison', 'bar-chart'], never: FAMILY_AND_GENOME,
  },
  {
    name: 'two factors with three replicates',
    rows: ['0 uM', '10 uM', '50 uM'].flatMap((dose, d) => ['WT', 'KO'].flatMap((genotype, g) => range(3).map((i) => ({ dose, genotype, viability: around(90 - d * 20 - g * 8, 8, d * 9 + g * 3 + i) })))),
    accepted: ['bar-chart'], never: FAMILY_AND_GENOME,
  },
  {
    name: 'demographics of patients without a measurement',
    rows: range(30).map((i) => ({ patient_id: `ID_${String(i + 1).padStart(3, '0')}`, age: 20 + Math.floor(noise(i) * 50), sex: i % 2 ? 'Female' : 'Male', phenotype: i % 3 ? 'Affected' : 'Unaffected', variant_class: i % 4 ? 'VUS' : 'Benign' })),
    accepted: ['box-plot', 'violin-plot'], never: FAMILY_AND_GENOME,
  },
  {
    name: 'means with their errors',
    rows: ['Control', 'Low', 'High'].map((group, i) => ({ group, mean: 10 + i * 5, sd: 1 + i / 5 })),
    accepted: ['bar-chart'], never: FAMILY_AND_GENOME,
  },
  {
    name: 'PCA coordinates of samples',
    rows: range(12).map((i) => ({ sample_id: `S${i + 1}`, PC1: around(i < 6 ? -8 : 7, 4, i), PC2: around(0, 9, i + 40), tissue: i < 6 ? 'liver' : 'kidney' })),
    accepted: ['embedding-plot'],
  },
  {
    name: 'enriched pathways',
    rows: ['DNA repair', 'Cell cycle', 'Apoptosis', 'Hypoxia'].map((term, i) => ({ term, gene_ratio: `${20 - i * 3}/310`, count: 20 - i * 3, p_adjust: 0.001 * (i + 1) })),
    accepted: ['enrichment-dot-plot'],
  },
  {
    name: 'days that patients stayed, without an event',
    rows: range(24).map((i) => ({ ward: i % 2 ? 'A' : 'B', days: 2 + Math.round(noise(i) * 12) })),
    accepted: ['box-plot'], never: FAMILY_AND_GENOME,
  },
  {
    name: 'repeated blood values with a changing status',
    rows: range(8).flatMap((p) => [0, 7, 14].map((day) => ({ patient_id: `P-${p * 3 + 11}`, day, status: (p + day) % 2, crp: around(20 - day, 9, p * 20 + day) }))),
    accepted: ['line-chart'], never: FAMILY_AND_GENOME,
  },
  {
    name: 'two plain numbers named x and y',
    rows: range(8).map((i) => ({ x: i + 1, y: Number((0.1 + i * 0.11).toFixed(2)) })),
    accepted: ['scatter-plot', 'line-chart'], never: FAMILY_AND_GENOME,
  },
  {
    name: 'patients with a body mass index',
    rows: range(20).map((i) => ({ id: `P-${i * 3 + 11}`, sex: i % 2 ? 'F' : 'M', disease: i % 3 ? 'yes' : 'no', body_mass_index: around(26, 10, i), crp: around(9, 8, i + 30) })),
    accepted: ['scatter-plot', 'box-plot', 'bar-chart'], never: FAMILY_AND_GENOME,
  },
  {
    name: 'odds ratios of risk factors',
    rows: ['Smoking', 'Age', 'Diabetes', 'Sex'].map((name, i) => ({ name, odds_ratio: 1.2 + i / 2, ci_lower: 0.9 + i / 3, ci_upper: 1.9 + i, pvalue: 0.01 * (i + 1) })),
    accepted: ['forest-plot'], never: ['enrichment-dot-plot'],
  },
  {
    name: 'replicates counted in every group',
    rows: ['Control', 'Drug'].flatMap((treatment, t) => range(10).map((i) => ({ treatment, replicate: i + 1, tumor_volume: around(20 - t * 6, 8, t * 30 + i) }))),
    accepted: ['box-plot'], never: ['line-chart', 'scatter-plot', ...FAMILY_AND_GENOME],
  },
  {
    name: 'a treatment written as 0 and 1',
    rows: range(20).map((i) => ({ treatment: i % 2, tumor_volume: around(20 - (i % 2) * 6, 8, i) })),
    accepted: ['box-plot'], never: ['scatter-plot', ...FAMILY_AND_GENOME],
  },
  {
    name: 'cohorts written as 1, 2 and 3',
    rows: range(30).map((i) => ({ cohort: (i % 3) + 1, biomarker: around(20 + (i % 3) * 6, 8, i) })),
    accepted: ['box-plot', 'violin-plot'], never: ['scatter-plot', ...FAMILY_AND_GENOME],
  },
  {
    name: 'pairs with a plain id',
    rows: ['before', 'after'].flatMap((condition, c) => range(12).map((i) => ({ id: `P-${i * 7 + 3}`, condition, crp: around(20 - c * 8, 9, c * 50 + i) }))),
    accepted: ['box-plot'], never: ['heatmap', ...FAMILY_AND_GENOME],
  },
  {
    name: 'drug sensitivity in whole numbers',
    rows: ['HeLa', 'MCF7', 'A549'].flatMap((cell_line, c) => ['Cisplatin', 'Doxorubicin', 'Paclitaxel'].map((drug, d) => ({ cell_line, drug, ic50_nM: 15 + c * 40 + d * 11 }))),
    accepted: ['heatmap', 'bar-chart'], never: ['composition-breakdown', ...FAMILY_AND_GENOME],
  },
  {
    name: 'patients who came on different dates',
    rows: range(20).map((i) => ({ patient_id: `P-${i * 7 + 3}`, admission_date: `2024-03-${String(i + 1).padStart(2, '0')}`, ward: i % 2 ? 'A' : 'B', crp: around(12, 9, i) })),
    accepted: ['box-plot'], never: ['line-chart', ...FAMILY_AND_GENOME],
  },
  {
    name: 'weight over days with an empty cell',
    rows: ['control', 'drug'].flatMap((arm, a) => range(0, 29, 7).map((day) => ({ day, weight: around(20 + day * (0.2 - a * 0.1), 1, day + a * 50), arm: a === 1 && day === 14 ? '' : arm }))),
    accepted: ['line-chart'], never: FAMILY_AND_GENOME,
  },
  {
    name: 'diagnoses with three degrees',
    rows: range(20).map((i) => ({ score: i / 20, outcome: i === 3 ? 'Positive' : i === 9 ? 'Negative' : ['Mild', 'Moderate', 'Severe'][i % 3] })),
    accepted: ['box-plot', 'bar-chart'], never: ['roc-curve'],
  },
  {
    name: 'numbers of samples at positions',
    rows: range(4).map((i) => ({ position: i + 1, samples: 9 + i * 4 })),
    accepted: ['scatter-plot', 'line-chart', 'bar-chart'], never: FAMILY_AND_GENOME,
  },
  {
    name: 'only limits in every group',
    rows: range(6).map((i) => ({ treatment: i < 3 ? 'Control' : 'Drug', cytokine: i % 2 ? '<0.001' : '<0.005' })),
    accepted: [], never: FAMILY_AND_GENOME,
  },
  {
    name: 'one biomarker mostly below its limit',
    rows: range(8).map((i) => ({ biomarker_a: around(5, 6, i), biomarker_b: i < 6 ? '<0.01' : 0.2 + i / 10 })),
    accepted: ['scatter-plot'], never: FAMILY_AND_GENOME,
  },
  {
    name: 'a change that is not a p-value',
    rows: grouped('group', 'p_change', ['A', 'B'], 8).map((row, i) => ({ ...row, p_change: around(0, 1.6, i) })),
    accepted: ['box-plot'], never: FAMILY_AND_GENOME,
  },
  {
    name: 'a note where the value is missing',
    rows: grouped('group', 'crp', ['A', 'B'], 8).flatMap((row, i) => (i % 4 === 0 ? [{ ...row, crp: '', note: 'lost' }] : [{ ...row, note: '' }])),
    accepted: ['box-plot'], never: FAMILY_AND_GENOME,
  },
  {
    name: 'mutations of tumor samples in the format of a MAF file',
    rows: range(24).map((i) => ({
      Hugo_Symbol: GENES[Math.floor(noise(i) * 5)], Chromosome: String((i % 20) + 1), Start_Position: 1_000_000 + i * 977, Variant_Classification: ['Missense_Mutation', 'Nonsense_Mutation', 'Frame_Shift_Del'][i % 3],
      Tumor_Sample_Barcode: `T-${(i % 9) + 1}`, HGVSp_Short: `p.R${i + 10}H`,
    })),
    accepted: ['oncoprint'], never: ['pedigree-tree', 'manhattan-plot', 'mutation-lollipop'],
  },
  {
    name: 'changes of genes in patients, with unchanged ones',
    rows: ['TP53', 'KRAS', 'EGFR'].flatMap((gene, g) => range(8).map((i) => ({ patient_id: i + 1, gene, alteration: noise(g * 8 + i) > 0.5 ? 'WT' : i % 2 ? 'missense' : 'deletion' }))),
    accepted: ['oncoprint'],
  },
  {
    name: 'variants of one patient',
    rows: GENES.map((gene, i) => ({ sample: 'P1', gene, consequence: i % 2 ? 'missense' : 'nonsense', vaf: around(0.4, 0.3, i) })),
    accepted: ['box-plot', 'bar-chart'], never: FAMILY_AND_GENOME,
  },
  {
    name: 'changes that are different in every row',
    rows: range(12).map((i) => ({ sample: `S${(i % 4) + 1}`, gene: GENES[i % 7], protein_change: `p.R${i + 10}H` })),
    accepted: [], never: FAMILY_AND_GENOME,
  },
  {
    name: 'tumor volumes beside a gene and its effect',
    rows: range(12).map((i) => ({ tumor_volume: around(120, 60, i), gene: GENES[i % 3], effect: i % 2 ? 'Up' : 'Down' })),
    accepted: ['box-plot', 'bar-chart'], never: FAMILY_AND_GENOME,
  },
  {
    name: 'counted mutations of tumor types',
    rows: ['LUAD', 'BRCA', 'COAD', 'SKCM'].flatMap((tumor_type, t) => ['TP53', 'KRAS'].flatMap((gene, g) => ['missense', 'nonsense'].map((mutation_type, m) => ({ tumor_type, gene, mutation_type, count: 5 + t * 7 + g * 3 + m })))),
    accepted: ['bar-chart', 'heatmap', 'box-plot', 'composition-breakdown'], never: FAMILY_AND_GENOME,
  },
  {
    name: 'changes of donors with a type of sample',
    rows: range(12).map((i) => ({ sample_type: i % 2 ? 'Primary' : 'Metastasis', donor_id: `DO${(i % 5) + 1}`, gene: GENES[i % 4], variant_classification: i % 3 ? 'Missense' : 'Nonsense' })),
    accepted: ['oncoprint'],
  },
  {
    name: 'gene lists of several comparisons',
    rows: ['Day 1', 'Day 7', 'Day 28'].flatMap((comparison, c) => range(30).filter((i) => noise(c * 40 + i) > 0.4).map((i) => ({ gene: `GENE${i}`, comparison }))),
    accepted: ['upset-plot'],
  },
  {
    name: 'genes found by three databases with 0 and 1',
    rows: range(20).flatMap((i) => ['GO', 'KEGG', 'Reactome'].map((sample, s) => ({ gene: `GENE${i}`, sample, value: noise(i * 3 + s) > 0.5 ? 1 : 0 }))),
    accepted: ['upset-plot'],
  },
  {
    name: 'expression of the same genes in several comparisons',
    rows: ['A vs B', 'A vs C'].flatMap((comparison, c) => GENES.map((gene, i) => ({ gene, comparison, log2fc: around(0, 6, c * 9 + i) }))),
    accepted: ['heatmap', 'bar-chart'], never: FAMILY_AND_GENOME,
  },
  {
    name: 'changes of expression in three comparisons, with missing rows',
    rows: ['A vs B', 'A vs C', 'B vs C'].flatMap((comparison, c) => range(20).filter((i) => (i + c * 3) % 4 !== 0).map((i) => ({ gene: `GENE${i}`, comparison, log2fc: around(0, 6, c * 20 + i) }))),
    accepted: ['heatmap', 'bar-chart', 'box-plot'], never: ['upset-plot'],
  },
  {
    name: 'exact changes of proteins in two cohorts',
    rows: ['Cohort A', 'Cohort B'].flatMap((group, c) => range(12).map((i) => ({ group, gene: `GENE${i + c * 4}`, protein_change: `p.R${i * 7 + c * 90}H` }))),
    accepted: [], never: ['upset-plot'],
  },
  {
    name: 'gene lists with a description of each gene',
    rows: ['Day 1', 'Day 7'].flatMap((comparison, c) => range(12).map((i) => ({ gene: `GENE${i + c * 4}`, comparison, description: `Protein number ${i + c * 4}` }))),
    accepted: ['upset-plot'],
  },
  {
    name: 'variants that nearly every caller found',
    rows: ['GATK', 'Mutect2', 'Strelka'].flatMap((caller, c) => range(100).filter((i) => i < 85 || i % 3 === c).map((i) => ({ variant: `chr1:${1000 + i * 37}A>G`, caller }))),
    accepted: ['upset-plot'],
  },
  {
    name: 'variants with 0 and 1 for each tool, and one empty answer',
    rows: range(30).flatMap((i) => ['GATK', 'Mutect2', 'Strelka'].map((tool, t) => ({ rsid: `rs${1000 + i}`, tool, value: i === 4 && t === 1 ? 'n/d' : i < 26 || i % 3 === t ? 1 : 0 }))),
    accepted: ['upset-plot'],
  },
  {
    name: 'genes with numbers as names in several databases',
    rows: ['GO', 'KEGG', 'Reactome'].flatMap((database, d) => range(30).filter((i) => noise(d * 40 + i) > 0.4).map((i) => ({ gene_id: 1000 + i, database }))),
    accepted: ['upset-plot'],
  },
  {
    name: 'genes with 0, 1 or 2 copies',
    rows: range(20).flatMap((i) => ['S1', 'S2', 'S3'].map((sample, s) => ({ gene: `GENE${i}`, sample, value: (i * 3 + s) % 15 === 0 ? 2 : (i + s) % 2 }))),
    accepted: ['heatmap', 'bar-chart', 'composition-breakdown', 'box-plot'], never: ['upset-plot'],
  },
  {
    name: 'tumor volumes with numbered replicates',
    rows: ['Control', 'Drug'].flatMap((treatment, t) => range(10).map((i) => ({ treatment, replicates: i + 1, tumor_volume: around(120 - t * 40, 30, t * 10 + i) }))),
    accepted: ['box-plot'], never: ['line-chart', 'scatter-plot'],
  },
  {
    name: 'patients with an index of other diseases, 0 or 1',
    rows: range(20).map((i) => ({ id: i + 1, sex: i % 2 ? 'F' : 'M', disease: i % 3 ? 'yes' : 'no', charlson_index: i % 2, crp: around(12, 8, i) })),
    accepted: ['box-plot', 'bar-chart', 'violin-plot'], never: ['pedigree-tree'],
  },
  {
    name: 'pathways without a p-value and without a number of genes',
    rows: range(6).map((i) => ({ pathway: `Repair ${i + 1}`, ratio: `${i + 5}/100`, count: ['many', 'few', 'some'][i % 3], padj: 50 + i * 7 })),
    accepted: ['bar-chart', 'box-plot'], never: ['enrichment-dot-plot'],
  },
  {
    name: 'genes with a group each',
    rows: range(20).map((i) => ({ gene: `GENE${i}`, group: i % 2 ? 'up' : 'down' })),
    accepted: [], never: FAMILY_AND_GENOME,
  },
  {
    name: 'scores at Week 0, Week 4 and Week 8 in two arms',
    rows: ['Week 0', 'Week 4', 'Week 8'].flatMap((week, w) => ['Drug', 'Placebo'].map((arm, a) => ({ week, arm, mean_score: 20.5 - w * (3 - a * 2) }))),
    accepted: ['line-chart'], never: FAMILY_AND_GENOME,
  },
  {
    name: 'patients at a baseline and two later visits',
    rows: ['Baseline', 'Month 3', 'Month 6'].flatMap((visit, v) => range(8).map((i) => ({ patient_id: `P-${i * 7 + 3}`, visit, crp: around(20 - v * 5, 9, v * 50 + i) }))),
    accepted: ['line-chart'], never: FAMILY_AND_GENOME,
  },
  {
    name: 'animals with one dose each',
    rows: grouped('dose', 'tumor_volume', ['Vehicle', '1 mg/kg', '10 mg/kg'], 8),
    accepted: ['box-plot'], never: FAMILY_AND_GENOME,
  },
  {
    name: 'ages of patients in ranges of years',
    rows: grouped('age_group', 'bmi', ['18-39 years', '40-59 years', '60+ years'], 8),
    accepted: ['box-plot'], never: FAMILY_AND_GENOME,
  },
  {
    name: 'three treatments in two centers',
    rows: ['Aspirin', 'Ibuprofen', 'Placebo'].flatMap((treatment, t) => ['North', 'South'].map((center, c) => ({ treatment, center, pain: 6.5 - t + c * 0.4 }))),
    accepted: ['bar-chart', 'heatmap'], never: ['line-chart', ...FAMILY_AND_GENOME],
  },
  { name: 'a list of names', rows: GENES.map((gene) => ({ gene, comment: `${gene} was checked twice` })), accepted: [], never: FAMILY_AND_GENOME },
];
