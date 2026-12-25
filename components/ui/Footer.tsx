import React from 'react';
import Link from 'next/link';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-white/10 bg-slate-950 py-12 text-slate-400 font-mono text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center space-x-3">
          <div className="w-7 h-7 rounded-lg bg-cyan-500 flex items-center justify-center text-slate-950 font-black text-sm">
            X
          </div>
          <div>
            <span className="text-white font-bold tracking-wider">PROJECT X</span>
            <span className="text-slate-500 block text-[10px]">AI THAT BUILDS WORLDS</span>
          </div>
        </div>

        <div className="flex items-center space-x-6 text-slate-400">
          <Link href="/create" className="hover:text-cyan-400 transition-colors">
            CREATE
          </Link>
          <Link href="/gallery" className="hover:text-cyan-400 transition-colors">
            WORLDS
          </Link>
          <Link href="/world/neon-coast" className="hover:text-cyan-400 transition-colors">
            DEMO
          </Link>
          <a
            href="#how-it-works"
            className="hover:text-cyan-400 transition-colors"
          >
            ARCHITECTURE
          </a>
        </div>

        <div className="text-[11px] text-slate-500">
          Deterministic 3D Engine • Natural Language Patching • Zero-Latency Fallback
        </div>
      </div>
    </footer>
  );
};
