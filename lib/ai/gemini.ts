import { AIProvider, AIWorldContext, NPCResponseResult, WorldCommandContext } from './provider';
import { WorldBlueprint, NPCData, MissionData, WorldEvent, WorldPatch } from '@/types/world';
import { DemoProvider } from './demo';

export class GeminiProvider implements AIProvider {
  readonly name = 'Google Gemini (1.5 Flash)';
  readonly isDemo = false;
  private apiKey: string;
  private fallback: DemoProvider;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
    this.fallback = new DemoProvider();
  }

  async generateWorld(prompt: string, advancedSettings?: Record<string, any>): Promise<WorldBlueprint> {
    if (!this.apiKey) return this.fallback.generateWorld(prompt, advancedSettings);

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${this.apiKey}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `You are the core AI World Architect for PROJECT X. Given this user description, output valid JSON conforming to a complete WorldBlueprint structure with worldName, tagline, environment, terrain, city, buildings, vehicles, npcs, locations, missions, events, economy. Description: "${prompt}". Only output raw JSON with no markdown wrapping.`,
                },
              ],
            },
          ],
        }),
      });

      if (!response.ok) return this.fallback.generateWorld(prompt, advancedSettings);
      const data = await response.json();
      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) return this.fallback.generateWorld(prompt, advancedSettings);

      const cleaned = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
      const parsed = JSON.parse(cleaned);
      if (!parsed.worldName || !parsed.buildings) return this.fallback.generateWorld(prompt, advancedSettings);
      return parsed as WorldBlueprint;
    } catch {
      return this.fallback.generateWorld(prompt, advancedSettings);
    }
  }

  async generateNPCResponse(npc: NPCData, playerMessage: string, context: AIWorldContext): Promise<NPCResponseResult> {
    return this.fallback.generateNPCResponse(npc, playerMessage, context);
  }

  async generateMission(world: WorldBlueprint): Promise<MissionData> {
    return this.fallback.generateMission(world);
  }

  async generateWorldEvent(world: WorldBlueprint): Promise<WorldEvent> {
    return this.fallback.generateWorldEvent(world);
  }

  async applyWorldCommand(world: WorldBlueprint, command: string, context?: WorldCommandContext): Promise<WorldPatch> {
    return this.fallback.applyWorldCommand(world, command, context);
  }

  async summarizeMemory(memories: string[]): Promise<string> {
    return this.fallback.summarizeMemory(memories);
  }
}
