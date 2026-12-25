import type { CanvasConfig, PedigreeNode } from "@/lib/pedigree/types";

export interface PersonLabel {
  kind: "name" | "age" | "condition" | "genotype";
  text: string;
  fontSize: number;
  /** The distance from the lower edge of the symbol to the baseline of the text. */
  y: number;
}

const LONGEST_CONDITION = 20;

const writeAge = (age: string) => (/[my]$/i.test(age) ? age : `${age}y`);
const writeBirth = (dob: string) => (dob.length >= 4 ? `b.${dob.slice(0, 4)}` : dob);

/** The texts below a symbol from top to bottom, and the height that they need together. */
export function layoutLabels(node: PedigreeNode, config: CanvasConfig): { labels: PersonLabel[]; height: number } {
  const { labelScale, ageFontSize, genotypeFontSize, genotypeOffset } = config;
  const labels: PersonLabel[] = [];
  let height = 0;
  // "first" is the distance from the symbol for a text that has no other text above it.
  const add = (kind: PersonLabel["kind"], text: string, fontSize: number, step: number, first: number) => {
    height += height > 0 ? step : first;
    labels.push({ kind, text, fontSize: fontSize * labelScale, y: height * labelScale });
  };

  if (node.label) {
    if (config.showRelationshipLabels) labels.push({ kind: "name", text: node.label, fontSize: 10.5 * labelScale, y: 13 * labelScale });
    height = 14;
  }
  if (config.showAge && (node.age || node.dob)) {
    add("age", node.age ? writeAge(node.age) : writeBirth(node.dob!), ageFontSize, ageFontSize + 3, ageFontSize + 6);
  }
  if (node.condition) {
    const isLong = node.condition.length > LONGEST_CONDITION;
    add("condition", isLong ? `${node.condition.slice(0, LONGEST_CONDITION - 1)}…` : node.condition, 10.5, 12.5, 14.5);
  }
  if (config.showGenotypes) {
    const genotypes = [node.genotype, node.genotype2, ...(node.additionalGenotypes ?? [])].filter((text): text is string => !!text);
    genotypes.forEach((text, index) => {
      const step = genotypeFontSize + (index === 0 ? genotypeOffset : 2);
      add("genotype", text, genotypeFontSize, step, step);
    });
  }
  return { labels, height: height * labelScale };
}
