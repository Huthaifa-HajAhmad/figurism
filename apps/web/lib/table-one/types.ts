/**
 * How a column of the data stands in Table 1. "entries" gives each entry a row with its count,
 * and "yes" shows only the "yes" of a column with yes and no.
 */
export type Display = 'mean-sd' | 'median-iqr' | 'median-range' | 'entries' | 'yes';

export interface RowChoice {
  column: string;
  /** The name in the finished table. */
  label: string;
  /** null when the column cannot stand in the table. */
  display: Display | null;
  isIncluded: boolean;
}

export interface RowSuggestion extends RowChoice {
  /** The ways that fit the values of this column. */
  displays: Display[];
  /** Facts of the table that led to this choice. */
  reason: string;
}

export interface TableCell {
  text: string;
  /** True when the cell tells something about 1 to 4 participants. */
  isSmall: boolean;
}

export interface TableRow {
  label: string;
  /** True for an entry below the name of its column. */
  isDetail: boolean;
  /** One cell for each column of the table. A name above its entries has none. */
  cells: TableCell[];
  /** What a message calls this row, for example "Sex: Female". */
  fullName: string;
  /** True when the row shows the lowest and the highest value. */
  hasRange?: boolean;
}

export interface TableOne {
  columns: { name: string; count: number }[];
  rows: TableRow[];
  notes: string[];
}

/** What a file needs from the table. */
export interface PrintedTable extends Pick<TableOne, 'columns' | 'notes'> {
  rows: Pick<TableRow, 'label' | 'isDetail' | 'cells'>[];
}
