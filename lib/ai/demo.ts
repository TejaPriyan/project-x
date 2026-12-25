import { AIProvider, AIWorldContext, NPCResponseResult, WorldCommandContext } from './provider';
import {
  WorldBlueprint,
  NPCData,
  MissionData,
  WorldEvent,
  WorldPatch,
  WeatherType,
  TimeOfDay,
  BuildingData,
  VehicleData,
  LocationPOI,
  EnvironmentConfig,
  TerrainConfig,
} from '@/types/world';
import { NPCMemoryManager } from '../memory/npc-memory';

const COLOR_SWATCHES: Record<string, { base: string; accent: string; label: string }> = {
  gold: { base: '#291d09', accent: '#fbbf24', label: 'Solar Gold' },
  golden: { base: '#291d09', accent: '#fbbf24', label: 'Solar Gold' },
  amber: { base: '#2a1a10', accent: '#f59e0b', label: 'Warm Amber' },
  cyan: { base: '#081b26', accent: '#00f0ff', label: 'Cyber Cyan' },
  blue: { base: '#0b192c', accent: '#38bdf8', label: 'Electric Blue' },
  purple: { base: '#1a102b', accent: '#a855f7', label: 'Quantum Violet' },
  violet: { base: '#1a102b', accent: '#a855f7', label: 'Quantum Violet' },
  pink: { base: '#260d1f', accent: '#ec4899', label: 'Neon Magenta' },
  magenta: { base: '#260d1f', accent: '#ec4899', label: 'Neon Magenta' },
  red: { base: '#260e10', accent: '#ef4444', label: 'Crimson Pulse' },
  crimson: { base: '#260e10', accent: '#ef4444', label: 'Crimson Pulse' },
  green: { base: '#07241a', accent: '#10b981', label: 'Bio Emerald' },
  emerald: { base: '#07241a', accent: '#10b981', label: 'Bio Emerald' },
  white: { base: '#1e293b', accent: '#f8fafc', label: 'Pure Titanium' },
};

function findOpenPlacement(
  existingBuildings: BuildingData[],
  preferredPos?: [number, number, number],
  footprint: [number, number] = [18, 18]
): [number, number, number] {
  const candidates: [number, number][] = [];
  if (preferredPos) {
    candidates.push([preferredPos[0], preferredPos[2]]);
  }

  const radii = [24, 38, 52, 68, 82];
  for (const r of radii) {
    for (let deg = 0; deg < 360; deg += 30) {
      const rad = (deg * Math.PI) / 180;
      const cx = (preferredPos ? preferredPos[0] * 0.4 : 0) + Math.cos(rad) * r;
      const cz = (preferredPos ? preferredPos[2] * 0.4 : -15) + Math.sin(rad) * r;
      // Avoid ocean zone (+Z > 42) and main road strips (z near 2 or 28, x near 0)
      if (cz > 36 || cz < -92 || Math.abs(cx) > 92) continue;
      if (Math.abs(cz - 2) < 9 || Math.abs(cz - 28) < 7) continue;
      candidates.push([Math.round(cx), Math.round(cz)]);
    }
  }

  for (const [cx, cz] of candidates) {
    const overlaps = existingBuildings.some((b) => {
      const dx = Math.abs(b.position[0] - cx);
      const dz = Math.abs(b.position[2] - cz);
      const minX = (b.size[0] + footprint[0]) * 0.55 + 3;
      const minZ = (b.size[2] + footprint[1]) * 0.55 + 3;
      return dx < minX && dz < minZ;
    });
    if (!overlaps) {
      return [cx, 0, cz];
    }
  }

  return [Math.round((Math.random() - 0.5) * 80), 0, Math.round(-25 + (Math.random() - 0.5) * 40)];
}

export class DemoProvider implements AIProvider {
  readonly name = 'Project X Built-In Neural Engine (Zero-Key)';
  readonly isDemo = true;

  async generateWorld(prompt: string, advancedSettings?: Record<string, any>): Promise<WorldBlueprint> {
    const text = prompt.toLowerCase();
    const useExplicit = Boolean(advancedSettings?.useAdvanced);

    // 1. Biome & Theme Synthesis (combines prompt intelligence + explicit Advanced Controls)
    const promptIsMars = text.includes('mars') || text.includes('crater') || text.includes('red planet') || text.includes('olympus');
    const promptIsForest = text.includes('forest') || text.includes('tree') || text.includes('woods') || text.includes('jungle') || text.includes('fungal') || text.includes('bioluminescent');
    const promptIsFloating = text.includes('floating') || text.includes('cloud') || text.includes('island') || text.includes('sky city') || text.includes('alpine');
    const promptIsDesert = text.includes('desert') || text.includes('dune') || text.includes('ancient') || text.includes('pyramid') || text.includes('sandstone') || text.includes('kingdom');
    const promptIsCyber = text.includes('cyber') || text.includes('neon') || text.includes('matrix') || text.includes('shinjuku') || text.includes('hacker');
    const isIndia = text.includes('india') || text.includes('vedic') || text.includes('mumbai') || text.includes('bengaluru') || text.includes('goa') || text.includes('chai') || text.includes('dravidian') || text.includes('temple');

    let biome: EnvironmentConfig['biome'] = 'coastal';
    if (useExplicit && advancedSettings?.biome) {
      biome = advancedSettings.biome as EnvironmentConfig['biome'];
    } else if (promptIsMars || promptIsDesert) {
      biome = 'desert';
    } else if (promptIsForest) {
      biome = 'forest';
    } else if (promptIsFloating) {
      biome = 'alpine';
    } else if (promptIsCyber && !text.includes('beach') && !text.includes('coast')) {
      biome = 'cyber-metropolis';
    } else {
      biome = 'coastal';
    }

    const isMars = promptIsMars || (biome === 'desert' && !promptIsDesert);
    const isForest = biome === 'forest';
    const isFloating = biome === 'alpine';
    const isCyber = biome === 'cyber-metropolis' || promptIsCyber;

    const hasBeach = useExplicit && typeof advancedSettings?.hasBeach === 'boolean'
      ? Boolean(advancedSettings.hasBeach)
      : (biome === 'coastal' || text.includes('beach') || text.includes('ocean') || text.includes('sea') || text.includes('coast'));

    const hasSpaceStation = useExplicit && typeof advancedSettings?.hasSpaceStation === 'boolean'
      ? Boolean(advancedSettings.hasSpaceStation)
      : (text.includes('space station') || text.includes('orbital') || text.includes('satellite') || text.includes('tether') || isMars || isCyber);

    // 2. Weather & Time of Day
    let weather: WeatherType = 'rain';
    if (useExplicit && advancedSettings?.weather) {
      weather = advancedSettings.weather as WeatherType;
    } else if (text.includes('sunny') || text.includes('clear') || text.includes('sun-dappled')) {
      weather = 'sunny';
    } else if (text.includes('storm') || text.includes('monsoon') || text.includes('thunder')) {
      weather = 'storm';
    } else if (text.includes('fog') || text.includes('mist') || text.includes('dust')) {
      weather = 'fog';
    } else if (text.includes('cloudy') || text.includes('overcast')) {
      weather = 'cloudy';
    } else if (text.includes('rain') || text.includes('wet')) {
      weather = 'rain';
    } else {
      weather = biome === 'desert' ? 'sunny' : 'rain';
    }

    let timeOfDay: TimeOfDay = 'sunset';
    if (useExplicit && advancedSettings?.timeOfDay) {
      timeOfDay = advancedSettings.timeOfDay as TimeOfDay;
    } else if (text.includes('night') || text.includes('dark') || text.includes('midnight')) {
      timeOfDay = 'night';
    } else if (text.includes('sunset') || text.includes('dusk') || text.includes('evening') || text.includes('golden')) {
      timeOfDay = 'sunset';
    } else if (text.includes('morning') || text.includes('sunrise') || text.includes('dawn')) {
      timeOfDay = 'sunrise';
    } else if (text.includes('noon') || text.includes('midday')) {
      timeOfDay = 'noon';
    } else {
      timeOfDay = isCyber ? 'night' : 'sunset';
    }

    const timeClockMap: Record<TimeOfDay, string> = {
      sunrise: '06:18',
      noon: '12:30',
      sunset: '18:42',
      night: '23:30',
    };
    const timeClock = timeClockMap[timeOfDay];

    // 3. Density & Population
    const density: WorldBlueprint['city']['density'] = (useExplicit && advancedSettings?.density)
      ? advancedSettings.density
      : (text.includes('hyper') || text.includes('massive') || text.includes('huge') ? 'hyper' : (isForest ? 'low' : 'high'));

    const targetBuildingCount = density === 'hyper' ? 16 : density === 'high' ? 12 : density === 'medium' ? 9 : 6;
    const populationMap = { low: 14200, medium: 54000, high: 168000, hyper: 840000 };

    // 4. Title & Identity Synthesis
    let worldName = 'Neon Horizon';
    let tagline = prompt.trim().length > 10 ? prompt.trim().slice(0, 115) : 'An AI-synthesized persistent interactive 3D world';

    if (isIndia && hasBeach) {
      worldName = 'Neo-Goa Orbital Coast';
      tagline = 'Futuristic Indian coastal metropolis fusing Dravidian chhatri arches with cybernetic docks & orbital tethers';
    } else if (isIndia && biome === 'desert') {
      worldName = 'Kalinga Surya Citadel';
      tagline = 'Golden sandstone chariot temples, solar astrolabes, and luminous plazas beneath desert skies';
    } else if (isMars) {
      worldName = 'Olympus Crater Redoubt';
      tagline = 'Pressurized geodesic biospheres and rover causeways beneath the iron-oxide skies of Mars';
    } else if (isForest) {
      worldName = 'Sylva Lumina Canopy';
      tagline = 'Bioluminescent mycelial forest sheltering crystalline sanctuaries and living spire towers';
    } else if (isFloating) {
      worldName = 'Aeros Cloud Stratum';
      tagline = 'High-altitude archipelago of anti-gravity spires and sky-bridges above the cloud deck';
    } else if (isCyber) {
      worldName = 'Sector 9 Neo-Grid';
      tagline = 'Hyper-dense vertical megacity drenched in holographic neon, sky-lanes, and synthetic rain';
    } else if (prompt.trim().length > 5) {
      const stopWords = new Set(['create', 'build', 'generate', 'construct', 'synthesize', 'with', 'that', 'this', 'from', 'into', 'huge', 'massive']);
      const words = prompt
        .replace(/[^a-zA-Z0-9\s-]/g, '')
        .split(/\s+/)
        .filter((w) => w.length > 3 && !stopWords.has(w.toLowerCase()))
        .slice(0, 3);
      if (words.length > 0) {
        worldName = words.map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
      }
    }

    // 5. Atmosphere & Terrain Colors
    const skyColors: Record<TimeOfDay, string> = {
      sunrise: '#fb923c',
      noon: isMars ? '#c2410c' : '#38bdf8',
      sunset: isMars ? '#9a3412' : '#fd7e14',
      night: '#060913',
    };
    const ambientColors: Record<TimeOfDay, string> = {
      sunrise: '#fdba74',
      noon: isMars ? '#fb923c' : '#bae6fd',
      sunset: '#f59e0b',
      night: '#1e293b',
    };
    const sunPositions: Record<TimeOfDay, [number, number, number]> = {
      sunrise: [85, 22, -40],
      noon: [20, 88, -25],
      sunset: [-85, 20, -75],
      night: [-50, 65, -60],
    };

    const waterColor = isMars ? '#7f1d1d' : isForest ? '#0d9488' : '#0a3852';
    const groundColor = isMars
      ? '#6c2711'
      : biome === 'desert'
      ? '#78350f'
      : isForest
      ? '#063729'
      : isFloating
      ? '#1e293b'
      : '#141923';

    const terrainType: TerrainConfig['type'] = hasBeach
      ? 'coastal_beach'
      : isMars
      ? 'crater'
      : isForest || isFloating
      ? 'plateau'
      : 'grid_city';

    // 6. Procedural Buildings (collision-free layout)
    const buildings: BuildingData[] = [];

    buildings.push({
      id: 'b-centerpiece',
      name: isIndia ? 'Vedic Cyber Gateway' : isMars ? 'Olympus Biosphere Core' : isForest ? 'Lumina Heart Spire' : 'Nexus Apex Arcology',
      type: isIndia ? 'indian_temple' : isMars ? 'stadium' : 'skyscraper',
      position: [0, 24, -32],
      size: isMars ? [28, 24, 28] : [16, 48, 16],
      color: isIndia ? '#1f1610' : '#0b1322',
      accentColor: isIndia ? '#fbbf24' : isForest ? '#10b981' : '#00f0ff',
      roofStyle: isIndia ? 'chhatri' : isMars ? 'dome' : 'spire',
      hasNeonSign: true,
      signText: worldName.toUpperCase().slice(0, 14),
      isEnterable: true,
    });

    if (text.includes('cafe') || text.includes('chai') || text.includes('coffee') || isIndia || biome === 'coastal') {
      buildings.push({
        id: 'b-cafe',
        name: isIndia ? 'Terminal 7 Masala Chai Lounge' : 'Neon Orbit Synth Cafe',
        type: 'cafe',
        position: [12, 3, 12],
        size: [9, 6.5, 9],
        color: '#291811',
        accentColor: '#f59e0b',
        roofStyle: 'dome',
        hasNeonSign: true,
        signText: isIndia ? '24/7 CHAI LOUNGE' : 'SYNTH CAFE',
        isEnterable: true,
      });
    }

    if (text.includes('shop') || text.includes('market') || text.includes('bazaar') || density !== 'low') {
      buildings.push({
        id: 'b-bazaar',
        name: isIndia ? 'Electronic Spice Bazaar' : 'Quantum Tech Exchange',
        type: 'shop',
        position: [-16, 4.5, 13],
        size: [14, 9, 10],
        color: '#1b162a',
        accentColor: '#a855f7',
        roofStyle: isIndia ? 'chhatri' : 'flat',
        hasNeonSign: true,
        signText: isIndia ? 'CYBER BAZAAR' : 'TECH MARKET',
        isEnterable: true,
      });
    }

    if (text.includes('stadium') || text.includes('arena') || density === 'hyper' || density === 'high') {
      buildings.push({
        id: 'b-stadium',
        name: 'Hyper-Gravity Arena',
        type: 'stadium',
        position: [52, 10, 20],
        size: [28, 18, 24],
        color: '#0f172a',
        accentColor: '#ef4444',
        roofStyle: 'dome',
        hasNeonSign: true,
        signText: 'GRAVITY ARENA',
        isEnterable: true,
      });
    }

    if (hasBeach || text.includes('harbor') || text.includes('port') || text.includes('dock')) {
      buildings.push({
        id: 'b-harbor',
        name: 'Deepwater Autonomous Logistics Dock',
        type: 'harbor_dock',
        position: [-44, 6, 42],
        size: [20, 11, 12],
        color: '#0c1f29',
        accentColor: '#00b4d8',
        roofStyle: 'antenna',
        hasNeonSign: true,
        signText: 'HARBOR DOCK 01',
        isEnterable: true,
      });
    }

    if (hasSpaceStation) {
      buildings.push({
        id: 'b-space-anchor',
        name: isIndia ? 'ISRO Orbital Tether Base' : 'Stratosphere Tether Anchor',
        type: 'space_port',
        position: [-55, 20, -60],
        size: [22, 40, 22],
        color: '#090f1d',
        accentColor: '#38bdf8',
        roofStyle: 'spire',
        hasNeonSign: true,
        signText: 'ORBITAL TETHER',
        isEnterable: true,
      });
    }

    const accentPalette = ['#00f0ff', '#f59e0b', '#ec4899', '#10b981', '#a855f7', '#38bdf8'];
    const roofPalette: NonNullable<BuildingData['roofStyle']>[] = isIndia
      ? ['chhatri', 'dome', 'spire', 'helipad']
      : ['spire', 'helipad', 'dome', 'antenna', 'flat'];

    let idx = 0;
    while (buildings.length < targetBuildingCount && idx < 24) {
      const w = 10 + (idx % 3) * 3;
      const d = 10 + ((idx + 1) % 3) * 3;
      const h = density === 'hyper' ? 28 + (idx % 5) * 9 : 18 + (idx % 4) * 7;
      const spot = findOpenPlacement(buildings, undefined, [w, d]);
      buildings.push({
        id: `b-proc-${idx + 1}`,
        name: `${isIndia ? 'Mandala' : isMars ? 'Habitation' : 'Sector'} Tower ${idx + 1}`,
        type: idx % 3 === 0 ? 'cyber_tower' : idx % 3 === 1 ? 'apartment' : 'skyscraper',
        position: [spot[0], h / 2, spot[2]],
        size: [w, h, d],
        color: isMars ? '#292524' : '#0f172a',
        accentColor: accentPalette[idx % accentPalette.length],
        roofStyle: roofPalette[idx % roofPalette.length],
        hasNeonSign: idx % 2 === 0,
        signText: `SECTOR 0${idx + 1}`,
        isEnterable: idx % 3 === 0,
      });
      idx++;
    }

    // 7. Road Grid
    const roads = [
      {
        id: 'road-main-ew',
        start: [-100, 0.12, 2] as [number, number, number],
        end: [100, 0.12, 2] as [number, number, number],
        lanes: 4,
        isHighway: true,
      },
      {
        id: 'road-central-ns',
        start: [0, 0.12, -85] as [number, number, number],
        end: [0, 0.12, hasBeach ? 42 : 85] as [number, number, number],
        lanes: 3,
        isHighway: true,
      },
    ];
    if (hasBeach) {
      roads.push({
        id: 'road-promenade',
        start: [-95, 0.12, 28],
        end: [95, 0.12, 28],
        lanes: 2,
        isHighway: false,
      });
    }

    // 8. Vehicles
    const vehicles: VehicleData[] = [
      {
        id: 'v-car-1',
        type: 'car',
        position: [-35, 0.8, 3.6],
        speed: 17,
        direction: [1, 0, 0],
        color: '#ef4444',
        routeType: 'ground_loop',
      },
      {
        id: 'v-car-2',
        type: 'car',
        position: [28, 0.8, 0.4],
        speed: 19,
        direction: [-1, 0, 0],
        color: '#38bdf8',
        routeType: 'ground_loop',
      },
      {
        id: 'v-bike-1',
        type: 'motorcycle',
        position: [-12, 0.6, hasBeach ? 28 : 3.6],
        speed: 24,
        direction: [1, 0, 0],
        color: '#10b981',
        routeType: 'ground_loop',
      },
      {
        id: 'v-ns-cruiser',
        type: 'car',
        position: [1.5, 0.8, -25],
        speed: 15,
        direction: [0, 0, 1],
        color: '#a855f7',
        routeType: 'ground_loop',
      },
    ];

    if (hasSpaceStation || isCyber || isFloating || text.includes('flying') || text.includes('drone')) {
      vehicles.push(
        {
          id: 'v-fly-1',
          type: 'flying_taxi',
          position: [-22, 24, -18],
          speed: 26,
          direction: [0.85, 0, 0.5],
          color: '#f59e0b',
          altitude: 24,
          routeType: 'sky_lane',
        },
        {
          id: 'v-fly-2',
          type: 'flying_taxi',
          position: [30, 32, -36],
          speed: 30,
          direction: [-0.75, 0, 0.65],
          color: '#06b6d4',
          altitude: 32,
          routeType: 'sky_lane',
        },
        {
          id: 'v-drone-1',
          type: 'drone',
          position: [8, 15, 16],
          speed: 12,
          direction: [-0.4, 0, 0.9],
          color: '#a855f7',
          altitude: 15,
          routeType: 'sky_lane',
        }
      );
    }

    if (hasBeach) {
      vehicles.push({
        id: 'v-boat-1',
        type: 'boat',
        position: [10, -0.1, 74],
        speed: 9,
        direction: [-1, 0, 0],
        color: '#f8fafc',
        routeType: 'water_patrol',
      });
    }

    // 9. Citizens & NPCs
    const npcs: NPCData[] = [
      {
        id: 'npc-lead-1',
        name: isIndia ? 'Maya Sharma' : isMars ? 'Dr. Tariq Vance' : 'Kora Nine',
        occupation: isIndia ? 'Chai Lounge Proprietor' : isMars ? 'Chief Astrobiologist' : 'Neural Grid Broker',
        personality: isIndia
          ? 'Warm, observant host who hears every harbor rumor over steaming cardamom chai'
          : 'Sharp, perceptive local specialist with deep tactical knowledge of the sector',
        avatarSeed: 'npc-lead-1',
        position: [9, 0, 17],
        color: '#f59e0b',
        clothingColor: '#d97706',
        goal: isIndia ? 'Keep the waterfront lounge thriving and help travelers navigate coastal anomalies' : 'Maintain sector stability and mentor newcomers',
        currentActivity: isIndia ? 'Brewing saffron-cardamom chai beneath holographic lanterns' : 'Monitoring local telemetry feeds on a wrist holo-slate',
        initialDialogue: isIndia
          ? `Namaste, traveler! Welcome to ${worldName}. The ${weather} breeze off the coast carries plenty of stories today—ask me if you're looking for work or local intel.`
          : `Welcome to ${worldName}. Visibility is holding steady in this ${weather} cycle. Let me know if you need a mission briefing or sector intel.`,
        relationshipScore: 12,
        memories: [
          {
            id: 'mem-init-1',
            timestamp: 'Earlier today',
            importance: 'medium',
            summary: `Welcomed traveler upon arrival in ${worldName}`,
          },
        ],
      },
      {
        id: 'npc-lead-2',
        name: isIndia ? 'Arjun Verma' : 'Devon Cole',
        occupation: hasSpaceStation ? 'Orbital Tether Engineer' : 'Grid Systems Architect',
        personality: 'Analytical, enthusiastic about megastructures and precision telemetry',
        avatarSeed: 'npc-lead-2',
        position: [-16, 0, 19],
        color: '#06b6d4',
        clothingColor: '#0284c7',
        goal: hasSpaceStation ? 'Keep laser lock synchronized with the orbital ring at 90km equivalent scale' : 'Optimize high-voltage transit conduits across the district',
        currentActivity: 'Calibrating an optical phase array aimed toward the skyline',
        initialDialogue: hasSpaceStation
          ? `Look up—our orbital ring is holding steady above ${worldName}. One of our telemetry beacons drifted off-calibration though; press E on the glowing mission pillar if you want 550 credits!`
          : `All primary conduits in ${worldName} are online, though we detected an anomalous harmonic spike near the central plaza.`,
        relationshipScore: 8,
        memories: [],
      },
      {
        id: 'npc-lead-3',
        name: 'Leela Rao',
        occupation: hasBeach ? 'Coastal Skimmer Pilot & Salvager' : 'Outrider Recon Pilot',
        personality: 'Bold, witty kinetic racer who loves speed upgrades and salvage bounties',
        avatarSeed: 'npc-lead-3',
        position: [22, 0, hasBeach ? 34 : 18],
        color: '#ec4899',
        clothingColor: '#db2777',
        goal: hasBeach ? 'Recover high-value orbital pods washed onto the shoreline' : 'Chart the fastest hover-bike lines across the perimeter',
        currentActivity: 'Tuning micro-thrusters on her custom neon cyber-bike',
        initialDialogue: hasBeach
          ? `Hey! If you unlock the Electra Cyber-Bike Key in the [TAB] store, you can press [F] anytime to summon and ride a hover-bike right down the beach highway!`
          : `Want to cross the sector at triple speed? Grab the Cyber-Bike Key in [TAB] and press [F] to ride!`,
        relationshipScore: 15,
        memories: [],
      },
      {
        id: 'npc-lead-4',
        name: isIndia ? 'Kavita Patel' : 'Soren Lyra',
        occupation: 'Holographic Urban Sculptor',
        personality: 'Philosophical, creative visionary fascinated by live reality-patching',
        avatarSeed: 'npc-lead-4',
        position: [-26, 0, -10],
        color: '#10b981',
        clothingColor: '#059669',
        goal: 'Reshape architecture in real time through neural reality patches',
        currentActivity: 'Projecting golden-ratio wireframe mandalas onto nearby facades',
        initialDialogue: `Did you know you can aim your crosshair at any building, press [T], and say "Turn this building into a gold temple" or "Make this tower taller"? Reality bends on command here.`,
        relationshipScore: 10,
        memories: [],
      },
    ];

    // 10. Locations & POIs
    const locations: LocationPOI[] = [
      {
        id: 'loc-nexus',
        name: buildings[0].name || 'Central Nexus Plaza',
        category: 'landmark',
        position: [0, 0, -24],
        description: 'Primary architectural heart of the simulation.',
        radius: 25,
      },
      {
        id: 'loc-market',
        name: 'Bazaar & Promenade Commons',
        category: 'shop',
        position: [-14, 0, 16],
        description: 'Bustling street corridor of neon storefronts and eateries.',
        radius: 20,
      },
    ];

    if (hasBeach) {
      locations.push({
        id: 'loc-shore',
        name: 'Bioluminescent Shoreline',
        category: 'beach',
        position: [14, 0, 50],
        description: 'Warm coastal sands meeting dynamic ocean swells.',
        radius: 38,
      });
    }
    if (hasSpaceStation) {
      locations.push({
        id: 'loc-tether',
        name: 'Orbital Tether Base',
        category: 'station',
        position: [-48, 0, -52],
        description: 'Ground anchor for the stratospheric orbital ring.',
        radius: 30,
      });
    }

    // 11. Missions (with real 3D beacon coordinates!)
    const primaryTarget: [number, number, number] = hasBeach ? [14, 0, 50] : [0, 0, -20];
    const secondaryTarget: [number, number, number] = hasSpaceStation ? [-46, 0, -48] : [-14, 0, 18];

    const missions: MissionData[] = [
      {
        id: 'mis-primary-salvage',
        title: hasBeach ? 'The Crashed Orbital Probe' : 'Harmonic Core Calibration',
        description: hasBeach
          ? 'An encrypted orbital telemetry pod splashed down along the sandy shoreline. Follow the glowing cyan beacon and press [E] to recover its core.'
          : 'A quantum stabilizer node near the central spire is drifting out of phase. Walk to the glowing beacon and press [E] to recalibrate it.',
        rewardCredits: 550,
        status: 'active',
        issuerNpcName: npcs[1].name,
        objectives: [
          {
            id: 'obj-p1',
            text: hasBeach ? 'Reach the glowing beacon on the shoreline' : 'Approach the Nexus Plaza beacon',
            completed: false,
            targetLocation: primaryTarget,
          },
          {
            id: 'obj-p2',
            text: 'Extract & synchronize telemetry core [Press E at beacon]',
            completed: false,
            targetLocation: primaryTarget,
          },
        ],
      },
      {
        id: 'mis-secondary-grid',
        title: hasSpaceStation ? 'Tether Uplink Alignment' : 'Bazaar Relay Diagnostics',
        description: hasSpaceStation
          ? 'Verify the optical uplink array at the base of the Orbital Tether Anchor.'
          : 'Run a diagnostic sweep on the high-density relay outside the Bazaar.',
        rewardCredits: 700,
        status: 'available',
        issuerNpcName: npcs[0].name,
        objectives: [
          {
            id: 'obj-s1',
            text: hasSpaceStation ? 'Travel northwest to the Orbital Tether Base beacon' : 'Locate the Bazaar relay beacon',
            completed: false,
            targetLocation: secondaryTarget,
          },
          {
            id: 'obj-s2',
            text: 'Transmit encrypted handshake [Press E at beacon]',
            completed: false,
            targetLocation: secondaryTarget,
          },
        ],
      },
    ];

    // 12. Initial Event & Full Working Store
    const events: WorldEvent[] = [
      {
        id: 'evt-genesis',
        timestamp: timeClock,
        title: `${worldName} Simulation Online`,
        description: `Atmospheric synthesis stabilized (${weather.toUpperCase()} • ${timeOfDay.toUpperCase()}). All NPC neural routines and mission beacons active.`,
        category: 'discovery',
        impact: {
          weatherChange: weather,
          timeChange: timeOfDay,
          specialAtmosphere: 'ACES Filmic HDR + Selective Neon Bloom Active',
        },
        durationSeconds: 120,
        active: true,
      },
    ];

    return {
      worldId: 'world-' + Math.random().toString(36).substring(2, 9),
      worldName,
      tagline,
      version: '3.0.0',
      creator: 'Project X Neural Architect',
      createdAt: new Date().toISOString(),
      environment: {
        biome,
        climate: isMars ? 'arid' : isForest ? 'temperate' : isFloating ? 'sub-zero' : 'tropical',
        weather,
        timeOfDay,
        timeClock,
        dayNumber: 1,
        ocean: hasBeach,
        waterColor,
        fogDensity: weather === 'fog' ? 0.014 : weather === 'storm' ? 0.009 : 0.0055,
        skyColor: skyColors[timeOfDay],
        ambientLightColor: ambientColors[timeOfDay],
        sunPosition: sunPositions[timeOfDay],
      },
      terrain: {
        type: terrainType,
        size: 260,
        elevationVariation: isMars ? 7 : 3.5,
        groundColor,
        groundTexture: hasBeach ? 'asphalt_sand' : isMars ? 'red_sand' : 'wet_dark_asphalt',
        hasMountains: true,
        mountainHeight: isMars ? 34 : 26,
      },
      city: {
        style: isIndia ? 'Cyber-Indo Futurism' : isMars ? 'Martian Geodesic Colony' : isForest ? 'Solarpunk Bio-Spire' : 'Neo-Cyberpunk Arcology',
        architectureStyles: isIndia
          ? ['Cyberpunk Glass', 'Dravidian Gopuram', 'Chhatri Pavilions']
          : ['Parametric Skyscrapers', 'Brutalist Podiums', 'Holographic Lattices'],
        density,
        populationEstimate: populationMap[density],
      },
      specialFeatures: {
        hasSpaceStation,
        spaceStationHeight: 92,
        hasHarbor: hasBeach,
        hasBeach,
        hasNeonSignage: true,
      },
      buildings,
      roads,
      vehicles,
      npcs,
      locations,
      missions,
      events,
      economy: {
        credits: 1250,
        items: [
          {
            id: 'item-scanner',
            name: 'Quantum Bio-Scanner',
            category: 'gadget',
            price: 300,
            description: 'Projects 3D distance waypoints, crosshair building telemetry, and radar mission pings.',
            icon: 'Radio',
            owned: true,
          },
          {
            id: 'item-hover-boots',
            name: 'Aero-Kinetic Thruster Boots',
            category: 'upgrade',
            price: 450,
            description: 'Boosts sprint speed by +45% and unlocks high-altitude thrusters on [SPACE] jump.',
            icon: 'Zap',
            owned: false,
          },
          {
            id: 'item-bike-license',
            name: 'Electra Cyber-Bike Key',
            category: 'vehicle',
            price: 800,
            description: 'Press [F] anywhere in the world to summon & ride a high-speed neon hover-bike.',
            icon: 'Navigation',
            owned: false,
          },
          {
            id: 'item-drone-pass',
            name: 'Orbital Skyway & Teleport Pass',
            category: 'pass',
            price: 950,
            description: 'Unlocks instant orbital vantage teleportation and free-flight high-speed aerial survey.',
            icon: 'Compass',
            owned: false,
          },
        ],
      },
    };
  }

  async generateNPCResponse(
    npc: NPCData,
    playerMessage: string,
    context: AIWorldContext
  ): Promise<NPCResponseResult> {
    const text = playerMessage.toLowerCase().trim();
    const relevantMemories = NPCMemoryManager.getRelevantMemories(npc, playerMessage);
    const hasPriorChat = npc.memories && npc.memories.length > 1;

    // Sentiment & affinity shift
    let relationshipChange = 2;
    if (text.includes('thank') || text.includes('awesome') || text.includes('great') || text.includes('love') || text.includes('namaste') || text.includes('friend')) {
      relationshipChange = 4;
    } else if (text.includes('stupid') || text.includes('hate') || text.includes('shut up') || text.includes('boring')) {
      relationshipChange = -4;
    }

    // Dynamic Mission Granting when player asks for help / quest / work / credits!
    const asksForQuest =
      text.includes('mission') ||
      text.includes('quest') ||
      text.includes('help') ||
      text.includes('job') ||
      text.includes('work') ||
      text.includes('bounty') ||
      text.includes('earn');

    if (asksForQuest) {
      const mId = `mis-npc-${Date.now().toString(36).slice(-4)}`;
      const angle = Math.random() * Math.PI * 2;
      const dist = 26 + Math.random() * 24;
      const tx = Math.round(Math.max(-75, Math.min(75, npc.position[0] + Math.cos(angle) * dist)));
      const tz = Math.round(Math.max(-65, Math.min(48, npc.position[2] + Math.sin(angle) * dist)));

      const grantedMission: MissionData = {
        id: mId,
        title: `${npc.name.split(' ')[0]}'s Field Contract`,
        description: `${npc.name} (${npc.occupation}) flagged an encrypted signal surge at [${tx}, ${tz}]. Head to the new glowing beacon and press [E] to secure the data.`,
        rewardCredits: 600,
        status: 'active',
        issuerNpcName: npc.name,
        objectives: [
          {
            id: `${mId}-1`,
            text: `Navigate to coordinates [${tx}, ${tz}]`,
            completed: false,
            targetLocation: [tx, 0, tz],
          },
          {
            id: `${mId}-2`,
            text: `Secure field data node for ${npc.name} [Press E]`,
            completed: false,
            targetLocation: [tx, 0, tz],
          },
        ],
      };

      return {
        response: `You're right on time! I just picked up an anomalous signal spike at coordinates [${tx}, ${tz}]. I've uploaded a live 3D beacon to your HUD—head over there, press [E] to scan it, and 600 credits are yours!`,
        relationshipChange: 5,
        newMemorySummary: `Assigned field contract (${grantedMission.title}) to player`,
        grantedMissionId: mId,
        grantedMission,
      };
    }

    if (relationshipChange < 0) {
      return {
        response: `Easy there—${context.worldName} is tense enough in this ${context.weather} weather without static between us. Come back when you want to talk straight.`,
        relationshipChange,
        newMemorySummary: 'Player spoke harshly during conversation',
      };
    }

    let response = '';
    let newMemory = '';

    const memoryRecallPrefix =
      hasPriorChat && relevantMemories.length > 0 && (text.includes('remember') || text.includes('earlier') || text.includes('again'))
        ? `Of course I remember—${relevantMemories[0].toLowerCase()}. `
        : '';

    if (npc.id.includes('maya')) {
      if (text.includes('business') || text.includes('chai') || text.includes('cafe') || text.includes('tea')) {
        response = `${memoryRecallPrefix}Business is humming! Whenever ${context.weather} skies roll in at ${context.timeClock}, half the harbor crew lines up for hot saffron-cardamom chai.`;
        newMemory = 'Chatted with Maya about her masala chai lounge';
      } else if (text.includes('station') || text.includes('space') || text.includes('tether')) {
        response = `Orbital pilots tell me the tether elevator hums in harmonic resonance right at sunset. If you grab the Skyway Pass in [TAB], you can view the whole city from above!`;
        newMemory = 'Asked Maya about orbital tether rumors';
      } else if (text.includes('harbor') || text.includes('drone') || text.includes('city') || text.includes('happening')) {
        response = `Between the autonomous skimmers at Harbor Dock 01 and the glowing salvage beacons on the beach, ${context.worldName} never sleeps. Try pressing [T] if you want to reshape the skyline yourself!`;
      } else {
        response = `${memoryRecallPrefix}Namaste, friend! With affinity at ${npc.relationshipScore + relationshipChange}, you're always welcome at my counter. Ask if you need a contract for extra credits!`;
        newMemory = `Discussed "${playerMessage.slice(0, 36)}" over chai`;
      }
    } else if (npc.id.includes('arjun')) {
      if (text.includes('station') || text.includes('space') || text.includes('tether') || text.includes('orbit')) {
        response = `${memoryRecallPrefix}The carbon-nanotube tether maintains 99.7% phase lock with our orbital ring 90 meters overhead. At night, its cyan plasma sheath lights up the clouds!`;
        newMemory = 'Discussed orbital ring telemetry with Arjun';
      } else if (text.includes('city') || text.includes('happening') || text.includes('weather')) {
        response = `Current telemetry reads ${context.weather.toUpperCase()} at ${context.timeClock}. Atmospheric moisture scatters our laser links, so field calibrations pay top credits right now.`;
      } else {
        response = `${memoryRecallPrefix}As an ${npc.occupation}, I keep one eye on the sky and one on the power grid. Ask me if you're looking for a field calibration mission!`;
        newMemory = `Consulted Arjun regarding "${playerMessage.slice(0, 34)}"`;
      }
    } else if (npc.id.includes('leela')) {
      if (text.includes('bike') || text.includes('vehicle') || text.includes('fast') || text.includes('race') || text.includes('skimmer')) {
        response = `Nothing beats carving down Marine Drive on an Electra Cyber-Bike! Unlock the key in [TAB] → Store, then hit [F] anytime to mount up and tear down the highway.`;
        newMemory = 'Talked hover-bike racing specs with Leela';
      } else {
        response = `${memoryRecallPrefix}The ${context.weather} surf keeps washing rare tech onto the sand! Press [V] to switch camera views while scouting, or ask me if you want a live salvage contract.`;
        newMemory = `Swapped coastal salvage tips ("${playerMessage.slice(0, 30)}")`;
      }
    } else {
      if (text.includes('who') || text.includes('job') || text.includes('do')) {
        response = `I'm ${npc.name}, ${npc.occupation} here in ${context.worldName}. Right now I'm ${npc.currentActivity.toLowerCase()}, working to ${npc.goal.toLowerCase()}.`;
      } else if (text.includes('city') || text.includes('happening') || text.includes('world')) {
        response = `${memoryRecallPrefix}${context.worldName} is evolving in real time—currently ${context.weather} at ${context.timeClock}. Aim at any tower and press [T] to mutate architecture on the fly, or ask me for a mission!`;
      } else {
        response = `${memoryRecallPrefix}Fascinating point. In ${context.worldName}, every choice ripples through the grid. Let me know if you want me to mark a fresh mission beacon on your radar!`;
        newMemory = `Shared thoughts on "${playerMessage.slice(0, 34)}"`;
      }
    }

    return {
      response,
      relationshipChange,
      newMemorySummary: newMemory || undefined,
    };
  }

  async generateMission(world: WorldBlueprint): Promise<MissionData> {
    const idSuffix = Math.random().toString(36).substring(2, 6);
    const archetypes = [
      {
        prefix: 'Quantum Signal Sweep',
        verb: 'harmonize the phase anomaly',
        reward: 650,
      },
      {
        prefix: 'Encrypted Drone Blackbox',
        verb: 'recover the optical flight core',
        reward: 750,
      },
      {
        prefix: 'Atmospheric Surge Relay',
        verb: 'stabilize the overloaded weather pylon',
        reward: 550,
      },
      {
        prefix: 'Sub-Grid Cache Drop',
        verb: 'decrypt the syndicate courier node',
        reward: 850,
      },
    ];
    const pick = archetypes[Math.floor(Math.random() * archetypes.length)];
    const poi = world.locations[Math.floor(Math.random() * world.locations.length)];
    const jitterX = Math.round((Math.random() - 0.5) * 24);
    const jitterZ = Math.round((Math.random() - 0.5) * 20);
    const basePos = poi ? poi.position : [0, 0, -20];
    const targetPos: [number, number, number] = [
      Math.max(-85, Math.min(85, basePos[0] + jitterX)),
      0,
      Math.max(-75, Math.min(52, basePos[2] + jitterZ)),
    ];
    const issuer = world.npcs[Math.floor(Math.random() * world.npcs.length)]?.name || 'AI World Director';

    return {
      id: `mis-${idSuffix}`,
      title: `${pick.prefix}: ${poi?.name || 'Sector Perimeter'}`,
      description: `${issuer} detected an urgent telemetry signature near ${poi?.name || 'the central grid'}. Follow the 3D beacon to [${targetPos[0]}, ${targetPos[2]}] and press [E] to ${pick.verb}.`,
      rewardCredits: pick.reward,
      status: 'active',
      issuerNpcName: issuer,
      objectives: [
        {
          id: `obj-${idSuffix}-1`,
          text: `Reach beacon near ${poi?.name || 'target coordinates'} [${targetPos[0]}, ${targetPos[2]}]`,
          completed: false,
          targetLocation: targetPos,
        },
        {
          id: `obj-${idSuffix}-2`,
          text: `Interact with glowing beacon [Press E] to ${pick.verb}`,
          completed: false,
          targetLocation: targetPos,
        },
      ],
    };
  }

  async generateWorldEvent(world: WorldBlueprint): Promise<WorldEvent> {
    const isDesert = world.environment.biome === 'desert';
    const eventsList: Array<{ title: string; desc: string; category: WorldEvent['category']; impact: WorldEvent['impact'] }> = [
      {
        title: isDesert ? 'Ionized Dust Supercell' : 'Monsoon Lightning Supercell',
        desc: isDesert
          ? 'Electrostatic iron-oxide clouds sweep across the crater rim with dramatic lightning discharges.'
          : 'Thunderous atmospheric ionization sweeps over the coastline. Rain intensifies and lightning illuminates the skyline.',
        category: 'weather',
        impact: { weatherChange: 'storm', speedMultiplier: 0.9, specialAtmosphere: 'High-voltage lightning & storm front' },
      },
      {
        title: 'Holographic Sky-Lantern Festival',
        desc: 'Autonomous micro-drones project radiant mandalas across the night sky while citizens celebrate.',
        category: 'festival',
        impact: { timeChange: 'night', weatherChange: 'sunny', specialAtmosphere: 'Starlit neon festival illumination' },
      },
      {
        title: 'Golden Hour Solar Alignment',
        desc: 'Low-angle amber rays cut across wet boulevards, casting long cinematic reflections between towers.',
        category: 'discovery',
        impact: { timeChange: 'sunset', weatherChange: 'sunny', specialAtmosphere: 'Warm golden-hour bloom surge' },
      },
      {
        title: 'Autonomous Hyper-Transit Surge',
        desc: 'High-speed express convoys and orbital shuttles accelerate across all ground and sky corridors.',
        category: 'traffic',
        impact: { speedMultiplier: 1.6, specialAtmosphere: '160% transit velocity boost' },
      },
      {
        title: 'Deep Marine Bioluminescent Mist',
        desc: 'Cool coastal fog rolls inland, wrapping neon skyscrapers in dense atmospheric halos.',
        category: 'weather',
        impact: { weatherChange: 'fog', specialAtmosphere: 'Dense volumetric coastal mist' },
      },
    ];

    const pick = eventsList[Math.floor(Math.random() * eventsList.length)];
    const hh = String(Math.floor(Math.random() * 24)).padStart(2, '0');
    const mm = String(Math.floor(Math.random() * 60)).padStart(2, '0');

    return {
      id: `evt-${Math.random().toString(36).substring(2, 7)}`,
      timestamp: `${hh}:${mm}`,
      title: pick.title,
      description: pick.desc,
      category: pick.category,
      impact: pick.impact,
      durationSeconds: 90,
      active: true,
    };
  }

  async applyWorldCommand(
    world: WorldBlueprint,
    command: string,
    context?: WorldCommandContext
  ): Promise<WorldPatch> {
    const cmd = command.toLowerCase().trim();
    const patchMeta = {
      id: `patch-${Date.now().toString(36)}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    // Helper: compute position in front of player
    const getForwardSpot = (dist = 28, footprint: [number, number] = [16, 16]): [number, number, number] => {
      if (context?.playerPosition && typeof context.playerRotation === 'number') {
        const [px, , pz] = context.playerPosition;
        const fx = px - Math.sin(context.playerRotation) * dist;
        const fz = pz - Math.cos(context.playerRotation) * dist;
        return findOpenPlacement(world.buildings, [fx, 0, fz], footprint);
      }
      return findOpenPlacement(world.buildings, undefined, footprint);
    };

    // Identify targeted building (from crosshair or nearest / named building)
    const findTargetBuilding = (): BuildingData | undefined => {
      if (context?.crosshairTarget?.type === 'building') {
        const exact = world.buildings.find((b) => b.id === context.crosshairTarget!.id);
        if (exact) return exact;
      }
      // Check if user mentioned an existing building name
      const byName = world.buildings.find((b) => b.name && cmd.includes(b.name.toLowerCase()));
      if (byName) return byName;
      // Fallback to nearest building to player
      if (context?.playerPosition) {
        const [px, , pz] = context.playerPosition;
        let best: BuildingData | undefined;
        let bestDist = Infinity;
        for (const b of world.buildings) {
          const d = Math.hypot(b.position[0] - px, b.position[2] - pz);
          if (d < bestDist) {
            bestDist = d;
            best = b;
          }
        }
        return best;
      }
      return world.buildings[0];
    };

    const refersToTarget =
      cmd.includes('this ') ||
      cmd.includes('that ') ||
      cmd.includes('target') ||
      Boolean(context?.crosshairTarget?.type === 'building' && (cmd.includes('turn') || cmd.includes('make') || cmd.includes('paint') || cmd.includes('color') || cmd.includes('taller') || cmd.includes('bigger') || cmd.includes('smaller') || cmd.includes('delete') || cmd.includes('remove') || cmd.includes('destroy')));

    // 1. REMOVE / DELETE operations
    if (cmd.includes('delete') || cmd.includes('destroy') || (cmd.includes('remove') && !cmd.includes('rain') && !cmd.includes('fog') && !cmd.includes('cloud'))) {
      if (cmd.includes('car') || cmd.includes('traffic') || cmd.includes('vehicle')) {
        return {
          ...patchMeta,
          operation: 'remove',
          targetType: 'vehicle',
          description: 'Cleared autonomous vehicles from transit corridors',
          parameters: { clearAll: true },
        };
      }
      if (cmd.includes('space station') || cmd.includes('tether') || cmd.includes('orbit')) {
        return {
          ...patchMeta,
          operation: 'modify',
          targetType: 'object',
          description: 'Deorbited stratospheric space station & retracted tether',
          parameters: { hasSpaceStation: false },
        };
      }
      const targetB = findTargetBuilding();
      if (targetB) {
        return {
          ...patchMeta,
          operation: 'remove',
          targetType: 'building',
          targetId: targetB.id,
          description: `Deconstructed "${targetB.name || targetB.id}" from the sector grid`,
          parameters: { buildingId: targetB.id },
        };
      }
    }

    // 2. TIME OF DAY changes
    if (cmd.includes('sunset') || cmd.includes('dusk') || cmd.includes('evening') || cmd.includes('golden hour')) {
      return {
        ...patchMeta,
        operation: 'time',
        targetType: 'time',
        description: 'Solar angle shifted to Golden Sunset (18:42) with warm horizon bloom',
        parameters: { timeOfDay: 'sunset', timeClock: '18:42' },
      };
    }
    if (cmd.includes('night') || cmd.includes('midnight') || (cmd.includes('dark') && !cmd.includes('building'))) {
      return {
        ...patchMeta,
        operation: 'time',
        targetType: 'time',
        description: 'Shifted to Starlit Midnight (23:30) — neon window grids & starfield maximized',
        parameters: { timeOfDay: 'night', timeClock: '23:30' },
      };
    }
    if (cmd.includes('sunrise') || cmd.includes('morning') || cmd.includes('dawn')) {
      return {
        ...patchMeta,
        operation: 'time',
        targetType: 'time',
        description: 'World clock shifted to Dawn Sunrise (06:15)',
        parameters: { timeOfDay: 'sunrise', timeClock: '06:15' },
      };
    }
    if (cmd.includes('noon') || cmd.includes('midday') || cmd.includes('daytime')) {
      return {
        ...patchMeta,
        operation: 'time',
        targetType: 'time',
        description: 'World clock shifted to High Noon (12:00)',
        parameters: { timeOfDay: 'noon', timeClock: '12:00' },
      };
    }

    // 3. WEATHER changes
    const isStoppingRain =
      ((cmd.includes('remove') || cmd.includes('stop') || cmd.includes('clear')) && (cmd.includes('rain') || cmd.includes('storm') || cmd.includes('fog'))) ||
      cmd.includes('no rain') ||
      cmd.includes('clear sky') ||
      cmd.includes('clear skies') ||
      cmd.includes('sunny');

    if (isStoppingRain) {
      return {
        ...patchMeta,
        operation: 'weather',
        targetType: 'weather',
        description: 'Cleared precipitation — skies shifted to Clear & Sunny',
        parameters: { weather: 'sunny' },
      };
    }
    if (cmd.includes('storm') || cmd.includes('thunder') || cmd.includes('lightning')) {
      return {
        ...patchMeta,
        operation: 'weather',
        targetType: 'weather',
        description: 'Triggered Monsoon Supercell — heavy rain, thunderclaps & lightning active',
        parameters: { weather: 'storm' },
      };
    }
    if (cmd.includes('rain') || cmd.includes('monsoon') || cmd.includes('drizzle')) {
      return {
        ...patchMeta,
        operation: 'weather',
        targetType: 'weather',
        description: 'Activated dynamic rainfall & wet street reflections',
        parameters: { weather: 'rain' },
      };
    }
    if (cmd.includes('fog') || cmd.includes('mist') || cmd.includes('haze')) {
      return {
        ...patchMeta,
        operation: 'weather',
        targetType: 'weather',
        description: 'Rolled dense atmospheric mist across the cityscape',
        parameters: { weather: 'fog' },
      };
    }

    // 4. TARGETED BUILDING TRANSFORMATION (Turn this building into X / Paint gold / Make taller)
    if (refersToTarget || cmd.includes('turn ') || cmd.includes('paint ') || cmd.includes('recolor') || cmd.includes('taller') || cmd.includes('shorter')) {
      const targetB = findTargetBuilding();
      if (targetB) {
        const updates: Partial<BuildingData> = {};
        let descParts: string[] = [];

        if (cmd.includes('nightclub') || cmd.includes('club') || cmd.includes('disco')) {
          updates.name = 'Sonic Pulsar Nightclub';
          updates.type = 'cyber_tower';
          updates.color = '#12081f';
          updates.accentColor = '#ec4899';
          updates.roofStyle = 'helipad';
          updates.hasNeonSign = true;
          updates.signText = 'CLUB PULSAR';
          descParts.push('transformed into Sonic Pulsar Nightclub');
        } else if (cmd.includes('temple') || cmd.includes('sanctuary') || cmd.includes('vedic')) {
          updates.name = 'Sanctuary of Solar Harmony';
          updates.type = 'indian_temple';
          updates.color = '#2b190e';
          updates.accentColor = '#fbbf24';
          updates.roofStyle = 'chhatri';
          updates.hasNeonSign = true;
          updates.signText = 'SURYA MANDIR';
          descParts.push('re-architected into a Dravidian Chhatri Sanctuary');
        } else if (cmd.includes('cafe') || cmd.includes('chai') || cmd.includes('coffee')) {
          updates.name = 'Starlight Chai & Synth Lounge';
          updates.type = 'cafe';
          updates.color = '#2a1810';
          updates.accentColor = '#f59e0b';
          updates.roofStyle = 'dome';
          updates.hasNeonSign = true;
          updates.signText = 'CHAI LOUNGE';
          descParts.push('converted into Starlight Chai Lounge');
        } else if (cmd.includes('stadium') || cmd.includes('arena')) {
          updates.name = 'Hyper-Apex Dome Arena';
          updates.type = 'stadium';
          updates.size = [Math.max(26, targetB.size[0]), 20, Math.max(24, targetB.size[2])];
          updates.accentColor = '#ef4444';
          updates.roofStyle = 'dome';
          updates.hasNeonSign = true;
          updates.signText = 'APEX ARENA';
          descParts.push('expanded into Hyper-Apex Dome Arena');
        }

        // Color swatch check
        for (const [key, swatch] of Object.entries(COLOR_SWATCHES)) {
          if (cmd.includes(key)) {
            updates.color = swatch.base;
            updates.accentColor = swatch.accent;
            descParts.push(`infused with ${swatch.label} neon`);
            break;
          }
        }

        // Size check
        if (cmd.includes('taller') || cmd.includes('bigger') || cmd.includes('giant') || cmd.includes('double')) {
          const newH = Math.min(95, Math.round(targetB.size[1] * 1.55));
          updates.size = [Math.round(targetB.size[0] * 1.15), newH, Math.round(targetB.size[2] * 1.15)];
          descParts.push(`elevated to ${newH}m height`);
        } else if (cmd.includes('smaller') || cmd.includes('shorter') || cmd.includes('shrink')) {
          const newH = Math.max(8, Math.round(targetB.size[1] * 0.6));
          updates.size = [targetB.size[0], newH, targetB.size[2]];
          descParts.push(`scaled down to ${newH}m`);
        }

        if (Object.keys(updates).length > 0) {
          return {
            ...patchMeta,
            operation: 'modify',
            targetType: 'building',
            targetId: targetB.id,
            description: `"${targetB.name || targetB.id}" ${descParts.join(' & ')}`,
            parameters: { buildingId: targetB.id, updates },
          };
        }
      }
    }

    // 5. SPACE STATION / ORBITAL TETHER
    if (cmd.includes('space station') || cmd.includes('satellite') || cmd.includes('orbital') || cmd.includes('tether')) {
      return {
        ...patchMeta,
        operation: 'modify',
        targetType: 'object',
        description: 'Deployed rotating Orbital Space Station & glowing stratospheric carbon tether',
        parameters: { hasSpaceStation: true, spaceStationHeight: 92 },
      };
    }

    // 6. TERRAIN / MOUNTAINS
    if (cmd.includes('mountain') || cmd.includes('hills') || cmd.includes('volcano') || cmd.includes('ridge') || cmd.includes('peak')) {
      const height = cmd.includes('giant') || cmd.includes('huge') || cmd.includes('massive') ? 48 : 38;
      return {
        ...patchMeta,
        operation: 'modify',
        targetType: 'terrain',
        description: `Elevated northern tectonic mountain range to ${height}m peak elevation`,
        parameters: { hasMountains: true, mountainHeight: height },
      };
    }

    // 7. VEHICLES / TRAFFIC
    if (cmd.includes('car') || cmd.includes('traffic') || cmd.includes('vehicle') || cmd.includes('bike') || cmd.includes('motorcycle') || cmd.includes('taxi') || cmd.includes('drone') || cmd.includes('boat')) {
      const isBike = cmd.includes('bike') || cmd.includes('motorcycle');
      const isFlying = cmd.includes('flying') || cmd.includes('taxi') || cmd.includes('drone');
      const isBoat = cmd.includes('boat') || cmd.includes('ship');
      const numMatch = cmd.match(/\d+/);
      const requested = numMatch ? parseInt(numMatch[0], 10) : 6;
      const count = Math.min(20, Math.max(3, requested > 20 ? 14 : requested));

      const newVehicles: VehicleData[] = [];
      const colors = ['#ef4444', '#38bdf8', '#10b981', '#f59e0b', '#ec4899', '#a855f7'];

      for (let i = 0; i < count; i++) {
        if (isFlying) {
          const alt = 18 + (i % 4) * 6;
          newVehicles.push({
            id: `v-fly-${Date.now()}-${i}`,
            type: cmd.includes('drone') ? 'drone' : 'flying_taxi',
            position: [-60 + (i * 19) % 120, alt, -40 + (i * 17) % 80],
            speed: 22 + (i % 5) * 3,
            direction: [i % 2 === 0 ? 0.85 : -0.85, 0, i % 3 === 0 ? 0.45 : -0.45],
            color: colors[i % colors.length],
            altitude: alt,
            routeType: 'sky_lane',
          });
        } else if (isBoat) {
          newVehicles.push({
            id: `v-boat-${Date.now()}-${i}`,
            type: 'boat',
            position: [-45 + i * 18, -0.1, 68 + (i % 3) * 6],
            speed: 8 + (i % 4) * 2,
            direction: [i % 2 === 0 ? 1 : -1, 0, 0],
            color: '#f8fafc',
            routeType: 'water_patrol',
          });
        } else if (isBike) {
          newVehicles.push({
            id: `v-bike-${Date.now()}-${i}`,
            type: 'motorcycle',
            position: [-75 + i * 16, 0.6, i % 2 === 0 ? 3.5 : 28],
            speed: 24 + (i % 4) * 3,
            direction: [i % 2 === 0 ? 1 : -1, 0, 0],
            color: colors[i % colors.length],
            routeType: 'ground_loop',
          });
        } else {
          const alongZ = i % 4 === 3;
          newVehicles.push({
            id: `v-car-${Date.now()}-${i}`,
            type: 'car',
            position: alongZ ? [1.5, 0.8, -60 + i * 12] : [-80 + i * 14, 0.8, i % 2 === 0 ? 3.6 : 0.4],
            speed: 16 + (i % 5) * 2.5,
            direction: alongZ ? [0, 0, i % 2 === 0 ? 1 : -1] : [i % 2 === 0 ? 1 : -1, 0, 0],
            color: colors[i % colors.length],
            routeType: 'ground_loop',
          });
        }
      }

      return {
        ...patchMeta,
        operation: 'add',
        targetType: 'vehicle',
        description: `Deployed ${newVehicles.length} autonomous ${isFlying ? 'aerial craft' : isBoat ? 'hydro-vessels' : isBike ? 'cyber-bikes' : 'vehicles'} onto live routes`,
        parameters: { vehicles: newVehicles },
      };
    }

    // 8. ADD NPC / CITIZEN
    if (cmd.includes('npc') || cmd.includes('citizen') || cmd.includes('person') || cmd.includes('guard') || cmd.includes('vendor')) {
      const spot = getForwardSpot(8, [3, 3]);
      const names = ['Rohan Kulkarni', 'Zara Menon', 'Vikram Sen', 'Nadia Solis', 'Kiran Joshi'];
      const roles = ['Street Cyber-Medic', 'Holo-Artisan', 'Orbital Navigator', 'Spice & Synth Trader', 'Quantum Detective'];
      const pickIdx = Math.floor(Math.random() * names.length);
      const newNpc: NPCData = {
        id: `npc-custom-${Date.now()}`,
        name: names[pickIdx],
        occupation: roles[pickIdx],
        personality: 'Curious, sharp-witted citizen materialized via live world patch',
        avatarSeed: `seed-${Date.now()}`,
        position: [spot[0], 0, spot[2]],
        color: '#00f0ff',
        clothingColor: '#0284c7',
        goal: 'Assist the world architect and share local discoveries',
        currentActivity: 'Scanning the immediate street sector',
        initialDialogue: `Whoa—reality shimmered and here I am in ${world.worldName}! Need a local mission contract or intel? Just ask!`,
        relationshipScore: 15,
        memories: [],
      };
      return {
        ...patchMeta,
        operation: 'add',
        targetType: 'npc',
        description: `Spawned interactive citizen ${newNpc.name} (${newNpc.occupation}) nearby`,
        parameters: { npc: newNpc },
      };
    }

    // 9. FESTIVAL / EVENT
    if (cmd.includes('festival') || cmd.includes('party') || cmd.includes('celebration') || cmd.includes('fireworks')) {
      const newEvent: WorldEvent = {
        id: `evt-fest-${Date.now()}`,
        timestamp: world.environment.timeClock,
        title: 'Grand Luminescence Waterfront Festival',
        description: 'Synchronized sky-lantern drones, golden bloom lighting, and celebratory energy sweep across the promenade.',
        category: 'festival',
        impact: {
          timeChange: 'sunset',
          weatherChange: 'sunny',
          specialAtmosphere: 'Festival sky-lanterns & warm golden glow',
          crowdFocus: [0, 0, 40],
        },
        durationSeconds: 180,
        active: true,
      };
      return {
        ...patchMeta,
        operation: 'event',
        targetType: 'event',
        description: 'Launched Grand Luminescence Festival with sunset golden-hour lighting',
        parameters: { event: newEvent },
      };
    }

    // 10. ADD SPECIFIC OR CUSTOM BUILDING (placed intelligently in front of player!)
    let bType: BuildingData['type'] = 'cyber_tower';
    let bName = `Synth Tower: ${command.slice(0, 22)}`;
    let bSize: [number, number, number] = [14, 34, 14];
    let bColor = '#0f172a';
    let bAccent = '#00f0ff';
    let bRoof: BuildingData['roofStyle'] = 'spire';
    let bSign = 'SYNTH NODE';

    if (cmd.includes('stadium') || cmd.includes('arena')) {
      bType = 'stadium';
      bName = 'Neo-Kalinga Hyper Stadium';
      bSize = [30, 20, 28];
      bColor = '#111827';
      bAccent = '#ef4444';
      bRoof = 'dome';
      bSign = 'MEGA STADIUM';
    } else if (cmd.includes('temple') || cmd.includes('mandir') || cmd.includes('sanctuary') || cmd.includes('palace')) {
      bType = 'indian_temple';
      bName = 'Surya Quantum Sanctuary';
      bSize = [16, 28, 16];
      bColor = '#2c190e';
      bAccent = '#fbbf24';
      bRoof = 'chhatri';
      bSign = 'SHANTI MANDIR';
    } else if (cmd.includes('nightclub') || cmd.includes('club')) {
      bType = 'skyscraper';
      bName = 'Club Supernova';
      bSize = [15, 28, 15];
      bColor = '#12081f';
      bAccent = '#ec4899';
      bRoof = 'helipad';
      bSign = 'SUPERNOVA';
    } else if (cmd.includes('cafe') || cmd.includes('chai') || cmd.includes('restaurant')) {
      bType = 'cafe';
      bName = 'Monsoon Chai Pavilion';
      bSize = [10, 8, 10];
      bColor = '#2b1810';
      bAccent = '#f59e0b';
      bRoof = 'dome';
      bSign = 'MASALA CHAI';
    } else if (cmd.includes('shop') || cmd.includes('market') || cmd.includes('mall') || cmd.includes('bazaar')) {
      bType = 'shop';
      bName = 'Holo-Spice Galleria';
      bSize = [16, 11, 12];
      bColor = '#1b152b';
      bAccent = '#a855f7';
      bRoof = 'chhatri';
      bSign = 'GALLERIA';
    }

    for (const [key, swatch] of Object.entries(COLOR_SWATCHES)) {
      if (cmd.includes(key)) {
        bColor = swatch.base;
        bAccent = swatch.accent;
        break;
      }
    }

    const spot = getForwardSpot(32, [bSize[0], bSize[2]]);
    const newBuilding: BuildingData = {
      id: `b-patch-${Date.now()}`,
      name: bName,
      type: bType,
      position: [spot[0], bSize[1] / 2, spot[2]],
      size: bSize,
      color: bColor,
      accentColor: bAccent,
      roofStyle: bRoof,
      hasNeonSign: true,
      signText: bSign,
      isEnterable: true,
    };

    return {
      ...patchMeta,
      operation: 'add',
      targetType: 'building',
      targetId: newBuilding.id,
      description: `Materialized "${newBuilding.name}" at [${spot[0]}, ${spot[2]}]`,
      parameters: { building: newBuilding },
    };
  }

  async summarizeMemory(memories: string[]): Promise<string> {
    if (memories.length === 0) return 'No prior interactions recorded.';
    return `Recorded ${memories.length} key interactions: ${memories.slice(0, 2).join('; ')}.`;
  }
}
