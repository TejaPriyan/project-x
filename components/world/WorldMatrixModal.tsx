'use client';

import React, { useState } from 'react';
import { WorldBlueprint, MissionData, EconomyItem } from '@/types/world';
import { soundEngine } from '@/lib/world/audio';
import {
  X,
  Layers,
  Compass,
  Coins,
  Code,
  Radio,
  CheckCircle,
  Circle,
  Sparkles,
  ShoppingBag,
  Zap,
  Download,
  Copy,
  Check,
  PlusCircle,
  RotateCcw,
} from 'lucide-react';

interface WorldMatrixModalProps {
  blueprint: WorldBlueprint;
  credits: number;
  autoDirector: boolean;
  onToggleAutoDirector: () => void;
  onClose: () => void;
  onPurchaseItem: (item: EconomyItem) => void;
  onActivateItemAction: (itemId: string) => void;
  onCompleteMission: (missionId: string) => void;
  onSetActiveMission: (missionId: string) => void;
  onGenerateNewMission: () => Promise<void>;
  onTriggerDirectorEvent: () => void;
  onResetWorld: () => void;
}

export const WorldMatrixModal: React.FC<WorldMatrixModalProps> = ({
  blueprint,
  credits,
  autoDirector,
  onToggleAutoDirector,
  onClose,
  onPurchaseItem,
  onActivateItemAction,
  onCompleteMission,
  onSetActiveMission,
  onGenerateNewMission,
  onTriggerDirectorEvent,
  onResetWorld,
}) => {
  const [activeTab, setActiveTab] = useState<'missions' | 'economy' | 'director' | 'blueprint'>('missions');
  const [copied, setCopied] = useState(false);
  const [isGeneratingMission, setIsGeneratingMission] = useState(false);

  const handleCopyJson = () => {
    navigator.clipboard.writeText(JSON.stringify(blueprint, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(blueprint, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `${blueprint.worldName.toLowerCase().replace(/\s+/g, '_')}_blueprint.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleNewMissionClick = async () => {
    if (isGeneratingMission) return;
    setIsGeneratingMission(true);
    soundEngine.playInteractBlip();
    try {
      await onGenerateNewMission();
    } finally {
      setIsGeneratingMission(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in">
      <div className="relative w-full max-w-4xl bg-slate-950/95 border border-cyan-500/30 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-white/10 bg-slate-900/80">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-cyan-950 flex items-center justify-center border border-cyan-500/30 text-cyan-400">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-base font-bold text-white tracking-wide">
                  WORLD MATRIX TERMINAL
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-cyan-950 text-cyan-300 border border-cyan-800">
                  {blueprint.worldName}
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono">
                3D Beacon Contracts • Working Augmentations • Autonomous World Director
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-amber-950/40 border border-amber-500/30 text-amber-300 font-mono text-xs">
              <Coins className="w-4 h-4 text-amber-400" />
              <span className="font-bold">{credits} CREDITS</span>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap items-center gap-1 p-2 bg-slate-900/50 border-b border-white/5 font-mono text-xs">
          <button
            onClick={() => setActiveTab('missions')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all ${
              activeTab === 'missions'
                ? 'bg-cyan-600/20 text-cyan-300 border border-cyan-500/40 font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Compass className="w-4 h-4" />
            <span>AI MISSIONS ({blueprint.missions.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('economy')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all ${
              activeTab === 'economy'
                ? 'bg-cyan-600/20 text-cyan-300 border border-cyan-500/40 font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>ECONOMY &amp; UPGRADES</span>
          </button>

          <button
            onClick={() => setActiveTab('director')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all ${
              activeTab === 'director'
                ? 'bg-cyan-600/20 text-cyan-300 border border-cyan-500/40 font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Radio className="w-4 h-4" />
            <span>WORLD DIRECTOR</span>
          </button>

          <button
            onClick={() => setActiveTab('blueprint')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all ${
              activeTab === 'blueprint'
                ? 'bg-cyan-600/20 text-cyan-300 border border-cyan-500/40 font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Code className="w-4 h-4" />
            <span>SCHEMA &amp; HISTORY</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {/* 1. MISSIONS TAB */}
          {activeTab === 'missions' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-mono text-slate-400">
                  WALK TO GLOWING 3D BEACONS &amp; PRESS [E], OR GENERATE NEW PROCEDURAL CONTRACTS:
                </span>
                <button
                  onClick={handleNewMissionClick}
                  disabled={isGeneratingMission}
                  className="flex items-center space-x-1.5 px-3.5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-mono text-xs font-bold shadow transition-all"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>{isGeneratingMission ? 'SYNTHESIZING...' : 'GENERATE AI MISSION'}</span>
                </button>
              </div>

              <div className="space-y-3">
                {blueprint.missions.map((mission: MissionData) => (
                  <div
                    key={mission.id}
                    className={`p-4 rounded-xl bg-slate-900/70 border transition-all space-y-3 ${
                      mission.status === 'active'
                        ? 'border-cyan-500/50 shadow-lg shadow-cyan-950/20'
                        : 'border-white/10 hover:border-cyan-500/30'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-white tracking-wide">{mission.title}</h3>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-mono ${
                              mission.status === 'completed'
                                ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                                : mission.status === 'active'
                                ? 'bg-cyan-950 text-cyan-300 border border-cyan-700'
                                : 'bg-amber-950 text-amber-300 border border-amber-800'
                            }`}
                          >
                            {mission.status.toUpperCase()}
                          </span>
                          {mission.issuerNpcName && (
                            <span className="text-[10px] font-mono text-slate-400">
                              Issuer: {mission.issuerNpcName}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-300 mt-1">{mission.description}</p>
                      </div>

                      <div className="flex items-center space-x-1 px-3 py-1 rounded bg-amber-950/40 border border-amber-500/30 text-amber-300 font-mono text-xs flex-shrink-0">
                        <Coins className="w-3.5 h-3.5" />
                        <span>+{mission.rewardCredits} CR</span>
                      </div>
                    </div>

                    {/* Objectives */}
                    <div className="space-y-2 pt-2 border-t border-white/5">
                      {mission.objectives.map((obj) => (
                        <div
                          key={obj.id}
                          className="flex items-center justify-between text-xs text-slate-300 font-mono"
                        >
                          <div className="flex items-center space-x-2">
                            {obj.completed || mission.status === 'completed' ? (
                              <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                            ) : (
                              <Circle className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                            )}
                            <span className={obj.completed || mission.status === 'completed' ? 'line-through text-slate-500' : ''}>
                              {obj.text}
                            </span>
                          </div>
                          {obj.targetLocation && !obj.completed && (
                            <span className="text-[10px] text-cyan-400">
                              [{obj.targetLocation[0]}, {obj.targetLocation[2]}]
                            </span>
                          )}
                        </div>
                      ))}
                    </div>

                    {mission.status !== 'completed' && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {mission.status !== 'active' && (
                          <button
                            onClick={() => onSetActiveMission(mission.id)}
                            className="px-4 py-2 rounded-lg bg-cyan-950 hover:bg-cyan-900 border border-cyan-500/40 text-cyan-300 font-mono text-xs font-bold transition-all"
                          >
                            TRACK ON HUD
                          </button>
                        )}
                        <button
                          onClick={() => onCompleteMission(mission.id)}
                          className="flex-1 py-2 rounded-lg bg-emerald-600/90 hover:bg-emerald-500 text-slate-950 font-bold font-mono text-xs shadow transition-all flex items-center justify-center space-x-2"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>REMOTE OVERRIDE &amp; CLAIM +{mission.rewardCredits} CR</span>
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 2. ECONOMY STORE TAB */}
          {activeTab === 'economy' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-slate-400">
                  REAL GAMEPLAY UPGRADES (PERSISTENT ACROSS SESSIONS):
                </span>
                <span className="text-xs font-mono text-amber-400 font-bold">
                  Balance: {credits} CR
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {blueprint.economy.items.map((item) => {
                  const isOwned = Boolean(item.owned);
                  const canActivate =
                    isOwned && (item.id === 'item-bike-license' || item.id === 'item-drone-pass');

                  return (
                    <div
                      key={item.id}
                      className={`p-4 rounded-xl bg-slate-900/70 border flex flex-col justify-between space-y-3 transition-all ${
                        isOwned ? 'border-emerald-500/35' : 'border-white/10 hover:border-cyan-500/30'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between">
                          <div>
                            <h4 className="text-sm font-bold text-white">{item.name}</h4>
                            <span className="text-[10px] font-mono text-cyan-400 uppercase">
                              {item.category}
                            </span>
                          </div>
                          <div className="flex items-center space-x-1 text-xs font-mono text-amber-300">
                            <Coins className="w-3.5 h-3.5" />
                            <span>{item.price} CR</span>
                          </div>
                        </div>
                        <p className="text-xs text-slate-300 mt-2">{item.description}</p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => onPurchaseItem(item)}
                          disabled={isOwned || credits < item.price}
                          className={`flex-1 py-2 rounded-lg font-mono text-xs font-bold transition-all ${
                            isOwned
                              ? 'bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 cursor-default'
                              : credits < item.price
                              ? 'bg-slate-800 text-slate-500 opacity-60'
                              : 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 shadow'
                          }`}
                        >
                          {isOwned ? '✓ EQUIPPED & ACTIVE' : `UNLOCK FOR ${item.price} CR`}
                        </button>

                        {canActivate && (
                          <button
                            onClick={() => {
                              onActivateItemAction(item.id);
                              onClose();
                            }}
                            className="px-3 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-mono text-xs font-black transition-all"
                          >
                            {item.id === 'item-bike-license' ? 'RIDE [F]' : 'ORBIT [O]'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. WORLD DIRECTOR TAB */}
          {activeTab === 'director' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-purple-950/20 border border-purple-500/30">
                <div>
                  <div className="text-xs font-mono font-bold text-purple-200 uppercase">
                    AUTONOMOUS AI WORLD DIRECTOR
                  </div>
                  <div className="text-[11px] font-mono text-slate-400">
                    Automatically observes world telemetry and injects dynamic storms, festivals &amp; transit surges
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={onToggleAutoDirector}
                    className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold border transition-all ${
                      autoDirector
                        ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-300'
                        : 'bg-slate-900 border-white/10 text-slate-400'
                    }`}
                  >
                    AUTO: {autoDirector ? 'ON' : 'OFF'}
                  </button>

                  <button
                    onClick={onTriggerDirectorEvent}
                    className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-mono text-xs font-semibold shadow transition-all"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>INJECT LIVE EVENT</span>
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {blueprint.events.map((evt) => (
                  <div
                    key={evt.id}
                    className="p-4 rounded-xl bg-slate-900/70 border border-purple-500/25 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span className="w-2 h-2 rounded-full bg-purple-400 animate-pulse"></span>
                        <h4 className="text-sm font-bold text-purple-200">{evt.title}</h4>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-900/60 text-purple-300 border border-purple-700">
                          {evt.category.toUpperCase()}
                        </span>
                      </div>
                      <span className="text-xs font-mono text-slate-400">{evt.timestamp}</span>
                    </div>
                    <p className="text-xs text-slate-300">{evt.description}</p>
                    {evt.impact && (
                      <div className="p-2.5 rounded bg-slate-950/60 border border-white/5 text-[11px] font-mono text-cyan-300 flex flex-wrap gap-3">
                        <span>Effect: {evt.impact.specialAtmosphere || 'Atmospheric shift'}</span>
                        {evt.impact.weatherChange && <span>• Weather &rarr; {evt.impact.weatherChange.toUpperCase()}</span>}
                        {evt.impact.timeChange && <span>• Time &rarr; {evt.impact.timeChange.toUpperCase()}</span>}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. BLUEPRINT & PATCH HISTORY TAB */}
          {activeTab === 'blueprint' && (
            <div className="space-y-4">
              {blueprint.patchHistory && blueprint.patchHistory.length > 0 && (
                <div className="p-3.5 rounded-xl bg-cyan-950/20 border border-cyan-500/25 space-y-2">
                  <div className="text-xs font-mono font-bold text-cyan-300 uppercase">
                    APPLIED REALITY PATCH LOG ({blueprint.patchHistory.length})
                  </div>
                  <div className="space-y-1 max-h-28 overflow-y-auto text-[11px] font-mono text-slate-300">
                    {blueprint.patchHistory.map((p, idx) => (
                      <div key={p.id || idx} className="flex items-center justify-between">
                        <span>• {p.description}</span>
                        <span className="text-slate-500">{p.timestamp || ''}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-mono text-slate-400">
                  DETERMINISTIC WORLD BLUEPRINT JSON:
                </span>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={onResetWorld}
                    className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-red-950/40 hover:bg-red-900/50 border border-red-500/30 text-xs font-mono text-red-300"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>FACTORY RESET</span>
                  </button>
                  <button
                    onClick={handleCopyJson}
                    className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/10 text-xs font-mono text-slate-300"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'COPIED' : 'COPY JSON'}</span>
                  </button>
                  <button
                    onClick={handleDownloadJson}
                    className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-cyan-600/30 hover:bg-cyan-600/50 border border-cyan-500/40 text-xs font-mono text-cyan-300"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>EXPORT</span>
                  </button>
                </div>
              </div>

              <pre className="p-4 rounded-xl bg-slate-950 border border-white/10 text-xs font-mono text-cyan-300 overflow-x-auto max-h-[42vh] leading-relaxed">
                {JSON.stringify(blueprint, null, 2)}
              </pre>
            </div>
          )}
        </div>

        <div className="p-3 bg-slate-900/60 border-t border-white/10 flex items-center justify-between text-[11px] font-mono text-slate-400">
          <span>PROJECT X PERSISTENT STATE ENGINE</span>
          <span>PRESS ESC OR TAB TO CLOSE</span>
        </div>
      </div>
    </div>
  );
};
