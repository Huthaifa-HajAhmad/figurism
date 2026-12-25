import { NextRequest, NextResponse } from 'next/server';
import { readJson } from '@/lib/api/read-json';
import { figureInputSchema, type FigureInput } from './api-schema';
import { MAX_FIGURE_BYTES } from './limits';
import { checksumOf, writeTableText } from './table-content';
import type { TableContent } from './types';

export type SentFigure = Omit<FigureInput, 'table'> & { tableText?: string };

const refuse = (error: string, status: number) => NextResponse.json({ error }, { status });

/** Reads the chart of a request, or gives the answer that refuses it. */
export async function readFigureInput(req: NextRequest): Promise<SentFigure | NextResponse> {
  const body = await readJson(req, MAX_FIGURE_BYTES);
  if (body === 'too-large') return refuse('The figure is too large', 413);
  const parsed = figureInputSchema.safeParse(body.content);
  if (!parsed.success) return refuse('The request does not contain a valid figure', 400);

  const { table, ...figure } = parsed.data;
  // The browser looks for personal data and asks the user. Without this decision, nothing may be stored on the server.
  if (!figure.tableFacts.isPersonalDataReviewed) return refuse('Decide about the personal data in this figure first', 422);
  if (!table) return figure;
  const tableText = writeTableText(table as unknown as TableContent);
  // The id is a promise about the content. Without this check, a damaged table would stand for the right one from now on.
  return checksumOf(tableText) === figure.tableId ? { ...figure, tableText } : refuse('The table does not fit its checksum', 400);
}
