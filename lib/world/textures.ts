// PROJECT X — Procedural Offscreen-Canvas PBR Texture Synthesizer
// Generates crisp lit skyscraper window grids, temple stone carvings, roads, and ground maps

import * as THREE from 'three';
import { BuildingData } from '@/types/world';

function seededRand(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export interface BuildingTexturePair {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
}

export function createBuildingFacadeTextures(
  b: BuildingData,
  disposables: THREE.Texture[]
): BuildingTexturePair {
  const width = 256;
  const height = 512;

  const diffCanvas = document.createElement('canvas');
  diffCanvas.width = width;
  diffCanvas.height = height;
  const dCtx = diffCanvas.getContext('2d')!;

  const emisCanvas = document.createElement('canvas');
  emisCanvas.width = width;
  emisCanvas.height = height;
  const eCtx = emisCanvas.getContext('2d')!;

  const rand = seededRand(hashString(b.id + (b.name || '')));

  // Base structural fill
  dCtx.fillStyle = b.color || '#0f172a';
  dCtx.fillRect(0, 0, width, height);

  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, width, height);

  // Subtle horizontal structural floor ribs
  const floors = Math.max(4, Math.min(36, Math.round(b.size[1] / 1.8)));
  const cols = Math.max(4, Math.min(12, Math.round(b.size[0] / 1.6)));
  const rowH = height / floors;
  const colW = width / cols;

  if (b.type === 'indian_temple') {
    // Carved sandstone / Dravidian horizontal friezes + glowing golden mandala slits
    for (let r = 0; r < floors; r++) {
      const y = r * rowH;
      dCtx.fillStyle = r % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.18)';
      dCtx.fillRect(0, y, width, rowH * 0.35);

      if (r % 3 === 1) {
        eCtx.fillStyle = b.accentColor || '#fbbf24';
        eCtx.globalAlpha = 0.75;
        eCtx.fillRect(12, y + rowH * 0.4, width - 24, 3);
        eCtx.globalAlpha = 1;
      }

      for (let c = 0; c < cols; c++) {
        if (rand() > 0.45) {
          const wx = c * colW + colW * 0.28;
          const wy = y + rowH * 0.45;
          const ww = colW * 0.44;
          const wh = rowH * 0.42;
          dCtx.fillStyle = b.accentColor || '#fbbf24';
          dCtx.fillRect(wx, wy, ww, wh);
          eCtx.fillStyle = b.accentColor || '#fbbf24';
          eCtx.fillRect(wx, wy, ww, wh);
        }
      }
    }
  } else {
    // Modern / Cyberpunk architectural curtain-wall & lit apartment/office windows
    for (let r = 0; r < floors; r++) {
      const y = r * rowH;
      // Spandrel band
      dCtx.fillStyle = 'rgba(0, 0, 0, 0.32)';
      dCtx.fillRect(0, y, width, Math.max(2, rowH * 0.22));

      const isPenthouse = r === 0 || r === 1;
      for (let c = 0; c < cols; c++) {
        const padX = colW * 0.18;
        const padY = rowH * 0.26;
        const wx = c * colW + padX;
        const wy = y + padY;
        const ww = Math.max(3, colW - padX * 2);
        const wh = Math.max(3, rowH - padY * 1.45);

        const litRoll = rand();
        if (isPenthouse || litRoll > 0.38) {
          // Vary between accent neon, warm interior tungsten, and cool sky glass
          let winCol = b.accentColor || '#00f0ff';
          let alpha = 0.85;
          if (!isPenthouse && litRoll < 0.62) {
            winCol = '#fde68a'; // warm apartment/office light
            alpha = 0.65;
          } else if (!isPenthouse && litRoll < 0.78) {
            winCol = '#bae6fd'; // cool monitor glow
            alpha = 0.55;
          }

          dCtx.fillStyle = winCol;
          dCtx.globalAlpha = alpha * 0.8;
          dCtx.fillRect(wx, wy, ww, wh);
          dCtx.globalAlpha = 1;

          eCtx.fillStyle = winCol;
          eCtx.globalAlpha = alpha;
          eCtx.fillRect(wx, wy, ww, wh);
          eCtx.globalAlpha = 1;
        } else {
          // Dark reflective window pane
          dCtx.fillStyle = 'rgba(15, 23, 42, 0.85)';
          dCtx.fillRect(wx, wy, ww, wh);
        }
      }
    }

    // Vertical corner neon trim strips
    eCtx.fillStyle = b.accentColor || '#00f0ff';
    eCtx.fillRect(0, 0, 5, height);
    eCtx.fillRect(width - 5, 0, 5, height);
  }

  const map = new THREE.CanvasTexture(diffCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;

  const emissiveMap = new THREE.CanvasTexture(emisCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.needsUpdate = true;

  disposables.push(map, emissiveMap);
  return { map, emissiveMap };
}

export function createGroundGridTexture(
  groundColor: string,
  biome: string,
  disposables: THREE.Texture[]
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = groundColor || '#141923';
  ctx.fillRect(0, 0, size, size);

  const rand = seededRand(hashString(groundColor + biome));

  // Micro surface grain
  for (let i = 0; i < 2400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1 + rand() * 2.5;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(x, y, r, r);
  }

  // Subtle architectural / tactical ground grid
  if (biome !== 'desert' && biome !== 'forest') {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.lineWidth = 2;
    const step = 64;
    for (let p = 0; p <= size; p += step) {
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  disposables.push(tex);
  return tex;
}

export function createRoadSurfaceTexture(lanes: number, disposables: THREE.Texture[]): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Dark asphalt base
  ctx.fillStyle = '#111622';
  ctx.fillRect(0, 0, w, h);

  // Outer glowing shoulder lines
  ctx.fillStyle = '#00f0ff';
  ctx.fillRect(0, 8, w, 6);
  ctx.fillRect(0, h - 14, w, 6);

  // Center double amber/cyan divider
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, h / 2 - 5, w, 3);
  ctx.fillRect(0, h / 2 + 2, w, 3);

  // Dashed lane lines
  if (lanes >= 3) {
    ctx.fillStyle = 'rgba(226, 232, 240, 0.55)';
    for (let x = 16; x < w; x += 64) {
      ctx.fillRect(x, h * 0.25 - 2, 34, 4);
      ctx.fillRect(x, h * 0.75 - 2, 34, 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(12, 1);
  disposables.push(tex);
  return tex;
}
