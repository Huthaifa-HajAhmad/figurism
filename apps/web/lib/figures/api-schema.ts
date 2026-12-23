import type { Figure, Prisma } from '@prisma/client';
import { z } from 'zod';
import type { FigureDataSnapshot, FigureEditorState, SavedFigure } from './types';

const DEFAULT_PRESET = 'ajhg';

/** Describes the figure a browser may send. Everything else is refused with a 400 answer. */
export const figureInputSchema = z.object({
  id: z.string().min(1).max(100).optional(),
  title: z.string().max(500).default('Untitled Figure'),
  templateId: z.string().min(1).max(100).default('bar-chart'),
  journalPreset: z.string().max(100).default(DEFAULT_PRESET),
  dataSnapshot: z
    .object({ headers: z.array(z.string()), rows: z.array(z.array(z.unknown())) })
    .passthrough()
    .default({ headers: [], rows: [] }),
  editorState: z.record(z.unknown()).default({}),
});

export type FigureInput = z.infer<typeof figureInputSchema>;

/** Turns a browser's figure into the columns of the database table. */
export function toFigureColumns(input: FigureInput) {
  return {
    title: input.title,
    templateId: input.templateId,
    dataSnapshot: input.dataSnapshot as Prisma.InputJsonObject,
    // The table has no journal column, so the preset is stored inside the editor state.
    editorState: { ...input.editorState, journalPreset: input.journalPreset } as Prisma.InputJsonObject,
  };
}

/** Turns a database row into the figure shape the browser uses. */
export function toSavedFigure(figure: Figure): SavedFigure {
  const editorState = figure.editorState as unknown as FigureEditorState & { journalPreset?: string };
  return {
    id: figure.id,
    title: figure.title,
    templateId: figure.templateId,
    journalPreset: editorState.journalPreset || DEFAULT_PRESET,
    createdAt: figure.createdAt.toISOString(),
    updatedAt: figure.updatedAt.toISOString(),
    dataSnapshot: figure.dataSnapshot as unknown as FigureDataSnapshot,
    editorState,
  };
}
