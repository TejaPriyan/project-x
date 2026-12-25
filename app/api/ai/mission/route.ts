import { NextRequest, NextResponse } from 'next/server';
import { getAIProvider } from '@/lib/ai';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { world } = body;

    const provider = getAIProvider();
    const mission = await provider.generateMission(world);

    return NextResponse.json({ mission });
  } catch (error) {
    console.error('Mission API error:', error);
    return NextResponse.json({ error: 'Failed to generate mission' }, { status: 500 });
  }
}
