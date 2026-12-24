import { min } from 'd3';
import type { FoldChangeKind } from '@/lib/figures/types';
import { toWords } from '../templates/column-words';
import { describeLimits, describeUnusableRows } from './left-out';
import { readMeasurement } from './limits';
import { isPValueColumn, negativeLog10, readLabel, type Row } from './values';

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

/** Whole words only: "log" is also a part of "biological", and "ratio" a part of "concentration". */
const LOGARITHM_WORD = /^(log(2|10|e)?(fc|fold\w*|ratios?)?|ln(fc)?|l2?fc\w*)$/;
const RATIO_WORD = /^(fold\w*|fc|\w*ratios?)$/;

/**
 * Decides whether a column holds ratios (2 = doubled) or log2 values (1 = doubled). The user's choice comes first.
 * Without one, only a name such as "fold_change" with values above 0 means ratios. When the values could also be the other
 * kind, the note says how they are read.
 */
function readKind(column: string, lowest: number, chosen?: FoldChangeKind): { kind: FoldChangeKind; note: string } {
  const words = toWords(column);
  const isNamedLog = words.some((word) => LOGARITHM_WORD.test(word));
  const kind = chosen ?? (!isNamedLog && lowest > 0 && words.some((word) => RATIO_WORD.test(word)) ? 'ratio' : 'log2');
  if (kind === 'ratio') return { kind, note: `"${column}" is read as ratios and shown as log2` };
  const isGuess = !chosen && !isNamedLog && lowest >= 0;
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
    const x = isRatio ? Math.log2(change.value) : change.value;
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
    yTitle: isPValue ? `-log10(${yKey})` : yKey,
    notes: [note, describeUnusableRows(data.length - rows.length, [xKey, yKey]), describeLimits(rows, [xKey, yKey], 'drawn')],
  };
}
