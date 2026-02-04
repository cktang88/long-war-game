// Game state - single source of truth
import { hexKey } from '../utils/hexMath.js';

// Player colors
const PLAYER_COLORS = [
  '#4a9eff', // Blue
  '#ff4a4a', // Red
  '#4aff4a', // Green
  '#ffff4a', // Yellow
  '#ff4aff', // Magenta
  '#4affff', // Cyan
  '#ff8c4a', // Orange
  '#8c4aff', // Purple
];

export function createGameState(numPlayers = 2, mapRadius = 7) {
  const state = {
    // Time
    time: {
      elapsed: 0,       // game time in ms
      speed: 100,       // multiplier (100 = 100x faster for dev)
      paused: false,
    },

    // Players
    players: [],
    currentPlayerId: 0,

    // Map
    hexes: new Map(),   // hexKey -> hex data
    mapRadius,

    // Armies
    armies: [],
    nextArmyId: 1,

    // Selection
    selectedHex: null,
    selectedArmy: null,
  };

  // Initialize players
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

// Generate a hex map
export function generateMap(state) {
  const { mapRadius } = state;

  for (let q = -mapRadius; q <= mapRadius; q++) {
    const r1 = Math.max(-mapRadius, -q - mapRadius);
    const r2 = Math.min(mapRadius, -q + mapRadius);
    for (let r = r1; r <= r2; r++) {
      const key = hexKey(q, r);
      const hex = createHex(q, r, state);
      state.hexes.set(key, hex);
    }
  }

  // Place starting cities for each player
  placeStartingCities(state);
}

function createHex(q, r, state) {
  const rand = Math.random();
  let type = 'empty';
  let resourceType = null;

  // ~25% chance of resource hex
  if (rand < 0.15) {
    type = 'resource';
    resourceType = ['iron', 'oil', 'tech'][Math.floor(Math.random() * 3)];
  } else if (rand < 0.25) {
    type = 'resource';
    resourceType = Math.random() < 0.5 ? 'iron' : 'oil';
  }

  return {
    q, r,
    type,
    resourceType,
    owner: null,           // player id or null
    captureProgress: 0,    // 0-100
    capturingPlayer: null,
  };
}

function placeStartingCities(state) {
  const { players, hexes, mapRadius } = state;

  // Place cities roughly evenly around the map
  const angleStep = (2 * Math.PI) / players.length;
  const cityRadius = Math.floor(mapRadius * 0.6);

  players.forEach((player, i) => {
    const angle = angleStep * i;
    const approxQ = Math.round(cityRadius * Math.cos(angle));
    const approxR = Math.round(cityRadius * Math.sin(angle));

    // Find the nearest valid hex
    const key = hexKey(approxQ, approxR);
    const hex = hexes.get(key);

    if (hex) {
      hex.type = 'city';
      hex.resourceType = null;
      hex.owner = player.id;
    }
  });
}

// Get hex by coords
export function getHex(state, q, r) {
  return state.hexes.get(hexKey(q, r));
}

// Get armies at a hex
export function getArmiesAt(state, q, r) {
  return state.armies.filter(a => a.q === q && a.r === r);
}

// Get player's armies
export function getPlayerArmies(state, playerId) {
  return state.armies.filter(a => a.owner === playerId);
}

// Get current player
export function getCurrentPlayer(state) {
  return state.players[state.currentPlayerId];
}

// Switch to next player (for hotseat)
export function switchPlayer(state, playerId) {
  if (playerId >= 0 && playerId < state.players.length) {
    state.currentPlayerId = playerId;
    state.selectedHex = null;
    state.selectedArmy = null;
  }
}
