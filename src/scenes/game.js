// Main game scene
import { createGameState, generateMap, getHex, switchPlayer, getCurrentPlayer } from '../state/gameState.js';
import { createHexVisual } from '../entities/hex.js';
import { createArmyData, createArmyVisual, updateArmyVisual } from '../entities/army.js';
import { createTopBar } from '../ui/topbar.js';
import { createSidebar } from '../ui/sidebar.js';
import { createTimeControls, setupTimeControls } from '../ui/timeControls.js';
import { createHelp } from '../ui/help.js';
import { pixelToHex, hexToPixel } from '../utils/hexMath.js';

export function gameScene(k) {
  // Initialize state
  const state = createGameState(2, 7);
  generateMap(state);

  // Track visual objects
  const hexVisuals = new Map();
  const armyVisuals = new Map();

  // Create a container for the map (for camera panning)
  const mapContainer = k.add([
    k.pos(k.width() / 2, k.height() / 2),
    'mapContainer',
  ]);

  // Create hex visuals as children of mapContainer
  state.hexes.forEach((hex, key) => {
    const { x, y } = hexToPixel(hex.q, hex.r);
    const visual = createHexObject(k, mapContainer, hex, x, y, onHexClick);
    hexVisuals.set(key, visual);
  });

  // UI (fixed, not affected by camera)
  createTopBar(k, state);
  createSidebar(k, state, onProduceArmy);
  createTimeControls(k, state);
  setupTimeControls(k, state);
  createHelp(k);

  // Player switching (q/e or 6-9)
  k.onKeyPress('q', () => {
    const newId = (state.currentPlayerId - 1 + state.players.length) % state.players.length;
    switchPlayer(state, newId);
    console.log('Switched to player', newId + 1);
  });
  k.onKeyPress('e', () => {
    const newId = (state.currentPlayerId + 1) % state.players.length;
    switchPlayer(state, newId);
    console.log('Switched to player', newId + 1);
  });

  // Hex click handler
  function onHexClick(hexData) {
    console.log('Clicked hex:', hexData.q, hexData.r, hexData.type);

    // Check for armies on this hex belonging to current player
    const armiesHere = state.armies.filter(
      a => a.q === hexData.q && a.r === hexData.r && a.owner === state.currentPlayerId
    );

    if (armiesHere.length > 0) {
      state.selectedArmy = armiesHere[0];
      state.selectedHex = null;
      console.log('Selected army');
    } else {
      state.selectedHex = hexData;
      state.selectedArmy = null;
    }
  }

  // Right click to move selected army
  k.onMousePress('right', () => {
    if (!state.selectedArmy) return;
    if (state.selectedArmy.owner !== state.currentPlayerId) return;

    // Convert screen mouse to world coords
    const mouseScreen = k.mousePos();
    const worldX = mouseScreen.x - mapContainer.pos.x;
    const worldY = mouseScreen.y - mapContainer.pos.y;
    const { q, r } = pixelToHex(worldX, worldY);

    const hex = getHex(state, q, r);
    if (hex) {
      state.selectedArmy.targetQ = q;
      state.selectedArmy.targetR = r;
      state.selectedArmy.moveProgress = 0;
      console.log('Army moving to:', q, r);
    }
  });

  // Produce army at city
  function onProduceArmy(hex) {
    const player = getCurrentPlayer(state);

    if (player.resources.iron < 100 || player.resources.oil < 50) {
      console.log('Not enough resources!');
      return;
    }

    player.resources.iron -= 100;
    player.resources.oil -= 50;

    const army = createArmyData(state, state.currentPlayerId, hex.q, hex.r);
    const { x, y } = hexToPixel(hex.q, hex.r);
    const visual = createArmyObject(k, mapContainer, army, x, y, onArmyClick);
    armyVisuals.set(army.id, visual);

    console.log('Produced army at', hex.q, hex.r);
  }

  function onArmyClick(armyData) {
    if (armyData.owner === state.currentPlayerId) {
      state.selectedArmy = armyData;
      state.selectedHex = null;
      console.log('Selected army', armyData.id);
    }
  }

  // Camera pan with WASD
  const PAN_SPEED = 8;
  k.onKeyDown('w', () => { mapContainer.pos.y += PAN_SPEED; });
  k.onKeyDown('s', () => { mapContainer.pos.y -= PAN_SPEED; });
  k.onKeyDown('a', () => { mapContainer.pos.x += PAN_SPEED; });
  k.onKeyDown('d', () => { mapContainer.pos.x -= PAN_SPEED; });

  // Game update loop
  k.onUpdate(() => {
    const { time } = state;

    if (!time.paused) {
      const dt = k.dt() * 1000 * time.speed;
      time.elapsed += dt;

      updateMovement(state, dt);
      updateCapture(state, dt);
      updateResources(state, dt);
      updateCombat(state, dt);
    }

    // Update army visuals
    state.armies.forEach(army => {
      const visual = armyVisuals.get(army.id);
      if (visual) {
        const { x, y } = hexToPixel(army.q, army.r);
        visual.pos.x = x;
        visual.pos.y = y;
        visual.armyData = army;
      }
    });

    // Remove destroyed army visuals
    const armyIds = new Set(state.armies.map(a => a.id));
    armyVisuals.forEach((visual, id) => {
      if (!armyIds.has(id)) {
        visual.destroy();
        armyVisuals.delete(id);
      }
    });
  });
}

// Create hex game object
function createHexObject(k, parent, hexData, x, y, onClick) {
  const hex = parent.add([
    k.pos(x, y),
    k.anchor('center'),
    k.area({ shape: new k.Polygon(getHexPoints(k)) }),
    'hex',
    { hexData },
  ]);

  hex.onDraw(() => drawHex(k, hex.hexData));
  hex.onClick(() => onClick(hex.hexData));

  return hex;
}

// Create army game object
function createArmyObject(k, parent, armyData, x, y, onClick) {
  const army = parent.add([
    k.pos(x, y),
    k.anchor('center'),
    k.area({ shape: new k.Rect(k.vec2(-12, -12), 24, 24) }),
    k.z(10),
    'army',
    { armyData },
  ]);

  army.onDraw(() => drawArmy(k, army.armyData));
  army.onClick(() => onClick(army.armyData));

  return army;
}

// Hex corner points for area shape
function getHexPoints(k) {
  const SIZE = 30;
  const points = [];
  for (let i = 0; i < 6; i++) {
    const angle = Math.PI / 180 * (60 * i - 30);
    points.push(k.vec2(SIZE * Math.cos(angle), SIZE * Math.sin(angle)));
  }
  return points;
}

// Helper: hex string to k.rgb()
function hex(k, h) {
  const c = h.replace('#', '');
  const r = parseInt(c.substring(0, 2), 16);
  const g = parseInt(c.substring(2, 4), 16);
  const b = parseInt(c.substring(4, 6), 16);
  return k.rgb(r, g, b);
}

// Draw hex
function drawHex(k, data) {
  const SIZE = 30;
  const TYPE_COLORS = { empty: [42, 42, 74], resource: [58, 58, 90], city: [74, 74, 106] };
  const RES_COLORS = { iron: [139, 115, 85], oil: [74, 74, 74], tech: [85, 136, 170] };
  const PLAYER_COLORS = [[74, 158, 255], [255, 74, 74], [74, 255, 74], [255, 255, 74]];

  const corners = [];
  for (let i = 0; i < 6; i++) {
    const angle = Math.PI / 180 * (60 * i - 30);
    corners.push(k.vec2(SIZE * Math.cos(angle), SIZE * Math.sin(angle)));
  }

  // Fill based on type
  const tc = TYPE_COLORS[data.type] || TYPE_COLORS.empty;
  k.drawPolygon({ pts: corners, color: k.rgb(tc[0], tc[1], tc[2]) });

  // Owner tint
  if (data.owner !== null) {
    const pc = PLAYER_COLORS[data.owner] || [255, 255, 255];
    const col = k.rgb(pc[0], pc[1], pc[2]);
    col.a = 0.4;
    k.drawPolygon({ pts: corners, color: col });
  }

  // Resource dot
  if (data.type === 'resource' && data.resourceType) {
    const rc = RES_COLORS[data.resourceType];
    k.drawCircle({ pos: k.vec2(0, 0), radius: 8, color: k.rgb(rc[0], rc[1], rc[2]) });
  }

  // City square
  if (data.type === 'city') {
    k.drawRect({ pos: k.vec2(-8, -8), width: 16, height: 16, color: k.rgb(255, 255, 255) });
  }

  // Border - draw lines between corners
  for (let i = 0; i < corners.length; i++) {
    const next = (i + 1) % corners.length;
    k.drawLine({ p1: corners[i], p2: corners[next], width: 1, color: k.rgb(85, 85, 119) });
  }

  // Capture bar
  if (data.captureProgress > 0) {
    const w = SIZE * 1.2;
    k.drawRect({ pos: k.vec2(-w/2, SIZE * 0.6), width: w, height: 4, color: k.rgb(51, 51, 51) });
    k.drawRect({ pos: k.vec2(-w/2, SIZE * 0.6), width: w * data.captureProgress / 100, height: 4, color: k.rgb(255, 255, 0) });
  }
}

// Draw army
function drawArmy(k, data) {
  const PLAYER_COLORS = [[74, 158, 255], [255, 74, 74], [74, 255, 74], [255, 255, 74]];
  const pc = PLAYER_COLORS[data.owner] || [255, 255, 255];

  // Triangle
  k.drawPolygon({
    pts: [k.vec2(0, -12), k.vec2(-10, 10), k.vec2(10, 10)],
    color: k.rgb(pc[0], pc[1], pc[2]),
    outline: { width: 2, color: k.rgb(255, 255, 255) },
  });

  // Health bar
  const hp = data.health / data.maxHealth;
  const hpCol = hp > 0.5 ? [0, 255, 0] : hp > 0.25 ? [255, 255, 0] : [255, 0, 0];
  k.drawRect({ pos: k.vec2(-10, 14), width: 20, height: 3, color: k.rgb(51, 51, 51) });
  k.drawRect({ pos: k.vec2(-10, 14), width: 20 * hp, height: 3, color: k.rgb(hpCol[0], hpCol[1], hpCol[2]) });
}

// Movement system
function updateMovement(state, dt) {
  const MOVE_TIME = 30 * 60 * 1000; // 30 min

  state.armies.forEach(army => {
    if (army.targetQ === null) return;
    if (army.q === army.targetQ && army.r === army.targetR) {
      army.targetQ = null;
      army.targetR = null;
      return;
    }

    army.moveProgress += (dt / MOVE_TIME) * 100;

    if (army.moveProgress >= 100) {
      // Move one hex toward target (simple, no pathfinding)
      const dq = Math.sign(army.targetQ - army.q);
      const dr = Math.sign(army.targetR - army.r);

      if (dq !== 0 && dr !== 0) {
        army.q += dq;
        army.r += dr;
      } else if (dq !== 0) {
        army.q += dq;
      } else {
        army.r += dr;
      }
      army.moveProgress = 0;
    }
  });
}

// Capture system
function updateCapture(state, dt) {
  const CAPTURE_TIME = 15 * 60 * 1000; // 15 min

  state.hexes.forEach(hex => {
    const armiesHere = state.armies.filter(a => a.q === hex.q && a.r === hex.r);

    if (armiesHere.length === 0) {
      hex.captureProgress = 0;
      hex.capturingPlayer = null;
      return;
    }

    const owner = armiesHere[0].owner;
    const allSameOwner = armiesHere.every(a => a.owner === owner);

    if (!allSameOwner || hex.owner === owner) {
      if (!allSameOwner) hex.captureProgress = 0;
      return;
    }

    if (hex.capturingPlayer !== owner) {
      hex.captureProgress = 0;
      hex.capturingPlayer = owner;
    }

    hex.captureProgress += (dt / CAPTURE_TIME) * 100;

    if (hex.captureProgress >= 100) {
      hex.owner = owner;
      hex.captureProgress = 0;
      hex.capturingPlayer = null;
      console.log('Captured!', hex.q, hex.r);
    }
  });
}

// Resource trickle
function updateResources(state, dt) {
  const RATE = 10; // per hour
  const MS_PER_HOUR = 60 * 60 * 1000;

  state.hexes.forEach(hex => {
    if (hex.owner === null) return;
    if (hex.type !== 'resource' && hex.type !== 'city') return;

    const player = state.players[hex.owner];
    const amount = (dt / MS_PER_HOUR) * RATE;

    if (hex.type === 'city') {
      player.resources.iron += amount * 0.5;
      player.resources.oil += amount * 0.5;
      player.resources.tech += amount * 0.5;
    } else if (hex.resourceType) {
      player.resources[hex.resourceType] += amount;
    }
  });

  state.players.forEach(p => {
    p.resources.iron = Math.floor(p.resources.iron);
    p.resources.oil = Math.floor(p.resources.oil);
    p.resources.tech = Math.floor(p.resources.tech);
  });
}

// Combat system
function updateCombat(state, dt) {
  const COMBAT_TICK = 5 * 60 * 1000; // 5 min between ticks

  // Group armies by hex
  const hexArmies = new Map();
  state.armies.forEach(a => {
    const key = `${a.q},${a.r}`;
    if (!hexArmies.has(key)) hexArmies.set(key, []);
    hexArmies.get(key).push(a);
  });

  // Check each hex for combat
  hexArmies.forEach(armies => {
    const owners = new Set(armies.map(a => a.owner));
    if (owners.size < 2) return; // No combat

    // Group by owner
    const byOwner = {};
    armies.forEach(a => {
      if (!byOwner[a.owner]) byOwner[a.owner] = [];
      byOwner[a.owner].push(a);
    });

    // Each side deals damage to the other
    const ownerIds = Object.keys(byOwner);
    ownerIds.forEach(attackerId => {
      const attackers = byOwner[attackerId];
      const totalDmg = attackers.reduce((sum, a) => sum + a.damage, 0);

      // Split damage among all other armies
      const targets = armies.filter(a => a.owner !== parseInt(attackerId));
      const dmgPer = totalDmg / targets.length;

      targets.forEach(t => {
        t.health -= dmgPer * (dt / COMBAT_TICK);
      });
    });
  });

  // Remove dead armies
  state.armies = state.armies.filter(a => {
    if (a.health <= 0) {
      console.log('Army destroyed!', a.id);
      return false;
    }
    return true;
  });
}
