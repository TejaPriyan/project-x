import { WorldBlueprint } from '@/types/world';
import { PRESET_WORLDS, NEON_COAST_PRESET } from '../world/presets';

const STORAGE_KEY = 'project_x_saved_worlds';
const ACTIVE_WORLD_KEY = 'project_x_active_world';

export class WorldStorage {
  static getCustomWorlds(): WorldBlueprint[] {
    if (typeof window === 'undefined') return [];
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.error('Failed to load saved worlds:', e);
      return [];
    }
  }

  static getAllWorlds(): WorldBlueprint[] {
    const custom = this.getCustomWorlds();
    // Return presets merged with custom worlds (custom worlds with same ID override)
    const customIds = new Set(custom.map((w) => w.worldId));
    const presetsFiltered = PRESET_WORLDS.filter((p) => !customIds.has(p.worldId));
    return [...presetsFiltered, ...custom];
  }

  static getWorldById(id: string): WorldBlueprint | null {
    const all = this.getAllWorlds();
    const found = all.find((w) => w.worldId === id);
    if (found) return found;
    if (id === 'neon-coast') return NEON_COAST_PRESET;
    return null;
  }

  static saveWorld(world: WorldBlueprint): void {
    if (typeof window === 'undefined') return;
    try {
      const custom = this.getCustomWorlds();
      const existingIdx = custom.findIndex((w) => w.worldId === world.worldId);
      if (existingIdx >= 0) {
        custom[existingIdx] = world;
      } else {
        custom.unshift(world);
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(custom));
    } catch (e) {
      console.error('Failed to save world:', e);
    }
  }

  static duplicateWorld(worldId: string): WorldBlueprint | null {
    const original = this.getWorldById(worldId);
    if (!original) return null;

    const copy: WorldBlueprint = JSON.parse(JSON.stringify(original));
    copy.worldId = 'world-' + Math.random().toString(36).substring(2, 9);
    copy.worldName = `${original.worldName} (Copy)`;
    copy.createdAt = new Date().toISOString();

    this.saveWorld(copy);
    return copy;
  }

  static deleteWorld(worldId: string): boolean {
    if (typeof window === 'undefined') return false;
    try {
      const custom = this.getCustomWorlds();
      const updated = custom.filter((w) => w.worldId !== worldId);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return true;
    } catch (e) {
      console.error('Failed to delete world:', e);
      return false;
    }
  }

  static setActiveWorld(world: WorldBlueprint): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(ACTIVE_WORLD_KEY, JSON.stringify(world));
    } catch (e) {
      console.error('Failed to set active world:', e);
    }
  }

  static getActiveWorld(): WorldBlueprint | null {
    if (typeof window === 'undefined') return null;
    try {
      const data = localStorage.getItem(ACTIVE_WORLD_KEY);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  }
}
