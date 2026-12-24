import { mean, rollup, transpose } from 'd3';
import type { EditorStyles } from '@/lib/figures/types';
import { clusterRows, type ClusterDistance, type ClusterLinkage, type ClusterNode } from './clustering';
import { readMeasurement } from './limits';
import { readLabel, readNumber, type Row } from './values';

export interface Matrix {
  rows: string[];
  cols: string[];
  /** One list for each row. null means that the table has no value for this cell. */
  values: (number | null)[][];
  /** True when the table had several values for one cell. The matrix then holds their mean. */
  isAveraged: boolean;
  /** Records without a usable value that no empty cell stands for: the cell shows other values, or a name is missing. */
  hiddenGaps: number;
}

/** Turns a long table, with one record for each cell, into a matrix. */
export function readMatrix(data: Row[], keys: { row: string; col: string; value: string }): Matrix {
  const cells = data.flatMap((record) => {
    const row = readLabel(record[keys.row]);
    const col = readLabel(record[keys.col]);
    const value = readNumber(record[keys.value]);
    return row === null || col === null || value === null ? [] : [{ row, col, value }];
  });
  const means = rollup(cells, (list) => mean(list, (cell) => cell.value)!, (cell) => cell.row, (cell) => cell.col);
  // A row or column without any value keeps its place. Otherwise nobody would notice that it is missing.
  const namesIn = (column: string) => [...new Set(data.map((record) => readLabel(record[column])).filter((name) => name !== null))];
  const [rows, cols] = [namesIn(keys.row), namesIn(keys.col)];
  const values = rows.map((row) => cols.map((col) => means.get(row)?.get(col) ?? null));
  const hiddenGaps = data.filter((record) => {
    if (readMeasurement(record[keys.value])) return false;
    const [row, col] = [readLabel(record[keys.row]), readLabel(record[keys.col])];
    return row === null || col === null || means.get(row)?.has(col);
  }).length;
  return { rows, cols, values, hiddenGaps, isAveraged: values.flat().filter((value) => value !== null).length < cells.length };
}

/** More rows than this would slow down every change in the editor, and nobody could read the tree. */
const MOST_CLUSTERED = 1000;

const DISTANCE_NAMES = { euclidean: 'Euclidean distance', correlation: '1 − Pearson correlation' };

export interface ClusteredMatrix extends Matrix {
  /** The numbers in the trees count only the rows and columns that have values. */
  rowTree: ClusterNode | null;
  colTree: ClusterNode | null;
  /** States the method, or why there is no tree. A tree without its method cannot be interpreted. */
  note: string;
}

/** Rows without any value cannot be compared with others. They come after the grouped rows, and the tree leaves them out. */
function clusterFilled(rows: Matrix["values"], distance: ClusterDistance, linkage: ClusterLinkage): { tree: ClusterNode | null; order: number[] } {
  const isFilled = (index: number) => rows[index].some((value) => value !== null);
  const all = [...rows.keys()];
  const filled = all.filter(isFilled);
  const tree = clusterRows(filled.map((index) => rows[index]), distance, linkage);
  if (!tree) return { tree, order: all };
  return { tree, order: [...tree.leaves.map((leaf) => filled[leaf]), ...all.filter((index) => !isFilled(index))] };
}

/** Puts similar rows and columns next to each other, if the user switched that on. */
export function clusterMatrix(matrix: Matrix, styles: EditorStyles = {}): ClusteredMatrix {
  const { clusterDistance: distance = 'euclidean', clusterLinkage: linkage = 'average' } = styles;
  const wanted = [
    { name: 'rows', isOn: styles.clusterRows, labels: matrix.rows, vectors: () => matrix.values },
    { name: 'columns', isOn: styles.clusterColumns, labels: matrix.cols, vectors: () => transpose<number | null>(matrix.values) },
  ];
  const [{ tree: rowTree, order: rowOrder }, { tree: colTree, order: colOrder }] = wanted.map(({ isOn, labels, vectors }) =>
    isOn && labels.length <= MOST_CLUSTERED ? clusterFilled(vectors(), distance, linkage) : { tree: null, order: [...labels.keys()] }
  );

  const grouped = wanted.filter((_, i) => [rowTree, colTree][i]).map(({ name }) => name);
  const failed = wanted.filter(({ isOn, name }) => isOn && !grouped.includes(name));
  const notes = failed.map(({ name, labels }) =>
    `${name} not grouped: ${labels.length > MOST_CLUSTERED ? `more than ${MOST_CLUSTERED}` : 'some cannot be compared'}`
  );
  if (grouped.length > 0) notes.unshift(`${grouped.join(' and ')} grouped: ${DISTANCE_NAMES[distance]}, ${linkage} linkage`);
  const note = notes.join('; ');
  return {
    ...matrix,
    rows: rowOrder.map((i) => matrix.rows[i]),
    cols: colOrder.map((i) => matrix.cols[i]),
    values: rowOrder.map((i) => colOrder.map((j) => matrix.values[i][j])),
    rowTree,
    colTree,
    note: note.charAt(0).toUpperCase() + note.slice(1),
  };
}
