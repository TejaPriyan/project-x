import { NextRequest, NextResponse } from 'next/server';
import { getAIProvider } from '@/lib/ai';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { world } = body;

    const provider = getAIProvider();
    const event = await provider.generateWorldEvent(world);

    return NextResponse.json({ event });
  } catch (error) {
    console.error('Director API error:', error);
    return NextResponse.json({ error: 'Director failed to generate event' }, { status: 500 });
  }
}
