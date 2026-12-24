import type { NextRequest } from 'next/server';

/** Reads the text of a request, and stops as soon as it is too long. Gives null then. */
async function readLimitedText(req: NextRequest, maxBytes: number): Promise<string | null> {
  const parts: Uint8Array[] = [];
  let size = 0;
  const reader = req.body?.getReader();
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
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

/** The content of a request, or "too-large". It is null when the text is not JSON. */
export async function readJson(req: NextRequest, maxBytes: number): Promise<{ content: unknown } | 'too-large'> {
  const text = await readLimitedText(req, maxBytes);
  return text === null ? 'too-large' : { content: parseJson(text) };
}
