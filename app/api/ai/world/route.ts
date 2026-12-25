import { NextRequest, NextResponse } from 'next/server';
import { getAIProvider } from '@/lib/ai';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { prompt, settings } = body;

    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json({ error: 'Prompt is required' }, { status: 400 });
    }

    const provider = getAIProvider();
    const blueprint = await provider.generateWorld(prompt, settings);

    return NextResponse.json({
      blueprint,
      provider: provider.name,
      isDemo: provider.isDemo,
    });
  } catch (error) {
    console.error('World generation API error:', error);
    return NextResponse.json({ error: 'Failed to generate world blueprint' }, { status: 500 });
  }
}
