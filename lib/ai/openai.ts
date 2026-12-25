import { AIProvider, AIWorldContext, NPCResponseResult, WorldCommandContext } from './provider';
import { WorldBlueprint, NPCData, MissionData, WorldEvent, WorldPatch } from '@/types/world';
import { DemoProvider } from './demo';

export class OpenAIProvider implements AIProvider {
  readonly name = 'OpenAI (GPT-4o)';
  readonly isDemo = false;
  private apiKey: string;
  private fallback: DemoProvider;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
    this.fallback = new DemoProvider();
  }

  async generateWorld(prompt: string, advancedSettings?: Record<string, any>): Promise<WorldBlueprint> {
    if (!this.apiKey) {
      return this.fallback.generateWorld(prompt, advancedSettings);
    }

    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'system',
              content: `You are the core AI World Architect for PROJECT X. Given a natural language description, produce a structured 3D WorldBlueprint JSON with properties matching the schema: worldId, worldName, tagline, version, creator, createdAt, environment (biome, climate, weather, timeOfDay, timeClock, dayNumber, ocean, waterColor, fogDensity, skyColor, ambientLightColor, sunPosition), terrain (type, size, elevationVariation, groundColor, groundTexture, hasMountains, mountainHeight), city (style, architectureStyles, density, populationEstimate), specialFeatures, buildings (array of {id, name, type, position: [x,y,z], size: [w,h,d], color, accentColor, roofStyle, hasNeonSign, signText, isEnterable}), roads, vehicles, npcs, locations, missions, events, economy. Keep building counts between 8 and 14 for optimal 60fps WebGL rendering.`,
            },
            {
              role: 'user',
              content: `Generate world blueprint for: ${prompt}`,
            },
          ],
          temperature: 0.7,
        }),
      });

      if (!response.ok) {
        console.warn(`OpenAI call returned status ${response.status}, falling back to DemoProvider`);
        return this.fallback.generateWorld(prompt, advancedSettings);
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content;
      if (!content) return this.fallback.generateWorld(prompt, advancedSettings);

      const parsed = JSON.parse(content);
      // Validate essentials
      if (!parsed.worldName || !parsed.environment || !parsed.buildings) {
        return this.fallback.generateWorld(prompt, advancedSettings);
      }
      return parsed as WorldBlueprint;
    } catch (err) {
      console.warn('OpenAI error, falling back:', err);
      return this.fallback.generateWorld(prompt, advancedSettings);
    }
  }

  async generateNPCResponse(npc: NPCData, playerMessage: string, context: AIWorldContext): Promise<NPCResponseResult> {
    if (!this.apiKey) {
      return this.fallback.generateNPCResponse(npc, playerMessage, context);
    }

    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'system',
              content: `You are NPC "${npc.name}" (${npc.occupation}, personality: ${npc.personality}, goal: ${npc.goal}) in the world "${context.worldName}". Current weather: ${context.weather}, time: ${context.timeClock}. Respond in character to the player. Return JSON: {"response": string (1-3 sentences), "relationshipChange": number (-5 to +5), "newMemorySummary": string or null}`,
            },
            {
              role: 'user',
              content: playerMessage,
            },
          ],
          temperature: 0.8,
        }),
      });

      if (!response.ok) return this.fallback.generateNPCResponse(npc, playerMessage, context);
      const data = await response.json();
      const parsed = JSON.parse(data.choices?.[0]?.message?.content || '{}');
      return {
        response: parsed.response || npc.initialDialogue,
        relationshipChange: typeof parsed.relationshipChange === 'number' ? parsed.relationshipChange : 1,
        newMemorySummary: parsed.newMemorySummary || undefined,
      };
    } catch {
      return this.fallback.generateNPCResponse(npc, playerMessage, context);
    }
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
