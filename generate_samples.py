"""Creates the synthetic sample datasets that the web app offers on the upload page.

Run it from any folder: python generate_samples.py
The random seed is fixed, so every run writes the same files. No row describes a real person or study.
"""

import csv
import math
import random
from pathlib import Path

OUTPUT_DIR = Path(__file__).parent / "apps" / "web" / "public" / "sample-data"

# Chromosome lengths in million base pairs (human genome GRCh38), so that positions are possible ones.
CHROMOSOME_LENGTHS = [
    248, 242, 198, 190, 181, 170, 159, 145, 138, 133, 135,
    133, 114, 107, 101, 90, 83, 80, 58, 64, 46, 50,
]


def two_sided_p(z: float) -> float:
    """The chance of a value at least as extreme as z in a standard normal distribution."""
    return math.erfc(abs(z) / math.sqrt(2))


def benjamini_hochberg(pvalues: list[float]) -> list[float]:
    """Adjusts p-values for many tests (false discovery rate), as DESeq2 does for "padj"."""
    count = len(pvalues)
    adjusted = [0.0] * count
    smallest = 1.0
    ranked = sorted(range(count), key=lambda i: pvalues[i], reverse=True)
    for position, index in enumerate(ranked):
        rank = count - position
        smallest = min(smallest, pvalues[index] * count / rank)
        adjusted[index] = smallest
    return adjusted


def write_csv(name: str, header: list[str], rows: list[list]) -> None:
    with open(OUTPUT_DIR / name, "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f, lineterminator="\n")
        writer.writerow(header)
        writer.writerows(rows)


def deseq2_rows(rng: random.Random) -> list[list]:
    genes = ["BRCA1", "TP53", "EGFR", "MYC", "TNF", "IL6", "VEGFA", "PTEN", "PIK3CA", "AKT1"]
    genes += [f"GENE_{i}" for i in range(1, 91)]
    rows = []
    for gene in genes:
        fold_change = rng.uniform(-5, 5) if rng.random() < 0.2 else rng.gauss(0, 0.4)
        standard_error = rng.uniform(0.25, 0.6)
        rows.append([gene, rng.uniform(10, 10000), fold_change, standard_error])

    pvalues = [two_sided_p(row[2] / row[3]) for row in rows]
    return [
        [gene, f"{mean:.2f}", f"{fold:.4f}", f"{se:.4f}", f"{fold / se:.4f}", f"{p:.2e}", f"{padj:.2e}"]
        for (gene, mean, fold, se), p, padj in zip(rows, pvalues, benjamini_hochberg(pvalues))
    ]


def gwas_rows(rng: random.Random) -> list[list]:
    rows = []
    for index in range(150):
        chromosome = rng.randint(1, 22)
        position = rng.randint(100_000, CHROMOSOME_LENGTHS[chromosome - 1] * 1_000_000)
        effect, other = rng.sample("ACGT", 2)
        # Every 25th variant gets a real signal. The others follow pure chance.
        z = rng.choice([-1, 1]) * rng.uniform(5.6, 7) if index % 25 == 0 else rng.gauss(0, 1)
        se = rng.uniform(0.01, 0.1)
        rsid = f"rs{rng.randint(1000, 999999)}"
        rows.append([rsid, chromosome, position, effect, other, f"{z * se:.4f}", f"{se:.4f}", f"{two_sided_p(z):.2e}"])
    return sorted(rows, key=lambda row: (row[1], row[2]))


def cohort_rows(rng: random.Random) -> list[list]:
    return [
        [
            f"ID_{i:03d}",
            rng.randint(1, 80),
            rng.choice(["Male", "Female"]),
            rng.choice(["European", "African", "Asian", "Hispanic", "Mixed"]),
            rng.choice(["Affected", "Unaffected"]),
            rng.choice(["Pathogenic", "VUS", "Benign"]),
            rng.choice(["Autosomal Dominant", "Autosomal Recessive", "X-linked"]),
        ]
        for i in range(1, 61)
    ]


def main() -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    rng = random.Random(42)
    write_csv(
        "deseq2-output.csv",
        ["gene_symbol", "baseMean", "log2FoldChange", "lfcSE", "stat", "pvalue", "padj"],
        deseq2_rows(rng),
    )
    write_csv(
        "gwas-summary.csv",
        ["rsid", "chromosome", "position", "effect_allele", "other_allele", "beta", "se", "pvalue"],
        gwas_rows(rng),
    )
    write_csv(
        "patient-demographics.csv",
        ["patient_id", "age", "sex", "ethnicity", "phenotype", "variant_class", "inheritance_mode"],
        cohort_rows(rng),
    )


if __name__ == "__main__":
    main()
