import { NextResponse } from 'next/server';
import { z } from 'zod';

const exportSchema = z.object({
  svg: z.string().min(1),
  format: z.enum(['svg', 'png']),
  dpi: z.number().int().min(72).max(1200).default(300),
  fileName: z.string().max(200).default('export'),
});

/** Builds the header that names the download. Unsafe characters could otherwise break the header. */
function downloadHeaders(fileName: string, format: 'svg' | 'png', contentType: string) {
  const safeName = fileName
    .replace(new RegExp(`\\.${format}$`, 'i'), '')
    .replace(/[^\w .()-]+/g, '_');
  return {
    'Content-Type': contentType,
    'Content-Disposition': `attachment; filename="${safeName}.${format}"`,
  };
}

export async function POST(request: Request) {
  const parsed = exportSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'The export request is not valid' }, { status: 400 });
  }
  const { svg, format, dpi, fileName } = parsed.data;

  if (format === 'svg') {
    return new NextResponse(svg, { headers: downloadHeaders(fileName, 'svg', 'image/svg+xml') });
  }

  try {
    const apiUrl = process.env.FASTAPI_URL || 'http://localhost:8000';
    const fastApiResponse = await fetch(`${apiUrl}/api/export/png`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ svg_data: svg, dpi }),
    });

    if (!fastApiResponse.ok) {
      console.error('FastAPI export error:', await fastApiResponse.text());
      return NextResponse.json(
        { error: 'Failed to generate PNG via backend' },
        { status: fastApiResponse.status }
      );
    }

    return new NextResponse(await fastApiResponse.arrayBuffer(), {
      headers: downloadHeaders(fileName, 'png', 'image/png'),
    });
  } catch (error) {
    console.error('API /export error:', error);
    return NextResponse.json({ error: 'The export service cannot be reached' }, { status: 502 });
  }
}
