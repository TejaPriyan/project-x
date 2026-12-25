import { NPCData, NPCMemory } from '@/types/world';

export class NPCMemoryManager {
  static addMemory(
    npc: NPCData,
    summary: string,
    importance: NPCMemory['importance'] = 'medium'
  ): NPCData {
    const updatedMemories: NPCMemory[] = [
      {
        id: `mem-${Date.now()}`,
        timestamp: 'Just now',
        importance,
        summary,
      },
      ...npc.memories.slice(0, 4), // Keep lightweight (max 5 memories)
    ];

    return {
      ...npc,
      memories: updatedMemories,
    };
  }

  static getRelevantMemories(npc: NPCData, query?: string): string[] {
    if (!npc.memories || npc.memories.length === 0) return [];
    if (!query) {
      return npc.memories.map((m) => m.summary);
    }
    const q = query.toLowerCase();
    const matches = npc.memories.filter((m) =>
      m.summary.toLowerCase().split(' ').some((word) => q.includes(word) && word.length > 3)
    );
    return (matches.length > 0 ? matches : npc.memories.slice(0, 2)).map((m) => m.summary);
  }
}
