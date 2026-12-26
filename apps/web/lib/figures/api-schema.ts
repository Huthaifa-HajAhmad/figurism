import type { Figure, Prisma } from '@prisma/client';
import { z } from 'zod';
import { COLUMN_TYPES } from '@/lib/parser/types';
import type { ChartRecord, FigureEditorState, TableFacts } from './types';

export const tableSchema = z.object({
  headers: z.array(z.string()),
  rows: z.array(z.array(z.unknown())),
  canvasData: z.record(z.string(), z.unknown()).optional(),
});

/** Describes the chart that a browser may send. Everything else is refused with a 400 answer. */
export const figureInputSchema = z.object({
  id: z.string().min(1).max(100),
  title: z.string().max(500),
  templateId: z.string().min(1).max(100),
  journalPreset: z.string().max(100),
  updatedAt: z.iso.datetime(),
  editorState: z.record(z.string(), z.unknown()),
  tableId: z.string().regex(/^[0-9a-f]{64}$/),
  tableFacts: z.object({
    fileName: z.string().max(500).optional(),
    isPersonalDataReviewed: z.boolean().optional(),
    isExample: z.boolean().optional(),
    isCut: z.boolean().optional(),
    chosenTypes: z.record(z.string(), z.enum(COLUMN_TYPES)).optional(),
  }),
  /** Only when the server said that it does not have the table. */
  table: tableSchema.optional(),
});

export type FigureInput = z.infer<typeof figureInputSchema>;

/** Turns a browser's chart into the columns of the database table. */
export function toFigureColumns({ title, templateId, journalPreset, updatedAt, tableId, tableFacts, editorState }: FigureInput) {
  return { title, templateId, journalPreset, updatedAt: new Date(updatedAt), tableId, tableFacts, editorState: editorState as Prisma.InputJsonObject };
}

/** Turns a database row into the chart that the browser uses. */
export function toChartRecord({ id, title, templateId, journalPreset, createdAt, updatedAt, tableId, tableFacts, editorState }: Figure): ChartRecord {
  return {
    id, title, templateId, journalPreset, tableId,
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
    tableFacts: tableFacts as TableFacts,
    editorState: editorState as unknown as FigureEditorState,
  };
}
