'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/ui/Navbar';
import { Footer } from '@/components/ui/Footer';
import { WorldStorage } from '@/lib/storage/world-store';
import { WorldBlueprint } from '@/types/world';
import { 
  Compass, 
  Play, 
  Copy, 
  Trash2, 
  PlusCircle, 
  Layers, 
  Upload, 
  Download, 
  Sparkles,
  Users,
  CloudRain,
  Clock
} from 'lucide-react';

export default function GalleryPage() {
  const router = useRouter();
  const [worlds, setWorlds] = useState<WorldBlueprint[]>([]);
  const [filterBiome, setFilterBiome] = useState<string>('all');

  const loadWorlds = () => {
    const list = WorldStorage.getAllWorlds();
    setWorlds(list);
  };

  useEffect(() => {
    loadWorlds();
  }, []);

  const handleDuplicate = (worldId: string) => {
    const copy = WorldStorage.duplicateWorld(worldId);
    if (copy) {
      loadWorlds();
    }
  };

  const handleDelete = (worldId: string) => {
    if (confirm('Are you sure you want to delete this world?')) {
      WorldStorage.deleteWorld(worldId);
      loadWorlds();
    }
  };

  const handleExportWorld = (world: WorldBlueprint) => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(world, null, 2));
    const anchor = document.createElement('a');
    anchor.setAttribute('href', dataStr);
    anchor.setAttribute('download', `${world.worldName.toLowerCase().replace(/\s+/g, '_')}_blueprint.json`);
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        if (json.worldName && json.environment) {
          json.worldId = 'world-' + Math.random().toString(36).substring(2, 9);
          WorldStorage.saveWorld(json);
          loadWorlds();
          alert(`Successfully imported "${json.worldName}"!`);
        } else {
          alert('Invalid world blueprint JSON.');
        }
      } catch (err) {
        alert('Failed to parse JSON file.');
      }
    };
    reader.readAsText(file);
  };

  const filtered = filterBiome === 'all' ? worlds : worlds.filter((w) => w.environment.biome === filterBiome);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-cyan-500 selection:text-slate-950">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto w-full p-4 sm:p-6 lg:p-8 space-y-8">
        {/* Gallery Launcher Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-cyan-950/60 border border-cyan-500/30 text-cyan-300 font-mono text-xs mb-2">
              <Compass className="w-3.5 h-3.5" />
              <span>SIMULATION ARCHIVE LAUNCHER</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight uppercase">
              WORLD GALLERY
            </h1>
            <p className="text-xs text-slate-400 font-mono mt-1">
              Select, launch, duplicate, or import high-fidelity interactive digital worlds.
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs">
            <label className="cursor-pointer px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-300 transition-colors flex items-center space-x-1.5">
              <Upload className="w-3.5 h-3.5 text-cyan-400" />
              <span>IMPORT JSON</span>
              <input type="file" accept=".json" onChange={handleImportJson} className="hidden" />
            </label>

            <Link
              href="/create"
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold transition-all flex items-center space-x-1.5 shadow"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>CREATE NEW</span>
            </Link>
          </div>
        </div>

        {/* Filter tags */}
        <div className="flex items-center space-x-2 overflow-x-auto pb-2 font-mono text-xs">
          <span className="text-slate-500 pr-2">FILTER BIOME:</span>
          {['all', 'coastal', 'desert', 'cyber-metropolis', 'forest', 'alpine'].map((b) => (
            <button
              key={b}
              onClick={() => setFilterBiome(b)}
              className={`px-3 py-1 rounded-lg uppercase transition-all ${
                filterBiome === b
                  ? 'bg-cyan-600 text-slate-950 font-bold'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-white/5'
              }`}
            >
              {b}
            </button>
          ))}
        </div>

        {/* Worlds Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((world) => {
            const isPreset = world.worldId === 'neon-coast' || world.worldId === 'mars-colony' || world.worldId === 'cyber-city-2099' || world.worldId === 'mystic-forest' || world.worldId === 'floating-city' || world.worldId === 'ancient-kingdom';

            return (
              <div
                key={world.worldId}
                className="group relative rounded-2xl bg-slate-900/60 border border-white/10 hover:border-cyan-500/50 overflow-hidden flex flex-col justify-between transition-all duration-300 shadow-xl"
              >
                {/* Banner */}
                <div className="relative h-44 bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 p-5 flex flex-col justify-between border-b border-white/5">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-slate-900/90 text-cyan-300 border border-cyan-800">
                      {world.environment.biome}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">
                      {isPreset ? 'CORE PRESET' : 'USER CREATED'}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-xl font-bold text-white group-hover:text-cyan-300 transition-colors">
                      {world.worldName}
                    </h3>
                    <p className="text-xs text-slate-400 line-clamp-1 mt-0.5 font-mono">
                      {world.city.style}
                    </p>
                  </div>
                </div>

                {/* Details */}
                <div className="p-5 space-y-4 flex-1 flex flex-col justify-between">
                  <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">
                    {world.tagline}
                  </p>

                  <div className="grid grid-cols-3 gap-2 py-2 border-y border-white/5 text-[10px] font-mono text-slate-400 text-center">
                    <div>
                      <span className="block text-slate-500">WEATHER</span>
                      <span className="text-slate-200 uppercase">{world.environment.weather}</span>
                    </div>
                    <div>
                      <span className="block text-slate-500">POPULATION</span>
                      <span className="text-slate-200">{world.city.populationEstimate.toLocaleString()}</span>
                    </div>
                    <div>
                      <span className="block text-slate-500">BUILDINGS</span>
                      <span className="text-slate-200">{world.buildings.length}</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center space-x-2 pt-2">
                    <Link
                      href={`/world/${world.worldId}`}
                      className="flex-1 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold font-mono text-xs text-center transition-all flex items-center justify-center space-x-1.5 shadow"
                    >
                      <Play className="w-3.5 h-3.5 fill-slate-950" />
                      <span>PLAY</span>
                    </Link>

                    <button
                      onClick={() => handleDuplicate(world.worldId)}
                      title="Duplicate World"
                      className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-300 hover:text-white transition-colors"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => handleExportWorld(world)}
                      title="Export Blueprint JSON"
                      className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-300 hover:text-cyan-300 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>

                    <Link
                      href={`/blueprint?id=${world.worldId}`}
                      title="Inspect Blueprint"
                      className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-300 hover:text-white transition-colors"
                    >
                      <Layers className="w-3.5 h-3.5" />
                    </Link>

                    {!isPreset && (
                      <button
                        onClick={() => handleDelete(world.worldId)}
                        title="Delete World"
                        className="p-2.5 rounded-xl bg-slate-900 hover:bg-red-950/50 border border-white/10 hover:border-red-500/40 text-slate-400 hover:text-red-400 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      <Footer />
    </div>
  );
}
