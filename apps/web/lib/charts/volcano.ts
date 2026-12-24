import { min } from 'd3';
import type { FoldChangeKind } from '@/lib/figures/types';
import { toWords } from '../templates/column-words';
import { describeLimits, describeUnusableRows, describeZeroPValues } from './left-out';
import { readMeasurement } from './limits';
import { isPValueColumn, negativeLog10, pickColumn, readLabel, type Row } from './values';

export interface Gene {
  label: string;
  /** The fold change as log2. */
  x: number;
  y: number;
  /** The table gives only a limit, and the real value may lie closer to "no effect" than the point. */
  mayBeWeaker: boolean;
}

interface VolcanoColumns {
  x: string;
  y: string;
  label?: string;
}

/** The columns of a volcano plot: the choices of the user, or else the usual names. */
export const findVolcanoColumns = (data: Row[], chosen: Record<string, string | undefined> = {}) => ({
  x: pickColumn(data, chosen.x, ['x', 'log2FoldChange', 'log2fc', 'log2_fold_change']),
  y: pickColumn(data, chosen.y, ['y', 'padj', 'pvalue', 'pval', 'p_value']),
  label: pickColumn(data, chosen.label, ['label', 'gene_symbol', 'gene_name', 'gene', 'symbol']),
});

/** Whole words only: "log" is also a part of "biological", and "ratio" a part of "concentration". */
const KIND_WORDS: [FoldChangeKind, RegExp][] = [
  ['log10', /^log10(fc|fold\w*|ratios?)?$/],
  ['ln', /^(ln|loge)(fc|fold\w*|ratios?)?$/],
  // Without a base, "logFC" means log2 in the usual programs for gene expression.
  ['log2', /^(log2?(fc|fold\w*|ratios?)?|lfc\w*)$/],
  ['ratio', /^(fold\w*|fc|\w*ratios?)$/],
];

/** How each kind of value becomes log2, and its name in the note. */
const TO_LOG2: Record<FoldChangeKind, { convert: (value: number) => number; name: string }> = {
  ratio: { convert: Math.log2, name: 'ratios' },
  log2: { convert: (value) => value, name: 'log2 values' },
  log10: { convert: (value) => value * Math.log2(10), name: 'log10 values' },
  ln: { convert: (value) => value * Math.LOG2E, name: 'natural logarithms' },
};

/** The kind that the name of a column speaks of. The logarithms come first, because "log10_ratio" holds no ratios. */
function namedKind(column: string): FoldChangeKind | undefined {
  const words = toWords(column).join(' ')
    // "log_10_fc" has the base as a word of its own, and in "logEFC" it stands at the start of the next word.
    .replace(/\blog (2|10|e)(?= |$|fc|fold|ratio)/, 'log$1 ')
    // "L2FC" is short for "log2 fold change".
    .replace(/\bl2 ?(?=fc|fold)/, 'log2 ')
    .split(' ');
  return KIND_WORDS.find(([, pattern]) => words.some((word) => pattern.test(word)))?.[0];
}

/**
 * Decides which kind of values a column holds. The user's choice comes first, then the name of the column. Values that are
 * not above 0 cannot be ratios. The note says when values are converted, or when neither name nor values show the kind.
 */
function readKind(column: string, lowest: number, chosen?: FoldChangeKind): { kind: FoldChangeKind; note: string } {
  const named = namedKind(column);
  const kind = chosen ?? (named === 'ratio' && lowest <= 0 ? 'log2' : named ?? 'log2');
  if (kind !== 'log2') return { kind, note: `"${column}" is read as ${TO_LOG2[kind].name} and shown as log2` };
  const isGuess = !chosen && named !== 'log2' && lowest >= 0;
  return { kind, note: isGuess ? `"${column}" is read as log2 values` : '' };
}

/** Reads the genes of a volcano plot, or gives the problem that stands in place of the figure. */
export function readGenes(data: Row[], { x: xKey, y: yKey, label: labelKey }: VolcanoColumns, chosen?: FoldChangeKind) {
  const lowest = min(data, (row) => readMeasurement(row[xKey])?.value) ?? 0;
  const { kind, note } = readKind(xKey, lowest, chosen);
  const isRatio = kind === 'ratio';
  if (isRatio && lowest < 0) return { problem: `Ratios cannot be negative, but some values in "${xKey}" are.` };

  const rows = data.filter((row) => {
    const change = readMeasurement(row[xKey]);
    const significance = readMeasurement(row[yKey]);
    // The logarithm of a ratio of 0 is infinite.
    return change && significance && significance.value >= 0 && !(isRatio && change.value === 0);
  });
  if (rows.length === 0) return { problem: 'Choose two columns with numbers.' };

  const isPValue = isPValueColumn(yKey, rows.map((row) => readMeasurement(row[yKey])!.value));
  const genes = rows.map((row): Gene => {
    const change = readMeasurement(row[xKey])!;
    const significance = readMeasurement(row[yKey])!;
    const x = TO_LOG2[kind].convert(change.value);
    return {
      label: (labelKey && readLabel(row[labelKey])) || '',
      x,
      y: isPValue ? negativeLog10(significance.value) : significance.value,
      // "p > 0.05" and "a change below 2" say that the real result is weaker. "p < 0.001" says that it is stronger.
      mayBeWeaker: significance.limit === (isPValue ? '>' : '<') || change.limit === (x > 0 ? '<' : '>'),
    };
  });
  return {
    genes,
    /** True when the vertical axis shows -log10 of the column. */
    isPValue,
    /** The table row of each gene. */
    rows,
    yTitle: isPValue ? `-log10(${yKey})` : yKey,
    notes: [
      note,
      describeUnusableRows(data.length - rows.length, [xKey, yKey]),
      describeLimits(rows, [xKey, yKey], 'drawn'),
      isPValue ? describeZeroPValues(rows, yKey) : '',
    ],
  };
}
