// PROJECT X — Custom GLSL Shaders for Multi-Wave Ocean & Atmospheric Sky Dome

import * as THREE from 'three';
import { TimeOfDay } from '@/types/world';

export interface SkyPalette {
  topColor: string;
  horizonColor: string;
  bottomColor: string;
  fogColor: string;
  sunColor: string;
  sunPos: [number, number, number];
  nightFactor: number;
  ambientIntensity: number;
  sunIntensity: number;
}

export const TIME_PALETTES: Record<TimeOfDay, SkyPalette> = {
  sunrise: {
    topColor: '#1e3a8a',
    horizonColor: '#fb923c',
    bottomColor: '#0f172a',
    fogColor: '#ea580c',
    sunColor: '#fed7aa',
    sunPos: [95, 22, -55],
    nightFactor: 0.22,
    ambientIntensity: 0.72,
    sunIntensity: 1.35,
  },
  noon: {
    topColor: '#0284c7',
    horizonColor: '#bae6fd',
    bottomColor: '#0f172a',
    fogColor: '#7dd3fc',
    sunColor: '#ffffff',
    sunPos: [30, 95, -35],
    nightFactor: 0.0,
    ambientIntensity: 0.95,
    sunIntensity: 1.6,
  },
  sunset: {
    topColor: '#1e1b4b',
    horizonColor: '#f97316',
    bottomColor: '#090d16',
    fogColor: '#c2410c',
    sunColor: '#ffedd5',
    sunPos: [-90, 18, -80],
    nightFactor: 0.35,
    ambientIntensity: 0.78,
    sunIntensity: 1.45,
  },
  night: {
    topColor: '#020617',
    horizonColor: '#0f172a',
    bottomColor: '#020617',
    fogColor: '#090d18',
    sunColor: '#7dd3fc',
    sunPos: [-55, 65, -70],
    nightFactor: 1.0,
    ambientIntensity: 0.38,
    sunIntensity: 0.45,
  },
};

export function createSkyDomeShaderMaterial(palette: SkyPalette): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color(palette.topColor) },
      uHorizonColor: { value: new THREE.Color(palette.horizonColor) },
      uBottomColor: { value: new THREE.Color(palette.bottomColor) },
      uSunColor: { value: new THREE.Color(palette.sunColor) },
      uSunDir: { value: new THREE.Vector3(...palette.sunPos).normalize() },
      uNightFactor: { value: palette.nightFactor },
      uTime: { value: 0 },
      uLightning: { value: 0 },
    },
    vertexShader: `
      varying vec3 vWorldDirection;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDirection = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uBottomColor;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform float uNightFactor;
      uniform float uTime;
      uniform float uLightning;

      varying vec3 vWorldDirection;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      void main() {
        vec3 dir = normalize(vWorldDirection);
        float h = clamp(dir.y, -1.0, 1.0);

        // Smooth atmospheric gradient
        vec3 col = h >= 0.0
          ? mix(uHorizonColor, uTopColor, pow(h, 0.58))
          : mix(uHorizonColor, uBottomColor, pow(-h, 0.45));

        // Solar / Lunar disc & Mie scattering halo
        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        float halo = pow(sunDot, 7.0) * (1.0 - uNightFactor * 0.65) * 0.55;
        float disc = smoothstep(0.9975, 0.9993, sunDot) * (1.0 - uNightFactor * 0.35);
        col += uSunColor * (halo + disc * 1.8);

        // Twinkling starfield at night & dusk
        if (uNightFactor > 0.12 && dir.y > 0.03) {
          vec3 starCell = floor(dir * 260.0);
          float starVal = hash(starCell);
          if (starVal > 0.993) {
            float twinkle = 0.6 + 0.4 * sin(uTime * 3.2 + starVal * 120.0);
            float horizonFade = smoothstep(0.03, 0.28, dir.y);
            col += vec3(0.82, 0.92, 1.0) * twinkle * horizonFade * uNightFactor * 1.15;
          }
        }

        // Storm lightning flash illumination
        col += vec3(0.75, 0.88, 1.0) * uLightning;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

export function createOceanShaderMaterial(
  waterHex: string,
  horizonHex: string,
  sunHex: string,
  sunPos: [number, number, number]
): THREE.ShaderMaterial {
  const deepCol = new THREE.Color(waterHex || '#0a3852');
  const shallowCol = deepCol.clone().lerp(new THREE.Color('#06b6d4'), 0.45);

  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uDeepColor: { value: deepCol },
      uShallowColor: { value: shallowCol },
      uSkyColor: { value: new THREE.Color(horizonHex) },
      uSunColor: { value: new THREE.Color(sunHex) },
      uSunDir: { value: new THREE.Vector3(...sunPos).normalize() },
      uShoreZ: { value: 46.0 },
    },
    vertexShader: `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying vec3 vWaveNormal;
      varying float vElevation;

      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        float x = worldPos.x;
        float z = worldPos.z;

        // Multi-directional layered ocean swells
        float w1 = sin(x * 0.08 + uTime * 1.6) * 0.28;
        float w2 = cos(z * 0.12 - uTime * 1.35) * 0.24;
        float w3 = sin((x * 0.14 + z * 0.11) + uTime * 2.2) * 0.14;
        float elev = w1 + w2 + w3;

        // Analytical partial derivatives for smooth wave normals
        float dx = cos(x * 0.08 + uTime * 1.6) * 0.08 * 0.28
                 + cos((x * 0.14 + z * 0.11) + uTime * 2.2) * 0.14 * 0.14;
        float dz = -sin(z * 0.12 - uTime * 1.35) * 0.12 * 0.24
                 + cos((x * 0.14 + z * 0.11) + uTime * 2.2) * 0.11 * 0.14;

        vWaveNormal = normalize(vec3(-dx * 2.4, 1.0, -dz * 2.4));
        worldPos.y += elev;
        vWorldPos = worldPos.xyz;
        vElevation = elev;

        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uSkyColor;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform float uShoreZ;

      varying vec3 vWorldPos;
      varying vec3 vWaveNormal;
      varying float vElevation;

      void main() {
        vec3 N = normalize(vWaveNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunDir);

        // Depth factor from shoreline (+Z goes deeper into sea)
        float shoreDist = clamp((vWorldPos.z - uShoreZ) / 38.0, 0.0, 1.0);
        vec3 baseWater = mix(uShallowColor, uDeepColor, shoreDist);

        // Fresnel sky reflection
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.4);
        vec3 col = mix(baseWater, uSkyColor * 0.85, clamp(fresnel * 0.72, 0.0, 0.78));

        // Solar specular glitter ribbon
        vec3 H = normalize(L + V);
        float spec = pow(max(dot(N, H), 0.0), 72.0);
        col += uSunColor * spec * 1.35;

        // Animated white/bioluminescent shoreline foam & wave crest foam
        float shoreBand = 1.0 - smoothstep(0.0, 7.5, abs(vWorldPos.z - uShoreZ + sin(vWorldPos.x * 0.15 + uTime * 1.8) * 1.8));
        float crestFoam = smoothstep(0.36, 0.58, vElevation);
        float foam = clamp(shoreBand * 0.78 + crestFoam * 0.35, 0.0, 1.0);
        col = mix(col, vec3(0.86, 0.96, 1.0), foam * 0.75);

        gl_FragColor = vec4(col, 0.9);
      }
    `,
  });
}
