import { NextResponse } from 'next/server';
import { getQuickRecommendations } from '../../../../lib/ai/recommender';

export async function POST(req: Request) {
  try {
    const { columns, rowCount, fileName } = await req.json();
    
    if (!columns || typeof rowCount !== 'number') {
      return NextResponse.json({ error: 'Missing required parameters' }, { status: 400 });
    }

    const result = await getQuickRecommendations(columns, rowCount, fileName);
    return NextResponse.json(result);
  } catch (error) {
    console.error('Error in /api/ai/recommend:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
