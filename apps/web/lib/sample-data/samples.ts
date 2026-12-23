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
    description: 'RNA-seq differential expression results with realistic fold changes and p-values.',
    category: 'Genomics',
    rowCount: 100,
    fileName: 'deseq2-output.csv',
    recommendedTemplateId: 'volcano'
  },
  {
    id: 'gwas',
    name: 'GWAS Summary Statistics',
    description: 'Synthetic GWAS summary statistics for visualization.',
    category: 'Genomics',
    rowCount: 150,
    fileName: 'gwas-summary.csv',
    recommendedTemplateId: 'manhattan'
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
    rowCount: 6,
    fileName: 'brca1-family.ppro',
    recommendedTemplateId: 'pedigree-tree'
  }
];

const SAMPLE_CSV_CACHE: Record<string, string> = {
  deseq2: `gene_symbol,baseMean,log2FoldChange,lfcSE,stat,pvalue,padj
BRCA1,5433.91,0.9855,0.1246,7.9123,1.22e-08,1.22e-07
TP53,6177.16,0.1196,0.4973,0.2405,1.72e-01,1.00e+00
EGFR,1157.1,0.5305,0.1582,3.354,4.43e-04,4.43e-03
MYC,7657.82,0.5592,0.3963,1.411,4.19e-01,1.00e+00
TNF,1740.21,-0.7444,0.4772,-1.5598,1.32e-01,1.00e+00
IL6,2687.28,-0.294,0.1688,-1.7419,5.29e-01,1.00e+00
VEGFA,8332.48,-0.6982,0.1441,-4.8457,1.43e-05,1.43e-04
PTEN,8463.5,1.0842,0.2905,3.7325,1.85e-04,1.85e-03
PIK3CA,3746.75,0.078,0.2229,0.3498,5.21e-01,1.00e+00
AKT1,7042.15,0.1909,0.4499,0.4242,4.12e-01,1.00e+00`,
  gwas: `rsid,chromosome,position,effect_allele,other_allele,beta,se,pvalue
rs34355,9,91534298,A,G,0.315,0.0109,6.46e-01
rs428350,11,105716180,G,A,-0.1939,0.0932,6.39e-04
rs283562,9,21012529,T,G,0.304,0.0424,2.94e-08
rs525936,7,50604868,G,A,-0.3952,0.0642,2.22e-09
rs543119,13,126259581,A,G,0.0779,0.0569,1.58e-08`,
  cohort: `patient_id,age,gender,phenotype,variant_type,acmg_class,response_status
PT_001,45,F,Cardiomyopathy,Missense,Pathogenic,Responder
PT_002,62,M,Ataxia,Frameshift,Pathogenic,Non-Responder
PT_003,38,F,Retinitis Pigmentosa,Nonsense,Likely Pathogenic,Responder
PT_004,51,M,Cardiomyopathy,Splice Site,Pathogenic,Responder`,
  'pedigree-pro': JSON.stringify({
    format_version: "1.0",
    export_type: "pedigree",
    pedigree: {
      title: "BRCA1 Hereditary Breast/Ovarian Cancer Family",
      canvas_data: {
        nodes: [
          { id: "I-1", type: "male", affected: false, deceased: true, age: 78, genotype: "wt", label: "Grandfather" },
          { id: "I-2", type: "female", affected: true, deceased: false, age: 74, genotype: "c.5266dupC (+/-)", condition: "Breast Ca (dx 48y)", label: "Grandmother" },
          { id: "II-1", type: "female", affected: true, carrier: true, proband: true, age: 42, genotype: "c.5266dupC (+/-)", condition: "Ovarian Ca (dx 40y)", label: "Proband" },
          { id: "II-2", type: "male", affected: false, carrier: true, deceased: false, age: 45, genotype: "c.5266dupC (+/-)", label: "Brother" },
          { id: "III-1", type: "female", affected: false, carrier: true, deceased: false, age: 18, genotype: "c.5266dupC (+/-)", label: "Daughter" },
          { id: "III-2", type: "male", affected: false, carrier: false, deceased: false, age: 15, genotype: "wt", label: "Son" }
        ],
        edges: [
          { id: "e1", type: "couple", sourceId: "I-1", targetId: "I-2" },
          { id: "e2", type: "couple", sourceId: "II-2", targetId: "II-1" }
        ]
      }
    }
  }, null, 2)
};

export async function getSampleDatasetContent(id: string): Promise<string> {
  const content = SAMPLE_CSV_CACHE[id];
  if (content) return content;
  throw new Error(`Dataset not found for id: ${id}`);
}
