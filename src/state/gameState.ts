// Game state - single source of truth
import { hexKey } from '../utils/hexMath';
import type { GameState, Hex, HexType, ResourceType, Player, Army } from '../types';

const PLAYER_COLORS = [
  '#4a9eff', '#ff4a4a', '#4aff4a', '#ffff4a',
  '#ff4aff', '#4affff', '#ff8c4a', '#8c4aff',
];

export function createGameState(numPlayers = 2, mapRadius = 7): GameState {
  const state: GameState = {
    time: {
      elapsed: 0,
      speed: 100,
      paused: false,
    },
    players: [],
    currentPlayerId: 0,
    hexes: new Map(),
    mapRadius,
    armies: [],
    nextArmyId: 1,
    selectedHex: null,
    selectedArmy: null,
  };

  for (let i = 0; i < numPlayers; i++) {
    state.players.push({
      id: i,
      color: PLAYER_COLORS[i],
      resources: { iron: 100, oil: 100, tech: 100 },
      research: {},
    });
  }

  return state;
}

export function generateMap(state: GameState): void {
  const { mapRadius } = state;

  for (let q = -mapRadius; q <= mapRadius; q++) {
    const r1 = Math.max(-mapRadius, -q - mapRadius);
    const r2 = Math.min(mapRadius, -q + mapRadius);
    for (let r = r1; r <= r2; r++) {
      const key = hexKey(q, r);
      const hex = createHex(q, r);
      state.hexes.set(key, hex);
    }
  }

  placeStartingCities(state);
}

function createHex(q: number, r: number): Hex {
  const rand = Math.random();
  let type: HexType = 'empty';
  let resourceType: ResourceType | null = null;

  if (rand < 0.15) {
    type = 'resource';
    resourceType = (['iron', 'oil', 'tech'] as ResourceType[])[Math.floor(Math.random() * 3)];
  } else if (rand < 0.25) {
    type = 'resource';
    resourceType = Math.random() < 0.5 ? 'iron' : 'oil';
  }

  return {
    q, r,
    type,
    resourceType,
    owner: null,
    captureProgress: 0,
    capturingPlayer: null,
  };
}

function placeStartingCities(state: GameState): void {
  const { players, hexes, mapRadius } = state;
  const angleStep = (2 * Math.PI) / players.length;
  const cityRadius = Math.floor(mapRadius * 0.6);

  players.forEach((player, i) => {
    const angle = angleStep * i;
    const approxQ = Math.round(cityRadius * Math.cos(angle));
    const approxR = Math.round(cityRadius * Math.sin(angle));
    const key = hexKey(approxQ, approxR);
    const hex = hexes.get(key);

    if (hex) {
      hex.type = 'city';
      hex.resourceType = null;
      hex.owner = player.id;
    }
  });
}

export function getHex(state: GameState, q: number, r: number): Hex | undefined {
  return state.hexes.get(hexKey(q, r));
}

export function getArmiesAt(state: GameState, q: number, r: number): Army[] {
  return state.armies.filter(a => a.q === q && a.r === r);
}

export function getPlayerArmies(state: GameState, playerId: number): Army[] {
  return state.armies.filter(a => a.owner === playerId);
}

export function getCurrentPlayer(state: GameState): Player {
  return state.players[state.currentPlayerId];
}

export function switchPlayer(state: GameState, playerId: number): void {
  if (playerId >= 0 && playerId < state.players.length) {
    state.currentPlayerId = playerId;
    state.selectedHex = null;
    state.selectedArmy = null;
  }
}
