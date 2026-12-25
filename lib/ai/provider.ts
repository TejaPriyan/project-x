import { WorldBlueprint, NPCData, MissionData, WorldEvent, WorldPatch, CrosshairTarget } from '@/types/world';

export interface AIWorldContext {
  worldName: string;
  biome: string;
  weather: string;
  timeOfDay: string;
  timeClock: string;
  nearbyLocation?: string;
  playerCredits?: number;
}

export interface WorldCommandContext {
  crosshairTarget?: CrosshairTarget | null;
  playerPosition?: [number, number, number];
  playerRotation?: number;
}

export interface NPCResponseResult {
  response: string;
  relationshipChange: number;
  newMemorySummary?: string;
  grantedMissionId?: string;
  grantedMission?: MissionData;
}

export interface AIProvider {
  readonly name: string;
  readonly isDemo: boolean;

  generateWorld(prompt: string, advancedSettings?: Record<string, any>): Promise<WorldBlueprint>;
  
  generateNPCResponse(
    npc: NPCData,
    playerMessage: string,
    context: AIWorldContext
  ): Promise<NPCResponseResult>;

  generateMission(world: WorldBlueprint): Promise<MissionData>;

  generateWorldEvent(world: WorldBlueprint): Promise<WorldEvent>;

  applyWorldCommand(
    world: WorldBlueprint,
    command: string,
    context?: WorldCommandContext
  ): Promise<WorldPatch>;

  summarizeMemory(memories: string[]): Promise<string>;
}
