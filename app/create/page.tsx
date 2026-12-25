'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/ui/Navbar';
import { Footer } from '@/components/ui/Footer';
import { WorldStorage } from '@/lib/storage/world-store';
import { WorldBlueprint } from '@/types/world';
import { 
  Sparkles, 
  Dice5, 
  Sliders, 
  CheckCircle2, 
  ArrowRight, 
  ChevronDown, 
  ChevronUp, 
  Layers, 
  Play,
  RotateCcw
} from 'lucide-react';

const RANDOM_PROMPTS = [
  "Create a futuristic coastal city in India with a huge beach, highways, apartments, shops, cars, bikes, flying vehicles, NPCs, rainy weather and a space station.",
  "Construct an industrial Mars colony inside a massive crater with pressurized geodesic biospheres, research spires, rovers, and orange dust fog.",
  "Generate a hyper-dense cyber-metropolis with neon skyways, hovering transport cabs, rain-slicked dark streets, and underground neural bazaars.",
  "Build an ancient sandstone Vedic kingdom with towering chariot temples, solar observatories, sacred marble courts, and sun-dappled plazas.",
  "Create a floating archipelago of anti-gravity islands surrounded by crystalline clouds, thermal gliders, and high-altitude research pods.",
  "Synthesize a bioluminescent fungal canopy forest with ancient living tree spires, glowing spore rivers, and serene hermitage sanctuaries."
];

export default function CreateWorldPage() {
  const router = useRouter();
  const [prompt, setPrompt] = useState(RANDOM_PROMPTS[0]);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationSteps, setGenerationSteps] = useState<string[]>([]);
  const [generatedBlueprint, setGeneratedBlueprint] = useState<WorldBlueprint | null>(null);

  // Advanced settings
  const [biome, setBiome] = useState('coastal');
  const [climate, setClimate] = useState('tropical');
  const [weather, setWeather] = useState('rain');
  const [timeOfDay, setTimeOfDay] = useState('sunset');
  const [density, setDensity] = useState('high');
  const [hasSpaceStation, setHasSpaceStation] = useState(true);
  const [hasBeach, setHasBeach] = useState(true);

  const handleRandomize = () => {
    const next = RANDOM_PROMPTS[Math.floor(Math.random() * RANDOM_PROMPTS.length)];
    setPrompt(next);
  };

  const handleGenerate = async () => {
    if (!prompt.trim() || isGenerating) return;

    setIsGenerating(true);
    setGeneratedBlueprint(null);
    setGenerationSteps([]);

    // Animated generation sequence matching Section 9
    const steps = [
      'ANALYZING WORLD CONCEPT...',
      'Environment identified',
      'Terrain generated',
      'City structure generated',
      'Transportation system initialized',
      'NPC ecosystem initialized',
      'Weather system initialized',
      'AI Director initialized',
      'World ready',
    ];

    // Trigger step animations in parallel with fetch
    let currentStepIdx = 0;
    const stepInterval = setInterval(() => {
      currentStepIdx++;
      if (currentStepIdx < steps.length) {
        setGenerationSteps((prev) => [...prev, steps[currentStepIdx]]);
      } else {
        clearInterval(stepInterval);
      }
    }, 450);

    try {
      const res = await fetch('/api/ai/world', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          settings: {
            useAdvanced: showAdvanced,
            biome,
            climate,
            weather,
            timeOfDay,
            density,
            hasSpaceStation,
            hasBeach,
          },
        }),
      });

      const data = await res.json();
      if (!data.blueprint) throw new Error(data.error || 'Failed to generate blueprint');

      // Save into storage
      WorldStorage.saveWorld(data.blueprint);
      WorldStorage.setActiveWorld(data.blueprint);

      // Smooth concise completion reveal
      setTimeout(() => {
        clearInterval(stepInterval);
        setGenerationSteps(steps);
        setGeneratedBlueprint(data.blueprint);
        setIsGenerating(false);
      }, 1500);
    } catch (err) {
      console.error('World generation failed:', err);
      clearInterval(stepInterval);
      setIsGenerating(false);
      alert('World generation error. Falling back to default demo.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-cyan-500 selection:text-slate-950">
      <Navbar />

      <main className="flex-1 max-w-5xl mx-auto w-full p-4 sm:p-6 lg:p-8">
        {/* Title */}
        <div className="mb-8 space-y-2">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-cyan-950/60 border border-cyan-500/30 text-cyan-300 font-mono text-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse"></span>
            <span>NEURAL GENERATOR V2.4</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight uppercase">
            CREATE YOUR WORLD
          </h1>
          <p className="text-sm text-slate-400 font-mono">
            Enter a natural language description. PROJECT X converts it into a structured 3D simulation.
          </p>
        </div>

        {/* Generator Card */}
        <div className="rounded-2xl bg-slate-900/60 border border-white/10 p-6 sm:p-8 space-y-6 shadow-2xl backdrop-blur-md">
          {/* Main Prompt Input Area */}
          <div className="space-y-2">
            <label className="text-xs font-mono text-cyan-400 uppercase tracking-wider flex items-center justify-between">
              <span>NATURAL LANGUAGE WORLD PROMPT:</span>
              <button
                onClick={handleRandomize}
                type="button"
                className="flex items-center space-x-1 text-slate-400 hover:text-white transition-colors"
              >
                <Dice5 className="w-3.5 h-3.5" />
                <span>RANDOM EXAMPLE</span>
              </button>
            </label>

            <textarea
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe the world you want to create... (e.g. 'Create a futuristic coastal city in India with a huge beach, highways, apartments, shops, cars, bikes, flying vehicles, NPCs, rainy weather and a space station.')"
              className="w-full bg-slate-950 border border-cyan-500/30 focus:border-cyan-400 rounded-xl p-4 text-sm sm:text-base text-white placeholder-slate-600 outline-none font-sans resize-none transition-all shadow-inner leading-relaxed"
              disabled={isGenerating}
            />
          </div>

          {/* Quick preset chips */}
          <div className="flex flex-wrap gap-2 text-xs font-mono">
            <span className="text-slate-500 self-center">TEMPLATES:</span>
            {RANDOM_PROMPTS.slice(0, 3).map((p, idx) => (
              <button
                key={idx}
                onClick={() => setPrompt(p)}
                type="button"
                className="px-3 py-1 rounded-full bg-slate-950 hover:bg-cyan-950/50 border border-white/5 hover:border-cyan-500/30 text-slate-400 hover:text-cyan-300 transition-colors truncate max-w-xs"
              >
                {p.slice(0, 35)}...
              </button>
            ))}
          </div>

          {/* Advanced Settings Accordion */}
          <div className="border border-white/5 rounded-xl overflow-hidden bg-slate-950/40">
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="w-full p-4 flex items-center justify-between text-xs font-mono text-slate-300 hover:text-white transition-colors"
            >
              <div className="flex items-center space-x-2">
                <Sliders className="w-4 h-4 text-cyan-400" />
                <span>ADVANCED WORLD CONTROLS & ENVIRONMENT</span>
              </div>
              {showAdvanced ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {showAdvanced && (
              <div className="p-4 border-t border-white/5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 font-mono text-xs">
                {/* Biome */}
                <div className="space-y-1.5">
                  <span className="text-slate-400">BIOME</span>
                  <select
                    value={biome}
                    onChange={(e) => setBiome(e.target.value)}
                    className="w-full bg-slate-900 border border-white/10 rounded-lg p-2 text-white outline-none"
                  >
                    <option value="coastal">Coastal Beach</option>
                    <option value="desert">Desert / Mars Crater</option>
                    <option value="cyber-metropolis">Cyber Metropolis</option>
                    <option value="forest">Bioluminescent Forest</option>
                    <option value="alpine">Floating Cloud Archipelago</option>
                  </select>
                </div>

                {/* Weather */}
                <div className="space-y-1.5">
                  <span className="text-slate-400">WEATHER</span>
                  <select
                    value={weather}
                    onChange={(e) => setWeather(e.target.value)}
                    className="w-full bg-slate-900 border border-white/10 rounded-lg p-2 text-white outline-none"
                  >
                    <option value="rain">Dynamic Rain</option>
                    <option value="storm">Monsoon Storm</option>
                    <option value="sunny">Clear Sunny</option>
                    <option value="fog">Atmospheric Fog</option>
                    <option value="cloudy">Cloudy</option>
                  </select>
                </div>

                {/* Time of Day */}
                <div className="space-y-1.5">
                  <span className="text-slate-400">TIME OF DAY</span>
                  <select
                    value={timeOfDay}
                    onChange={(e) => setTimeOfDay(e.target.value)}
                    className="w-full bg-slate-900 border border-white/10 rounded-lg p-2 text-white outline-none"
                  >
                    <option value="sunset">Sunset (18:42)</option>
                    <option value="night">Midnight (23:30)</option>
                    <option value="noon">Noon (12:00)</option>
                    <option value="sunrise">Sunrise (06:15)</option>
                  </select>
                </div>

                {/* Density */}
                <div className="space-y-1.5">
                  <span className="text-slate-400">CITY DENSITY</span>
                  <select
                    value={density}
                    onChange={(e) => setDensity(e.target.value)}
                    className="w-full bg-slate-900 border border-white/10 rounded-lg p-2 text-white outline-none"
                  >
                    <option value="high">High Density</option>
                    <option value="hyper">Hyper-Dense Vertical</option>
                    <option value="medium">Medium Colony</option>
                    <option value="low">Low Organic Density</option>
                  </select>
                </div>

                {/* Space Station Checkbox */}
                <div className="space-y-1.5 flex items-center space-x-2 pt-6">
                  <input
                    type="checkbox"
                    id="chk-station"
                    checked={hasSpaceStation}
                    onChange={(e) => setHasSpaceStation(e.target.checked)}
                    className="w-4 h-4 accent-cyan-500 rounded"
                  />
                  <label htmlFor="chk-station" className="text-slate-300 select-none cursor-pointer">
                    Orbital Space Station & Tether
                  </label>
                </div>

                {/* Beach Checkbox */}
                <div className="space-y-1.5 flex items-center space-x-2 pt-6">
                  <input
                    type="checkbox"
                    id="chk-beach"
                    checked={hasBeach}
                    onChange={(e) => setHasBeach(e.target.checked)}
                    className="w-4 h-4 accent-cyan-500 rounded"
                  />
                  <label htmlFor="chk-beach" className="text-slate-300 select-none cursor-pointer">
                    Beach Shore & Ocean Waves
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <button
              onClick={handleRandomize}
              type="button"
              className="px-4 py-3 rounded-xl bg-slate-950 hover:bg-slate-900 border border-white/10 text-slate-300 hover:text-white font-mono text-xs transition-colors flex items-center space-x-2"
            >
              <Dice5 className="w-4 h-4" />
              <span>RANDOMIZE</span>
            </button>

            <button
              onClick={handleGenerate}
              disabled={!prompt.trim() || isGenerating}
              className="flex-1 sm:flex-initial px-8 py-4 rounded-xl bg-gradient-to-r from-cyan-500 via-teal-400 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:opacity-40 text-slate-950 font-black font-mono text-sm shadow-xl shadow-cyan-950/50 transition-all flex items-center justify-center space-x-2"
            >
              <Sparkles className="w-4 h-4 text-slate-950" />
              <span>{isGenerating ? 'AI IS SYNTHESIZING WORLD...' : 'GENERATE WORLD'}</span>
            </button>
          </div>
        </div>

        {/* --- ANIMATED GENERATION SEQUENCE (Section 9) --- */}
        {(isGenerating || generatedBlueprint) && (
          <div className="mt-8 rounded-2xl bg-slate-900/80 border border-cyan-500/40 p-6 sm:p-8 space-y-6 shadow-2xl backdrop-blur-md animate-in fade-in duration-300">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center space-x-2">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping"></span>
                <h3 className="text-sm font-bold text-white tracking-wider font-mono uppercase">
                  WORLD SYNTHESIS PIPELINE
                </h3>
              </div>
              <span className="text-xs font-mono text-cyan-300">
                {generatedBlueprint ? 'COMPLETE [100%]' : 'GENERATING...'}
              </span>
            </div>

            {/* Checklist items */}
            <div className="space-y-2.5 font-mono text-xs sm:text-sm">
              {generationSteps.map((step, idx) => (
                <div key={idx} className="flex items-center space-x-3 text-cyan-300 animate-in fade-in slide-in-from-left-2 duration-300">
                  <CheckCircle2 className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                  <span>{step}</span>
                </div>
              ))}
            </div>

            {/* Generated World Overview & Enter World CTA */}
            {generatedBlueprint && (
              <div className="pt-6 border-t border-white/10 space-y-4 animate-in fade-in duration-500">
                <div className="p-4 rounded-xl bg-cyan-950/30 border border-cyan-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-widest text-cyan-400 font-semibold">
                      READY TO EXPLORE:
                    </span>
                    <h4 className="text-xl font-bold text-white mt-0.5">
                      {generatedBlueprint.worldName}
                    </h4>
                    <p className="text-xs text-slate-300 font-mono mt-1">
                      {generatedBlueprint.city.style} • {generatedBlueprint.buildings.length} Buildings • {generatedBlueprint.npcs.length} NPCs • {generatedBlueprint.environment.weather.toUpperCase()}
                    </p>
                  </div>

                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => router.push(`/blueprint?id=${generatedBlueprint.worldId}`)}
                      className="px-4 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-200 font-mono text-xs transition-colors"
                    >
                      INSPECT BLUEPRINT
                    </button>

                    <button
                      onClick={() => router.push(`/world/${generatedBlueprint.worldId}`)}
                      className="px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-black font-mono text-xs shadow-lg transition-all flex items-center space-x-2"
                    >
                      <Play className="w-4 h-4 fill-slate-950" />
                      <span>ENTER WORLD</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
