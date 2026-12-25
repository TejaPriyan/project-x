'use client';

import React from 'react';
import {
  WorldBlueprint,
  NPCData,
  CameraMode,
  CrosshairTarget,
  ActiveBeaconPrompt,
} from '@/types/world';
import { LivePlayerTelemetry } from '@/lib/world/engine';
import { Minimap } from './Minimap';
import {
  CloudRain,
  Sun,
  CloudLightning,
  Cloud,
  Volume2,
  VolumeX,
  Sparkles,
  Terminal,
  Compass,
  Coins,
  Radio,
  Layers,
  Eye,
  Bike,
  Undo2,
  Crosshair,
  Orbit,
} from 'lucide-react';

interface WorldHUDProps {
  blueprint: WorldBlueprint;
  getTelemetry: () => LivePlayerTelemetry | null;
  nearbyNPC: NPCData | null;
  nearbyBeacon: ActiveBeaconPrompt | null;
  crosshairTarget: CrosshairTarget | null;
  cameraMode: CameraMode;
  isRidingBike: boolean;
  canUndoPatch: boolean;
  statusToast: string | null;
  credits: number;
  isMuted: boolean;
  onToggleMute: () => void;
  onOpenEditor: () => void;
  onOpenMatrix: () => void;
  onInteract: () => void;
  onScanBeacon: () => void;
  onCycleCamera: () => void;
  onToggleBike: () => void;
  onToggleOrbit: () => void;
  onUndoPatch: () => void;
  onOpenMenu: () => void;
  onTriggerEvent?: () => void;
}

const CAMERA_LABELS: Record<CameraMode, string> = {
  first_person: '1ST PERSON',
  third_person: '3RD PERSON',
  drone: 'DRONE FREE-FLY',
};

export const WorldHUD: React.FC<WorldHUDProps> = ({
  blueprint,
  getTelemetry,
  nearbyNPC,
  nearbyBeacon,
  crosshairTarget,
  cameraMode,
  isRidingBike,
  canUndoPatch,
  statusToast,
  credits,
  isMuted,
  onToggleMute,
  onOpenEditor,
  onOpenMatrix,
  onInteract,
  onScanBeacon,
  onCycleCamera,
  onToggleBike,
  onToggleOrbit,
  onUndoPatch,
  onOpenMenu,
  onTriggerEvent,
}) => {
  const env = blueprint.environment;
  const activeMission = blueprint.missions.find((m) => m.status === 'active') ||
    blueprint.missions.find((m) => m.status === 'available');
  const nextObjective = activeMission?.objectives.find((o) => !o.completed);

  const hasBikeOwned = blueprint.economy?.items?.some((i) => i.id === 'item-bike-license' && i.owned);
  const hasOrbitOwned = blueprint.economy?.items?.some((i) => i.id === 'item-drone-pass' && i.owned);

  const renderWeatherIcon = () => {
    switch (env.weather) {
      case 'rain':
        return <CloudRain className="w-4 h-4 text-cyan-400 animate-pulse" />;
      case 'storm':
        return <CloudLightning className="w-4 h-4 text-amber-400 animate-bounce" />;
      case 'cloudy':
      case 'fog':
        return <Cloud className="w-4 h-4 text-slate-300" />;
      case 'sunny':
        return <Sun className="w-4 h-4 text-amber-300" />;
      default:
        return <CloudRain className="w-4 h-4 text-cyan-400" />;
    }
  };

  return (
    <div className="absolute inset-0 pointer-events-none select-none flex flex-col justify-between p-4 z-20">
      {/* Center Precision Crosshair & Raycast Telemetry */}
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <div
          className={`w-5 h-5 rounded-full border transition-all duration-150 flex items-center justify-center ${
            crosshairTarget
              ? 'border-cyan-400 scale-110 bg-cyan-400/10'
              : 'border-white/35 scale-100'
          }`}
        >
          <div className="w-1 h-1 rounded-full bg-cyan-300" />
        </div>

        {crosshairTarget && !nearbyNPC && !nearbyBeacon && (
          <div className="mt-3 px-3 py-1 rounded-lg bg-slate-950/80 border border-cyan-500/35 backdrop-blur-md text-center animate-in">
            <div className="flex items-center justify-center space-x-1.5 text-[10px] font-mono text-cyan-300 font-semibold">
              <Crosshair className="w-3 h-3 text-cyan-400" />
              <span>{crosshairTarget.name}</span>
              <span className="text-slate-500">•</span>
              <span className="text-slate-400">{crosshairTarget.distance}m</span>
            </div>
            {crosshairTarget.type === 'building' && (
              <div className="text-[9px] font-mono text-slate-400">
                {crosshairTarget.subtitle} • Press <span className="text-cyan-300">[T]</span> to mutate
              </div>
            )}
          </div>
        )}
      </div>

      {/* Top Bar */}
      <div className="flex items-start justify-between w-full gap-4">
        {/* Left: World Identity + Active Mission Tracker */}
        <div className="flex flex-col space-y-2 max-w-sm">
          <div className="flex flex-col space-y-1 bg-slate-950/75 border border-white/10 rounded-xl p-3 backdrop-blur-md pointer-events-auto shadow-2xl">
            <div className="flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
              <span className="text-[10px] font-mono tracking-widest text-emerald-400 uppercase font-semibold">
                LIVE SIMULATION
              </span>
              <span className="text-slate-600">|</span>
              <span className="text-[10px] font-mono text-cyan-300 uppercase">
                {env.biome} BIOME
              </span>
            </div>

            <h1 className="text-lg font-bold text-white tracking-wide">{blueprint.worldName}</h1>

            <div className="flex items-center space-x-2.5 text-xs font-mono text-slate-400 pt-0.5">
              <span className="text-slate-200">DAY 0{env.dayNumber}</span>
              <span>•</span>
              <span className="text-cyan-400 font-semibold">{env.timeClock}</span>
              <span>•</span>
              <span className="uppercase text-amber-400">{env.timeOfDay}</span>
            </div>
          </div>

          {/* Active Objective Mini-Tracker */}
          {activeMission && nextObjective && (
            <button
              onClick={onOpenMatrix}
              className="text-left bg-slate-950/75 hover:bg-slate-900/85 border border-cyan-500/30 rounded-xl p-2.5 backdrop-blur-md pointer-events-auto transition-all shadow-lg group"
            >
              <div className="flex items-center justify-between text-[10px] font-mono text-cyan-400 uppercase tracking-wider">
                <span className="flex items-center space-x-1.5 font-bold">
                  <Compass className="w-3 h-3 animate-pulse" />
                  <span>ACTIVE CONTRACT</span>
                </span>
                <span className="text-amber-300">+{activeMission.rewardCredits} CR</span>
              </div>
              <div className="text-xs font-bold text-white truncate mt-0.5">{activeMission.title}</div>
              <div className="text-[11px] font-mono text-slate-300 truncate mt-0.5">
                &rarr; {nextObjective.text}
              </div>
            </button>
          )}
        </div>

        {/* Right: Status & Quick Toggles */}
        <div className="flex flex-wrap items-center justify-end gap-2 pointer-events-auto">
          {/* Credits */}
          <button
            onClick={onOpenMatrix}
            title="Open Economy Store [TAB]"
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-950/80 hover:bg-slate-900 border border-amber-500/35 text-amber-300 font-mono text-xs backdrop-blur-md transition-colors"
          >
            <Coins className="w-3.5 h-3.5 text-amber-400" />
            <span className="font-bold">{credits}</span>
            <span className="text-[10px] text-amber-500">CR</span>
          </button>

          {/* Weather */}
          <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-950/80 border border-cyan-500/30 text-white font-mono text-xs backdrop-blur-md">
            {renderWeatherIcon()}
            <span className="uppercase font-semibold tracking-wider text-[11px] text-cyan-300">
              {env.weather}
            </span>
          </div>

          {/* Camera Mode Toggle [V] */}
          <button
            onClick={onCycleCamera}
            title="Switch Camera View [V]"
            className="hidden sm:flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg bg-slate-950/80 hover:bg-slate-900 border border-white/15 hover:border-cyan-400/50 text-[11px] font-mono text-slate-200 transition-all backdrop-blur-md"
          >
            <Eye className="w-3.5 h-3.5 text-cyan-400" />
            <span>[V] {CAMERA_LABELS[cameraMode]}</span>
          </button>

          {/* Built-in AI Badge */}
          <div className="hidden md:flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-cyan-950/70 border border-cyan-400/30 text-[10px] font-mono text-cyan-300 backdrop-blur-md">
            <Sparkles className="w-3 h-3 text-cyan-400" />
            <span>NEURAL ENGINE</span>
          </div>

          {/* Audio Mute */}
          <button
            onClick={onToggleMute}
            title={isMuted ? 'Unmute Procedural Audio' : 'Mute Procedural Audio'}
            className="p-2 rounded-lg bg-slate-950/80 border border-white/10 hover:border-cyan-400/50 text-slate-300 hover:text-white transition-all backdrop-blur-md"
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-cyan-400" />}
          </button>

          {/* Pause Menu */}
          <button
            onClick={onOpenMenu}
            className="px-3 py-1.5 rounded-lg bg-slate-950/80 border border-white/10 hover:border-white/30 text-slate-200 text-xs font-mono transition-all backdrop-blur-md"
          >
            ESC
          </button>
        </div>
      </div>

      {/* Center Proximity Prompts & Status Toast */}
      <div className="self-center flex flex-col items-center space-y-2 pointer-events-auto">
        {statusToast && (
          <div className="px-4 py-2 rounded-xl bg-slate-950/90 border border-cyan-400/50 text-cyan-200 font-mono text-xs shadow-xl backdrop-blur-md animate-in">
            {statusToast}
          </div>
        )}

        {nearbyBeacon && (
          <button
            onClick={onScanBeacon}
            className="flex items-center space-x-3 px-5 py-3 rounded-xl bg-cyan-950/90 border-2 border-cyan-400 hover:bg-cyan-900/80 text-white shadow-2xl backdrop-blur-lg transition-all animate-bounce"
          >
            <div className="px-2.5 py-1 rounded bg-cyan-400 text-slate-950 font-mono font-black text-xs">
              E
            </div>
            <div className="flex flex-col text-left">
              <span className="text-xs font-mono text-cyan-300 tracking-wider uppercase font-bold">
                SCAN OBJECTIVE BEACON ({nearbyBeacon.distance}m)
              </span>
              <span className="text-[11px] text-slate-200">{nearbyBeacon.objectiveText}</span>
            </div>
          </button>
        )}

        {nearbyNPC && !nearbyBeacon && (
          <button
            onClick={onInteract}
            className="flex items-center space-x-3 px-5 py-2.5 rounded-xl bg-slate-950/90 border-2 border-amber-400/80 hover:bg-slate-900 text-white shadow-2xl backdrop-blur-lg transition-all animate-bounce"
          >
            <div className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-mono font-black text-xs">
              E
            </div>
            <div className="flex flex-col text-left">
              <span className="text-xs font-mono text-amber-300 tracking-wider uppercase font-bold">
                TALK TO {nearbyNPC.name}
              </span>
              <span className="text-[11px] text-slate-300">{nearbyNPC.occupation}</span>
            </div>
          </button>
        )}
      </div>

      {/* Bottom Action Bar & Minimap */}
      <div className="flex items-end justify-between w-full gap-4">
        <div className="flex flex-col space-y-2 pointer-events-auto">
          <div className="flex flex-wrap items-center gap-2">
            {/* Natural Language World Patch [T] */}
            <button
              onClick={onOpenEditor}
              className="flex items-center space-x-2 px-3.5 py-2 rounded-lg bg-gradient-to-r from-cyan-950/85 to-slate-900/90 border border-cyan-500/50 hover:border-cyan-400 text-cyan-200 hover:text-white shadow-lg backdrop-blur-md transition-all text-xs font-mono font-semibold group"
            >
              <Terminal className="w-3.5 h-3.5 text-cyan-400 group-hover:animate-pulse" />
              <span>[T] AI WORLD COMMAND</span>
            </button>

            {/* World Matrix [TAB] */}
            <button
              onClick={onOpenMatrix}
              className="flex items-center space-x-2 px-3.5 py-2 rounded-lg bg-slate-950/85 border border-white/10 hover:border-white/30 text-slate-200 hover:text-white shadow-lg backdrop-blur-md transition-all text-xs font-mono font-medium"
            >
              <Layers className="w-3.5 h-3.5 text-amber-400" />
              <span>[TAB] MATRIX &amp; STORE</span>
            </button>

            {/* Cyber-Bike Quick Summon [F] */}
            <button
              onClick={onToggleBike}
              className={`flex items-center space-x-1.5 px-3 py-2 rounded-lg border shadow-lg backdrop-blur-md transition-all text-xs font-mono ${
                isRidingBike
                  ? 'bg-emerald-950/90 border-emerald-400 text-emerald-300 font-bold'
                  : hasBikeOwned
                  ? 'bg-slate-950/85 border-emerald-500/40 text-emerald-300 hover:border-emerald-400'
                  : 'bg-slate-950/75 border-white/10 text-slate-400 hover:text-slate-200'
              }`}
              title="Summon / Ride Electra Cyber-Bike [F]"
            >
              <Bike className="w-3.5 h-3.5" />
              <span>[F] {isRidingBike ? 'RIDING BIKE' : 'CYBER-BIKE'}</span>
            </button>

            {/* Orbital Vantage [O] (shown when owned) */}
            {hasOrbitOwned && (
              <button
                onClick={onToggleOrbit}
                className="flex items-center space-x-1.5 px-3 py-2 rounded-lg bg-sky-950/85 border border-sky-400/40 hover:border-sky-300 text-sky-200 shadow-lg backdrop-blur-md transition-all text-xs font-mono"
                title="Teleport to Orbital Space Station Vantage [O]"
              >
                <Orbit className="w-3.5 h-3.5 text-sky-400" />
                <span>[O] ORBIT</span>
              </button>
            )}

            {/* Undo Last World Patch */}
            {canUndoPatch && (
              <button
                onClick={onUndoPatch}
                className="flex items-center space-x-1.5 px-3 py-2 rounded-lg bg-slate-950/85 border border-amber-500/40 hover:border-amber-400 text-amber-300 shadow-lg backdrop-blur-md transition-all text-xs font-mono"
                title="Undo Last World Patch [Ctrl+Z]"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span>UNDO</span>
              </button>
            )}

            {/* AI World Director Trigger */}
            {onTriggerEvent && (
              <button
                onClick={onTriggerEvent}
                className="flex items-center space-x-1.5 px-3 py-2 rounded-lg bg-slate-950/85 border border-purple-500/30 hover:border-purple-400/60 text-purple-300 hover:text-white shadow-lg backdrop-blur-md transition-all text-xs font-mono"
                title="Trigger Live AI World Director Event"
              >
                <Radio className="w-3.5 h-3.5 text-purple-400 animate-pulse" />
                <span>DIRECTOR</span>
              </button>
            )}
          </div>

          {/* Controls Hint Bar */}
          <div className="hidden sm:flex items-center space-x-2.5 text-[10px] font-mono text-slate-400 bg-slate-950/65 px-3 py-1.5 rounded-lg border border-white/5 backdrop-blur-sm">
            <span><strong className="text-white">CLICK</strong> Mouse-Lock</span>
            <span>•</span>
            <span><strong className="text-white">WASD</strong> Move</span>
            <span>•</span>
            <span><strong className="text-white">SPACE</strong> Jump</span>
            <span>•</span>
            <span><strong className="text-white">SHIFT</strong> Sprint</span>
            <span>•</span>
            <span><strong className="text-white">V</strong> Camera</span>
            <span>•</span>
            <span><strong className="text-white">E</strong> Interact</span>
          </div>
        </div>

        {/* Ref-Driven 60 FPS Tactical Radar Minimap */}
        <div className="pointer-events-auto">
          <Minimap blueprint={blueprint} getTelemetry={getTelemetry} />
        </div>
      </div>
    </div>
  );
};
