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
const FAMILY_AND_GENOME = ['pedigree-tree', 'manhattan-plot', 'kaplan-meier', 'volcano-plot', 'forest-plot', 'roc-curve', 'mutation-lollipop', 'embedding-plot', 'enrichment-dot-plot'];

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
  { name: 'a list of names', rows: GENES.map((gene) => ({ gene, comment: `${gene} was checked twice` })), accepted: [], never: FAMILY_AND_GENOME },
];
