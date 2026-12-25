import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import {
  WorldBlueprint,
  WeatherType,
  TimeOfDay,
  NPCData,
  BuildingData,
  VehicleData,
  MissionData,
  CameraMode,
  CrosshairTarget,
  ActiveBeaconPrompt,
  TerrainConfig,
} from '@/types/world';
import { soundEngine } from './audio';
import {
  createBuildingFacadeTextures,
  createGroundGridTexture,
  createRoadSurfaceTexture,
} from './textures';
import {
  TIME_PALETTES,
  createSkyDomeShaderMaterial,
  createOceanShaderMaterial,
} from './shaders';

export interface WorldEngineCallbacks {
  onNearbyNPCChange?: (npc: NPCData | null) => void;
  onNearbyBeaconChange?: (beacon: ActiveBeaconPrompt | null) => void;
  onCrosshairTargetChange?: (target: CrosshairTarget | null) => void;
  onCameraModeChange?: (mode: CameraMode) => void;
  onRideStateChange?: (isRiding: boolean) => void;
  onStatusToast?: (message: string) => void;
}

export interface LivePlayerTelemetry {
  position: [number, number, number];
  rotation: number;
  cameraMode: CameraMode;
  isRidingBike: boolean;
  speed: number;
}

export class World3DEngine {
  private container: HTMLElement;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer;
  private bloomPass: UnrealBloomPass;
  private blueprint: WorldBlueprint;
  private callbacks: WorldEngineCallbacks;

  // Loop & Clocks
  private animFrameId: number | null = null;
  private clock: THREE.Clock;
  private disposableTextures: THREE.Texture[] = [];

  // Groups for clean modular updates
  private worldStaticGroup: THREE.Group = new THREE.Group();
  private buildingsGroup: THREE.Group = new THREE.Group();
  private vehiclesGroup: THREE.Group = new THREE.Group();
  private npcsGroup: THREE.Group = new THREE.Group();
  private beaconsGroup: THREE.Group = new THREE.Group();

  // Lights, Sky & Water
  private sunLight: THREE.DirectionalLight | null = null;
  private ambientLight: THREE.AmbientLight | null = null;
  private hemiLight: THREE.HemisphereLight | null = null;
  private skyDomeMat: THREE.ShaderMaterial | null = null;
  private skyDomeMesh: THREE.Mesh | null = null;
  private oceanMat: THREE.ShaderMaterial | null = null;
  private oceanMesh: THREE.Mesh | null = null;
  private groundMat: THREE.MeshStandardMaterial | null = null;
  private spaceStationGroup: THREE.Group | null = null;

  // Weather FX
  private rainParticles: THREE.Points | null = null;
  private rainGeometry: THREE.BufferGeometry | null = null;
  private lightningTimer: number = 4.5;
  private lightningFlash: number = 0;

  // Player Physics, Camera & Avatar
  private playerPos: THREE.Vector3 = new THREE.Vector3(0, 1.72, 24);
  private playerVelY: number = 0;
  private isGrounded: boolean = true;
  private currentSpeed: number = 0;
  private strideAccumulator: number = 0;
  private playerRot: { yaw: number; pitch: number } = { yaw: 0, pitch: 0 };
  private cameraMode: CameraMode = 'first_person';
  private playerAvatarGroup: THREE.Group = new THREE.Group();
  private playerBikeMesh: THREE.Group = new THREE.Group();

  // Upgrades & Vehicle State
  private hasHoverBoots: boolean = false;
  private hasBikeLicense: boolean = false;
  private hasSkywayPass: boolean = false;
  private isRidingBike: boolean = false;
  private isInOrbitView: boolean = false;
  private savedGroundPos: THREE.Vector3 = new THREE.Vector3(0, 1.72, 24);
  private transitSpeedMultiplier: number = 1.0;

  // Input State
  private inputBlocked: boolean = false;
  private keys: Record<string, boolean> = {};
  private isSprinting: boolean = false;
  private isPointerLocked: boolean = false;
  private isMouseDown: boolean = false;
  private lastMouseX: number = 0;
  private lastMouseY: number = 0;
  private touchStartX: number = 0;
  private touchStartY: number = 0;

  // Dynamic Scene Registries
  private dynamicVehicles: Array<{
    mesh: THREE.Object3D;
    data: VehicleData;
    origin: THREE.Vector3;
    currentT: number;
  }> = [];
  private npcMeshes: Map<string, { group: THREE.Group; data: NPCData; nameSprite: THREE.Sprite }> = new Map();
  private buildingMeshes: Map<string, { group: THREE.Group; data: BuildingData; box: THREE.Box3 }> = new Map();
  private beaconEntries: Array<{
    group: THREE.Group;
    crystal: THREE.Mesh;
    ring: THREE.Mesh;
    prompt: Omit<ActiveBeaconPrompt, 'distance'>;
  }> = [];
  private colliders: THREE.Box3[] = [];

  // Change-detection caches (prevents 60fps React state spam)
  private lastNearbyNpcId: string | null = null;
  private lastNearbyBeaconKey: string | null = null;
  private lastCrosshairKey: string | null = null;
  private lastRaycastTime: number = 0;
  private raycaster: THREE.Raycaster = new THREE.Raycaster();

  // Bound event listeners for clean disposal
  private boundKeyDown!: (e: KeyboardEvent) => void;
  private boundKeyUp!: (e: KeyboardEvent) => void;
  private boundMouseDown!: (e: MouseEvent) => void;
  private boundMouseUp!: () => void;
  private boundMouseMove!: (e: MouseEvent) => void;
  private boundPointerLockChange!: () => void;
  private boundTouchStart!: (e: TouchEvent) => void;
  private boundTouchMove!: (e: TouchEvent) => void;
  private boundResize!: () => void;

  constructor(container: HTMLElement, blueprint: WorldBlueprint, callbacks: WorldEngineCallbacks = {}) {
    this.container = container;
    this.blueprint = JSON.parse(JSON.stringify(blueprint));
    this.callbacks = callbacks;
    this.clock = new THREE.Clock();

    // Scene & Camera
    this.scene = new THREE.Scene();
    const aspect = container.clientWidth / Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(68, aspect, 0.1, 1100);

    // Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true, // Enables clean screenshot capture
    });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);

    // Selective HDR Bloom Post-Processing Pipeline
    this.composer = new EffectComposer(this.renderer);
    const renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(renderPass);

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(container.clientWidth, container.clientHeight),
      0.48, // strength
      0.42, // radius
      0.74  // threshold — only bright neon/emissives bloom
    );
    this.composer.addPass(this.bloomPass);

    const outputPass = new OutputPass();
    this.composer.addPass(outputPass);

    // Attach scene hierarchy
    this.scene.add(this.worldStaticGroup);
    this.scene.add(this.buildingsGroup);
    this.scene.add(this.vehiclesGroup);
    this.scene.add(this.npcsGroup);
    this.scene.add(this.beaconsGroup);

    // Build Player 3rd-person Avatar & Mountable Cyber-Bike
    this.buildPlayerAvatar();

    // Construct World
    this.populateSceneFromBlueprint();

    // Sync initial upgrades & missions
    const initialOwned = new Set(
      (this.blueprint.economy?.items || []).filter((i) => i.owned).map((i) => i.id)
    );
    this.syncUpgrades(initialOwned);
    this.syncMissions(this.blueprint.missions || []);

    // Place player on valid terrain height
    const groundY = this.getTerrainHeightAt(this.playerPos.x, this.playerPos.z);
    this.playerPos.y = groundY + 1.72;

    // Bind Controls & Resize
    this.setupControls();
    this.boundResize = this.onWindowResize.bind(this);
    window.addEventListener('resize', this.boundResize);

    // Start Animation Loop
    this.animate = this.animate.bind(this);
    this.animate();
  }

  // --- DETERMINISTIC TERRAIN HEIGHT FUNCTION ---
  public getTerrainHeightAt(x: number, z: number): number {
    const tConfig: TerrainConfig = this.blueprint.terrain;
    if (tConfig.type === 'coastal_beach') {
      if (z > 40) {
        return -(z - 40) * 0.14;
      } else if (z < -34 && tConfig.hasMountains) {
        const ramp = Math.min(1, (-34 - z) / 28);
        const h = (Math.sin(x * 0.055) * 0.5 + 0.5) * (Math.cos(z * 0.05) * 0.5 + 0.5) * (tConfig.mountainHeight || 26) * ramp;
        return Math.max(0, h);
      }
      return 0;
    } else if (tConfig.type === 'crater' && tConfig.hasMountains) {
      const dist = Math.sqrt(x * x + z * z);
      if (dist > 76) {
        const ramp = Math.min(1, (dist - 76) / 24);
        return Math.max(0, (Math.sin(dist * 0.075) * 0.5 + 0.5) * (tConfig.mountainHeight || 30) * ramp);
      }
      return 0;
    } else if (tConfig.hasMountains && z < -42) {
      const ramp = Math.min(1, (-42 - z) / 25);
      return Math.abs(Math.sin(x * 0.065) * Math.cos(z * 0.045)) * (tConfig.mountainHeight || 24) * ramp;
    }
    return 0;
  }

  // --- SCENE POPULATION & FULL REBUILD (FOR UNDO / TERRAIN UPDATES) ---
  private populateSceneFromBlueprint() {
    this.setupSkyAndFog();
    this.setupLighting();
    this.buildTerrainAndProps();
    this.buildRoads();
    this.buildBuildings();
    this.buildSpaceStation();
    this.buildVehicles();
    this.buildNPCs();
    this.setupWeatherParticles();
    this.applyTimeAtmosphere(this.blueprint.environment.timeOfDay);
  }

  public rebuildFromBlueprint(nextBlueprint: WorldBlueprint) {
    this.blueprint = JSON.parse(JSON.stringify(nextBlueprint));

    // Clear sub-groups cleanly
    const clearGroup = (g: THREE.Group) => {
      while (g.children.length > 0) {
        const child = g.children[0];
        g.remove(child);
      }
    };
    clearGroup(this.worldStaticGroup);
    clearGroup(this.buildingsGroup);
    clearGroup(this.vehiclesGroup);
    clearGroup(this.npcsGroup);

    if (this.skyDomeMesh) {
      this.scene.remove(this.skyDomeMesh);
      this.skyDomeMesh = null;
    }
    if (this.oceanMesh) {
      this.scene.remove(this.oceanMesh);
      this.oceanMesh = null;
    }
    if (this.spaceStationGroup) {
      this.scene.remove(this.spaceStationGroup);
      this.spaceStationGroup = null;
    }
    if (this.rainParticles) {
      this.scene.remove(this.rainParticles);
      this.rainParticles = null;
    }
    if (this.sunLight) this.scene.remove(this.sunLight);
    if (this.ambientLight) this.scene.remove(this.ambientLight);
    if (this.hemiLight) this.scene.remove(this.hemiLight);

    this.colliders = [];
    this.buildingMeshes.clear();
    this.npcMeshes.clear();
    this.dynamicVehicles = [];

    this.populateSceneFromBlueprint();
    this.syncMissions(this.blueprint.missions || []);
    const owned = new Set((this.blueprint.economy?.items || []).filter((i) => i.owned).map((i) => i.id));
    this.syncUpgrades(owned);
  }

  // --- PLAYER 3RD-PERSON AVATAR & CYBER-BIKE ---
  private buildPlayerAvatar() {
    this.playerAvatarGroup = new THREE.Group();

    // Cyber Suit Torso
    const torso = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.22, 1.05, 10),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.3 })
    );
    torso.position.y = 0.92;
    torso.castShadow = true;
    this.playerAvatarGroup.add(torso);

    // Thruster Backpack with glowing core
    const pack = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.52, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8 })
    );
    pack.position.set(0, 0.98, 0.2);
    this.playerAvatarGroup.add(pack);

    const packCore = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.32, 0.05),
      new THREE.MeshBasicMaterial({ color: 0x00f0ff })
    );
    packCore.position.set(0, 0.98, 0.3);
    this.playerAvatarGroup.add(packCore);

    // Helmet & Glowing Visor
    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.2 })
    );
    helmet.position.y = 1.6;
    this.playerAvatarGroup.add(helmet);

    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.09, 0.14),
      new THREE.MeshBasicMaterial({ color: 0x00f0ff })
    );
    visor.position.set(0, 1.6, -0.16);
    this.playerAvatarGroup.add(visor);

    // Mountable Electra Cyber-Bike mesh underneath avatar
    this.playerBikeMesh = new THREE.Group();
    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.48, 2.2),
      new THREE.MeshStandardMaterial({ color: 0x064e3b, metalness: 0.85, roughness: 0.2 })
    );
    chassis.position.y = 0.45;
    this.playerBikeMesh.add(chassis);

    const wheelGeo = new THREE.TorusGeometry(0.36, 0.09, 10, 20);
    wheelGeo.rotateY(Math.PI / 2);
    const wheelMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });
    const frontW = new THREE.Mesh(wheelGeo, wheelMat);
    frontW.position.set(0, 0.36, -0.88);
    const rearW = new THREE.Mesh(wheelGeo, wheelMat);
    rearW.position.set(0, 0.36, 0.88);
    this.playerBikeMesh.add(frontW, rearW);

    this.playerBikeMesh.visible = false;
    this.playerAvatarGroup.add(this.playerBikeMesh);

    this.playerAvatarGroup.visible = false; // Hidden in 1st-person unless riding or in 3rd-person
    this.scene.add(this.playerAvatarGroup);
  }

  // --- SKY DOME & FOG ---
  private setupSkyAndFog() {
    const env = this.blueprint.environment;
    const palette = TIME_PALETTES[env.timeOfDay] || TIME_PALETTES.sunset;

    const skyGeo = new THREE.SphereGeometry(520, 32, 24);
    this.skyDomeMat = createSkyDomeShaderMaterial(palette);
    this.skyDomeMesh = new THREE.Mesh(skyGeo, this.skyDomeMat);
    this.scene.add(this.skyDomeMesh);

    const fogCol = new THREE.Color(palette.fogColor);
    this.scene.background = fogCol;
    const density = env.weather === 'fog' ? 0.014 : env.weather === 'storm' ? 0.0085 : 0.0048;
    this.scene.fog = new THREE.FogExp2(fogCol, density);
  }

  private setupLighting() {
    const env = this.blueprint.environment;
    const palette = TIME_PALETTES[env.timeOfDay] || TIME_PALETTES.sunset;

    this.ambientLight = new THREE.AmbientLight(
      new THREE.Color(env.ambientLightColor || palette.horizonColor),
      palette.ambientIntensity
    );
    this.scene.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight(
      new THREE.Color(palette.topColor),
      new THREE.Color(this.blueprint.terrain.groundColor || '#141923'),
      0.55
    );
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(
      new THREE.Color(palette.sunColor),
      palette.sunIntensity
    );
    this.sunLight.position.set(...palette.sunPos);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 280;
    const d = 105;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);
  }

  // --- TERRAIN, CUSTOM SHADER OCEAN & STREET PROPS ---
  private buildTerrainAndProps() {
    const tConfig = this.blueprint.terrain;
    const env = this.blueprint.environment;
    const size = tConfig.size || 260;

    const groundGeo = new THREE.PlaneGeometry(size, size, 64, 64);
    groundGeo.rotateX(-Math.PI / 2);

    const pos = groundGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, this.getTerrainHeightAt(x, z));
    }
    groundGeo.computeVertexNormals();

    const groundTex = createGroundGridTexture(
      tConfig.groundColor || '#141923',
      env.biome,
      this.disposableTextures
    );
    const isWet = env.weather === 'rain' || env.weather === 'storm';
    this.groundMat = new THREE.MeshStandardMaterial({
      map: groundTex,
      roughness: isWet ? 0.28 : 0.82,
      metalness: isWet ? 0.45 : 0.12,
    });

    const groundMesh = new THREE.Mesh(groundGeo, this.groundMat);
    groundMesh.receiveShadow = true;
    this.worldStaticGroup.add(groundMesh);

    // Custom GLSL Multi-Wave Ocean & Beach Promenade
    if (env.ocean) {
      const palette = TIME_PALETTES[env.timeOfDay] || TIME_PALETTES.sunset;
      const waterGeo = new THREE.PlaneGeometry(size * 1.8, size * 0.75, 72, 48);
      waterGeo.rotateX(-Math.PI / 2);

      this.oceanMat = createOceanShaderMaterial(
        env.waterColor || '#0a3852',
        palette.horizonColor,
        palette.sunColor,
        palette.sunPos
      );
      this.oceanMesh = new THREE.Mesh(waterGeo, this.oceanMat);
      this.oceanMesh.position.set(0, -0.35, 86);
      this.scene.add(this.oceanMesh);

      // Warm Golden Coastal Sand Strip
      const sandGeo = new THREE.PlaneGeometry(size, 22, 32, 8);
      sandGeo.rotateX(-Math.PI / 2);
      const sPos = sandGeo.attributes.position;
      for (let i = 0; i < sPos.count; i++) {
        const sx = sPos.getX(i);
        const sz = sPos.getZ(i) + 41;
        sPos.setY(i, this.getTerrainHeightAt(sx, sz) + 0.04);
      }
      sandGeo.computeVertexNormals();
      const sandMat = new THREE.MeshStandardMaterial({ color: 0xc29b6c, roughness: 0.92 });
      const sandMesh = new THREE.Mesh(sandGeo, sandMat);
      sandMesh.position.set(0, 0, 41);
      sandMesh.receiveShadow = true;
      this.worldStaticGroup.add(sandMesh);

      // Stylized Coastal Palm Trees along Beach Promenade
      for (let px = -84; px <= 84; px += 21) {
        if (Math.abs(px) < 8) continue;
        this.createStylizedTree(px, 33, 'palm');
      }
    } else if (env.biome === 'forest') {
      for (let i = 0; i < 18; i++) {
        const tx = -80 + ((i * 37) % 160);
        const tz = -70 + ((i * 29) % 130);
        if (Math.abs(tz - 2) < 10 || Math.abs(tx) < 10) continue;
        this.createStylizedTree(tx, tz, 'biolum');
      }
    }
  }

  private createStylizedTree(x: number, z: number, style: 'palm' | 'biolum') {
    const group = new THREE.Group();
    const y = this.getTerrainHeightAt(x, z);
    group.position.set(x, y, z);

    const trunkH = style === 'palm' ? 6.5 : 8.0;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.32, trunkH, 7),
      new THREE.MeshStandardMaterial({ color: style === 'palm' ? 0x5c4033 : 0x134e4a, roughness: 0.85 })
    );
    trunk.position.y = trunkH / 2;
    trunk.castShadow = true;
    group.add(trunk);

    if (style === 'palm') {
      const frondMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.65 });
      for (let f = 0; f < 6; f++) {
        const frond = new THREE.Mesh(new THREE.ConeGeometry(0.65, 3.2, 4), frondMat);
        const angle = (f / 6) * Math.PI * 2;
        frond.position.set(Math.cos(angle) * 1.1, trunkH - 0.1, Math.sin(angle) * 1.1);
        frond.rotation.z = -Math.cos(angle) * 1.1;
        frond.rotation.x = Math.sin(angle) * 1.1;
        group.add(frond);
      }
    } else {
      const canopy = new THREE.Mesh(
        new THREE.OctahedronGeometry(2.6, 1),
        new THREE.MeshStandardMaterial({
          color: 0x10b981,
          emissive: 0x059669,
          emissiveIntensity: 0.65,
          roughness: 0.3,
        })
      );
      canopy.position.y = trunkH + 1.2;
      group.add(canopy);
    }

    this.worldStaticGroup.add(group);
  }

  // --- ROADS & NEON STREETLIGHTS ---
  private buildRoads() {
    this.blueprint.roads.forEach((road) => {
      const start = new THREE.Vector3(...road.start);
      const end = new THREE.Vector3(...road.end);
      const length = start.distanceTo(end);
      const width = road.lanes * 3.6;

      const roadGeo = new THREE.PlaneGeometry(length, width);
      roadGeo.rotateX(-Math.PI / 2);

      const roadTex = createRoadSurfaceTexture(road.lanes, this.disposableTextures);
      const roadMat = new THREE.MeshStandardMaterial({
        map: roadTex,
        roughness: 0.38,
        metalness: 0.35,
      });

      const roadMesh = new THREE.Mesh(roadGeo, roadMat);
      const center = start.clone().add(end).multiplyScalar(0.5);
      roadMesh.position.set(center.x, 0.08, center.z);

      const angle = Math.atan2(end.z - start.z, end.x - start.x);
      roadMesh.rotation.y = -angle;
      roadMesh.receiveShadow = true;
      this.worldStaticGroup.add(roadMesh);

      // Place sleek cyber-streetlights along highway shoulders
      const dir = end.clone().sub(start).normalize();
      const perp = new THREE.Vector3(-dir.z, 0, dir.x);
      const step = 32;
      for (let dist = 16; dist < length - 12; dist += step) {
        const base = start.clone().addScaledVector(dir, dist);
        [-1, 1].forEach((side) => {
          const lx = base.x + perp.x * (width * 0.56) * side;
          const lz = base.z + perp.z * (width * 0.56) * side;
          this.createStreetLight(lx, lz, side * -perp.x, side * -perp.z);
        });
      }
    });
  }

  private createStreetLight(x: number, z: number, armDirX: number, armDirZ: number) {
    const group = new THREE.Group();
    const y = this.getTerrainHeightAt(x, z);
    group.position.set(x, y, z);

    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.12, 5.5, 6),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8 })
    );
    pole.position.y = 2.75;
    group.add(pole);

    const lamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.12, 0.28),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    lamp.position.set(armDirX * 0.4, 5.5, armDirZ * 0.4);
    group.add(lamp);

    this.worldStaticGroup.add(group);
  }

  // --- MULTI-PART PARAMETRIC BUILDINGS ---
  private buildBuildings() {
    this.blueprint.buildings.forEach((b) => {
      this.createBuildingMesh(b);
    });
  }

  private createBuildingMesh(b: BuildingData) {
    const group = new THREE.Group();
    const groundY = this.getTerrainHeightAt(b.position[0], b.position[2]);
    group.position.set(b.position[0], groundY, b.position[2]);
    if (b.rotationY) {
      group.rotation.y = b.rotationY;
    }
    group.userData = { interactType: 'building', buildingId: b.id };

    const [w, h, d] = b.size;
    const { map, emissiveMap } = createBuildingFacadeTextures(b, this.disposableTextures);

    // 1. Ground-Level Architectural Lobby Podium
    const podiumH = Math.min(3.6, h * 0.22);
    const podiumMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(b.color).multiplyScalar(0.75),
      metalness: 0.65,
      roughness: 0.35,
    });
    const podium = new THREE.Mesh(new THREE.BoxGeometry(w * 1.08, podiumH, d * 1.08), podiumMat);
    podium.position.y = podiumH / 2;
    podium.castShadow = true;
    podium.receiveShadow = true;
    group.add(podium);

    // Glowing Entrance Portal Arch
    if (b.isEnterable !== false) {
      const portal = new THREE.Mesh(
        new THREE.BoxGeometry(Math.min(3.2, w * 0.35), Math.min(2.8, podiumH * 0.82), 0.25),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(b.accentColor || '#00f0ff') })
      );
      portal.position.set(0, Math.min(1.4, podiumH * 0.42), d * 0.54 + 0.05);
      group.add(portal);
    }

    // 2. Main Illuminated Facade Body
    const bodyMat = new THREE.MeshStandardMaterial({
      map,
      emissive: new THREE.Color('#ffffff'),
      emissiveMap,
      emissiveIntensity: 1.15,
      roughness: 0.32,
      metalness: 0.62,
    });

    if (b.type === 'indian_temple') {
      // Stepped Dravidian Gopuram Pyramid Tiers
      const tiers = 4;
      for (let t = 0; t < tiers; t++) {
        const frac = 1 - t * 0.17;
        const tierH = h / tiers;
        const tierMesh = new THREE.Mesh(
          new THREE.BoxGeometry(w * frac, tierH, d * frac),
          bodyMat
        );
        tierMesh.position.y = tierH * t + tierH / 2;
        tierMesh.castShadow = true;
        tierMesh.receiveShadow = true;
        group.add(tierMesh);
      }
    } else {
      const lowerH = h > 28 ? h * 0.72 : h;
      const mainBody = new THREE.Mesh(new THREE.BoxGeometry(w, lowerH, d), bodyMat);
      mainBody.position.y = lowerH / 2;
      mainBody.castShadow = true;
      mainBody.receiveShadow = true;
      group.add(mainBody);

      // Upper Setback Penthouse Tier for tall towers
      if (h > 28) {
        const upperH = h - lowerH;
        const upperTier = new THREE.Mesh(
          new THREE.BoxGeometry(w * 0.76, upperH, d * 0.76),
          bodyMat
        );
        upperTier.position.y = lowerH + upperH / 2;
        upperTier.castShadow = true;
        group.add(upperTier);
      }
    }

    // Neon Crown Trim Ring
    const crownRing = new THREE.Mesh(
      new THREE.BoxGeometry(w * (h > 28 && b.type !== 'indian_temple' ? 0.78 : 1.03), 0.35, d * (h > 28 && b.type !== 'indian_temple' ? 0.78 : 1.03)),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(b.accentColor || '#00f0ff') })
    );
    crownRing.position.y = h;
    group.add(crownRing);

    // 3. Roof Style Crowns
    const topScale = h > 28 && b.type !== 'indian_temple' ? 0.76 : 1.0;
    const rw = w * topScale;
    const rd = d * topScale;

    if (b.roofStyle === 'spire') {
      const spire = new THREE.Mesh(
        new THREE.ConeGeometry(rw * 0.34, h * 0.28, 6),
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(b.accentColor),
          emissive: new THREE.Color(b.accentColor),
          emissiveIntensity: 0.45,
          metalness: 0.9,
          roughness: 0.15,
        })
      );
      spire.position.y = h + (h * 0.28) / 2;
      group.add(spire);
    } else if (b.roofStyle === 'dome') {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(rw * 0.46, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(b.accentColor),
          emissive: new THREE.Color(b.accentColor),
          emissiveIntensity: 0.35,
          metalness: 0.75,
          roughness: 0.25,
        })
      );
      dome.position.y = h;
      group.add(dome);
    } else if (b.roofStyle === 'chhatri') {
      const chhatriGroup = new THREE.Group();
      chhatriGroup.position.y = h;

      const pGeo = new THREE.CylinderGeometry(0.28, 0.28, 3.2, 8);
      const pMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.6, roughness: 0.35 });
      const offsets = [
        [-rw * 0.28, 1.6, -rd * 0.28],
        [rw * 0.28, 1.6, -rd * 0.28],
        [-rw * 0.28, 1.6, rd * 0.28],
        [rw * 0.28, 1.6, rd * 0.28],
      ];
      offsets.forEach(([px, py, pz]) => {
        const pillar = new THREE.Mesh(pGeo, pMat);
        pillar.position.set(px, py, pz);
        chhatriGroup.add(pillar);
      });

      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(rw * 0.38, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshStandardMaterial({
          color: 0xfbbf24,
          emissive: 0xd97706,
          emissiveIntensity: 0.5,
          roughness: 0.25,
          metalness: 0.75,
        })
      );
      dome.position.y = 3.2;
      chhatriGroup.add(dome);
      group.add(chhatriGroup);
    } else if (b.roofStyle === 'helipad') {
      const pad = new THREE.Mesh(
        new THREE.RingGeometry(rw * 0.28, rw * 0.36, 24),
        new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide })
      );
      pad.rotateX(-Math.PI / 2);
      pad.position.y = h + 0.25;
      group.add(pad);
    } else if (b.roofStyle === 'antenna') {
      const mast = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.25, 8, 6),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9 })
      );
      mast.position.y = h + 4;
      const tip = new THREE.Mesh(
        new THREE.SphereGeometry(0.35, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xef4444 })
      );
      tip.position.y = h + 8.1;
      group.add(mast, tip);
    }

    // 4. Holographic Signboard
    if (b.hasNeonSign && b.signText) {
      const sprite = this.createFloatingTextSprite(b.signText, b.accentColor || '#00f0ff', 18);
      sprite.position.set(0, h + (b.roofStyle === 'spire' ? h * 0.3 : 4.2), d * 0.52);
      sprite.scale.set(5.5, 1.35, 1);
      group.add(sprite);
    }

    // Tag child meshes so raycasting finds the parent building cleanly
    group.traverse((obj) => {
      obj.userData = { interactType: 'building', buildingId: b.id };
    });

    // Compute accurate ground-footprint collision box
    const bbox = new THREE.Box3(
      new THREE.Vector3(b.position[0] - w * 0.52, groundY - 2, b.position[2] - d * 0.52),
      new THREE.Vector3(b.position[0] + w * 0.52, groundY + h + 4, b.position[2] + d * 0.52)
    );
    this.colliders.push(bbox);
    this.buildingMeshes.set(b.id, { group, data: b, box: bbox });
    this.buildingsGroup.add(group);
  }

  private rebuildColliders() {
    this.colliders = [];
    this.buildingMeshes.forEach((entry) => {
      this.colliders.push(entry.box);
    });
  }

  // --- SPACE STATION & STRATOSPHERIC TETHER ---
  private buildSpaceStation() {
    if (this.spaceStationGroup) {
      this.scene.remove(this.spaceStationGroup);
      this.spaceStationGroup = null;
    }
    if (!this.blueprint.specialFeatures?.hasSpaceStation) return;

    const group = new THREE.Group();
    const stationHeight = this.blueprint.specialFeatures.spaceStationHeight || 92;
    group.position.set(-55, stationHeight, -60);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(24, 1.9, 14, 48),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        metalness: 0.9,
        roughness: 0.18,
        emissive: 0x0284c7,
        emissiveIntensity: 0.75,
      })
    );
    ring.rotation.x = Math.PI / 2.2;
    group.add(ring);

    // Spokes
    for (let s = 0; s < 4; s++) {
      const spoke = new THREE.Mesh(
        new THREE.CylinderGeometry(0.35, 0.35, 48, 8),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85 })
      );
      spoke.rotation.z = Math.PI / 2;
      spoke.rotation.y = (s * Math.PI) / 4;
      group.add(spoke);
    }

    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(4.2, 4.2, 14, 18),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.85, roughness: 0.2 })
    );
    group.add(core);

    const wingGeo = new THREE.BoxGeometry(30, 0.25, 6);
    const wingMat = new THREE.MeshBasicMaterial({ color: 0x0ea5e9 });
    const wing1 = new THREE.Mesh(wingGeo, wingMat);
    wing1.position.set(24, 0, 0);
    const wing2 = new THREE.Mesh(wingGeo, wingMat);
    wing2.position.set(-24, 0, 0);
    group.add(wing1, wing2);

    const tether = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, stationHeight, 8),
      new THREE.MeshBasicMaterial({
        color: 0x00f0ff,
        transparent: true,
        opacity: 0.75,
      })
    );
    tether.position.set(0, -stationHeight / 2, 0);
    group.add(tether);

    this.spaceStationGroup = group;
    this.scene.add(group);
  }

  // --- UNIFIED VEHICLE MESH GENERATOR ---
  private buildVehicles() {
    this.blueprint.vehicles.forEach((veh) => {
      this.spawnSingleVehicle(veh);
    });
  }

  private spawnSingleVehicle(veh: VehicleData) {
    const group = new THREE.Group();

    if (veh.type === 'flying_taxi' || veh.type === 'space_transport') {
      const bodyGeo = new THREE.ConeGeometry(veh.type === 'space_transport' ? 1.8 : 1.15, veh.type === 'space_transport' ? 6 : 4.2, 8);
      bodyGeo.rotateZ(-Math.PI / 2);
      const body = new THREE.Mesh(
        bodyGeo,
        new THREE.MeshStandardMaterial({ color: new THREE.Color(veh.color), metalness: 0.85, roughness: 0.2 })
      );
      group.add(body);

      const thruster = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0x00f0ff })
      );
      thruster.position.set(-2.1, 0, 0);
      group.add(thruster);
    } else if (veh.type === 'drone') {
      const hub = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.65, 0),
        new THREE.MeshStandardMaterial({ color: new THREE.Color(veh.color), metalness: 0.8 })
      );
      const halo = new THREE.Mesh(
        new THREE.RingGeometry(0.85, 1.05, 16),
        new THREE.MeshBasicMaterial({ color: 0xa855f7, side: THREE.DoubleSide })
      );
      halo.rotateX(Math.PI / 2);
      group.add(hub, halo);
    } else if (veh.type === 'motorcycle') {
      const bike = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 0.75, 0.55),
        new THREE.MeshStandardMaterial({ color: new THREE.Color(veh.color), metalness: 0.8, roughness: 0.2 })
      );
      bike.position.y = 0.42;
      group.add(bike);

      const wheelGeo = new THREE.TorusGeometry(0.34, 0.09, 8, 16);
      const wheelMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
      const w1 = new THREE.Mesh(wheelGeo, wheelMat);
      w1.position.set(-0.8, 0.35, 0);
      const w2 = new THREE.Mesh(wheelGeo, wheelMat);
      w2.position.set(0.8, 0.35, 0);
      group.add(w1, w2);
    } else if (veh.type === 'boat') {
      const hullGeo = new THREE.ConeGeometry(1.8, 6.2, 6);
      hullGeo.rotateZ(-Math.PI / 2);
      const hull = new THREE.Mesh(
        hullGeo,
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.7, roughness: 0.25 })
      );
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(4.2, 0.25, 1.6),
        new THREE.MeshBasicMaterial({ color: 0x00f0ff })
      );
      trim.position.y = 0.35;
      group.add(hull, trim);
    } else {
      // Sleek Cyber-Car
      const carBody = new THREE.Mesh(
        new THREE.BoxGeometry(3.8, 1.05, 1.85),
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(veh.color),
          metalness: 0.85,
          roughness: 0.18,
        })
      );
      carBody.position.y = 0.55;
      carBody.castShadow = true;

      const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(2.0, 0.65, 1.55),
        new THREE.MeshStandardMaterial({ color: 0x090d16, metalness: 0.95, roughness: 0.1 })
      );
      cabin.position.set(-0.15, 1.25, 0);

      const hl = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.2, 1.5),
        new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
      );
      hl.position.set(1.91, 0.58, 0);

      const tl = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.2, 1.55),
        new THREE.MeshBasicMaterial({ color: 0xef4444 })
      );
      tl.position.set(-1.91, 0.58, 0);

      group.add(carBody, cabin, hl, tl);
    }

    group.position.set(...veh.position);
    const dx = veh.direction[0] || 0;
    const dz = veh.direction[2] || 0;
    if (dx !== 0 || dz !== 0) {
      group.rotation.y = Math.atan2(-dz, dx);
    }

    this.vehiclesGroup.add(group);
    this.dynamicVehicles.push({
      mesh: group,
      data: veh,
      origin: new THREE.Vector3(...veh.position),
      currentT: Math.random() * 140,
    });
  }

  // --- NPCS ---
  private buildNPCs() {
    this.blueprint.npcs.forEach((npc) => {
      this.createNPCMesh(npc);
    });
  }

  private createNPCMesh(npc: NPCData) {
    const group = new THREE.Group();
    const groundY = this.getTerrainHeightAt(npc.position[0], npc.position[2]);
    group.position.set(npc.position[0], groundY, npc.position[2]);

    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.25, 1.12, 10),
      new THREE.MeshStandardMaterial({ color: new THREE.Color(npc.clothingColor), roughness: 0.55 })
    );
    body.position.y = 0.86;
    body.castShadow = true;
    group.add(body);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0xf6d7b0, roughness: 0.65 })
    );
    head.position.y = 1.58;
    group.add(head);

    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.08, 0.15),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(npc.color) })
    );
    visor.position.set(0, 1.59, 0.16);
    group.add(visor);

    const ringGeo = new THREE.RingGeometry(0.82, 0.96, 24);
    ringGeo.rotateX(-Math.PI / 2);
    const ring = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(npc.color),
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
      })
    );
    ring.position.y = 0.05;
    group.add(ring);

    const labelSprite = this.createFloatingTextSprite(`${npc.name} • ${npc.occupation}`, npc.color, 15);
    labelSprite.position.set(0, 2.22, 0);
    group.add(labelSprite);

    group.traverse((obj) => {
      obj.userData = { interactType: 'npc', npcId: npc.id };
    });

    this.npcsGroup.add(group);
    this.npcMeshes.set(npc.id, { group, data: npc, nameSprite: labelSprite });
  }

  // --- 3D GLOWING MISSION BEACONS ---
  public syncMissions(missions: MissionData[]) {
    this.blueprint.missions = JSON.parse(JSON.stringify(missions));

    while (this.beaconsGroup.children.length > 0) {
      this.beaconsGroup.remove(this.beaconsGroup.children[0]);
    }
    this.beaconEntries = [];

    missions.forEach((m) => {
      if (m.status === 'completed' || m.status === 'failed') return;
      const nextObj = m.objectives.find((o) => !o.completed && o.targetLocation);
      if (!nextObj || !nextObj.targetLocation) return;

      const [bx, , bz] = nextObj.targetLocation;
      const by = this.getTerrainHeightAt(bx, bz);

      const group = new THREE.Group();
      group.position.set(bx, by, bz);

      // Translucent vertical light pillar
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.85, 36, 16, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0x00f0ff,
          transparent: true,
          opacity: 0.24,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      beam.position.y = 18;
      group.add(beam);

      // Rotating floating quantum octahedron core
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.85, 0),
        new THREE.MeshStandardMaterial({
          color: 0x00f0ff,
          emissive: 0x00f0ff,
          emissiveIntensity: 1.4,
          metalness: 0.9,
          roughness: 0.1,
        })
      );
      crystal.position.y = 2.3;
      group.add(crystal);

      // Pulsing ground radar ring
      const ringGeo = new THREE.RingGeometry(1.6, 2.0, 32);
      ringGeo.rotateX(-Math.PI / 2);
      const ring = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({
          color: 0xf59e0b,
          transparent: true,
          opacity: 0.8,
          side: THREE.DoubleSide,
        })
      );
      ring.position.y = 0.08;
      group.add(ring);

      const label = this.createFloatingTextSprite(`OBJECTIVE: ${m.title}`, '#00f0ff', 15);
      label.position.set(0, 4.1, 0);
      label.scale.set(4.8, 1.15, 1);
      group.add(label);

      group.traverse((obj) => {
        obj.userData = { interactType: 'beacon', missionId: m.id, objectiveId: nextObj.id };
      });

      this.beaconsGroup.add(group);
      this.beaconEntries.push({
        group,
        crystal,
        ring,
        prompt: {
          missionId: m.id,
          missionTitle: m.title,
          objectiveId: nextObj.id,
          objectiveText: nextObj.text,
          position: [bx, by, bz],
        },
      });
    });
  }

  // --- FLOATING 2D CANVAS TEXT SPRITE ---
  private createFloatingTextSprite(text: string, colorHex: string, fontSize: number = 18): THREE.Sprite {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = 'rgba(6, 11, 22, 0.88)';
    ctx.strokeStyle = colorHex;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(10, 20, 492, 88, 18);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${fontSize * 2}px monospace, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text.slice(0, 28), 256, 64);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    this.disposableTextures.push(texture);

    const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: true });
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(4.2, 1.05, 1);
    return sprite;
  }

  // --- WEATHER PARTICLES ---
  private setupWeatherParticles() {
    if (this.rainParticles) {
      this.scene.remove(this.rainParticles);
      this.rainParticles = null;
    }

    const weather = this.blueprint.environment.weather;
    if (weather !== 'rain' && weather !== 'storm') return;

    const count = weather === 'storm' ? 3200 : 2000;
    this.rainGeometry = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 160;
      positions[i * 3 + 1] = Math.random() * 65;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 160;
    }

    this.rainGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const rainMat = new THREE.PointsMaterial({
      color: weather === 'storm' ? 0xe0f2fe : 0x7dd3fc,
      size: weather === 'storm' ? 0.32 : 0.24,
      transparent: true,
      opacity: weather === 'storm' ? 0.85 : 0.68,
    });

    this.rainParticles = new THREE.Points(this.rainGeometry, rainMat);
    this.scene.add(this.rainParticles);
  }

  // --- CONTROLS & POINTER LOCK ---
  private isTypingInDOM(e?: Event): boolean {
    if (this.inputBlocked) return true;
    const el = (e?.target as HTMLElement) || (document.activeElement as HTMLElement | null);
    if (!el) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
  }

  public setInputBlocked(blocked: boolean) {
    this.inputBlocked = blocked;
    if (blocked) {
      this.keys = {};
      this.isSprinting = false;
      this.isMouseDown = false;
      if (typeof document !== 'undefined' && document.pointerLockElement) {
        document.exitPointerLock?.();
      }
    }
  }

  private setupControls() {
    const dom = this.renderer.domElement;

    this.boundKeyDown = (e: KeyboardEvent) => {
      if (this.isTypingInDOM(e)) return;

      const k = e.key.toLowerCase();
      this.keys[k] = true;
      if (e.key === 'Shift') this.isSprinting = true;

      // Jump on Space (in ground modes)
      if (e.code === 'Space' && this.cameraMode !== 'drone') {
        e.preventDefault();
        if (this.isGrounded) {
          this.playerVelY = this.hasHoverBoots ? 13.5 : 8.2;
          this.isGrounded = false;
          soundEngine.playJumpSound(this.hasHoverBoots);
        }
      }

      // [V] Cycle Camera Mode
      if (k === 'v') {
        this.cycleCameraMode();
      }

      // [F] Toggle Cyber-Bike Mount
      if (k === 'f') {
        this.toggleCyberBike();
      }

      // [O] Orbital Vantage Teleport (if Skyway Pass owned)
      if (k === 'o') {
        this.toggleOrbitalVantage();
      }
    };

    this.boundKeyUp = (e: KeyboardEvent) => {
      this.keys[e.key.toLowerCase()] = false;
      if (e.key === 'Shift') this.isSprinting = false;
    };

    this.boundMouseDown = (e: MouseEvent) => {
      if (this.inputBlocked) return;
      this.isMouseDown = true;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;

      // Engage smooth FPS Pointer Lock on left-click if not already locked
      if (e.button === 0 && !this.isPointerLocked && dom.requestPointerLock) {
        try {
          dom.requestPointerLock();
        } catch {}
      }
    };

    this.boundMouseUp = () => {
      this.isMouseDown = false;
    };

    this.boundPointerLockChange = () => {
      this.isPointerLocked = document.pointerLockElement === dom;
    };

    this.boundMouseMove = (e: MouseEvent) => {
      if (this.inputBlocked) return;
      if (!this.isPointerLocked && !this.isMouseDown) return;

      const dx = this.isPointerLocked ? e.movementX : e.clientX - this.lastMouseX;
      const dy = this.isPointerLocked ? e.movementY : e.clientY - this.lastMouseY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;

      const sensitivity = this.isPointerLocked ? 0.0022 : 0.0032;
      this.playerRot.yaw -= dx * sensitivity;
      this.playerRot.pitch -= dy * sensitivity;
      this.playerRot.pitch = Math.max(-Math.PI / 2.3, Math.min(Math.PI / 2.3, this.playerRot.pitch));
    };

    this.boundTouchStart = (e: TouchEvent) => {
      if (this.inputBlocked || e.touches.length === 0) return;
      this.touchStartX = e.touches[0].clientX;
      this.touchStartY = e.touches[0].clientY;
    };

    this.boundTouchMove = (e: TouchEvent) => {
      if (this.inputBlocked || e.touches.length === 0) return;
      const dx = e.touches[0].clientX - this.touchStartX;
      const dy = e.touches[0].clientY - this.touchStartY;
      this.touchStartX = e.touches[0].clientX;
      this.touchStartY = e.touches[0].clientY;

      this.playerRot.yaw -= dx * 0.004;
      this.playerRot.pitch -= dy * 0.004;
      this.playerRot.pitch = Math.max(-Math.PI / 2.3, Math.min(Math.PI / 2.3, this.playerRot.pitch));
    };

    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    dom.addEventListener('mousedown', this.boundMouseDown);
    window.addEventListener('mouseup', this.boundMouseUp);
    window.addEventListener('mousemove', this.boundMouseMove);
    document.addEventListener('pointerlockchange', this.boundPointerLockChange);
    dom.addEventListener('touchstart', this.boundTouchStart, { passive: true });
    dom.addEventListener('touchmove', this.boundTouchMove, { passive: true });
  }

  // --- CAMERA, UPGRADES & SPECIAL MODES ---
  public cycleCameraMode(): CameraMode {
    const order: CameraMode[] = ['first_person', 'third_person', 'drone'];
    const next = order[(order.indexOf(this.cameraMode) + 1) % order.length];
    this.cameraMode = next;
    this.playerAvatarGroup.visible = next !== 'first_person' || this.isRidingBike;
    if (next === 'drone' && this.playerPos.y < 14) {
      this.playerPos.y = Math.max(this.playerPos.y + 12, 16);
    }
    soundEngine.playInteractBlip();
    this.callbacks.onCameraModeChange?.(next);
    return next;
  }

  public syncUpgrades(ownedIds: Set<string>) {
    this.hasHoverBoots = ownedIds.has('item-hover-boots') || ownedIds.has('item-hover-boost');
    this.hasBikeLicense = ownedIds.has('item-bike-license');
    this.hasSkywayPass = ownedIds.has('item-drone-pass');
  }

  public toggleCyberBike(): boolean {
    if (!this.hasBikeLicense && !this.isRidingBike) {
      this.callbacks.onStatusToast?.('Unlock "Electra Cyber-Bike Key" in [TAB] → Economy Store to summon your hover-bike!');
      soundEngine.playInteractBlip();
      return false;
    }

    this.isRidingBike = !this.isRidingBike;
    this.playerBikeMesh.visible = this.isRidingBike;
    if (this.isRidingBike && this.cameraMode === 'first_person') {
      // Switch automatically to 3rd-person when mounting bike for awesome visual feel
      this.cameraMode = 'third_person';
      this.callbacks.onCameraModeChange?.('third_person');
    }
    this.playerAvatarGroup.visible = this.cameraMode !== 'first_person' || this.isRidingBike;
    soundEngine.playVehicleToggle(this.isRidingBike);
    this.callbacks.onRideStateChange?.(this.isRidingBike);
    this.callbacks.onStatusToast?.(
      this.isRidingBike ? 'Mounted Electra Cyber-Bike! Press [F] anytime to dismount.' : 'Dismounted Cyber-Bike.'
    );
    return this.isRidingBike;
  }

  public toggleOrbitalVantage() {
    if (!this.hasSkywayPass) {
      this.callbacks.onStatusToast?.('Purchase "Space Station Skyway Pass" in [TAB] → Economy Store for orbital teleport!');
      return;
    }
    this.isInOrbitView = !this.isInOrbitView;
    soundEngine.playCommandPatchSound();
    if (this.isInOrbitView) {
      this.savedGroundPos.copy(this.playerPos);
      const h = (this.blueprint.specialFeatures?.spaceStationHeight || 92) - 4;
      this.cameraMode = 'drone';
      this.callbacks.onCameraModeChange?.('drone');
      this.playerPos.set(-30, h, -32);
      this.playerRot.yaw = -0.55;
      this.playerRot.pitch = -0.45;
      this.callbacks.onStatusToast?.('Docked at Orbital Stratosphere Vantage! Press [O] to return to surface.');
    } else {
      this.cameraMode = 'first_person';
      this.callbacks.onCameraModeChange?.('first_person');
      this.playerPos.copy(this.savedGroundPos);
      this.playerRot.pitch = 0;
      this.callbacks.onStatusToast?.('Returned to surface coordinates.');
    }
  }

  // --- LIVE MUTATION METHODS (WORLD PATCHES & DIRECTOR) ---
  public setWeather(weather: WeatherType) {
    this.blueprint.environment.weather = weather;
    this.setupWeatherParticles();

    const isWet = weather === 'rain' || weather === 'storm';
    if (this.groundMat) {
      this.groundMat.roughness = isWet ? 0.26 : 0.82;
      this.groundMat.metalness = isWet ? 0.48 : 0.12;
      this.groundMat.needsUpdate = true;
    }

    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.density = weather === 'fog' ? 0.015 : weather === 'storm' ? 0.009 : 0.0048;
    }
  }

  public setTimeOfDay(time: TimeOfDay, clock: string) {
    this.blueprint.environment.timeOfDay = time;
    this.blueprint.environment.timeClock = clock;
    this.applyTimeAtmosphere(time);
  }

  private applyTimeAtmosphere(time: TimeOfDay) {
    const palette = TIME_PALETTES[time] || TIME_PALETTES.sunset;

    const fogCol = new THREE.Color(palette.fogColor);
    this.scene.background = fogCol;
    if (this.scene.fog) {
      this.scene.fog.color.copy(fogCol);
    }

    if (this.skyDomeMat) {
      this.skyDomeMat.uniforms.uTopColor.value.set(palette.topColor);
      this.skyDomeMat.uniforms.uHorizonColor.value.set(palette.horizonColor);
      this.skyDomeMat.uniforms.uBottomColor.value.set(palette.bottomColor);
      this.skyDomeMat.uniforms.uSunColor.value.set(palette.sunColor);
      this.skyDomeMat.uniforms.uSunDir.value.set(...palette.sunPos).normalize();
      this.skyDomeMat.uniforms.uNightFactor.value = palette.nightFactor;
    }

    if (this.oceanMat) {
      this.oceanMat.uniforms.uSkyColor.value.set(palette.horizonColor);
      this.oceanMat.uniforms.uSunColor.value.set(palette.sunColor);
      this.oceanMat.uniforms.uSunDir.value.set(...palette.sunPos).normalize();
    }

    if (this.ambientLight) {
      this.ambientLight.color.set(palette.horizonColor);
      this.ambientLight.intensity = palette.ambientIntensity;
    }
    if (this.hemiLight) {
      this.hemiLight.color.set(palette.topColor);
    }
    if (this.sunLight) {
      this.sunLight.color.set(palette.sunColor);
      this.sunLight.intensity = palette.sunIntensity;
      this.sunLight.position.set(...palette.sunPos);
    }

    this.bloomPass.strength = time === 'night' ? 0.62 : time === 'sunset' ? 0.5 : 0.34;
  }

  public setTransitSpeedMultiplier(mult: number) {
    this.transitSpeedMultiplier = Math.max(0.4, Math.min(2.5, mult));
  }

  public addBuilding(b: BuildingData) {
    this.blueprint.buildings.push(b);
    this.createBuildingMesh(b);
  }

  public modifyBuilding(buildingId: string, updates: Partial<BuildingData>) {
    const existing = this.buildingMeshes.get(buildingId);
    if (!existing) return;

    const updatedData: BuildingData = { ...existing.data, ...updates };
    this.buildingsGroup.remove(existing.group);
    this.buildingMeshes.delete(buildingId);

    this.blueprint.buildings = this.blueprint.buildings.map((b) =>
      b.id === buildingId ? updatedData : b
    );
    this.createBuildingMesh(updatedData);
    this.rebuildColliders();
  }

  public removeBuilding(buildingId: string) {
    const existing = this.buildingMeshes.get(buildingId);
    if (!existing) return;

    this.buildingsGroup.remove(existing.group);
    this.buildingMeshes.delete(buildingId);
    this.blueprint.buildings = this.blueprint.buildings.filter((b) => b.id !== buildingId);
    this.rebuildColliders();
  }

  public addVehicles(vehs: VehicleData[]) {
    vehs.forEach((veh) => {
      this.blueprint.vehicles.push(veh);
      this.spawnSingleVehicle(veh);
    });
  }

  public clearVehicles() {
    while (this.vehiclesGroup.children.length > 0) {
      this.vehiclesGroup.remove(this.vehiclesGroup.children[0]);
    }
    this.dynamicVehicles = [];
    this.blueprint.vehicles = [];
  }

  public addNPC(npc: NPCData) {
    this.blueprint.npcs.push(npc);
    this.createNPCMesh(npc);
  }

  public setSpaceStation(enabled: boolean, height?: number) {
    this.blueprint.specialFeatures = {
      ...this.blueprint.specialFeatures,
      hasSpaceStation: enabled,
      spaceStationHeight: height || this.blueprint.specialFeatures?.spaceStationHeight || 92,
    };
    this.buildSpaceStation();
  }

  public updateTerrain(updates: Partial<TerrainConfig>) {
    this.blueprint.terrain = { ...this.blueprint.terrain, ...updates };
    this.rebuildFromBlueprint(this.blueprint);
  }

  public getPlayerTelemetry(): LivePlayerTelemetry {
    return {
      position: [this.playerPos.x, this.playerPos.y, this.playerPos.z],
      rotation: this.playerRot.yaw,
      cameraMode: this.cameraMode,
      isRidingBike: this.isRidingBike,
      speed: Math.round(this.currentSpeed),
    };
  }

  // --- AXIS-SEPARATED COLLISION CHECK (SMOOTH WALL SLIDING) ---
  private collidesAt(x: number, z: number): boolean {
    const r = this.isRidingBike ? 0.85 : 0.58;
    const playerBox = new THREE.Box3(
      new THREE.Vector3(x - r, this.playerPos.y - 1.4, z - r),
      new THREE.Vector3(x + r, this.playerPos.y + 0.5, z + r)
    );
    for (const col of this.colliders) {
      if (playerBox.intersectsBox(col)) return true;
    }
    return false;
  }

  // --- CROSSHAIR RAYCASTING (10Hz THROTTLED) ---
  private updateCrosshairTarget(elapsed: number) {
    if (elapsed - this.lastRaycastTime < 0.1) return;
    this.lastRaycastTime = elapsed;

    this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
    this.raycaster.far = 95;

    const candidates = [
      ...this.beaconsGroup.children,
      ...this.npcsGroup.children,
      ...this.buildingsGroup.children,
    ];

    const hits = this.raycaster.intersectObjects(candidates, true);
    let found: CrosshairTarget | null = null;

    if (hits.length > 0) {
      const hit = hits[0];
      const ud = hit.object.userData;
      if (ud?.interactType === 'building' && ud.buildingId) {
        const b = this.buildingMeshes.get(ud.buildingId)?.data;
        if (b) {
          found = {
            type: 'building',
            id: b.id,
            name: b.name || b.id,
            subtitle: `${b.type.replace('_', ' ').toUpperCase()} • ${b.size[1]}m`,
            distance: Math.round(hit.distance),
            position: b.position,
          };
        }
      } else if (ud?.interactType === 'npc' && ud.npcId) {
        const n = this.npcMeshes.get(ud.npcId)?.data;
        if (n) {
          found = {
            type: 'npc',
            id: n.id,
            name: n.name,
            subtitle: n.occupation,
            distance: Math.round(hit.distance),
            position: n.position,
          };
        }
      } else if (ud?.interactType === 'beacon' && ud.objectiveId) {
        const bEntry = this.beaconEntries.find((e) => e.prompt.objectiveId === ud.objectiveId);
        if (bEntry) {
          found = {
            type: 'beacon',
            id: bEntry.prompt.objectiveId,
            name: bEntry.prompt.missionTitle,
            subtitle: bEntry.prompt.objectiveText,
            distance: Math.round(hit.distance),
            position: bEntry.prompt.position,
          };
        }
      }
    }

    const nextKey = found ? `${found.type}:${found.id}:${Math.floor(found.distance / 3)}` : null;
    if (nextKey !== this.lastCrosshairKey) {
      this.lastCrosshairKey = nextKey;
      this.callbacks.onCrosshairTargetChange?.(found);
    }
  }

  // --- MAIN 60 FPS SIMULATION LOOP ---
  private animate() {
    this.animFrameId = requestAnimationFrame(this.animate);
    const delta = Math.min(this.clock.getDelta(), 0.1);
    const elapsed = this.clock.getElapsedTime();

    // 1. Player Movement, Camera Modes & Physics-Lite
    const baseWalk = this.isRidingBike ? 26 : 10.5;
    const sprintMult = this.isSprinting ? (this.hasHoverBoots ? 2.45 : 1.75) : 1.0;
    const targetSpeed = (this.cameraMode === 'drone' ? 24 : baseWalk) * sprintMult;

    const forward = new THREE.Vector3(-Math.sin(this.playerRot.yaw), 0, -Math.cos(this.playerRot.yaw));
    const right = new THREE.Vector3(Math.cos(this.playerRot.yaw), 0, -Math.sin(this.playerRot.yaw));

    const moveDir = new THREE.Vector3();
    if (!this.inputBlocked) {
      if (this.keys['w'] || this.keys['arrowup']) moveDir.add(forward);
      if (this.keys['s'] || this.keys['arrowdown']) moveDir.sub(forward);
      if (this.keys['d'] || this.keys['arrowright']) moveDir.add(right);
      if (this.keys['a'] || this.keys['arrowleft']) moveDir.sub(right);
    }

    const prevPos = this.playerPos.clone();

    if (this.cameraMode === 'drone') {
      // Free-fly 6-DOF Drone Camera
      if (moveDir.lengthSq() > 0) {
        moveDir.normalize().multiplyScalar(targetSpeed * delta);
        this.playerPos.add(moveDir);
      }
      if (!this.inputBlocked) {
        if (this.keys[' '] || this.keys['q']) this.playerPos.y += 18 * delta;
        if (this.keys['c'] || this.keys['control']) this.playerPos.y -= 18 * delta;
      }
      this.playerPos.x = Math.max(-125, Math.min(125, this.playerPos.x));
      this.playerPos.z = Math.max(-125, Math.min(125, this.playerPos.z));
      const minDroneY = this.getTerrainHeightAt(this.playerPos.x, this.playerPos.z) + 2.0;
      this.playerPos.y = Math.max(minDroneY, Math.min(135, this.playerPos.y));
    } else {
      // Ground / Jump / Bike Movement with Smooth Axis-Separated Wall Sliding
      if (moveDir.lengthSq() > 0) {
        moveDir.normalize().multiplyScalar(targetSpeed * delta);
        const nextX = Math.max(-114, Math.min(114, this.playerPos.x + moveDir.x));
        const nextZ = Math.max(-114, Math.min(114, this.playerPos.z + moveDir.z));

        // Prevent walking deep into ocean unless riding skimmer/boots
        const maxWaterZ = this.blueprint.environment.ocean ? 64 : 114;
        const clampedZ = Math.min(maxWaterZ, nextZ);

        if (!this.collidesAt(nextX, this.playerPos.z)) {
          this.playerPos.x = nextX;
        }
        if (!this.collidesAt(this.playerPos.x, clampedZ)) {
          this.playerPos.z = clampedZ;
        }
      }

      // Gravity & Terrain Following
      const groundH = Math.max(-1.1, this.getTerrainHeightAt(this.playerPos.x, this.playerPos.z));
      const eyeOffset = this.isRidingBike ? 1.55 : 1.72;
      this.playerVelY -= 24.0 * delta;
      this.playerPos.y += this.playerVelY * delta;

      if (this.playerPos.y <= groundH + eyeOffset) {
        this.playerPos.y = groundH + eyeOffset;
        this.playerVelY = 0;
        this.isGrounded = true;
      }
    }

    const distMoved = Math.hypot(this.playerPos.x - prevPos.x, this.playerPos.z - prevPos.z);
    this.currentSpeed = delta > 0 ? distMoved / delta : 0;

    // Surface-aware footsteps
    if (this.cameraMode !== 'drone' && this.isGrounded && !this.isRidingBike && distMoved > 0.001) {
      this.strideAccumulator += distMoved;
      const strideLen = this.isSprinting ? 2.6 : 1.95;
      if (this.strideAccumulator >= strideLen) {
        this.strideAccumulator = 0;
        const surf =
          this.blueprint.environment.ocean && this.playerPos.z > 48
            ? 'water'
            : this.blueprint.environment.ocean && this.playerPos.z > 34
            ? 'sand'
            : 'asphalt';
        soundEngine.playFootstep(surf, this.isSprinting);
      }
    }

    // Spatial ocean volume update
    soundEngine.updateSpatialProximity(this.playerPos.z);

    // Update Avatar & Camera Transform
    const groundUnderPlayer = Math.max(-1.1, this.getTerrainHeightAt(this.playerPos.x, this.playerPos.z));
    this.playerAvatarGroup.position.set(
      this.playerPos.x,
      this.cameraMode === 'drone' ? groundUnderPlayer : this.playerPos.y - (this.isRidingBike ? 1.55 : 1.72),
      this.playerPos.z
    );
    this.playerAvatarGroup.rotation.y = this.playerRot.yaw;

    if (this.cameraMode === 'third_person') {
      const dist = this.isRidingBike ? 5.8 : 4.4;
      const camOffset = new THREE.Vector3(
        Math.sin(this.playerRot.yaw) * Math.cos(this.playerRot.pitch) * dist,
        1.45 - Math.sin(this.playerRot.pitch) * (dist * 0.65),
        Math.cos(this.playerRot.yaw) * Math.cos(this.playerRot.pitch) * dist
      );
      const desiredCam = this.playerPos.clone().add(camOffset);
      const minCamY = this.getTerrainHeightAt(desiredCam.x, desiredCam.z) + 0.65;
      desiredCam.y = Math.max(minCamY, desiredCam.y);
      this.camera.position.copy(desiredCam);
      this.camera.lookAt(this.playerPos.x, this.playerPos.y + 0.15, this.playerPos.z);
    } else {
      const headBob =
        this.cameraMode === 'first_person' && this.isGrounded && !this.isRidingBike && this.currentSpeed > 1
          ? Math.sin(elapsed * (this.isSprinting ? 13 : 9)) * 0.045
          : 0;
      this.camera.position.set(this.playerPos.x, this.playerPos.y + headBob, this.playerPos.z);
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.y = this.playerRot.yaw;
      this.camera.rotation.x = this.playerRot.pitch;
    }

    // Keep SkyDome centered on camera
    if (this.skyDomeMesh) {
      this.skyDomeMesh.position.copy(this.camera.position);
    }

    // 2. Shader Uniform Updates & Storm Lightning
    if (this.oceanMat) {
      this.oceanMat.uniforms.uTime.value = elapsed;
    }
    if (this.skyDomeMat) {
      this.skyDomeMat.uniforms.uTime.value = elapsed;

      if (this.blueprint.environment.weather === 'storm') {
        this.lightningTimer -= delta;
        if (this.lightningTimer <= 0) {
          this.lightningFlash = 0.9;
          this.lightningTimer = 4 + Math.random() * 7;
          soundEngine.playThunderclap();
        }
      }
      if (this.lightningFlash > 0) {
        this.lightningFlash = Math.max(0, this.lightningFlash - delta * 3.8);
      }
      this.skyDomeMat.uniforms.uLightning.value = this.lightningFlash;
    }

    // 3. Animate Dynamic Vehicles (supports E-W, N-S, diagonal, sky & sea routes)
    this.dynamicVehicles.forEach((item) => {
      const effSpeed = item.data.speed * this.transitSpeedMultiplier;
      item.currentT += delta * effSpeed;

      if (item.data.routeType === 'ground_loop') {
        const dx = item.data.direction[0] || 0;
        const dz = item.data.direction[2] || 0;
        const range = 180;
        const offset = ((item.currentT % range) - range / 2);
        if (Math.abs(dz) > Math.abs(dx)) {
          item.mesh.position.z = offset * Math.sign(dz || 1);
          item.mesh.position.x = item.origin.x;
        } else {
          item.mesh.position.x = offset * Math.sign(dx || 1);
          item.mesh.position.z = item.origin.z;
        }
      } else if (item.data.routeType === 'sky_lane') {
        item.mesh.position.x += (item.data.direction[0] || 0.7) * effSpeed * delta;
        item.mesh.position.z += (item.data.direction[2] || 0.4) * effSpeed * delta;
        item.mesh.position.y = (item.data.altitude || 22) + Math.sin(elapsed * 1.6 + item.origin.x) * 1.2;

        if (item.mesh.position.x > 110) item.mesh.position.x = -110;
        if (item.mesh.position.x < -110) item.mesh.position.x = 110;
        if (item.mesh.position.z > 110) item.mesh.position.z = -110;
        if (item.mesh.position.z < -110) item.mesh.position.z = 110;
      } else if (item.data.routeType === 'water_patrol') {
        const waveX = Math.sin(elapsed * 0.35 + item.origin.x * 0.05) * 58;
        const dirSign = Math.cos(elapsed * 0.35 + item.origin.x * 0.05) >= 0 ? 1 : -1;
        item.mesh.position.x = waveX;
        item.mesh.position.y = -0.15 + Math.sin(elapsed * 1.6) * 0.22;
        item.mesh.rotation.y = dirSign > 0 ? 0 : Math.PI;
      }
    });

    // 4. Space Station Rotation
    if (this.spaceStationGroup) {
      this.spaceStationGroup.rotation.y = elapsed * 0.06;
    }

    // 5. Rain Particles
    if (this.rainParticles && this.rainGeometry) {
      const isStorm = this.blueprint.environment.weather === 'storm';
      const posAttr = this.rainGeometry.attributes.position as THREE.BufferAttribute;
      const fallSpeed = isStorm ? 58 : 42;
      const windX = isStorm ? -10 * delta : -2 * delta;

      for (let i = 0; i < posAttr.count; i++) {
        let x = posAttr.getX(i) + windX;
        let y = posAttr.getY(i) - delta * fallSpeed;
        if (y < 0) {
          y = 62;
          x = this.playerPos.x + (Math.random() - 0.5) * 150;
          posAttr.setZ(i, this.playerPos.z + (Math.random() - 0.5) * 150);
        }
        posAttr.setX(i, x);
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;
    }

    // 6. NPCs Proximity Check (only fires callback on NPC change!)
    let nearestNPC: NPCData | null = null;
    let minNpcDist = 5.5;

    this.npcMeshes.forEach((item) => {
      const baseGround = this.getTerrainHeightAt(item.data.position[0], item.data.position[2]);
      item.group.position.y = baseGround + Math.sin(elapsed * 2.2 + item.data.position[0]) * 0.04;

      const dist = Math.hypot(
        this.playerPos.x - item.group.position.x,
        this.playerPos.z - item.group.position.z
      );
      // NPC gently turns toward nearby player
      if (dist < 9) {
        const angleToPlayer = Math.atan2(
          this.playerPos.x - item.group.position.x,
          this.playerPos.z - item.group.position.z
        );
        item.group.rotation.y = angleToPlayer;
      }
      if (dist < minNpcDist && Math.abs(this.playerPos.y - item.group.position.y) < 6) {
        minNpcDist = dist;
        nearestNPC = item.data;
      }
    });

    const nextNpcId = (nearestNPC as NPCData | null)?.id ?? null;
    if (nextNpcId !== this.lastNearbyNpcId) {
      this.lastNearbyNpcId = nextNpcId;
      this.callbacks.onNearbyNPCChange?.(nearestNPC);
    }

    // 7. Mission Beacons Animation & Proximity Check
    let nearestBeacon: ActiveBeaconPrompt | null = null;
    let minBeaconDist = 7.0;

    this.beaconEntries.forEach((bEntry) => {
      bEntry.crystal.rotation.y = elapsed * 1.8;
      bEntry.crystal.position.y = 2.3 + Math.sin(elapsed * 2.6) * 0.28;
      const pulse = 1 + Math.sin(elapsed * 3.5) * 0.15;
      bEntry.ring.scale.set(pulse, pulse, 1);

      const dist = Math.hypot(
        this.playerPos.x - bEntry.prompt.position[0],
        this.playerPos.z - bEntry.prompt.position[2]
      );
      if (dist < minBeaconDist && Math.abs(this.playerPos.y - bEntry.prompt.position[1]) < 8) {
        minBeaconDist = dist;
        nearestBeacon = {
          ...bEntry.prompt,
          distance: Math.round(dist * 10) / 10,
        };
      }
    });

    const nextBeaconKey = nearestBeacon
      ? `${(nearestBeacon as ActiveBeaconPrompt).objectiveId}:${Math.round((nearestBeacon as ActiveBeaconPrompt).distance)}`
      : null;
    if (nextBeaconKey !== this.lastNearbyBeaconKey) {
      this.lastNearbyBeaconKey = nextBeaconKey;
      this.callbacks.onNearbyBeaconChange?.(nearestBeacon);
    }

    // 8. Throttled Crosshair Raycasting
    this.updateCrosshairTarget(elapsed);

    // 9. Render via Selective Bloom Composer
    this.composer.render();
  }

  // --- WINDOW RESIZE ---
  private onWindowResize() {
    if (!this.container) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.composer.setSize(width, height);
    this.bloomPass.resolution.set(width, height);
  }

  // --- COMPLETE GPU & EVENT LISTENER CLEANUP ---
  public destroy() {
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }

    const dom = this.renderer.domElement;
    window.removeEventListener('resize', this.boundResize);
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    dom.removeEventListener('mousedown', this.boundMouseDown);
    window.removeEventListener('mouseup', this.boundMouseUp);
    window.removeEventListener('mousemove', this.boundMouseMove);
    document.removeEventListener('pointerlockchange', this.boundPointerLockChange);
    dom.removeEventListener('touchstart', this.boundTouchStart);
    dom.removeEventListener('touchmove', this.boundTouchMove);

    if (typeof document !== 'undefined' && document.pointerLockElement === dom) {
      document.exitPointerLock?.();
    }

    // Dispose all geometries and materials
    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).geometry) {
        (obj as THREE.Mesh).geometry.dispose();
      }
      const mat = (obj as THREE.Mesh).material;
      if (Array.isArray(mat)) {
        mat.forEach((m) => m.dispose());
      } else if (mat) {
        mat.dispose();
      }
    });

    this.disposableTextures.forEach((t) => t.dispose());
    this.disposableTextures = [];

    this.composer.dispose();
    if (dom && dom.parentNode) {
      dom.parentNode.removeChild(dom);
    }
    this.renderer.dispose();
  }
}
