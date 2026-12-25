'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  WorldBlueprint,
  NPCData,
  WorldPatch,
  WorldEvent,
  CameraMode,
  CrosshairTarget,
  ActiveBeaconPrompt,
  EconomyItem,
  MissionData,
} from '@/types/world';
import { World3DEngine, LivePlayerTelemetry } from '@/lib/world/engine';
import { soundEngine } from '@/lib/world/audio';
import { WorldStorage } from '@/lib/storage/world-store';
import { getPresetById, PRESET_WORLDS } from '@/lib/world/presets';
import { WorldHUD } from './WorldHUD';
import { NPCModal } from '../npc/NPCModal';
import { NaturalLanguageEditor } from '../editor/NaturalLanguageEditor';
import { WorldMatrixModal } from './WorldMatrixModal';
import { DirectorBanner } from './DirectorBanner';
import confetti from 'canvas-confetti';
import Link from 'next/link';

interface WorldCanvasProps {
  initialBlueprint: WorldBlueprint;
}

export const WorldCanvas: React.FC<WorldCanvasProps> = ({ initialBlueprint }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<World3DEngine | null>(null);

  // Core simulation state (persisted automatically)
  const [blueprint, setBlueprint] = useState<WorldBlueprint>(() =>
    JSON.parse(JSON.stringify(initialBlueprint))
  );
  const [undoStack, setUndoStack] = useState<WorldBlueprint[]>([]);

  // Event-driven UI state (never spammed at 60fps!)
  const [nearbyNPC, setNearbyNPC] = useState<NPCData | null>(null);
  const [nearbyBeacon, setNearbyBeacon] = useState<ActiveBeaconPrompt | null>(null);
  const [crosshairTarget, setCrosshairTarget] = useState<CrosshairTarget | null>(null);
  const [cameraMode, setCameraMode] = useState<CameraMode>('first_person');
  const [isRidingBike, setIsRidingBike] = useState(false);
  const [statusToast, setStatusToast] = useState<string | null>(null);

  // Modals & Toggles
  const [activeNPC, setActiveNPC] = useState<NPCData | null>(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isMatrixOpen, setIsMatrixOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [autoDirector, setAutoDirector] = useState(true);
  const [directorEvent, setDirectorEvent] = useState<WorldEvent | null>(null);

  const credits = blueprint.economy?.credits ?? 1200;

  const showToast = useCallback((msg: string) => {
    setStatusToast(msg);
  }, []);

  useEffect(() => {
    if (!statusToast) return;
    const t = setTimeout(() => setStatusToast(null), 3600);
    return () => clearTimeout(t);
  }, [statusToast]);

  // Persist blueprint changes cleanly to localStorage
  const commitBlueprint = useCallback((updater: (prev: WorldBlueprint) => WorldBlueprint) => {
    setBlueprint((prev) => {
      const next = updater(prev);
      WorldStorage.saveWorld(next);
      WorldStorage.setActiveWorld(next);
      return next;
    });
  }, []);

  // Telemetry getter for ref-driven 60fps Minimap
  const getTelemetry = useCallback((): LivePlayerTelemetry | null => {
    return engineRef.current ? engineRef.current.getPlayerTelemetry() : null;
  }, []);

  // Initialize 3D Engine once on mount
  useEffect(() => {
    if (!containerRef.current) return;

    const engine = new World3DEngine(containerRef.current, blueprint, {
      onNearbyNPCChange: (npc) => setNearbyNPC(npc),
      onNearbyBeaconChange: (beacon) => setNearbyBeacon(beacon),
      onCrosshairTargetChange: (target) => setCrosshairTarget(target),
      onCameraModeChange: (mode) => setCameraMode(mode),
      onRideStateChange: (riding) => setIsRidingBike(riding),
      onStatusToast: (msg) => showToast(msg),
    });

    engineRef.current = engine;

    const weather = blueprint.environment.weather;
    const hasRain = weather === 'rain' || weather === 'storm';
    soundEngine.startAmbience(hasRain, Boolean(blueprint.environment.ocean), weather === 'storm');

    return () => {
      soundEngine.stopAmbience();
      engine.destroy();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Block 3D engine WASD & Pointer Lock whenever any modal is open
  const anyModalOpen = Boolean(activeNPC || isEditorOpen || isMatrixOpen || isMenuOpen);
  useEffect(() => {
    engineRef.current?.setInputBlocked(anyModalOpen);
  }, [anyModalOpen]);

  // Complete a single beacon objective (step-by-step) or full mission
  const handleScanBeacon = useCallback(() => {
    if (!nearbyBeacon) return;

    soundEngine.playBeaconScanSound();
    commitBlueprint((prev) => {
      const next: WorldBlueprint = JSON.parse(JSON.stringify(prev));
      const mission = next.missions.find((m) => m.id === nearbyBeacon.missionId);
      if (!mission) return prev;

      mission.status = 'active';
      // Mark current nearby objective completed; if consecutive objectives share same coords, advance one step per E press!
      const obj = mission.objectives.find((o) => o.id === nearbyBeacon.objectiveId);
      if (obj) {
        obj.completed = true;
      }

      const allDone = mission.objectives.every((o) => o.completed);
      if (allDone) {
        mission.status = 'completed';
        next.economy.credits = (next.economy.credits || 0) + mission.rewardCredits;
        soundEngine.playMissionCompleteFanfare();
        confetti({ particleCount: 95, spread: 72, origin: { y: 0.6 } });
        showToast(`MISSION COMPLETE: "${mission.title}" (+${mission.rewardCredits} CR)`);
      } else {
        const remaining = mission.objectives.find((o) => !o.completed);
        showToast(`Objective Verified! Next: ${remaining?.text || 'Proceed'}`);
      }

      engineRef.current?.syncMissions(next.missions);
      return next;
    });
  }, [nearbyBeacon, commitBlueprint, showToast]);

  // Undo Last World Patch (Ctrl+Z or Undo button)
  const handleUndoPatch = useCallback(() => {
    setUndoStack((stack) => {
      if (stack.length === 0) return stack;
      const previous = stack[0];
      const rest = stack.slice(1);
      setBlueprint(previous);
      WorldStorage.saveWorld(previous);
      engineRef.current?.rebuildFromBlueprint(previous);
      const w = previous.environment.weather;
      soundEngine.startAmbience(w === 'rain' || w === 'storm', Boolean(previous.environment.ocean), w === 'storm');
      soundEngine.playCommandPatchSound();
      showToast('Reverted last world patch.');
      return rest;
    });
  }, [showToast]);

  // Global Hotkeys (T, TAB, E, ESC, Ctrl+Z)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const inInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT';

      // Ctrl+Z Undo outside text inputs
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !inInput) {
        e.preventDefault();
        handleUndoPatch();
        return;
      }

      if (e.key === 'Escape') {
        if (activeNPC) setActiveNPC(null);
        else if (isEditorOpen) setIsEditorOpen(false);
        else if (isMatrixOpen) setIsMatrixOpen(false);
        else setIsMenuOpen((prev) => !prev);
        return;
      }

      if (inInput) return;

      if (e.key.toLowerCase() === 't') {
        e.preventDefault();
        setIsEditorOpen((prev) => !prev);
      } else if (e.key === 'Tab') {
        e.preventDefault();
        setIsMatrixOpen((prev) => !prev);
      } else if (e.key.toLowerCase() === 'e' && !anyModalOpen) {
        if (nearbyBeacon) {
          e.preventDefault();
          handleScanBeacon();
        } else if (nearbyNPC) {
          e.preventDefault();
          const freshNpc = blueprint.npcs.find((n) => n.id === nearbyNPC.id) || nearbyNPC;
          setActiveNPC(freshNpc);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    nearbyNPC,
    nearbyBeacon,
    activeNPC,
    isEditorOpen,
    isMatrixOpen,
    anyModalOpen,
    blueprint.npcs,
    handleScanBeacon,
    handleUndoPatch,
  ]);

  const toggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    soundEngine.setMuted(next);
  };

  // Apply Live World Patch & Push Snapshot onto Undo Stack
  const handleApplyPatch = useCallback(
    (patch: WorldPatch) => {
      if (!engineRef.current) return;

      setBlueprint((prev) => {
        const snapshot: WorldBlueprint = JSON.parse(JSON.stringify(prev));
        setUndoStack((s) => [snapshot, ...s].slice(0, 10));

        const next: WorldBlueprint = JSON.parse(JSON.stringify(prev));
        next.patchHistory = [patch, ...(next.patchHistory || [])].slice(0, 25);

        if (patch.operation === 'weather' && patch.parameters.weather) {
          const w = patch.parameters.weather;
          next.environment.weather = w;
          engineRef.current?.setWeather(w);
          soundEngine.startAmbience(w === 'rain' || w === 'storm', Boolean(next.environment.ocean), w === 'storm');
        } else if (patch.operation === 'time') {
          if (patch.parameters.timeOfDay) next.environment.timeOfDay = patch.parameters.timeOfDay;
          if (patch.parameters.timeClock) next.environment.timeClock = patch.parameters.timeClock;
          engineRef.current?.setTimeOfDay(next.environment.timeOfDay, next.environment.timeClock);
        } else if (patch.operation === 'add' && patch.targetType === 'building' && patch.parameters.building) {
          next.buildings.push(patch.parameters.building);
          engineRef.current?.addBuilding(patch.parameters.building);
        } else if (patch.operation === 'modify' && patch.targetType === 'building' && patch.parameters.buildingId) {
          const { buildingId, updates } = patch.parameters;
          next.buildings = next.buildings.map((b) => (b.id === buildingId ? { ...b, ...updates } : b));
          engineRef.current?.modifyBuilding(buildingId, updates);
        } else if (patch.operation === 'remove' && patch.targetType === 'building' && patch.parameters.buildingId) {
          const { buildingId } = patch.parameters;
          next.buildings = next.buildings.filter((b) => b.id !== buildingId);
          engineRef.current?.removeBuilding(buildingId);
        } else if (patch.operation === 'add' && patch.targetType === 'vehicle' && patch.parameters.vehicles) {
          next.vehicles.push(...patch.parameters.vehicles);
          engineRef.current?.addVehicles(patch.parameters.vehicles);
        } else if (patch.operation === 'remove' && patch.targetType === 'vehicle') {
          next.vehicles = [];
          engineRef.current?.clearVehicles();
        } else if (patch.operation === 'add' && patch.targetType === 'npc' && patch.parameters.npc) {
          next.npcs.push(patch.parameters.npc);
          engineRef.current?.addNPC(patch.parameters.npc);
        } else if (patch.operation === 'modify' && patch.targetType === 'object' && typeof patch.parameters.hasSpaceStation === 'boolean') {
          next.specialFeatures = {
            ...next.specialFeatures,
            hasSpaceStation: patch.parameters.hasSpaceStation,
            spaceStationHeight: patch.parameters.spaceStationHeight || 92,
          };
          engineRef.current?.setSpaceStation(patch.parameters.hasSpaceStation, patch.parameters.spaceStationHeight);
        } else if (patch.operation === 'modify' && patch.targetType === 'terrain') {
          next.terrain = { ...next.terrain, ...patch.parameters };
          engineRef.current?.updateTerrain(patch.parameters);
        } else if (patch.operation === 'event' && patch.parameters.event) {
          const evt: WorldEvent = patch.parameters.event;
          next.events = [evt, ...next.events];
          setDirectorEvent(evt);
          if (evt.impact?.weatherChange) {
            next.environment.weather = evt.impact.weatherChange;
            engineRef.current?.setWeather(evt.impact.weatherChange);
            const w = evt.impact.weatherChange;
            soundEngine.startAmbience(w === 'rain' || w === 'storm', Boolean(next.environment.ocean), w === 'storm');
          }
          if (evt.impact?.timeChange) {
            next.environment.timeOfDay = evt.impact.timeChange;
            engineRef.current?.setTimeOfDay(evt.impact.timeChange, evt.timestamp);
          }
        }

        WorldStorage.saveWorld(next);
        WorldStorage.setActiveWorld(next);
        showToast(patch.description);
        return next;
      });
    },
    [showToast]
  );

  // AI World Director Live Event Trigger
  const handleTriggerDirectorEvent = useCallback(async () => {
    try {
      const res = await fetch('/api/ai/director', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ world: blueprint }),
      });
      const data = await res.json();
      if (data.event) {
        const evt: WorldEvent = data.event;
        setDirectorEvent(evt);
        soundEngine.playCommandPatchSound();

        commitBlueprint((prev) => {
          const next: WorldBlueprint = JSON.parse(JSON.stringify(prev));
          next.events = [evt, ...next.events].slice(0, 20);

          if (evt.impact?.weatherChange) {
            const w = evt.impact.weatherChange;
            next.environment.weather = w;
            engineRef.current?.setWeather(w);
            soundEngine.startAmbience(w === 'rain' || w === 'storm', Boolean(next.environment.ocean), w === 'storm');
          }
          if (evt.impact?.timeChange) {
            next.environment.timeOfDay = evt.impact.timeChange;
            next.environment.timeClock = evt.timestamp;
            engineRef.current?.setTimeOfDay(evt.impact.timeChange, evt.timestamp);
          }
          if (evt.impact?.speedMultiplier) {
            engineRef.current?.setTransitSpeedMultiplier(evt.impact.speedMultiplier);
          }
          return next;
        });
      }
    } catch (err) {
      console.error('Director event error:', err);
    }
  }, [blueprint, commitBlueprint]);

  // Autonomous World Director Loop (every 85s when enabled and player is exploring)
  useEffect(() => {
    if (!autoDirector || anyModalOpen) return;
    const timer = setInterval(() => {
      handleTriggerDirectorEvent();
    }, 85000);
    return () => clearInterval(timer);
  }, [autoDirector, anyModalOpen, handleTriggerDirectorEvent]);

  // Economy Purchase Handler (persists & activates real 3D upgrades!)
  const handlePurchaseItem = useCallback(
    (item: EconomyItem) => {
      if (credits < item.price || item.owned) return;
      soundEngine.playMissionCompleteFanfare();

      commitBlueprint((prev) => {
        const next: WorldBlueprint = JSON.parse(JSON.stringify(prev));
        next.economy.credits = Math.max(0, (next.economy.credits || 0) - item.price);
        next.economy.items = next.economy.items.map((i) =>
          i.id === item.id ? { ...i, owned: true } : i
        );
        const ownedSet = new Set(next.economy.items.filter((i) => i.owned).map((i) => i.id));
        engineRef.current?.syncUpgrades(ownedSet);
        return next;
      });

      showToast(`Unlocked & Equipped: ${item.name}!`);
    },
    [credits, commitBlueprint, showToast]
  );

  // Remote Mission Complete / Track / Generate
  const handleCompleteMission = useCallback(
    (missionId: string) => {
      commitBlueprint((prev) => {
        const next: WorldBlueprint = JSON.parse(JSON.stringify(prev));
        const m = next.missions.find((x) => x.id === missionId);
        if (!m || m.status === 'completed') return prev;

        m.status = 'completed';
        m.objectives.forEach((o) => (o.completed = true));
        next.economy.credits = (next.economy.credits || 0) + m.rewardCredits;

        soundEngine.playMissionCompleteFanfare();
        confetti({ particleCount: 95, spread: 70, origin: { y: 0.6 } });
        engineRef.current?.syncMissions(next.missions);
        showToast(`Completed "${m.title}" (+${m.rewardCredits} CR)`);
        return next;
      });
    },
    [commitBlueprint, showToast]
  );

  const handleSetActiveMission = useCallback(
    (missionId: string) => {
      commitBlueprint((prev) => {
        const next: WorldBlueprint = JSON.parse(JSON.stringify(prev));
        next.missions.forEach((m) => {
          if (m.status !== 'completed') {
            m.status = m.id === missionId ? 'active' : 'available';
          }
        });
        engineRef.current?.syncMissions(next.missions);
        return next;
      });
      showToast('Mission locked onto HUD tracker.');
    },
    [commitBlueprint, showToast]
  );

  const handleGenerateNewMission = useCallback(async () => {
    const res = await fetch('/api/ai/mission', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ world: blueprint }),
    });
    const data = await res.json();
    if (data.mission) {
      soundEngine.playBeaconScanSound();
      commitBlueprint((prev) => {
        const next: WorldBlueprint = JSON.parse(JSON.stringify(prev));
        next.missions = [data.mission, ...next.missions];
        engineRef.current?.syncMissions(next.missions);
        return next;
      });
      showToast(`New 3D Beacon Deployed: ${data.mission.title}`);
    }
  }, [blueprint, commitBlueprint, showToast]);

  const handleGrantMissionFromNPC = useCallback(
    (mission: MissionData) => {
      commitBlueprint((prev) => {
        const next: WorldBlueprint = JSON.parse(JSON.stringify(prev));
        next.missions = [mission, ...next.missions];
        engineRef.current?.syncMissions(next.missions);
        return next;
      });
    },
    [commitBlueprint]
  );

  const handleResetWorld = useCallback(() => {
    const isPreset = PRESET_WORLDS.some((p) => p.worldId === blueprint.worldId);
    if (isPreset) {
      WorldStorage.deleteWorld(blueprint.worldId);
      const fresh = getPresetById(blueprint.worldId);
      setBlueprint(fresh);
      setUndoStack([]);
      engineRef.current?.rebuildFromBlueprint(fresh);
      const w = fresh.environment.weather;
      soundEngine.startAmbience(w === 'rain' || w === 'storm', Boolean(fresh.environment.ocean), w === 'storm');
      showToast(`Reset "${fresh.worldName}" to factory blueprint.`);
      setIsMatrixOpen(false);
      setIsMenuOpen(false);
    } else {
      showToast('Custom AI worlds can be regenerated anytime from /create!');
    }
  }, [blueprint.worldId, showToast]);

  const telemetrySnapshot = getTelemetry();

  return (
    <div className="relative w-full h-screen overflow-hidden bg-slate-950 font-sans select-none">
      {/* 3D WebGL Canvas */}
      <div ref={containerRef} className="absolute inset-0 cursor-crosshair" />

      {/* Precision HUD */}
      <WorldHUD
        blueprint={blueprint}
        getTelemetry={getTelemetry}
        nearbyNPC={nearbyNPC}
        nearbyBeacon={nearbyBeacon}
        crosshairTarget={crosshairTarget}
        cameraMode={cameraMode}
        isRidingBike={isRidingBike}
        canUndoPatch={undoStack.length > 0}
        statusToast={statusToast}
        credits={credits}
        isMuted={isMuted}
        onToggleMute={toggleMute}
        onOpenEditor={() => setIsEditorOpen(true)}
        onOpenMatrix={() => setIsMatrixOpen(true)}
        onInteract={() => {
          if (!nearbyNPC) return;
          const fresh = blueprint.npcs.find((n) => n.id === nearbyNPC.id) || nearbyNPC;
          setActiveNPC(fresh);
        }}
        onScanBeacon={handleScanBeacon}
        onCycleCamera={() => engineRef.current?.cycleCameraMode()}
        onToggleBike={() => engineRef.current?.toggleCyberBike()}
        onToggleOrbit={() => engineRef.current?.toggleOrbitalVantage()}
        onUndoPatch={handleUndoPatch}
        onOpenMenu={() => setIsMenuOpen(true)}
        onTriggerEvent={handleTriggerDirectorEvent}
      />

      {/* World Director Broadcast */}
      <DirectorBanner event={directorEvent} onDismiss={() => setDirectorEvent(null)} />

      {/* NPC Dialogue & Mission Contract Modal */}
      {activeNPC && (
        <NPCModal
          npc={activeNPC}
          world={blueprint}
          onClose={() => setActiveNPC(null)}
          onGrantMission={handleGrantMissionFromNPC}
          onUpdateNPC={(updated) => {
            setActiveNPC(updated);
            commitBlueprint((prev) => ({
              ...prev,
              npcs: prev.npcs.map((n) => (n.id === updated.id ? updated : n)),
            }));
          }}
        />
      )}

      {/* Spatial Natural Language Editor [T] */}
      {isEditorOpen && (
        <NaturalLanguageEditor
          world={blueprint}
          crosshairTarget={crosshairTarget}
          playerPosition={telemetrySnapshot?.position || [0, 1.72, 24]}
          playerRotation={telemetrySnapshot?.rotation || 0}
          canUndo={undoStack.length > 0}
          onUndo={handleUndoPatch}
          onClose={() => setIsEditorOpen(false)}
          onApplyPatch={handleApplyPatch}
        />
      )}

      {/* World Matrix & Store Modal [TAB] */}
      {isMatrixOpen && (
        <WorldMatrixModal
          blueprint={blueprint}
          credits={credits}
          autoDirector={autoDirector}
          onToggleAutoDirector={() => setAutoDirector((p) => !p)}
          onClose={() => setIsMatrixOpen(false)}
          onPurchaseItem={handlePurchaseItem}
          onActivateItemAction={(itemId) => {
            if (itemId === 'item-bike-license') engineRef.current?.toggleCyberBike();
            if (itemId === 'item-drone-pass') engineRef.current?.toggleOrbitalVantage();
          }}
          onCompleteMission={handleCompleteMission}
          onSetActiveMission={handleSetActiveMission}
          onGenerateNewMission={handleGenerateNewMission}
          onTriggerDirectorEvent={handleTriggerDirectorEvent}
          onResetWorld={handleResetWorld}
        />
      )}

      {/* Pause Menu [ESC] */}
      {isMenuOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in">
          <div className="w-full max-w-md bg-slate-950/95 border border-white/10 rounded-2xl p-6 shadow-2xl space-y-4 text-center">
            <h2 className="text-xl font-black text-white tracking-widest uppercase">
              SIMULATION PAUSED
            </h2>
            <p className="text-xs text-slate-400 font-mono">
              World: {blueprint.worldName} • Credits: {credits} CR
            </p>

            <div className="space-y-2 pt-2">
              <button
                onClick={() => setIsMenuOpen(false)}
                className="w-full py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black font-mono text-sm transition-all"
              >
                RESUME SIMULATION
              </button>

              <button
                onClick={() => {
                  setIsMenuOpen(false);
                  setIsEditorOpen(true);
                }}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-cyan-500/30 text-cyan-300 font-mono text-xs transition-all"
              >
                OPEN REALITY PATCHER [T]
              </button>

              <button
                onClick={() => {
                  setIsMenuOpen(false);
                  setIsMatrixOpen(true);
                }}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-200 font-mono text-xs transition-all"
              >
                OPEN MATRIX, MISSIONS &amp; STORE [TAB]
              </button>

              <button
                onClick={handleResetWorld}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-red-950/40 border border-white/10 hover:border-red-500/30 text-slate-300 hover:text-red-300 font-mono text-xs transition-all"
              >
                RESET WORLD TO FACTORY PRESET
              </button>

              <Link
                href="/gallery"
                className="block w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-300 font-mono text-xs transition-all"
              >
                WORLD GALLERY &amp; ARCHIVES
              </Link>

              <Link
                href="/create"
                className="block w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-300 font-mono text-xs transition-all"
              >
                CREATE NEW WORLD BLUEPRINT
              </Link>

              <Link
                href="/"
                className="block w-full py-2.5 rounded-xl bg-slate-950 hover:bg-slate-900 border border-white/5 text-slate-500 hover:text-slate-300 font-mono text-xs transition-all"
              >
                EXIT TO MAIN HUB
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
