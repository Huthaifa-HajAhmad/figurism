import { z } from 'zod';
import { figureInputSchema, tableSchema } from '@/lib/figures/api-schema';
import type { ChartRecord, TableContent } from '@/lib/figures/types';
import type { Paper } from '@/lib/papers/paper';
import { paperFigureSchema, panelSchema, paperSchema } from '@/lib/papers/schema';

const time = z.string().refine((text) => !Number.isNaN(Date.parse(text)));

/** Like what the server accepts. But the browser does not limit the length of texts, so a long one must not make a backup useless. */
const chartSchema = figureInputSchema.omit({ table: true }).extend({
  title: z.string(),
  createdAt: time,
  updatedAt: time,
  editorState: z.looseObject({
    columnMappings: z.record(z.string(), z.string()).optional(),
    styles: z.record(z.string(), z.unknown()).optional(),
    annotations: z.array(z.unknown()).optional(),
  }),
  tableFacts: figureInputSchema.shape.tableFacts.extend({ fileName: z.string().optional() }),
});

const longPaperSchema = paperSchema.extend({
  title: z.string(),
  createdAt: time,
  updatedAt: time,
  figures: z.array(paperFigureSchema.extend({
    captionIntroduction: z.string(),
    panels: z.array(panelSchema.extend({ captionNote: z.string().optional() })),
  })).min(1),
});

/** These give the checked item without unknown fields, or null when it is no such item. */
export const readChart = (value: unknown) => (chartSchema.safeParse(value).data ?? null) as ChartRecord | null;
export const readPaper = (value: unknown): Paper | null => longPaperSchema.safeParse(value).data ?? null;

/** The frame of a backup. Its papers and charts are checked one by one, so that a single one cannot spoil the others. */
export const backupSchema = z.object({
  createdAt: time,
  papers: z.array(z.unknown()),
  charts: z.array(z.unknown()),
  drafts: z.array(z.unknown()),
  tables: z.record(z.string(), tableSchema),
}) as unknown as z.ZodType<{ createdAt: string; papers: unknown[]; charts: unknown[]; drafts: unknown[]; tables: Record<string, TableContent> }>;
