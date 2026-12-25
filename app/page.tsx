'use client';

import React from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/ui/Navbar';
import { Footer } from '@/components/ui/Footer';
import { HeroCanvasPreview } from '@/components/world/HeroCanvasPreview';
import { PRESET_WORLDS } from '@/lib/world/presets';
import { 
  Sparkles, 
  ArrowRight, 
  Compass, 
  Play, 
  Cpu, 
  CloudRain, 
  Clock, 
  Radio, 
  Zap, 
  ShieldCheck, 
  Bot, 
  Terminal, 
  Layers,
  ChevronRight,
  Globe
} from 'lucide-react';

export default function LandingPage() {
  const showcaseWorlds = PRESET_WORLDS;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-cyan-500 selection:text-slate-950">
      <Navbar />

      {/* --- HERO SECTION --- */}
      <section className="relative min-h-[92vh] flex items-center justify-center overflow-hidden border-b border-white/10 px-4 sm:px-6">
        {/* 3D Background Canvas */}
        <HeroCanvasPreview />

        {/* Cinematic Vignette */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/80 via-transparent to-slate-950/80 pointer-events-none" />

        {/* Hero Content */}
        <div className="relative z-10 max-w-4xl mx-auto text-center space-y-6 pt-12 pb-16">
          {/* Eyebrow badge */}
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-cyan-950/60 border border-cyan-400/30 text-cyan-300 font-mono text-xs backdrop-blur-md shadow-lg">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping"></span>
            <span className="font-semibold tracking-wider">PROJECT X PROTOCOL</span>
            <span className="text-slate-500">•</span>
            <span>NEXT-GEN AI WORLD BUILDER</span>
          </div>

          {/* Title */}
          <div className="space-y-2">
            <h1 className="text-5xl sm:text-7xl md:text-8xl font-black tracking-tight text-white uppercase font-sans">
              PROJECT <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-teal-300 to-blue-500">X</span>
            </h1>
            <p className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-wide text-slate-200 uppercase font-mono">
              AI THAT BUILDS WORLDS.
            </p>
          </div>

          {/* Subtitle */}
          <p className="text-base sm:text-xl text-slate-300 max-w-2xl mx-auto font-light leading-relaxed">
            &ldquo;Describe a world. Watch it come alive.&rdquo;
            <br />
            <span className="text-sm sm:text-base text-slate-400 font-mono mt-1 block">
              Transform natural language into structured, playable 3D simulations with dynamic weather, reactive NPCs, and live world patching.
            </span>
          </p>

          {/* Primary Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-4 pt-4 font-mono text-xs sm:text-sm">
            <Link
              href="/create"
              className="flex items-center space-x-2 px-7 py-4 rounded-xl bg-gradient-to-r from-cyan-500 via-teal-400 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-black shadow-xl shadow-cyan-950/50 hover:scale-105 transition-all"
            >
              <Sparkles className="w-4 h-4 text-slate-950" />
              <span>CREATE WORLD</span>
            </Link>

            <Link
              href="/world/neon-coast"
              className="flex items-center space-x-2 px-6 py-4 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-cyan-500/40 hover:border-cyan-400 text-cyan-300 hover:text-white font-bold backdrop-blur-md shadow-lg transition-all"
            >
              <Play className="w-4 h-4 text-cyan-400 fill-cyan-400" />
              <span>ENTER NEON COAST (DEMO)</span>
            </Link>

            <Link
              href="/gallery"
              className="flex items-center space-x-2 px-6 py-4 rounded-xl bg-slate-950/70 hover:bg-slate-900 border border-white/10 hover:border-white/30 text-slate-300 hover:text-white font-semibold backdrop-blur-md transition-all"
            >
              <Compass className="w-4 h-4 text-slate-400" />
              <span>EXPLORE WORLDS</span>
            </Link>
          </div>

          {/* Status ticker */}
          <div className="pt-8 flex items-center justify-center space-x-6 text-[11px] font-mono text-slate-400">
            <span className="flex items-center space-x-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
              <span>NO API KEY REQUIRED</span>
            </span>
            <span>•</span>
            <span>WASD + FIRST PERSON CONTROLS</span>
            <span>•</span>
            <span className="text-cyan-400">NATURAL LANGUAGE PATCHING [T]</span>
          </div>
        </div>
      </section>

      {/* --- HOW IT WORKS SECTION --- */}
      <section id="how-it-works" className="py-24 px-4 sm:px-6 max-w-7xl mx-auto w-full">
        <div className="text-center max-w-2xl mx-auto mb-16 space-y-2">
          <div className="text-xs font-mono text-cyan-400 uppercase tracking-widest font-semibold">
            THE ARCHITECTURE
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            HOW PROJECT X WORKS
          </h2>
          <p className="text-sm text-slate-400 font-mono">
            A 4-step deterministic synthesis pipeline from concept to reality
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {/* Step 1 */}
          <div className="relative p-6 rounded-2xl bg-slate-900/60 border border-white/10 hover:border-cyan-500/40 transition-all flex flex-col justify-between group">
            <div className="space-y-4">
              <div className="text-3xl font-mono font-black text-slate-600 group-hover:text-cyan-400 transition-colors">
                01
              </div>
              <div className="w-10 h-10 rounded-xl bg-cyan-950/80 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                <Terminal className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-white uppercase font-mono">
                DESCRIBE
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed font-sans">
                Tell PROJECT X what world you want in natural language. Biomes, cities, weather, temples, spaceports, and highways.
              </p>
            </div>
            <div className="pt-4 text-[11px] font-mono text-cyan-400/80">
              Prompt Input → Intent Analysis
            </div>
          </div>

          {/* Step 2 */}
          <div className="relative p-6 rounded-2xl bg-slate-900/60 border border-white/10 hover:border-cyan-500/40 transition-all flex flex-col justify-between group">
            <div className="space-y-4">
              <div className="text-3xl font-mono font-black text-slate-600 group-hover:text-cyan-400 transition-colors">
                02
              </div>
              <div className="w-10 h-10 rounded-xl bg-cyan-950/80 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                <Cpu className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-white uppercase font-mono">
                GENERATE
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed font-sans">
                AI converts your idea into a validated, typed World Blueprint JSON. Coordinates, meshes, roads, vehicles, and NPCs.
              </p>
            </div>
            <div className="pt-4 text-[11px] font-mono text-cyan-400/80">
              Structured JSON Blueprint
            </div>
          </div>

          {/* Step 3 */}
          <div className="relative p-6 rounded-2xl bg-slate-900/60 border border-white/10 hover:border-cyan-500/40 transition-all flex flex-col justify-between group">
            <div className="space-y-4">
              <div className="text-3xl font-mono font-black text-slate-600 group-hover:text-cyan-400 transition-colors">
                03
              </div>
              <div className="w-10 h-10 rounded-xl bg-cyan-950/80 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                <Globe className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-white uppercase font-mono">
                EXPLORE
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed font-sans">
                Enter the world in high-performance 3D. Walk, sprint, converse with NPCs, accept AI missions, and trade in shops.
              </p>
            </div>
            <div className="pt-4 text-[11px] font-mono text-cyan-400/80">
              Interactive 60 FPS Engine
            </div>
          </div>

          {/* Step 4 */}
          <div className="relative p-6 rounded-2xl bg-slate-900/60 border border-white/10 hover:border-cyan-500/40 transition-all flex flex-col justify-between group">
            <div className="space-y-4">
              <div className="text-3xl font-mono font-black text-slate-600 group-hover:text-cyan-400 transition-colors">
                04
              </div>
              <div className="w-10 h-10 rounded-xl bg-cyan-950/80 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                <Zap className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-white uppercase font-mono">
                EVOLVE
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed font-sans">
                Press &lsquo;T&rsquo; anytime to modify reality. Add stadiums, trigger monsoons, alter day to night, or spawn sky vehicles.
              </p>
            </div>
            <div className="pt-4 text-[11px] font-mono text-cyan-400/80">
              World Patch Architecture
            </div>
          </div>
        </div>
      </section>

      {/* --- FEATURES SECTION --- */}
      <section className="py-20 px-4 sm:px-6 bg-slate-900/30 border-y border-white/10">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-16 space-y-2">
            <div className="text-xs font-mono text-cyan-400 uppercase tracking-widest font-semibold">
              SIMULATION CAPABILITIES
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              A LIVING, REACTIVE DIGITAL UNIVERSE
            </h2>
            <p className="text-sm text-slate-400 font-mono">
              Designed from first principles to feel alive, persistent and interactive
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Feature 1 */}
            <div className="p-6 rounded-2xl bg-slate-950/60 border border-white/10 space-y-3">
              <div className="w-9 h-9 rounded-xl bg-cyan-950 flex items-center justify-center text-cyan-400">
                <Sparkles className="w-4 h-4" />
              </div>
              <h3 className="text-base font-bold text-white">AI World Generation</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Natural language descriptions generate terrain, road grids, architecture styles, dynamic lighting, and orbital elevators.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="p-6 rounded-2xl bg-slate-950/60 border border-white/10 space-y-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-950 flex items-center justify-center text-emerald-400">
                <Bot className="w-4 h-4" />
              </div>
              <h3 className="text-base font-bold text-white">AI NPCs with Memory</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Citizens have names, occupations, goals, and contextual memory. They react to your choices and recall previous conversations.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="p-6 rounded-2xl bg-slate-950/60 border border-white/10 space-y-3">
              <div className="w-9 h-9 rounded-xl bg-blue-950 flex items-center justify-center text-blue-400">
                <CloudRain className="w-4 h-4" />
              </div>
              <h3 className="text-base font-bold text-white">Dynamic Weather & Audio</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Rain, storms, fog, and sunny skies. Includes a procedural Web Audio synthesizer generating realistic rain and surf swells.
              </p>
            </div>

            {/* Feature 4 */}
            <div className="p-6 rounded-2xl bg-slate-950/60 border border-white/10 space-y-3">
              <div className="w-9 h-9 rounded-xl bg-amber-950 flex items-center justify-center text-amber-400">
                <Clock className="w-4 h-4" />
              </div>
              <h3 className="text-base font-bold text-white">Dynamic Time & Day/Night</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Sunrise, noon, sunset, and night cycles. Directional sunlight shifts and holographic city streetlights flare to life.
              </p>
            </div>

            {/* Feature 5 */}
            <div className="p-6 rounded-2xl bg-slate-950/60 border border-white/10 space-y-3">
              <div className="w-9 h-9 rounded-xl bg-purple-950 flex items-center justify-center text-purple-400">
                <Radio className="w-4 h-4" />
              </div>
              <h3 className="text-base font-bold text-white">AI World Director</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                An autonomous AI supervisor that injects live events: monsoons, cargo drone crashes, festivals, and traffic emergencies.
              </p>
            </div>

            {/* Feature 6 */}
            <div className="p-6 rounded-2xl bg-slate-950/60 border border-white/10 space-y-3">
              <div className="w-9 h-9 rounded-xl bg-pink-950 flex items-center justify-center text-pink-400">
                <Terminal className="w-4 h-4" />
              </div>
              <h3 className="text-base font-bold text-white">Natural Language Editing</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Press &lsquo;T&rsquo; to issue world patches like &ldquo;Add a stadium&rdquo; or &ldquo;Make it sunset&rdquo; without resetting or reloading the scene.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* --- WORLD SHOWCASE SECTION --- */}
      <section className="py-24 px-4 sm:px-6 max-w-7xl mx-auto w-full">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-4">
          <div>
            <div className="text-xs font-mono text-cyan-400 uppercase tracking-widest font-semibold">
              PRESET ARCHIVES
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              WORLD SHOWCASE
            </h2>
            <p className="text-sm text-slate-400 font-mono mt-1">
              Explore pre-synthesized digital dimensions ready for instant entry
            </p>
          </div>

          <Link
            href="/gallery"
            className="inline-flex items-center space-x-1.5 text-xs font-mono text-cyan-400 hover:text-cyan-300 font-semibold"
          >
            <span>VIEW ALL WORLDS IN GALLERY</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {showcaseWorlds.map((world) => (
            <div
              key={world.worldId}
              className="group relative rounded-2xl bg-slate-900/60 border border-white/10 hover:border-cyan-500/50 overflow-hidden flex flex-col justify-between transition-all duration-300 shadow-xl hover:shadow-cyan-950/30"
            >
              {/* Card visual banner */}
              <div className="relative h-44 bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 overflow-hidden p-5 flex flex-col justify-between border-b border-white/5">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded text-[10px] font-mono uppercase bg-slate-900/90 text-cyan-300 border border-cyan-800">
                    {world.environment.biome}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">
                    POP. {world.city.populationEstimate.toLocaleString()}
                  </span>
                </div>

                <div>
                  <h3 className="text-xl font-bold text-white group-hover:text-cyan-300 transition-colors">
                    {world.worldName}
                  </h3>
                  <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">
                    {world.city.style}
                  </p>
                </div>
              </div>

              {/* Card Details */}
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
                    <span className="block text-slate-500">TIME</span>
                    <span className="text-slate-200">{world.environment.timeClock}</span>
                  </div>
                  <div>
                    <span className="block text-slate-500">NPCS</span>
                    <span className="text-slate-200">{world.npcs.length} ACTIVE</span>
                  </div>
                </div>

                <div className="flex items-center space-x-2 pt-2">
                  <Link
                    href={`/world/${world.worldId}`}
                    className="flex-1 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold font-mono text-xs text-center transition-all flex items-center justify-center space-x-1.5 shadow"
                  >
                    <Play className="w-3.5 h-3.5 fill-slate-950" />
                    <span>ENTER WORLD</span>
                  </Link>

                  <Link
                    href={`/blueprint?id=${world.worldId}`}
                    className="px-3 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-300 font-mono text-xs transition-colors"
                    title="Inspect Blueprint JSON"
                  >
                    <Layers className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* --- PROMPT PREVIEW BANNER --- */}
      <section className="py-20 px-4 sm:px-6 max-w-5xl mx-auto w-full">
        <div className="relative rounded-3xl bg-gradient-to-br from-cyan-950/40 via-slate-900/60 to-slate-950 p-8 sm:p-12 border border-cyan-500/30 shadow-2xl overflow-hidden text-center space-y-6">
          <div className="w-12 h-12 rounded-2xl bg-cyan-500 text-slate-950 flex items-center justify-center mx-auto shadow-xl">
            <Sparkles className="w-6 h-6" />
          </div>

          <h2 className="text-3xl sm:text-4xl font-extrabold text-white">
            START BUILDING YOUR FIRST WORLD TODAY
          </h2>

          <p className="text-xs sm:text-sm font-mono text-slate-300 max-w-xl mx-auto">
            &ldquo;Create a futuristic coastal city in India with a huge beach, highways, apartments, shops, cars, bikes, flying vehicles, NPCs, rainy weather and a space station.&rdquo;
          </p>

          <div className="pt-2">
            <Link
              href="/create"
              className="inline-flex items-center space-x-2 px-8 py-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black font-mono text-xs sm:text-sm transition-all shadow-xl"
            >
              <span>OPEN WORLD GENERATOR</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
