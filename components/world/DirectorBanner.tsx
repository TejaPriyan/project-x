'use client';

import React, { useEffect, useState } from 'react';
import { WorldEvent } from '@/types/world';
import { Radio, AlertTriangle, Sparkles, X } from 'lucide-react';

interface DirectorBannerProps {
  event: WorldEvent | null;
  onDismiss: () => void;
}

export const DirectorBanner: React.FC<DirectorBannerProps> = ({ event, onDismiss }) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (event) {
      setVisible(true);
      const timer = setTimeout(() => {
        setVisible(false);
        onDismiss();
      }, 9000);
      return () => clearTimeout(timer);
    }
  }, [event, onDismiss]);

  if (!event || !visible) return null;

  return (
    <div className="absolute top-20 left-1/2 -translate-x-1/2 z-30 w-full max-w-xl px-4 pointer-events-auto transition-all animate-in fade-in slide-in-from-top-4 duration-500">
      <div className="p-3.5 rounded-xl bg-slate-950/90 border border-purple-500/50 text-white shadow-2xl backdrop-blur-md flex items-start space-x-3">
        <div className="w-8 h-8 rounded-lg bg-purple-950/80 border border-purple-500/40 flex items-center justify-center flex-shrink-0 text-purple-400">
          <Radio className="w-4 h-4 animate-pulse" />
        </div>

        <div className="flex-1 pr-2">
          <div className="flex items-center space-x-2">
            <span className="text-[10px] font-mono tracking-widest text-purple-400 uppercase font-bold">
              AI WORLD DIRECTOR BROADCAST
            </span>
            <span className="text-slate-600">•</span>
            <span className="text-[10px] font-mono text-slate-400">{event.timestamp}</span>
          </div>

          <h3 className="text-sm font-bold text-white mt-0.5 tracking-wide">
            {event.title}
          </h3>

          <p className="text-xs text-slate-300 mt-1 leading-snug">
            {event.description}
          </p>

          {event.impact && event.impact.specialAtmosphere && (
            <div className="mt-2 text-[11px] font-mono text-cyan-300 flex items-center space-x-1.5">
              <Sparkles className="w-3 h-3 text-cyan-400" />
              <span>World Effect: {event.impact.specialAtmosphere}</span>
            </div>
          )}
        </div>

        <button
          onClick={() => {
            setVisible(false);
            onDismiss();
          }}
          className="text-slate-400 hover:text-white p-1 rounded transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
