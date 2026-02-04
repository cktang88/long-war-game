// Game types
import type { KAPLAYCtx } from 'kaplay';

export type K = KAPLAYCtx;

// Resources
export type ResourceType = 'iron' | 'oil' | 'tech';

export interface Resources {
  iron: number;
  oil: number;
  tech: number;
}

// Hex
export type HexType = 'empty' | 'resource' | 'city';

export interface Hex {
  q: number;
  r: number;
  type: HexType;
  resourceType: ResourceType | null;
  owner: number | null;
  captureProgress: number;
  capturingPlayer: number | null;
}

// Army
export type Stance = 'march' | 'standard' | 'capture' | 'entrenched';

export interface Waypoint {
  q: number;
  r: number;
}

export interface Army {
  id: number;
  owner: number;
  q: number;
  r: number;
  health: number;
  maxHealth: number;
  damage: number;
  stance: Stance;
  waypoints: Waypoint[];  // Queue of destinations (shift+click to add)
  moveProgress: number;
  path: Array<{ q: number; r: number }>;  // Current calculated path to next waypoint
}

// Player
export interface Player {
  id: number;
  color: string;
  resources: Resources;
  research: Record<string, number>;
}

// Time
export interface GameTime {
  elapsed: number;
  speed: number;
  paused: boolean;
}

// Game State
export interface GameState {
  time: GameTime;
  players: Player[];
  currentPlayerId: number;
  hexes: Map<string, Hex>;
  mapRadius: number;
  armies: Army[];
  nextArmyId: number;
  selectedHex: Hex | null;
  selectedArmy: Army | null;
}
