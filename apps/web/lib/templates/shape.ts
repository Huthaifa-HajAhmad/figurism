import type { ColumnFacts } from './table-facts';

/** A general figure that fits the shape of a table. The order of a list is the order of the suggestions. */
export interface ShapeFigure {
  id: string;
  reason: string;
  mappings: Record<string, string>;
}

/** The columns that a chart would choose by their names, for example x: "treatment". */
export type NamesFor = (templateId: string) => Record<string, string>;

/** The columns for a chart by the names in the table, by the names that the user chose in earlier figures, and by both. */
export interface ColumnNames {
  inTable: NamesFor;
  remembered: NamesFor;
  all: NamesFor;
}

/** Fewer points make no line, and fewer names make no heatmap. */
export const FEWEST_POINTS = 3;

/** From this size on, a list of names beside two conditions can also be the values of two groups. */
export const ENOUGH_FOR_GROUPS = 6;

export const preferred = (columns: ColumnFacts[], name?: string) => columns.find((column) => column.name === name) ?? columns[0];

/** "3" or "3 to 5". */
export function formatRange(counts: number[]): string {
  const [fewest, most] = [Math.min(...counts), Math.max(...counts)];
  return fewest === most ? `${fewest}` : `${fewest} to ${most}`;
}
