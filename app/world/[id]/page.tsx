'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { WorldStorage } from '@/lib/storage/world-store';
import { NEON_COAST_PRESET, getPresetById } from '@/lib/world/presets';
import { WorldCanvas } from '@/components/world/WorldCanvas';
import { WorldBlueprint } from '@/types/world';

export default function PlayableWorldPage() {
  const params = useParams();
  const router = useRouter();
  const worldId = (params?.id as string) || 'neon-coast';

  const [blueprint, setBlueprint] = useState<WorldBlueprint | null>(null);

  useEffect(() => {
    // Attempt to load from localStorage first (for user-generated or modified worlds)
    const custom = WorldStorage.getWorldById(worldId);
    if (custom) {
      setBlueprint(custom);
      return;
    }

    // Try preset worlds
    const preset = getPresetById(worldId);
    if (preset) {
      setBlueprint(preset);
      return;
    }

    // Default fallback
    setBlueprint(NEON_COAST_PRESET);
  }, [worldId]);

  if (!blueprint) {
    return (
      <div className="w-full h-screen bg-slate-950 flex flex-col items-center justify-center space-y-4 text-cyan-400 font-mono">
        <div className="w-12 h-12 rounded-2xl bg-cyan-950 border border-cyan-500/40 flex items-center justify-center animate-spin">
          <span className="text-xl font-bold">X</span>
        </div>
        <p className="text-sm tracking-widest uppercase">INITIALIZING 3D ENVIRONMENT...</p>
      </div>
    );
  }

  return <WorldCanvas initialBlueprint={blueprint} />;
}
