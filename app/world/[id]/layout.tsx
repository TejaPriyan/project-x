import type { ReactNode } from 'react';
import { PRESET_WORLDS } from '@/lib/world/presets';

export function generateStaticParams() {
  return PRESET_WORLDS.map((w) => ({ id: w.worldId }));
}

export default function WorldLayout({ children }: { children: ReactNode }) {
  return children;
}
