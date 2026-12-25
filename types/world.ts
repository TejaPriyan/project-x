// PROJECT X — Core Data Models & TypeScript Schemas

export type WeatherType = 'sunny' | 'cloudy' | 'rain' | 'storm' | 'fog';
export type TimeOfDay = 'sunrise' | 'noon' | 'sunset' | 'night';

export interface EnvironmentConfig {
  biome: 'coastal' | 'desert' | 'cyber-metropolis' | 'alien' | 'alpine' | 'archipelago' | 'forest';
  climate: 'tropical' | 'arid' | 'temperate' | 'sub-zero' | 'synthetic';
  weather: WeatherType;
  timeOfDay: TimeOfDay;
  timeClock: string; // e.g. "18:42"
  dayNumber: number;
  ocean: boolean;
  waterColor: string;
  fogDensity: number;
  skyColor: string;
  ambientLightColor: string;
  sunPosition: [number, number, number];
}

export interface TerrainConfig {
  type: 'coastal_beach' | 'plateau' | 'crater' | 'islands' | 'grid_city';
  size: number;
  elevationVariation: number;
  groundColor: string;
  groundTexture: string;
  hasMountains: boolean;
  mountainHeight?: number;
}

export interface BuildingData {
  id: string;
  name?: string;
  type: 'skyscraper' | 'cyber_tower' | 'indian_temple' | 'apartment' | 'shop' | 'cafe' | 'stadium' | 'space_port' | 'harbor_dock' | 'house';
  position: [number, number, number];
  size: [number, number, number]; // width, height, depth
  rotationY?: number;
  color: string;
  accentColor: string;
  roofStyle?: 'flat' | 'spire' | 'dome' | 'chhatri' | 'helipad' | 'antenna';
  hasNeonSign?: boolean;
  signText?: string;
  isEnterable?: boolean;
}

export interface RoadData {
  id: string;
  start: [number, number, number];
  end: [number, number, number];
  lanes: number;
  isHighway: boolean;
  elevated?: boolean;
}

export interface VehicleData {
  id: string;
  type: 'car' | 'motorcycle' | 'flying_taxi' | 'drone' | 'boat' | 'space_transport';
  position: [number, number, number];
  speed: number;
  direction: [number, number, number];
  color: string;
  altitude?: number;
  routeType: 'ground_loop' | 'sky_lane' | 'water_patrol';
}

export interface NPCMemory {
  id: string;
  timestamp: string;
  importance: 'low' | 'medium' | 'high';
  summary: string;
}

export interface ChatHistoryItem {
  sender: 'player' | 'npc';
  text: string;
  time: string;
}

export interface NPCData {
  id: string;
  name: string;
  occupation: string;
  personality: string;
  avatarSeed: string;
  position: [number, number, number];
  color: string;
  clothingColor: string;
  goal: string;
  currentActivity: string;
  initialDialogue: string;
  relationshipScore: number; // -100 to 100
  memories: NPCMemory[];
  chatHistory?: ChatHistoryItem[];
}

export interface LocationPOI {
  id: string;
  name: string;
  category: 'beach' | 'district' | 'landmark' | 'shop' | 'station' | 'harbor';
  position: [number, number, number];
  description: string;
  radius: number;
}

export interface MissionObjective {
  id: string;
  text: string;
  completed: boolean;
  targetLocation?: [number, number, number];
  targetNpcId?: string;
}

export interface MissionData {
  id: string;
  title: string;
  description: string;
  rewardCredits: number;
  status: 'available' | 'active' | 'completed' | 'failed';
  objectives: MissionObjective[];
  issuerNpcName?: string;
}

export interface WorldEvent {
  id: string;
  timestamp: string;
  title: string;
  description: string;
  category: 'weather' | 'festival' | 'emergency' | 'traffic' | 'discovery' | 'market';
  impact: {
    weatherChange?: WeatherType;
    timeChange?: TimeOfDay;
    crowdFocus?: [number, number, number];
    speedMultiplier?: number;
    specialAtmosphere?: string;
  };
  durationSeconds: number;
  active: boolean;
}

export interface EconomyItem {
  id: string;
  name: string;
  category: 'vehicle' | 'gadget' | 'pass' | 'upgrade';
  price: number;
  description: string;
  icon: string;
  owned: boolean;
}

export interface EconomyState {
  credits: number;
  items: EconomyItem[];
}

export interface WorldBlueprint {
  worldId: string;
  worldName: string;
  tagline: string;
  version: string;
  creator: string;
  createdAt: string;
  environment: EnvironmentConfig;
  terrain: TerrainConfig;
  city: {
    style: string;
    architectureStyles: string[];
    density: 'low' | 'medium' | 'high' | 'hyper';
    populationEstimate: number;
  };
  buildings: BuildingData[];
  roads: RoadData[];
  vehicles: VehicleData[];
  npcs: NPCData[];
  locations: LocationPOI[];
  missions: MissionData[];
  events: WorldEvent[];
  economy: EconomyState;
  specialFeatures: {
    hasSpaceStation?: boolean;
    spaceStationHeight?: number;
    hasHarbor?: boolean;
    hasBeach?: boolean;
    hasNeonSignage?: boolean;
  };
  patchHistory?: WorldPatch[];
}

export type CameraMode = 'first_person' | 'third_person' | 'drone';

export interface CrosshairTarget {
  type: 'building' | 'npc' | 'beacon' | 'vehicle';
  id: string;
  name: string;
  subtitle?: string;
  distance: number;
  position: [number, number, number];
}

export interface ActiveBeaconPrompt {
  missionId: string;
  missionTitle: string;
  objectiveId: string;
  objectiveText: string;
  position: [number, number, number];
  distance: number;
}

export interface WorldPatch {
  id?: string;
  timestamp?: string;
  operation: 'add' | 'modify' | 'remove' | 'weather' | 'time' | 'event';
  targetType: 'building' | 'npc' | 'vehicle' | 'weather' | 'time' | 'event' | 'object' | 'terrain';
  targetId?: string;
  description: string;
  parameters: Record<string, any>;
}

export interface PlayerState {
  position: [number, number, number];
  rotation: number;
  sprinting: boolean;
  activeMissionId?: string;
  currentNearbyNPC?: NPCData | null;
  currentNearbyPOI?: LocationPOI | null;
}

export interface SavedWorldMetadata {
  id: string;
  name: string;
  tagline: string;
  biome: string;
  population: number;
  createdAt: string;
  updatedAt: string;
  thumbnailUrl?: string;
  isPreset?: boolean;
}
