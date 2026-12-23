import { NextResponse } from 'next/server';
import { runFullAiAnalysis } from '../../../../lib/ai/full-analysis';

export async function POST(req: Request) {
  try {
    const { headers, rows, columns, isPiiStripped } = await req.json();
    
    if (!headers || !rows || !columns || isPiiStripped === undefined) {
      return NextResponse.json({ error: 'Missing required parameters' }, { status: 400 });
    }

    const result = await runFullAiAnalysis(headers, rows, columns, isPiiStripped);
    return NextResponse.json(result);
  } catch (error) {
    console.error('Error in /api/ai/full-analysis:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
