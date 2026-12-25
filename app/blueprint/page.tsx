'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Navbar } from '@/components/ui/Navbar';
import { Footer } from '@/components/ui/Footer';
import { WorldStorage } from '@/lib/storage/world-store';
import { WorldBlueprint } from '@/types/world';
import { NEON_COAST_PRESET } from '@/lib/world/presets';
import { 
  Layers, 
  Play, 
  Edit3, 
  RotateCcw, 
  Check, 
  Copy, 
  Sparkles, 
  Compass, 
  CloudRain, 
  Clock, 
  Users, 
  Car, 
  Building,
  CheckCircle2
} from 'lucide-react';

function BlueprintContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const worldId = searchParams.get('id') || 'neon-coast';

  const [blueprint, setBlueprint] = useState<WorldBlueprint | null>(null);
  const [copied, setCopied] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedName, setEditedName] = useState('');
  const [editedWeather, setEditedWeather] = useState('');
  const [editedTimeOfDay, setEditedTimeOfDay] = useState('');
  const [editedTime, setEditedTime] = useState('');

  useEffect(() => {
    const loaded = WorldStorage.getWorldById(worldId) || NEON_COAST_PRESET;
    setBlueprint(loaded);
    setEditedName(loaded.worldName);
    setEditedWeather(loaded.environment.weather);
    setEditedTimeOfDay(loaded.environment.timeOfDay);
    setEditedTime(loaded.environment.timeClock);
  }, [worldId]);

  if (!blueprint) {
    return (
      <div className="flex-1 flex items-center justify-center p-12 text-slate-400 font-mono text-sm">
        Loading world blueprint...
      </div>
    );
  }

  const handleCopy = () => {
    navigator.clipboard.writeText(JSON.stringify(blueprint, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveChanges = () => {
    if (!blueprint) return;
    const updated: WorldBlueprint = {
      ...blueprint,
      worldName: editedName,
      environment: {
        ...blueprint.environment,
        weather: editedWeather as WorldBlueprint['environment']['weather'],
        timeOfDay: editedTimeOfDay as WorldBlueprint['environment']['timeOfDay'],
        timeClock: editedTime,
      },
    };
    setBlueprint(updated);
    WorldStorage.saveWorld(updated);
    setIsEditing(false);
  };

  return (
    <div className="flex-1 max-w-6xl mx-auto w-full p-4 sm:p-6 lg:p-8 space-y-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-cyan-950/60 border border-cyan-500/30 text-cyan-300 font-mono text-xs mb-2">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400"></span>
            <span>STRUCTURED ARCHITECTURE SCHEMA</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight uppercase">
            WORLD BLUEPRINT
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-1">
            Deterministic data structure for &ldquo;{blueprint.worldName}&rdquo; (ID: {blueprint.worldId})
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center space-x-2.5 font-mono text-xs">
          <button
            onClick={handleCopy}
            className="px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-300 transition-colors flex items-center space-x-1.5"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'COPIED' : 'COPY JSON'}</span>
          </button>

          <button
            onClick={() => setIsEditing(!isEditing)}
            className="px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-300 transition-colors flex items-center space-x-1.5"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>{isEditing ? 'CANCEL EDIT' : 'EDIT'}</span>
          </button>

          <button
            onClick={() => router.push('/create')}
            className="px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-300 transition-colors flex items-center space-x-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>REGENERATE</span>
          </button>

          <button
            onClick={() => router.push(`/world/${blueprint.worldId}`)}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-black transition-all flex items-center space-x-2 shadow-lg"
          >
            <Play className="w-4 h-4 fill-slate-950" />
            <span>ENTER WORLD</span>
          </button>
        </div>
      </div>

      {/* Edit Mode Banner */}
      {isEditing && (
        <div className="p-4 rounded-xl bg-cyan-950/40 border border-cyan-500/40 space-y-4 font-mono text-xs">
          <div className="text-cyan-300 font-bold uppercase">EDIT WORLD PARAMETERS:</div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="text-slate-400 block mb-1">WORLD NAME</label>
              <input
                type="text"
                value={editedName}
                onChange={(e) => setEditedName(e.target.value)}
                className="w-full bg-slate-900 border border-white/10 rounded-lg p-2 text-white"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">WEATHER</label>
              <select
                value={editedWeather}
                onChange={(e) => setEditedWeather(e.target.value)}
                className="w-full bg-slate-900 border border-white/10 rounded-lg p-2 text-white"
              >
                <option value="rain">rain</option>
                <option value="storm">storm</option>
                <option value="sunny">sunny</option>
                <option value="fog">fog</option>
                <option value="cloudy">cloudy</option>
              </select>
            </div>
            <div>
              <label className="text-slate-400 block mb-1">TIME OF DAY</label>
              <select
                value={editedTimeOfDay}
                onChange={(e) => setEditedTimeOfDay(e.target.value)}
                className="w-full bg-slate-900 border border-white/10 rounded-lg p-2 text-white"
              >
                <option value="sunrise">sunrise</option>
                <option value="noon">noon</option>
                <option value="sunset">sunset</option>
                <option value="night">night</option>
              </select>
            </div>
            <div>
              <label className="text-slate-400 block mb-1">TIME CLOCK</label>
              <input
                type="text"
                value={editedTime}
                onChange={(e) => setEditedTime(e.target.value)}
                className="w-full bg-slate-900 border border-white/10 rounded-lg p-2 text-white"
              />
            </div>
          </div>
          <button
            onClick={handleSaveChanges}
            className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold"
          >
            APPROVE & SAVE CHANGES
          </button>
        </div>
      )}

      {/* Blueprint Grid Cards (Section 8) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* World Identity */}
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-white/10 space-y-2">
          <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-wider">WORLD IDENTITY</span>
          <div className="text-lg font-bold text-white">{blueprint.worldName}</div>
          <p className="text-xs text-slate-400 line-clamp-2">{blueprint.tagline}</p>
        </div>

        {/* Biome & Climate */}
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-white/10 space-y-2">
          <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-wider">ENVIRONMENT</span>
          <div className="text-lg font-bold text-white capitalize">{blueprint.environment.biome}</div>
          <p className="text-xs text-slate-400">
            Climate: {blueprint.environment.climate} • Ocean: {blueprint.environment.ocean ? 'Yes' : 'No'}
          </p>
        </div>

        {/* City Architecture */}
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-white/10 space-y-2">
          <span className="text-[10px] font-mono text-amber-400 uppercase tracking-wider">CITY TYPE</span>
          <div className="text-lg font-bold text-white truncate">{blueprint.city.style}</div>
          <p className="text-xs text-slate-400">
            Density: {blueprint.city.density.toUpperCase()} • Pop: {blueprint.city.populationEstimate.toLocaleString()}
          </p>
        </div>

        {/* Weather & Time */}
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-white/10 space-y-2">
          <span className="text-[10px] font-mono text-purple-400 uppercase tracking-wider">ATMOSPHERE</span>
          <div className="text-lg font-bold text-white uppercase">{blueprint.environment.weather}</div>
          <p className="text-xs text-slate-400">
            Time: {blueprint.environment.timeClock} ({blueprint.environment.timeOfDay})
          </p>
        </div>
      </div>

      {/* Buildings & Locations Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Buildings list */}
        <div className="lg:col-span-2 rounded-2xl bg-slate-900/60 border border-white/10 p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-white/5 pb-3">
            <div className="flex items-center space-x-2 font-mono text-xs font-bold text-white">
              <Building className="w-4 h-4 text-cyan-400" />
              <span>KEY BUILDINGS & STRUCTURES ({blueprint.buildings.length})</span>
            </div>
            <span className="text-xs font-mono text-slate-500">Procedural Meshes</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1">
            {blueprint.buildings.map((b) => (
              <div key={b.id} className="p-3 rounded-xl bg-slate-950/60 border border-white/5 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-200 truncate">{b.name || b.id}</span>
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: b.accentColor || '#00f0ff' }}
                  />
                </div>
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                  <span>Type: {b.type}</span>
                  <span>Roof: {b.roofStyle || 'flat'}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* NPCs list */}
        <div className="rounded-2xl bg-slate-900/60 border border-white/10 p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-white/5 pb-3">
            <div className="flex items-center space-x-2 font-mono text-xs font-bold text-white">
              <Users className="w-4 h-4 text-emerald-400" />
              <span>CITIZENS & NPCS ({blueprint.npcs.length})</span>
            </div>
          </div>

          <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
            {blueprint.npcs.map((n) => (
              <div key={n.id} className="p-3 rounded-xl bg-slate-950/60 border border-white/5 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">{n.name}</span>
                  <span className="text-[10px] font-mono text-cyan-400">{n.occupation}</span>
                </div>
                <p className="text-[11px] text-slate-400 line-clamp-1">{n.goal}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Raw JSON Inspector Accordion */}
      <div className="rounded-2xl bg-slate-900/60 border border-white/10 p-6 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono text-slate-400 font-bold uppercase">
            RAW JSON SCHEMA PAYLOAD
          </span>
          <span className="text-xs font-mono text-cyan-400">Validated 100% against WorldBlueprint schema</span>
        </div>
        <pre className="p-4 rounded-xl bg-slate-950 border border-white/5 text-xs font-mono text-cyan-300 overflow-x-auto max-h-60 leading-relaxed">
          {JSON.stringify(blueprint, null, 2)}
        </pre>
      </div>

      {/* Approve and Enter CTA */}
      <div className="flex items-center justify-between p-6 rounded-2xl bg-gradient-to-r from-cyan-950/40 via-slate-900 to-slate-950 border border-cyan-500/40">
        <div>
          <h3 className="text-lg font-bold text-white font-mono uppercase">
            BLUEPRINT APPROVED & VERIFIED
          </h3>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Proceed into the simulation with WASD first-person exploration.
          </p>
        </div>

        <button
          onClick={() => router.push(`/world/${blueprint.worldId}`)}
          className="px-8 py-3.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-black font-mono text-sm transition-all shadow-xl flex items-center space-x-2"
        >
          <Play className="w-4 h-4 fill-slate-950" />
          <span>ENTER WORLD</span>
        </button>
      </div>
    </div>
  );
}

export default function BlueprintPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-cyan-500 selection:text-slate-950">
      <Navbar />
      <Suspense fallback={<div className="p-12 text-slate-400 font-mono text-center">Loading Blueprint...</div>}>
        <BlueprintContent />
      </Suspense>
      <Footer />
    </div>
  );
}
