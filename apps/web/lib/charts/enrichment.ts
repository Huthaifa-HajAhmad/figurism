import { max } from 'd3';
import { describeLeftOut, describeLimits, describeUnusableRows } from './left-out';
import { readMeasurement } from './limits';
import { isPValueColumn, negativeLog10, readLabel, type Row } from './values';

/** More pathways than this leave no room for their names in a usual figure. The user can choose another number. */
export const USUAL_PATHWAYS = 15;

export interface Pathway {
  row: Row;
  name: string;
  /** The place on the horizontal axis. */
  ratio: number;
  /** The number of genes. Null when the user chose no column. */
  size: number | null;
  /** The value behind the color: -log10 of a p-value, or the column as it is. Null when there is no color scale. */
  strength: number | null;
}

interface PathwayColumns {
  pathway: string;
  ratio: string;
  size?: string;
  significance?: string;
}

/** Programs such as clusterProfiler write "12/345": 12 of 345 genes. */
const FRACTION = /^\s*(\d+)\s*\/\s*(\d+)\s*$/;

export function readRatio(cell: unknown): number | null {
  const [, part, whole] = (typeof cell === 'string' && FRACTION.exec(cell)) || [];
  if (whole === undefined) return readMeasurement(cell)?.value ?? null;
  return Number(whole) === 0 ? null : Number(part) / Number(whole);
}

/** A number of genes and a p-value cannot be negative. A missing column is no problem, but an empty cell is one. */
function readRow(row: Row, columns: PathwayColumns, isPValue: boolean): Omit<Pathway, 'name'> | null {
  const read = (column?: string) => (column ? readMeasurement(row[column])?.value : null);
  const [ratio, size, significance] = [readRatio(row[columns.ratio]), read(columns.size), read(columns.significance)];
  if (ratio === null || size === undefined || significance === undefined) return null;
  if ((size !== null && size < 0) || (isPValue && significance !== null && significance < 0)) return null;
  return { row, ratio, size, strength: isPValue && significance !== null ? negativeLog10(significance) : significance };
}

/** Keeps the most significant pathways, in the order of the table. */
function keepTop(pathways: Pathway[], most: number, column: string | undefined, isPValue: boolean): { kept: Pathway[]; note: string } {
  const hidden = pathways.length - most;
  if (hidden <= 0) return { kept: pathways, note: '' };
  const ranked = column ? [...pathways].sort((a, b) => b.strength! - a.strength!) : pathways;
  const top = new Set(ranked.slice(0, most));
  const chosen = column ? `the ${most} with the ${isPValue ? 'smallest' : 'largest'} "${column}"` : `the first ${most} of the table`;
  return {
    kept: pathways.filter((pathway) => top.has(pathway)),
    note: `${hidden === 1 ? '1 pathway is' : `${hidden} pathways are`} left out: the figure shows ${chosen}`,
  };
}

/**
 * Programs write 0 for p-values that are too small for them. The real value is unknown, and its logarithm would be so
 * large that all other pathways got the same color.
 */
function colorZeros(pathways: Pathway[], column: string): { pathways: Pathway[]; note: string } {
  const isZero = ({ row }: Pathway) => readMeasurement(row[column])?.value === 0;
  const count = pathways.filter(isZero).length;
  if (count === 0) return { pathways, note: '' };
  const strongest = max(pathways.filter((pathway) => !isZero(pathway)), ({ strength }) => strength!) ?? null;
  return {
    pathways: pathways.map((pathway) => (isZero(pathway) || strongest === null ? { ...pathway, strength: strongest } : pathway)),
    note: strongest === null
      ? `No color scale: every value in "${column}" is 0`
      : `${count === 1 ? '1 value' : `${count} values`} of 0 in "${column}" ${count === 1 ? 'has' : 'have'} the color of the smallest other value`,
  };
}

/** Reads the rows of an enrichment analysis. "most" is the number of pathways that the figure has room for. */
export function readPathways(data: Row[], columns: PathwayColumns, most: number) {
  const { significance } = columns;
  const isPValue = significance !== undefined && isPValueColumn(significance, data.map((row) => readMeasurement(row[significance])?.value ?? null));
  const usable = data.flatMap((row) => readRow(row, columns, isPValue) ?? []);
  const named = usable.flatMap((pathway): Pathway[] => {
    const name = readLabel(pathway.row[columns.pathway]);
    return name === null ? [] : [{ ...pathway, name }];
  });
  const { kept, note: topNote } = keepTop(named, most, significance, isPValue);
  const colored = isPValue ? colorZeros(kept, significance) : { pathways: kept, note: '' };
  const numberColumns = [columns.ratio, columns.size, significance].filter((column) => column !== undefined);
  const unnamed = usable.length - named.length;
  return {
    pathways: colored.pathways,
    colorTitle: isPValue ? `-log10(${significance})` : significance ?? '',
    notes: [
      unnamed > 0 ? describeLeftOut(unnamed, ['value', 'values'], 'a pathway name') : '',
      describeUnusableRows(data.length - usable.length, numberColumns),
      topNote,
      describeLimits(kept.map(({ row }) => row), numberColumns, 'drawn'),
      colored.note,
    ],
  };
}
