export interface SampleDatasetMeta {
  id: string;
  name: string;
  description: string;
  category: string;
  rowCount: number;
  recommendedTemplateId?: string;
  fileName: string;
}

export const sampleDatasets: SampleDatasetMeta[] = [
  {
    id: 'deseq2',
    name: 'Differential Expression (DESeq2)',
    description: 'RNA-seq differential expression results (synthetic) with fold changes and p-values.',
    category: 'Genomics',
    rowCount: 100,
    fileName: 'deseq2-output.csv',
    recommendedTemplateId: 'volcano-plot'
  },
  {
    id: 'gwas',
    name: 'GWAS Summary Statistics',
    description: 'Synthetic GWAS summary statistics for visualization.',
    category: 'Genomics',
    rowCount: 150,
    fileName: 'gwas-summary.csv',
    recommendedTemplateId: 'manhattan-plot'
  },
  {
    id: 'cohort',
    name: 'Patient Demographics Cohort',
    description: 'Synthetic patient cohort table with demographic and clinical phenotypes.',
    category: 'Clinical',
    rowCount: 60,
    fileName: 'patient-demographics.csv'
  },
  {
    id: 'pedigree-pro',
    name: 'Pedigree PRO Family (.ppro)',
    description: '3-generation clinical pedigree with BRCA1 variant segregation, proband, and carrier indicators.',
    category: 'Clinical Genomics',
    rowCount: 7,
    fileName: 'brca1-family.ppro',
    recommendedTemplateId: 'pedigree-tree'
  }
];

const PEDIGREE_SAMPLE = {
  format_version: '1.0',
  export_type: 'pedigree',
  pedigree: {
    title: 'BRCA1 Hereditary Breast/Ovarian Cancer Family',
    canvas_data: {
      nodes: [
        { id: 'I-1', type: 'male', affected: false, deceased: true, age: 78, genotype: 'wt', label: 'Grandfather' },
        { id: 'I-2', type: 'female', affected: true, age: 74, genotype: 'c.5266dupC (+/-)', condition: 'Breast Ca (dx 48y)', label: 'Grandmother' },
        { id: 'II-1', type: 'male', affected: false, carrier: true, age: 45, genotype: 'c.5266dupC (+/-)', label: 'Brother' },
        { id: 'II-2', type: 'female', affected: true, carrier: true, proband: true, age: 42, genotype: 'c.5266dupC (+/-)', condition: 'Ovarian Ca (dx 40y)', label: 'Proband' },
        { id: 'II-3', type: 'male', affected: false, age: 44, genotype: 'wt', label: 'Partner' },
        { id: 'III-1', type: 'female', affected: false, carrier: true, age: 18, genotype: 'c.5266dupC (+/-)', label: 'Daughter' },
        { id: 'III-2', type: 'male', affected: false, carrier: false, age: 15, genotype: 'wt', label: 'Son' },
      ],
      edges: [
        { id: 'e1', type: 'couple', sourceId: 'I-1', targetId: 'I-2' },
        { id: 'e2', type: 'couple', sourceId: 'II-2', targetId: 'II-3' },
        ...[
          ['I-1', 'II-1'], ['I-2', 'II-1'],
          ['I-1', 'II-2'], ['I-2', 'II-2'],
          ['II-3', 'III-1'], ['II-2', 'III-1'],
          ['II-3', 'III-2'], ['II-2', 'III-2'],
        ].map(([parent, child]) => ({
          id: `${parent}_${child}`,
          type: 'parent-child',
          sourceId: parent,
          targetId: child,
        })),
      ],
    },
  },
};

/** The CSV samples are files in public/sample-data. generate_samples.py creates them. */
/** True for the table of a sample dataset, also in a saved figure. */
export const isSampleFile = (fileName?: string) => sampleDatasets.some((dataset) => dataset.fileName === fileName);

export async function getSampleDatasetContent(id: string): Promise<string> {
  if (id === 'pedigree-pro') return JSON.stringify(PEDIGREE_SAMPLE);

  const dataset = sampleDatasets.find((sample) => sample.id === id);
  if (!dataset) throw new Error(`Dataset not found for id: ${id}`);

  const response = await fetch(`/sample-data/${dataset.fileName}`);
  if (!response.ok) throw new Error(`The sample dataset "${dataset.name}" could not be loaded`);
  return response.text();
}
