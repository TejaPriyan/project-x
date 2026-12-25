'use client';

import React, { useEffect, useRef } from 'react';
import { WorldBlueprint } from '@/types/world';
import { LivePlayerTelemetry } from '@/lib/world/engine';

interface MinimapProps {
  blueprint: WorldBlueprint;
  getTelemetry: () => LivePlayerTelemetry | null;
}

export const Minimap: React.FC<MinimapProps> = ({ blueprint, getTelemetry }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const coordsRef = useRef<HTMLDivElement>(null);
  const blueprintRef = useRef<WorldBlueprint>(blueprint);
  blueprintRef.current = blueprint;

  useEffect(() => {
    let rafId: number;
    let lastDraw = 0;

    const draw = (now: number) => {
      rafId = requestAnimationFrame(draw);
      // 30 FPS radar refresh is silky smooth & ultra-lightweight
      if (now - lastDraw < 33) return;
      lastDraw = now;

      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const bp = blueprintRef.current;
      const telemetry = getTelemetry();
      const playerPos = telemetry ? telemetry.position : [0, 1.7, 24];
      const playerRot = telemetry ? telemetry.rotation : 0;

      if (coordsRef.current) {
        coordsRef.current.textContent = `${Math.round(playerPos[0])}, ${Math.round(playerPos[2])}`;
      }

      const width = canvas.width;
      const height = canvas.height;
      const scale = width / (bp.terrain?.size || 260);
      const centerX = width / 2;
      const centerY = height / 2;

      // Clear background
      ctx.fillStyle = 'rgba(6, 10, 18, 0.92)';
      ctx.fillRect(0, 0, width, height);

      // Subtle Radar Grid
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.06)';
      ctx.lineWidth = 1;
      for (let x = 0; x < width; x += 22) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += 22) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Ocean zone
      if (bp.environment.ocean) {
        ctx.fillStyle = 'rgba(8, 145, 178, 0.28)';
        const oceanY = centerY + 44 * scale;
        ctx.fillRect(0, oceanY, width, height - oceanY);
      }

      // Roads
      bp.roads.forEach((road) => {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
        ctx.lineWidth = Math.max(1.5, road.lanes * 1.3);
        ctx.beginPath();
        ctx.moveTo(centerX + road.start[0] * scale, centerY + road.start[2] * scale);
        ctx.lineTo(centerX + road.end[0] * scale, centerY + road.end[2] * scale);
        ctx.stroke();
      });

      // Buildings
      bp.buildings.forEach((b) => {
        const bx = centerX + b.position[0] * scale;
        const by = centerY + b.position[2] * scale;
        const bw = Math.max(4, b.size[0] * scale);
        const bd = Math.max(4, b.size[2] * scale);

        ctx.fillStyle = b.accentColor || '#38bdf8';
        ctx.globalAlpha = 0.5;
        ctx.fillRect(bx - bw / 2, by - bd / 2, bw, bd);
        ctx.globalAlpha = 1.0;
        ctx.strokeStyle = b.accentColor || '#00f0ff';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx - bw / 2, by - bd / 2, bw, bd);
      });

      // Animated Pulsing Mission Beacons
      const pulse = 5 + Math.sin(now * 0.005) * 3.5;
      bp.missions.forEach((m) => {
        if (m.status === 'available' || m.status === 'active') {
          const nextObj = m.objectives.find((o) => !o.completed && o.targetLocation);
          if (nextObj?.targetLocation) {
            const mx = centerX + nextObj.targetLocation[0] * scale;
            const my = centerY + nextObj.targetLocation[2] * scale;

            ctx.fillStyle = '#00f0ff';
            ctx.beginPath();
            ctx.arc(mx, my, 3.5, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = 'rgba(0, 240, 255, 0.65)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(mx, my, pulse, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      });

      // NPCs
      bp.npcs.forEach((npc) => {
        const nx = centerX + npc.position[0] * scale;
        const ny = centerY + npc.position[2] * scale;
        ctx.fillStyle = npc.color || '#f59e0b';
        ctx.beginPath();
        ctx.arc(nx, ny, 3.2, 0, Math.PI * 2);
        ctx.fill();
      });

      // Player Vision Cone & Arrow
      const px = centerX + playerPos[0] * scale;
      const py = centerY + playerPos[2] * scale;

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(-playerRot);

      ctx.fillStyle = 'rgba(0, 240, 255, 0.16)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 22, -Math.PI / 4 - Math.PI / 2, Math.PI / 4 - Math.PI / 2);
      ctx.fill();

      ctx.fillStyle = telemetry?.isRidingBike ? '#10b981' : '#00f0ff';
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(4.5, 5);
      ctx.lineTo(-4.5, 5);
      ctx.closePath();
      ctx.fill();

      ctx.restore();

      ctx.strokeStyle = 'rgba(0, 240, 255, 0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(0, 0, width, height);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [getTelemetry]);

  return (
    <div className="relative rounded-xl overflow-hidden border border-cyan-500/30 bg-slate-950/85 shadow-2xl backdrop-blur-md">
      <div className="absolute top-1.5 left-2 flex items-center space-x-1.5 z-10 pointer-events-none">
        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse"></span>
        <span className="text-[10px] font-mono tracking-wider text-cyan-300 font-semibold">TACTICAL RADAR</span>
      </div>
      <canvas ref={canvasRef} width={176} height={176} className="w-44 h-44 block" />
      <div
        ref={coordsRef}
        className="absolute bottom-1 right-2 text-[9px] font-mono text-slate-400 pointer-events-none"
      >
        0, 24
      </div>
    </div>
  );
};
