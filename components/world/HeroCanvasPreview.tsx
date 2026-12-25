'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

export const HeroCanvasPreview: React.FC = () => {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Scene & Camera
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070b14);
    scene.fog = new THREE.FogExp2(0x070b14, 0.009);

    const camera = new THREE.PerspectiveCamera(
      55,
      container.clientWidth / (container.clientHeight || 1),
      0.1,
      600
    );
    camera.position.set(0, 18, 55);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    container.appendChild(renderer.domElement);

    // Lights
    const amb = new THREE.AmbientLight(0xffaa44, 0.6);
    scene.add(amb);

    const dirLight = new THREE.DirectionalLight(0x00f0ff, 1.2);
    dirLight.position.set(40, 50, -30);
    scene.add(dirLight);

    const sunsetLight = new THREE.DirectionalLight(0xf97316, 1.4);
    sunsetLight.position.set(-60, 20, -50);
    scene.add(sunsetLight);

    // Ground & Ocean
    const groundGeo = new THREE.PlaneGeometry(240, 160);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.8 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.position.set(0, 0, -20);
    scene.add(ground);

    const oceanGeo = new THREE.PlaneGeometry(300, 100);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanMat = new THREE.MeshStandardMaterial({
      color: 0x083344,
      roughness: 0.2,
      metalness: 0.8,
      transparent: true,
      opacity: 0.9,
    });
    const ocean = new THREE.Mesh(oceanGeo, oceanMat);
    ocean.position.set(0, -0.2, 50);
    scene.add(ocean);

    // Highway
    const highwayGeo = new THREE.PlaneGeometry(200, 10);
    highwayGeo.rotateX(-Math.PI / 2);
    const highwayMat = new THREE.MeshStandardMaterial({ color: 0x1f2937 });
    const highway = new THREE.Mesh(highwayGeo, highwayMat);
    highway.position.set(0, 0.05, 10);
    scene.add(highway);

    // Highway neon stripe
    const stripeGeo = new THREE.PlaneGeometry(200, 0.3);
    stripeGeo.rotateX(-Math.PI / 2);
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
    const stripe = new THREE.Mesh(stripeGeo, stripeMat);
    stripe.position.set(0, 0.08, 10);
    scene.add(stripe);

    // Procedural Buildings
    const buildingsGroup = new THREE.Group();
    const colors = [0x0f172a, 0x1e1b4b, 0x172554, 0x0f2027];
    const accents = [0x00f0ff, 0xf59e0b, 0xec4899, 0x10b981];

    for (let i = -10; i <= 10; i++) {
      if (Math.abs(i) < 2) continue;
      const h = 18 + Math.random() * 45;
      const w = 6 + Math.random() * 8;
      const d = 6 + Math.random() * 8;
      const geo = new THREE.BoxGeometry(w, h, d);
      const mat = new THREE.MeshStandardMaterial({
        color: colors[Math.floor(Math.random() * colors.length)],
        roughness: 0.4,
        metalness: 0.6,
      });
      const b = new THREE.Mesh(geo, mat);
      b.position.set(i * 12 + (Math.random() - 0.5) * 4, h / 2, -15 - Math.random() * 40);
      buildingsGroup.add(b);

      // Neon roof spire or strip
      const spireGeo = new THREE.BoxGeometry(w * 0.9, 0.8, d * 0.9);
      const spireMat = new THREE.MeshBasicMaterial({
        color: accents[Math.floor(Math.random() * accents.length)],
      });
      const topStripe = new THREE.Mesh(spireGeo, spireMat);
      topStripe.position.set(b.position.x, h + 0.4, b.position.z);
      buildingsGroup.add(topStripe);
    }
    scene.add(buildingsGroup);

    // Space Station in Sky
    const stationGroup = new THREE.Group();
    stationGroup.position.set(-30, 65, -50);
    const ringGeo = new THREE.TorusGeometry(14, 1.2, 8, 24);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2.2;
    stationGroup.add(ring);

    // Tether
    const tetherGeo = new THREE.CylinderGeometry(0.15, 0.15, 70, 4);
    const tetherMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.5 });
    const tether = new THREE.Mesh(tetherGeo, tetherMat);
    tether.position.y = -35;
    stationGroup.add(tether);
    scene.add(stationGroup);

    // Moving Car Lights
    const carBeams: Array<{ mesh: THREE.Mesh; speed: number; direction: number }> = [];
    for (let c = 0; c < 8; c++) {
      const beamGeo = new THREE.BoxGeometry(2, 0.4, 0.8);
      const beamMat = new THREE.MeshBasicMaterial({
        color: c % 2 === 0 ? 0xffffff : 0xef4444,
      });
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.set((Math.random() - 0.5) * 160, 0.3, c % 2 === 0 ? 8.5 : 11.5);
      scene.add(beam);
      carBeams.push({
        mesh: beam,
        speed: 12 + Math.random() * 8,
        direction: c % 2 === 0 ? 1 : -1,
      });
    }

    // Flying Vehicles in Sky
    const skyFlyers: Array<{ mesh: THREE.Mesh; speed: number }> = [];
    for (let f = 0; f < 4; f++) {
      const flyGeo = new THREE.ConeGeometry(0.8, 3, 4);
      flyGeo.rotateZ(Math.PI / 2);
      const flyMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
      const flyer = new THREE.Mesh(flyGeo, flyMat);
      flyer.position.set((Math.random() - 0.5) * 120, 24 + f * 6, -20 + f * 10);
      scene.add(flyer);
      skyFlyers.push({ mesh: flyer, speed: 18 + f * 4 });
    }

    // Rain particles
    const rainCount = 1000;
    const rainGeo = new THREE.BufferGeometry();
    const rainPos = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainPos[i * 3] = (Math.random() - 0.5) * 160;
      rainPos[i * 3 + 1] = Math.random() * 50;
      rainPos[i * 3 + 2] = (Math.random() - 0.5) * 100;
    }
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rainMat = new THREE.PointsMaterial({ color: 0x38bdf8, size: 0.2, transparent: true, opacity: 0.6 });
    const rain = new THREE.Points(rainGeo, rainMat);
    scene.add(rain);

    // Animation Loop
    let animId: number;
    const clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      // Slow cinematic camera float
      camera.position.x = Math.sin(elapsed * 0.1) * 8;
      camera.position.y = 16 + Math.cos(elapsed * 0.15) * 1.5;
      camera.lookAt(0, 10, -10);

      // Rotate space station
      stationGroup.rotation.y = elapsed * 0.1;

      // Animate ocean wave
      ocean.position.y = -0.2 + Math.sin(elapsed * 1.2) * 0.1;

      // Cars
      carBeams.forEach((c) => {
        c.mesh.position.x += c.speed * c.direction * delta;
        if (c.mesh.position.x > 90) c.mesh.position.x = -90;
        if (c.mesh.position.x < -90) c.mesh.position.x = 90;
      });

      // Sky flyers
      skyFlyers.forEach((s) => {
        s.mesh.position.x += s.speed * delta;
        if (s.mesh.position.x > 90) s.mesh.position.x = -90;
      });

      // Rain
      const pos = rainGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) - delta * 35;
        if (y < 0) y = 50;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;

      renderer.render(scene, camera);
    };

    animate();

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / (container.clientHeight || 1);
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) {
          (obj as THREE.Mesh).geometry.dispose();
        }
        const mat = (obj as THREE.Mesh).material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else if (mat) mat.dispose();
      });
      if (renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  return <div ref={mountRef} className="absolute inset-0 pointer-events-none opacity-80" />;
};
