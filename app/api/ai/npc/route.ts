import { NextRequest, NextResponse } from 'next/server';
import { getAIProvider } from '@/lib/ai';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { npc, playerMessage, context } = body;

    if (!npc || !playerMessage) {
      return NextResponse.json({ error: 'NPC and playerMessage are required' }, { status: 400 });
    }

    const provider = getAIProvider();
    const result = await provider.generateNPCResponse(npc, playerMessage, context || {});

    return NextResponse.json(result);
  } catch (error) {
    console.error('NPC API error:', error);
    return NextResponse.json(
      { response: 'The radio transmission crackles with static. Try again in a moment.', relationshipChange: 0 },
      { status: 200 }
    );
  }
}
