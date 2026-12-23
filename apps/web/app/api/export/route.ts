import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { svg, format, dpi = 300, fileName = 'export' } = body;

    if (!svg) {
      return NextResponse.json({ error: 'Missing svg content' }, { status: 400 });
    }

    if (format === 'svg') {
      const response = new NextResponse(svg, {
        status: 200,
        headers: {
          'Content-Type': 'image/svg+xml',
          'Content-Disposition': `attachment; filename="${fileName}.svg"`,
        },
      });
      return response;
    }

    if (format === 'png') {
      const apiUrl = process.env.FASTAPI_URL || 'http://localhost:8000';
      const fastApiResponse = await fetch(`${apiUrl}/api/export/png`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          svg_data: svg,
          dpi,
        }),
      });

      if (!fastApiResponse.ok) {
        const errorText = await fastApiResponse.text();
        console.error('FastAPI export error:', errorText);
        return NextResponse.json(
          { error: 'Failed to generate PNG via backend' },
          { status: fastApiResponse.status }
        );
      }

      const imageBuffer = await fastApiResponse.arrayBuffer();

      return new NextResponse(imageBuffer, {
        status: 200,
        headers: {
          'Content-Type': 'image/png',
          'Content-Disposition': `attachment; filename="${fileName}.png"`,
        },
      });
    }

    return NextResponse.json({ error: 'Unsupported format' }, { status: 400 });
  } catch (error) {
    console.error('API /export error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
