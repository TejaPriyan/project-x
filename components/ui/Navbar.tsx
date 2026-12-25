'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Sparkles, Globe, PlusCircle, Compass, Terminal } from 'lucide-react';

export const Navbar: React.FC = () => {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/10 bg-slate-950/80 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto flex h-16 items-center justify-between px-4 sm:px-6">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center space-x-3 group">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-slate-950 font-black text-lg shadow-lg group-hover:scale-105 transition-transform">
            X
          </div>
          <div>
            <span className="text-sm font-black tracking-widest text-white font-mono uppercase block">
              PROJECT X
            </span>
            <span className="text-[10px] font-mono tracking-wider text-cyan-400 block -mt-0.5">
              AI WORLD SIMULATOR
            </span>
          </div>
        </Link>

        {/* Navigation Links */}
        <nav className="hidden md:flex items-center space-x-1 font-mono text-xs">
          <Link
            href="/"
            className={`px-3.5 py-2 rounded-lg transition-colors ${
              pathname === '/' ? 'text-cyan-400 bg-white/5 font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            HOME
          </Link>
          <Link
            href="/create"
            className={`px-3.5 py-2 rounded-lg transition-colors flex items-center space-x-1.5 ${
              pathname === '/create' ? 'text-cyan-400 bg-white/5 font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>CREATE WORLD</span>
          </Link>
          <Link
            href="/gallery"
            className={`px-3.5 py-2 rounded-lg transition-colors flex items-center space-x-1.5 ${
              pathname === '/gallery' ? 'text-cyan-400 bg-white/5 font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>GALLERY</span>
          </Link>
          <Link
            href="/world/neon-coast"
            className={`px-3.5 py-2 rounded-lg transition-colors flex items-center space-x-1.5 ${
              pathname.startsWith('/world') ? 'text-cyan-400 bg-white/5 font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>PLAY DEMO</span>
          </Link>
        </nav>

        {/* CTA Button */}
        <div className="flex items-center space-x-3">
          <div className="hidden sm:flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-cyan-950/70 border border-cyan-500/30 text-[10px] font-mono text-cyan-300">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse"></span>
            <span>AI ENGINE ACTIVE</span>
          </div>

          <Link
            href="/create"
            className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold font-mono text-xs shadow-lg transition-all"
          >
            <Sparkles className="w-3.5 h-3.5 text-slate-950" />
            <span>GENERATE</span>
          </Link>
        </div>
      </div>
    </header>
  );
};
