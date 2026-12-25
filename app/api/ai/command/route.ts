import { NextRequest, NextResponse } from 'next/server';
import { getAIProvider } from '@/lib/ai';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { world, command, context } = body;

    if (!command || typeof command !== 'string') {
      return NextResponse.json({ error: 'Command string is required' }, { status: 400 });
    }

    const provider = getAIProvider();
    const patch = await provider.applyWorldCommand(world, command, context);

    return NextResponse.json({ patch });
  } catch (error) {
    console.error('Command API error:', error);
    return NextResponse.json({ error: 'Failed to process world command' }, { status: 500 });
  }
}
