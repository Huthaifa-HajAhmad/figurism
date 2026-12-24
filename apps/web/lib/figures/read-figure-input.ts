import { NextRequest, NextResponse } from 'next/server';
import { figureInputSchema, type FigureInput } from './api-schema';

/** Many hosting providers refuse requests above 4.5 MB. */
export const MAX_FIGURE_BYTES = 4 * 1024 * 1024;

/** Reads the text of a request, and stops as soon as it is too long. Gives null then. */
async function readLimitedText(req: NextRequest): Promise<string | null> {
  const parts: Uint8Array[] = [];
  let size = 0;
  const reader = req.body?.getReader();
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_FIGURE_BYTES) {
      await reader.cancel();
      return null;
    }
    parts.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(parts));
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** Reads the figure of a request, or gives the answer that refuses it. Fields that are left out keep their stored value. */
export async function readFigureInput(req: NextRequest, stored = {}): Promise<FigureInput | NextResponse> {
  const text = await readLimitedText(req);
  if (text === null) return NextResponse.json({ error: 'The figure is too large' }, { status: 413 });

  const sent = parseJson(text);
  const parsed = figureInputSchema.safeParse(sent && typeof sent === 'object' ? { ...stored, ...sent } : null);
  return parsed.success ? parsed.data : NextResponse.json({ error: 'The request does not contain a valid figure' }, { status: 400 });
}
