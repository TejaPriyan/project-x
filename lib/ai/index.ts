import { AIProvider } from './provider';
import { DemoProvider } from './demo';
import { OpenAIProvider } from './openai';
import { GeminiProvider } from './gemini';

let cachedProvider: AIProvider | null = null;

export function getAIProvider(): AIProvider {
  if (cachedProvider) return cachedProvider;

  const providerType = (process.env.AI_PROVIDER || 'demo').toLowerCase();
  const openAIKey = process.env.OPENAI_API_KEY?.trim();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();

  if (providerType === 'openai' && openAIKey) {
    cachedProvider = new OpenAIProvider(openAIKey);
  } else if (providerType === 'gemini' && geminiKey) {
    cachedProvider = new GeminiProvider(geminiKey);
  } else {
    cachedProvider = new DemoProvider();
  }

  return cachedProvider;
}
