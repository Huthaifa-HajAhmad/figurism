import type { SuggestableTable } from '../templates/table-facts';
import { mean, quantileSorted, sum } from 'd3';
import { readMeasurement } from '../charts/limits';
import type { ColumnProfile } from '../parser/types';
import { getQuickRecommendations } from './recommender';
import type { TemplateRecommendation } from './types';

export interface DatasetSummary {
  datasetSummary: string;
  dataQuality: string[];
  statistics: string[];
  suggestedFigures: TemplateRecommendation[];
}

interface NumericColumn {
  name: string;
  /** One entry per row. null marks a cell without a number. */
  values: (number | null)[];
  /** The cells as they are in the table, also limits such as "<0.001". */
  cells: unknown[];
}

const MAX_COLUMNS_TO_COMPARE = 20;
const MIN_ROWS_FOR_CORRELATION = 10;
const MAX_CORRELATIONS = 3;
const MAX_GROUPS_TO_LIST = 6;
const P_VALUE_NAME = /p[\s._-]?val|padj|p[\s._-]?adj|fdr|q[\s._-]?val/i;

const plural = (count: number, noun: string) => `${count.toLocaleString('en-US')} ${noun}${count === 1 ? '' : 's'}`;

function toNumber(cell: unknown): number | null {
  if (cell === null || cell === undefined || cell === '') return null;
  const value = Number(cell);
  return Number.isFinite(value) ? value : null;
}

const presentNumbers = (column: NumericColumn) => column.values.filter((value) => value !== null);

/** Counts outliers with Tukey's rule: more than 1.5 times the middle 50 % range away from that range. */
function countOutliers(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const q1 = quantileSorted(sorted, 0.25) ?? 0;
  const q3 = quantileSorted(sorted, 0.75) ?? 0;
  const reach = 1.5 * (q3 - q1);
  return sorted.filter((value) => value < q1 - reach || value > q3 + reach).length;
}

/** Pearson correlation of the rows in which both columns have a number. */
function correlate(a: NumericColumn, b: NumericColumn) {
  const pairs = a.values.flatMap((x, row) => {
    const y = b.values[row];
    return x === null || y === null ? [] : [[x, y]];
  });
  const meanX = mean(pairs, ([x]) => x) ?? 0;
  const meanY = mean(pairs, ([, y]) => y) ?? 0;
  const covariance = sum(pairs, ([x, y]) => (x - meanX) * (y - meanY));
  const spread = Math.sqrt(sum(pairs, ([x]) => (x - meanX) ** 2) * sum(pairs, ([, y]) => (y - meanY) ** 2));
  return { names: `${a.name} and ${b.name}`, n: pairs.length, r: spread === 0 ? 0 : covariance / spread };
}

function describeCorrelations(columns: NumericColumn[]): string[] {
  const compared = columns.slice(0, MAX_COLUMNS_TO_COMPARE);
  return compared
    .flatMap((a, i) => compared.slice(i + 1).map((b) => correlate(a, b)))
    .filter(({ n, r }) => n >= MIN_ROWS_FOR_CORRELATION && r !== 0)
    .sort((a, b) => Math.abs(b.r) - Math.abs(a.r))
    .slice(0, MAX_CORRELATIONS)
    .map(({ names, n, r }) => `Pearson correlation between ${names}: r = ${r.toFixed(2)} (n = ${n}).`);
}

function describePValues(columns: NumericColumn[]): string[] {
  return columns
    .filter(({ name }) => P_VALUE_NAME.test(name))
    .map((column) => {
      const pValues = column.cells.map(readMeasurement).filter((p) => p !== null);
      // ">0.01" can be anything above 0.01, so it does not count.
      const small = pValues.filter(({ value, limit }) => limit !== '>' && value <= 0.05).length;
      return `${small} of ${pValues.length} values in ${column.name} are 0.05 or lower.`;
    });
}

function describeGroups(columns: ColumnProfile[], rows: unknown[][]): string[] {
  return columns.flatMap((column, index) => {
    if (column.inferredType !== 'categorical') return [];
    const sizes = new Map<string, number>();
    for (const row of rows) {
      const group = String(row[index] ?? '');
      if (group) sizes.set(group, (sizes.get(group) ?? 0) + 1);
    }
    const largest = [...sizes].sort((a, b) => b[1] - a[1]);
    const listed = largest.slice(0, MAX_GROUPS_TO_LIST).map(([group, n]) => `${group} (n = ${n})`);
    const more = largest.length - listed.length;
    return [`Groups in ${column.name}: ${listed.join(', ')}${more > 0 ? ` and ${more} more` : ''}.`];
  });
}

function describeQuality(columns: ColumnProfile[], numericColumns: NumericColumn[]): string[] {
  const missing = columns
    .filter((column) => column.nullCount > 0)
    .map((column) => `${column.name} has ${plural(column.nullCount, 'missing value')}.`);
  const outliers = numericColumns.flatMap((column) => {
    const count = countOutliers(presentNumbers(column));
    return count > 0 ? [`${column.name} has ${plural(count, 'outlier')} (Tukey's 1.5 × IQR rule).`] : [];
  });
  const findings = [...missing, ...outliers];
  return findings.length > 0 ? findings : ['No missing values and no outliers were found.'];
}

/**
 * Describes a dataset with facts that are counted in it. It runs in the browser and uses no language
 * model, so it makes no claims about biology.
 */
export function summarizeDataset(table: SuggestableTable): DatasetSummary {
  const { headers, rows, columns } = table;
  const numericColumns = columns.flatMap((column, index): NumericColumn[] =>
    column.inferredType === 'numerical'
      ? [{ name: column.name, values: rows.map((row) => toNumber(row[index])), cells: rows.map((row) => row[index]) }]
      : []
  );

  return {
    datasetSummary: `${plural(rows.length, 'row')} and ${plural(headers.length, 'column')}, of which ${numericColumns.length} contain numbers.`,
    dataQuality: describeQuality(columns, numericColumns),
    statistics: [
      ...describePValues(numericColumns),
      ...describeGroups(columns, rows),
      ...describeCorrelations(numericColumns),
    ],
    suggestedFigures: getQuickRecommendations(table),
  };
}
