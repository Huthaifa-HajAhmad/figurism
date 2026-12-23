import csv
import random
import os

base_dir = r"c:\Users\HSA19\Documents\antigravity\lucid-turing\sample-data"
os.makedirs(base_dir, exist_ok=True)

# 1. DESeq2 Output
deseq2_genes = ["BRCA1", "TP53", "EGFR", "MYC", "TNF", "IL6", "VEGFA", "PTEN", "PIK3CA", "AKT1"] + [f"GENE_{i}" for i in range(1, 91)]
with open(os.path.join(base_dir, "deseq2-output.csv"), "w", newline='') as f:
    writer = csv.writer(f)
    writer.writerow(["gene_symbol", "baseMean", "log2FoldChange", "lfcSE", "stat", "pvalue", "padj"])
    for gene in deseq2_genes:
        baseMean = random.uniform(10, 10000)
        lfc = random.uniform(-5, 5) if random.random() < 0.2 else random.uniform(-1, 1)
        lfcSE = random.uniform(0.1, 0.5)
        stat = lfc / lfcSE
        pval = 10**(-abs(stat)) if abs(stat) > 2 else random.uniform(0.1, 1.0)
        padj = min(pval * 10, 1.0)
        writer.writerow([gene, round(baseMean, 2), round(lfc, 4), round(lfcSE, 4), round(stat, 4), f"{pval:.2e}", f"{padj:.2e}"])

# 2. GWAS Summary
with open(os.path.join(base_dir, "gwas-summary.csv"), "w", newline='') as f:
    writer = csv.writer(f)
    writer.writerow(["rsid", "chromosome", "position", "effect_allele", "other_allele", "beta", "se", "pvalue"])
    for i in range(150):
        chrom = random.randint(1, 22)
        pos = random.randint(100000, 200000000)
        rsid = f"rs{random.randint(1000, 999999)}"
        ea, oa = random.sample(["A", "C", "G", "T"], 2)
        beta = random.uniform(-0.5, 0.5)
        se = random.uniform(0.01, 0.1)
        pval = 10**(-random.uniform(0, 10))
        writer.writerow([rsid, chrom, pos, ea, oa, round(beta, 4), round(se, 4), f"{pval:.2e}"])

# 3. Patient Demographics
with open(os.path.join(base_dir, "patient-demographics.csv"), "w", newline='') as f:
    writer = csv.writer(f)
    writer.writerow(["patient_id", "age", "sex", "ethnicity", "phenotype", "variant_class", "inheritance_mode"])
    for i in range(1, 61):
        pid = f"ID_{i:03d}"
        age = random.randint(1, 80)
        sex = random.choice(["Male", "Female"])
        eth = random.choice(["European", "African", "Asian", "Hispanic", "Mixed"])
        pheno = random.choice(["Affected", "Unaffected"])
        vc = random.choice(["Pathogenic", "VUS", "Benign"])
        im = random.choice(["Autosomal Dominant", "Autosomal Recessive", "X-linked"])
        writer.writerow([pid, age, sex, eth, pheno, vc, im])
