# PROJECT X — AI THAT BUILDS WORLDS

**Live App:** [tejapriyan-project-x.vercel.app](https://tejapriyan-project-x.vercel.app/)

[![CI](https://github.com/TejaPriyan/project-x/actions/workflows/ci.yml/badge.svg)](https://github.com/TejaPriyan/project-x/actions/workflows/ci.yml)

> *"Describe a world. Watch it come alive."*

**PROJECT X** is a production-quality, AI-powered interactive 3D world-building and simulation platform. Users describe a world using natural language, and PROJECT X converts that concept into a structured, validated 3D World Blueprint that can be entered, explored, and evolved in real-time.

---

## 1. Vision & Core Philosophy

PROJECT X is not an ordinary chatbot or generic dashboard. It bridges generative AI and real-time game simulation:
- **Natural Language Input** &rarr; Generates structured, deterministic JSON schemas (`WorldBlueprint`).
- **Real-Time 3D Engine** &rarr; Procedural WebGL renderer built with Three.js featuring dynamic lighting, ocean reflections, rain particles, day/night cycles, and high-altitude space stations.
- **Dynamic AI NPCs** &rarr; Autonomous agents with distinct personalities, occupations, relationship affinity scores, and persistent conversational memory.
- **Live World Patching** &rarr; Press `T` to issue natural language commands (e.g., *"Add a giant stadium"*, *"Make it sunset"*, *"Add 50 cars"*, *"Remove the rain"*) that dynamically mutate the running world without refreshing.
- **Autonomous AI World Director** &rarr; Dynamically observes simulation state and triggers events (monsoons, festivals, traffic surges, emergency landings).
- **Zero-Dependency Demo Mode** &rarr; Full operational functionality without requiring paid API keys, featuring the flagship **NEON COAST** simulation.

---

## 2. Tech Stack

- **Framework**: Next.js 14 (App Router), React 18, TypeScript
- **3D Graphics & Simulation**: Three.js (Procedural geometries, ACESFilmic Tone Mapping, Soft Shadows, Particle Systems)
- **Styling & HUD**: Tailwind CSS, Lucide Icons, Framer Motion principles
- **Audio Engine**: Pure Web Audio API procedural sound synthesizer (rain filtering, ocean surf swells, city hum, interaction chimes)
- **AI Integration**: Modular Provider Architecture (`DemoProvider`, `OpenAIProvider` [GPT-4o / GPT-4o-mini], `GeminiProvider` [Gemini 1.5 Flash])
- **Persistence**: LocalStorage with Export/Import JSON capabilities

---

## 3. Core User Flow

```
LANDING PAGE (Hero 3D Preview)
      ↓
CREATE WORLD (Natural Language Prompt & Advanced Biome Controls)
      ↓
AI WORLD SYNTHESIS (8-step Animated Verification Sequence)
      ↓
WORLD BLUEPRINT (Inspect & Approve Schema JSON)
      ↓
PLAYABLE 3D WORLD (WASD + First-Person Camera + Tactical Radar Minimap)
      ↓
NPC CONVERSATIONS & MEMORY (Contextual Dialogue + Affinity)
      ↓
AI WORLD DIRECTOR (Dynamic Live Events & Environmental Shifts)
      ↓
NATURAL LANGUAGE PATCHING (Press 'T' to Mutate Reality)
```

---

## 4. Key Systems

### 4.1. World Blueprint Architecture
The application strictly enforces a structured, typed interface (`WorldBlueprint`) defining:
- `environment`: Biome, climate, weather (`rain`, `storm`, `sunny`, `fog`, `cloudy`), time of day (`sunrise`, `noon`, `sunset`, `night`), sky and ambient colors.
- `terrain`: Coastal beach, crater, plateau, or grid city with elevation displacement.
- `buildings`: Skyscraper arrays, Vedic/Indian arches & chhatri pavilions, cafes, bazaars, stadiums, and orbital space elevator base.
- `roads & vehicles`: Highway grids with moving cybercars, motorcycles, flying taxis, and watercraft.
- `npcs`: Named agents with goals, current activity, and memory arrays.
- `missions`: Procedural objectives with credit bounties.
- `events`: Environmental or sociological occurrences.
- `economy`: Credit balance and purchasable items (thruster boots, scanners, vehicle keys).

### 4.2. Flagship World: NEON COAST
- **Concept**: A futuristic Indian coastal city at sunset.
- **Features**: Ocean waves, sandy beach promenade, cyberpunk skyscrapers with Dravidian & Chhatri architectural elements, coastal highways with moving traffic, ISRO orbital space tether ascending to the stratosphere, and interactive citizens like *Maya Sharma* (Cafe Proprietor) and *Arjun Verma* (Orbital Logistics).

### 4.3. Natural Language World Editor
Pressing **`T`** opens the real-time World Command interface:
- Input: *"Add a giant stadium"* &rarr; Dispatches structured patch `{ operation: 'add', targetType: 'building', parameters: { building: ... } }` and instantiates the 3D mesh in the active scene.
- Input: *"Make it sunset"* &rarr; Recalibrates sunlight angle, ambient color, and triggers city neon glow.
- Input: *"Add 50 cars"* &rarr; Spawns autonomous traffic units into the road lanes.

### 4.4. AI Provider Architecture & Demo Mode
PROJECT X decouples the AI layer through the `AIProvider` interface:
```typescript
export interface AIProvider {
  generateWorld(prompt: string, settings?: any): Promise<WorldBlueprint>;
  generateNPCResponse(npc: NPCData, playerMessage: string, context: AIWorldContext): Promise<NPCResponseResult>;
  generateMission(world: WorldBlueprint): Promise<MissionData>;
  generateWorldEvent(world: WorldBlueprint): Promise<WorldEvent>;
  applyWorldCommand(world: WorldBlueprint, command: string): Promise<WorldPatch>;
}
```
If no external API keys are configured, PROJECT X seamlessly uses **`DemoProvider`**, ensuring complete functionality out-of-the-box with zero rate limits or errors.

---

## 5. Controls

| Key / Input | Action |
| --- | --- |
| **W, A, S, D** | Move Player (Forward, Left, Back, Right) |
| **Mouse / Drag** | Camera Look (Yaw & Pitch) |
| **Shift** | Sprint Velocity Boost |
| **E** | Interact with nearby NPC or Mission Beacon |
| **T** | Open Natural Language World Editor |
| **TAB** | Open World Matrix (Missions, Economy, Director, Blueprint) |
| **ESC** | Pause / Simulation Menu |

---

## 6. Installation & Local Development

### Prerequisites
- Node.js 18+ (tested on Node v20)
- npm or yarn or pnpm

### Setup
```bash
# 1. Clone repository & install dependencies
git clone <repo-url>
cd project-x
npm install

# 2. Configure environment variables (optional)
cp .env.example .env.local

# 3. Start local development server
npm run dev
```

Visit `http://localhost:3000` to enter the simulation.

---

## 7. Environment Variables

Create a `.env.local` file with the following keys:

```env
# AI Provider: 'demo' (default), 'openai', or 'gemini'
AI_PROVIDER=demo

# Optional: OpenAI API Key for GPT-4o / GPT-4o-mini
OPENAI_API_KEY=

# Optional: Google Gemini API Key for Gemini 1.5 Flash
GEMINI_API_KEY=

# Application Name
NEXT_PUBLIC_APP_NAME="PROJECT X"
NEXT_PUBLIC_DEFAULT_WORLD="neon-coast"
```

---

## 8. Future Roadmap

- [ ] Multi-user networked exploration with WebRTC
- [ ] Voice synthesis and natural voice input via Web Speech API
- [ ] Procedural interior building generation and enterable arcologies
- [ ] Custom glTF model import pipeline for user-provided 3D assets
- [ ] Persistent cloud world registry with community voting
