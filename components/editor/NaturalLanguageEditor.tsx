'use client';

import React, { useState } from 'react';
import { WorldBlueprint, WorldPatch, CrosshairTarget } from '@/types/world';
import { soundEngine } from '@/lib/world/audio';
import {
  X,
  Terminal,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Wand2,
  Crosshair,
  Undo2,
} from 'lucide-react';

interface NaturalLanguageEditorProps {
  world: WorldBlueprint;
  crosshairTarget: CrosshairTarget | null;
  playerPosition: [number, number, number];
  playerRotation: number;
  canUndo: boolean;
  onUndo: () => void;
  onClose: () => void;
  onApplyPatch: (patch: WorldPatch) => void;
}

export const NaturalLanguageEditor: React.FC<NaturalLanguageEditorProps> = ({
  world,
  crosshairTarget,
  playerPosition,
  playerRotation,
  canUndo,
  onUndo,
  onClose,
  onApplyPatch,
}) => {
  const [command, setCommand] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [recentPatch, setRecentPatch] = useState<WorldPatch | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const hasTargetedBuilding = crosshairTarget?.type === 'building';

  const suggestionPrompts = hasTargetedBuilding
    ? [
        'Turn this building into a gold temple.',
        'Turn this building into a nightclub.',
        'Make this building taller.',
        'Paint this building purple.',
        'Delete this building.',
        'Trigger a monsoon lightning storm.',
        'Make it starlit midnight.',
        'Add 12 flying taxis.',
      ]
    : [
        'Add a giant stadium.',
        'Make it sunset.',
        'Trigger a monsoon storm.',
        'Add 12 cars and cyber-bikes.',
        'Remove the rain.',
        'Build a golden Vedic temple.',
        'Create huge mountains behind the city.',
        'Spawn a new citizen NPC.',
      ];

  const handleExecute = async (overrideCmd?: string) => {
    const text = (overrideCmd || command).trim();
    if (!text || isProcessing) return;

    setIsProcessing(true);
    setErrorMsg(null);
    soundEngine.playInteractBlip();

    try {
      const res = await fetch('/api/ai/command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          world,
          command: text,
          context: {
            crosshairTarget,
            playerPosition,
            playerRotation,
          },
        }),
      });

      const data = await res.json();
      if (!data.patch) {
        throw new Error(data.error || 'Failed to generate world patch');
      }

      setRecentPatch(data.patch);
      soundEngine.playCommandPatchSound();
      onApplyPatch(data.patch);
      setCommand('');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to execute natural language world patch';
      setErrorMsg(msg);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-in">
      <div className="relative w-full max-w-2xl bg-slate-950/95 border border-cyan-500/40 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-white/10 bg-slate-900/80">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-cyan-950 flex items-center justify-center border border-cyan-700/50">
              <Terminal className="w-4 h-4 text-cyan-400" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-sm font-bold text-white tracking-wide uppercase font-mono">
                  NATURAL LANGUAGE REALITY PATCHER
                </h2>
                <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-cyan-900/60 text-cyan-300 border border-cyan-700">
                  ZERO-KEY SPATIAL V3
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-mono">
                Live non-destructive mutation for &ldquo;{world.worldName}&rdquo;
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {canUndo && (
              <button
                onClick={onUndo}
                className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-amber-950/50 hover:bg-amber-900/60 border border-amber-500/40 text-amber-300 text-xs font-mono transition-colors"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span>UNDO LAST</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Crosshair Target Context Banner */}
        <div className="px-5 pt-4">
          {crosshairTarget?.type === 'building' ? (
            <div className="px-3.5 py-2 rounded-xl bg-cyan-950/40 border border-cyan-500/35 flex items-center justify-between text-xs font-mono">
              <div className="flex items-center space-x-2 text-cyan-200">
                <Crosshair className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                <span>
                  Crosshair Locked: <strong className="text-white">{crosshairTarget.name}</strong> ({crosshairTarget.distance}m)
                </span>
              </div>
              <span className="text-[10px] text-cyan-400 uppercase">Spatial Target Ready</span>
            </div>
          ) : (
            <div className="px-3.5 py-2 rounded-xl bg-slate-900/60 border border-white/5 text-[11px] font-mono text-slate-400">
              Tip: Aim your crosshair at any building before pressing <strong className="text-cyan-300">[T]</strong> to transform, recolor, resize, or delete that exact structure!
            </div>
          )}
        </div>

        {/* Input Box */}
        <div className="p-5 space-y-4">
          <div className="relative">
            <textarea
              autoFocus
              value={command}
              onChange={(e) => setCommand(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleExecute();
                }
              }}
              placeholder="Describe any change... (e.g. 'Turn this building into a gold temple', 'Make it midnight', 'Trigger a storm', 'Spawn a citizen', 'Add 15 flying taxis')"
              rows={3}
              className="w-full bg-slate-900/90 border border-cyan-500/30 focus:border-cyan-400 rounded-xl p-4 pb-12 text-sm text-white placeholder-slate-500 outline-none font-mono resize-none transition-all shadow-inner"
              disabled={isProcessing}
            />

            <button
              onClick={() => handleExecute()}
              disabled={!command.trim() || isProcessing}
              className="absolute bottom-3 right-3 flex items-center space-x-1.5 px-4 py-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:opacity-40 text-slate-950 font-mono font-bold text-xs shadow-lg transition-all"
            >
              <Wand2 className="w-3.5 h-3.5 text-slate-950" />
              <span>{isProcessing ? 'APPLYING...' : 'EXECUTE PATCH'}</span>
            </button>
          </div>

          {/* Rapid Suggestions */}
          <div>
            <div className="flex items-center space-x-1.5 text-[11px] font-mono text-slate-400 mb-2">
              <Sparkles className="w-3 h-3 text-cyan-400" />
              <span>{hasTargetedBuilding ? 'TARGETED & GLOBAL PROMPTS:' : 'RAPID PATCH PROMPTS:'}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {suggestionPrompts.map((p, idx) => (
                <button
                  key={idx}
                  onClick={() => handleExecute(p)}
                  disabled={isProcessing}
                  className="flex items-center justify-between text-left p-2.5 rounded-lg bg-slate-900/60 hover:bg-cyan-950/40 border border-white/5 hover:border-cyan-500/30 text-xs font-mono text-slate-300 hover:text-cyan-200 transition-all group"
                >
                  <span className="truncate mr-2">&ldquo;{p}&rdquo;</span>
                  <ArrowRight className="w-3 h-3 text-slate-500 group-hover:text-cyan-400 transition-transform group-hover:translate-x-0.5 flex-shrink-0" />
                </button>
              ))}
            </div>
          </div>

          {recentPatch && (
            <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40 flex items-start space-x-3 text-xs font-mono text-emerald-300">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
              <div>
                <span className="font-bold uppercase">Patch Applied &amp; Auto-Saved:</span>
                <p className="text-emerald-200 mt-0.5">{recentPatch.description}</p>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-950/40 border border-red-500/40 flex items-start space-x-3 text-xs font-mono text-red-300">
              <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        <div className="p-3 bg-slate-900/60 border-t border-white/10 flex items-center justify-between text-[11px] font-mono text-slate-400">
          <span>Auto-persisted • Undo anytime with Ctrl+Z</span>
          <span className="text-slate-500">PRESS ESC TO CLOSE</span>
        </div>
      </div>
    </div>
  );
};
