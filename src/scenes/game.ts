// Main game scene
import type { KAPLAYCtx, GameObj, Vec2 } from "kaplay";
import {
  createGameState,
  generateMap,
  getHex,
  switchPlayer,
  getCurrentPlayer,
} from "../state/gameState";
import { createTopBar } from "../ui/topbar";
import { createSidebar } from "../ui/sidebar";
import { createTimeControls, setupTimeControls } from "../ui/timeControls";
import { createHelp } from "../ui/help";
import { pixelToHex, hexToPixel } from "../utils/hexMath";
import { calculatePath } from "../utils/pathfinding";
import { formatGameTime } from "../utils/time";
import type { GameState, Hex, Army } from "../types";

type K = KAPLAYCtx;

export function gameScene(k: K): void {
  const state = createGameState(2, 7);
  generateMap(state);

  const hexVisuals = new Map<string, GameObj>();
  const armyVisuals = new Map<number, GameObj>();

  const mapContainer = k.add([
    k.pos(k.width() / 2, k.height() / 2),
    "mapContainer",
  ]);

  state.hexes.forEach((hex, key) => {
    const { x, y } = hexToPixel(hex.q, hex.r);
    const visual = createHexObject(k, mapContainer, hex, x, y, onHexClick);
    hexVisuals.set(key, visual);
  });

  createTopBar(k, state);
  createSidebar(k, state, onProduceArmy);
  createTimeControls(k, state);
  setupTimeControls(k, state);
  createHelp(k);

  k.onKeyPress("q", () => {
    const newId =
      (state.currentPlayerId - 1 + state.players.length) % state.players.length;
    switchPlayer(state, newId);
    console.log("Switched to player", newId + 1);
  });

  k.onKeyPress("e", () => {
    const newId = (state.currentPlayerId + 1) % state.players.length;
    switchPlayer(state, newId);
    console.log("Switched to player", newId + 1);
  });

  function onHexClick(hexData: Hex): void {
    console.log("Clicked hex:", hexData.q, hexData.r, hexData.type);

    const armiesHere = state.armies.filter(
      (a) =>
        a.q === hexData.q &&
        a.r === hexData.r &&
        a.owner === state.currentPlayerId,
    );

    if (armiesHere.length > 0) {
      state.selectedArmy = armiesHere[0];
      state.selectedHex = null;
      console.log("Selected army");
    } else {
      state.selectedHex = hexData;
      state.selectedArmy = null;
    }
  }

  k.onMousePress("right", () => {
    if (!state.selectedArmy) return;
    if (state.selectedArmy.owner !== state.currentPlayerId) return;

    const mouseScreen = k.mousePos();
    const worldX = mouseScreen.x - mapContainer.pos.x;
    const worldY = mouseScreen.y - mapContainer.pos.y;
    const { q, r } = pixelToHex(worldX, worldY);

    const hex = getHex(state, q, r);
    if (hex) {
      const isShiftHeld = k.isKeyDown("shift");
      
      if (isShiftHeld) {
        // Queue waypoint (add to existing waypoints)
        state.selectedArmy.waypoints.push({ q, r });
        console.log("Queued waypoint:", q, r, "Total:", state.selectedArmy.waypoints.length);
      } else {
        // Replace all waypoints with new destination
        state.selectedArmy.waypoints = [{ q, r }];
        state.selectedArmy.path = [];  // Clear current path to recalculate
        state.selectedArmy.moveProgress = 0;
        console.log("Army moving to:", q, r);
      }
    }
  });

  function onProduceArmy(hex: Hex): void {
    const player = getCurrentPlayer(state);

    if (player.resources.iron < 100 || player.resources.oil < 50) {
      console.log("Not enough resources!");
      return;
    }

    player.resources.iron -= 100;
    player.resources.oil -= 50;

    const army = createArmyData(state, state.currentPlayerId, hex.q, hex.r);
    const { x, y } = hexToPixel(hex.q, hex.r);
    const visual = createArmyObject(k, mapContainer, army, x, y, onArmyClick, state);
    armyVisuals.set(army.id, visual);

    console.log("Produced army at", hex.q, hex.r);
  }

  function onArmyClick(armyData: Army): void {
    if (armyData.owner === state.currentPlayerId) {
      state.selectedArmy = armyData;
      state.selectedHex = null;
      console.log("Selected army", armyData.id);
    }
  }

  const PAN_SPEED = 8;
  k.onKeyDown("w", () => {
    mapContainer.pos.y += PAN_SPEED;
  });
  k.onKeyDown("s", () => {
    mapContainer.pos.y -= PAN_SPEED;
  });
  k.onKeyDown("a", () => {
    mapContainer.pos.x += PAN_SPEED;
  });
  k.onKeyDown("d", () => {
    mapContainer.pos.x -= PAN_SPEED;
  });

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

    state.armies.forEach((army) => {
      const visual = armyVisuals.get(army.id);
      if (visual) {
        const { x, y } = hexToPixel(army.q, army.r);
        visual.pos.x = x;
        visual.pos.y = y;
        (visual as GameObj & { armyData: Army }).armyData = army;
      }
    });

    const armyIds = new Set(state.armies.map((a) => a.id));
    armyVisuals.forEach((visual, id) => {
      if (!armyIds.has(id)) {
        visual.destroy();
        armyVisuals.delete(id);
      }
    });
  });
}

function createArmyData(
  state: GameState,
  playerId: number,
  q: number,
  r: number,
): Army {
  const army: Army = {
    id: state.nextArmyId++,
    owner: playerId,
    q,
    r,
    health: 100,
    maxHealth: 100,
    damage: 10,
    stance: "standard",
    waypoints: [],
    moveProgress: 0,
    path: [],
  };
  state.armies.push(army);
  return army;
}

function createHexObject(
  k: K,
  parent: GameObj,
  hexData: Hex,
  x: number,
  y: number,
  onClick: (hex: Hex) => void,
): GameObj {
  const hex = parent.add([
    k.pos(x, y),
    k.anchor("center"),
    k.area({ shape: new k.Polygon(getHexPoints(k)) }),
    "hex",
    { hexData },
  ]);

  hex.onDraw(() => drawHex(k, (hex as GameObj & { hexData: Hex }).hexData));
  hex.onClick(() => onClick((hex as GameObj & { hexData: Hex }).hexData));

  return hex;
}

function createArmyObject(
  k: K,
  parent: GameObj,
  armyData: Army,
  x: number,
  y: number,
  onClick: (army: Army) => void,
  state: GameState,
): GameObj {
  const army = parent.add([
    k.pos(x, y),
    k.anchor("center"),
    k.area({ shape: new k.Rect(k.vec2(-12, -12), 24, 24) }),
    k.z(10),
    "army",
    { armyData },
  ]);

  army.onDraw(() =>
    drawArmy(k, (army as GameObj & { armyData: Army }).armyData, state),
  );
  army.onClick(() => onClick((army as GameObj & { armyData: Army }).armyData));

  return army;
}

function getHexPoints(k: K): Vec2[] {
  const SIZE = 30;
  const points: Vec2[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 180) * (60 * i - 30);
    points.push(k.vec2(SIZE * Math.cos(angle), SIZE * Math.sin(angle)));
  }
  return points;
}

type RGB = [number, number, number];

const TYPE_COLORS: Record<string, RGB> = {
  empty: [142, 142, 174],
  resource: [158, 158, 190],
  city: [174, 174, 206],
};

const RES_COLORS: Record<string, RGB> = {
  iron: [109, 105, 105],
  oil: [50, 54, 54],
  tech: [85, 136, 170],
};

const PLAYER_COLORS: RGB[] = [
  [74, 158, 255],
  [255, 74, 74],
  [74, 255, 74],
  [255, 255, 74],
];

function drawHex(k: K, data: Hex): void {
  const SIZE = 30;
  const corners: Vec2[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 180) * (60 * i - 30);
    corners.push(k.vec2(SIZE * Math.cos(angle), SIZE * Math.sin(angle)));
  }

  const tc = TYPE_COLORS[data.type] || TYPE_COLORS.empty;
  k.drawPolygon({ pts: corners, color: k.rgb(tc[0], tc[1], tc[2]) });

  if (data.owner !== null) {
    const pc = PLAYER_COLORS[data.owner] || [255, 255, 255];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const col = k.rgb(pc[0], pc[1], pc[2]) as any;
    // col.a = 0.4;
    k.drawPolygon({ pts: corners, color: col });
  }

  if (data.type === "resource" && data.resourceType) {
    const rc = RES_COLORS[data.resourceType];
    k.drawCircle({
      pos: k.vec2(0, 0),
      radius: 8,
      color: k.rgb(rc[0], rc[1], rc[2]),
    });
  }

  if (data.type === "city") {
    k.drawRect({
      pos: k.vec2(-8, -8),
      width: 16,
      height: 16,
      color: k.rgb(255, 255, 255),
    });
  }

  for (let i = 0; i < corners.length; i++) {
    const next = (i + 1) % corners.length;
    k.drawLine({
      p1: corners[i],
      p2: corners[next],
      width: 1,
      color: k.rgb(85, 85, 119),
    });
  }

  if (data.captureProgress > 0) {
    const w = SIZE * 1.2;
    k.drawRect({
      pos: k.vec2(-w / 2, SIZE * 0.6),
      width: w,
      height: 4,
      color: k.rgb(51, 51, 51),
    });
    k.drawRect({
      pos: k.vec2(-w / 2, SIZE * 0.6),
      width: (w * data.captureProgress) / 100,
      height: 4,
      color: k.rgb(255, 255, 0),
    });
  }
}

function drawArmy(k: K, data: Army, state: GameState): void {
  const pc = PLAYER_COLORS[data.owner] || [255, 255, 255];
  const currentPixel = hexToPixel(data.q, data.r);

  // Draw path and waypoints if army has destinations
  if (data.waypoints.length > 0) {
    const validHexes = getValidHexKeys(state);
    
    // Build full path through all waypoints
    const fullPath: Array<{ q: number; r: number }> = [{ q: data.q, r: data.r }];
    let lastPos = { q: data.q, r: data.r };
    
    for (const waypoint of data.waypoints) {
      const segmentPath = calculatePath(lastPos.q, lastPos.r, waypoint.q, waypoint.r, validHexes);
      // Skip first point of each segment (it's the same as last point of previous)
      fullPath.push(...segmentPath.slice(1));
      lastPos = waypoint;
    }
    
    // Draw path lines
    if (fullPath.length > 1) {
      for (let i = 0; i < fullPath.length - 1; i++) {
        const from = fullPath[i];
        const to = fullPath[i + 1];
        const fromPixel = hexToPixel(from.q, from.r);
        const toPixel = hexToPixel(to.q, to.r);
        
        // Draw relative to army position
        k.drawLine({
          p1: k.vec2(fromPixel.x - currentPixel.x, fromPixel.y - currentPixel.y),
          p2: k.vec2(toPixel.x - currentPixel.x, toPixel.y - currentPixel.y),
          width: 3,
          color: k.rgb(pc[0], pc[1], pc[2]),
          opacity: 0.5,
        });
      }
    }
    
    // Draw waypoint markers
    data.waypoints.forEach((waypoint, index) => {
      const wpPixel = hexToPixel(waypoint.q, waypoint.r);
      const dx = wpPixel.x - currentPixel.x;
      const dy = wpPixel.y - currentPixel.y;
      
      const isFinalDestination = index === data.waypoints.length - 1;
      
      // Ring at waypoint
      k.drawCircle({
        pos: k.vec2(dx, dy),
        radius: isFinalDestination ? 15 : 10,
        fill: false,
        outline: { width: isFinalDestination ? 3 : 2, color: k.rgb(pc[0], pc[1], pc[2]) },
        opacity: isFinalDestination ? 0.8 : 0.5,
      });
      
      // Filled center for final destination
      if (isFinalDestination) {
        k.drawCircle({
          pos: k.vec2(dx, dy),
          radius: 8,
          color: k.rgb(pc[0], pc[1], pc[2]),
          opacity: 0.4,
        });
      }
      
      // Waypoint number (for queued waypoints)
      if (data.waypoints.length > 1) {
        k.drawText({
          text: String(index + 1),
          pos: k.vec2(dx, dy),
          size: 10,
          anchor: "center",
          color: k.rgb(255, 255, 255),
          outline: { width: 2, color: k.rgb(0, 0, 0) },
        });
      }
    });
    
    // Draw time until next move
    const MOVE_TIME_MS = 30 * 60 * 1000; // 30 minutes game time
    const remainingProgress = 100 - data.moveProgress;
    const remainingMs = (remainingProgress / 100) * MOVE_TIME_MS;
    const timeStr = formatGameTime(remainingMs);
    
    k.drawText({
      text: timeStr,
      pos: k.vec2(0, -28),
      size: 10,
      anchor: "center",
      color: k.rgb(255, 255, 255),
      outline: { width: 2, color: k.rgb(0, 0, 0) },
    });
  }

  // Draw army triangle
  k.drawPolygon({
    pts: [k.vec2(0, -12), k.vec2(-10, 10), k.vec2(10, 10)],
    color: k.rgb(pc[0], pc[1], pc[2]),
    outline: { width: 2, color: k.rgb(255, 255, 255) },
  });

  const hp = data.health / data.maxHealth;
  const hpCol: RGB =
    hp > 0.5 ? [0, 255, 0] : hp > 0.25 ? [255, 255, 0] : [255, 0, 0];
  k.drawRect({
    pos: k.vec2(-10, 14),
    width: 20,
    height: 3,
    color: k.rgb(51, 51, 51),
  });
  k.drawRect({
    pos: k.vec2(-10, 14),
    width: 20 * hp,
    height: 3,
    color: k.rgb(hpCol[0], hpCol[1], hpCol[2]),
  });
}

function getValidHexKeys(state: GameState): Set<string> {
  return new Set(state.hexes.keys());
}

function updateMovement(state: GameState, dt: number): void {
  const MOVE_TIME = 30 * 60 * 1000;

  state.armies.forEach((army) => {
    // No waypoints means no movement
    if (army.waypoints.length === 0) return;
    
    const currentWaypoint = army.waypoints[0];
    
    // Check if we've reached current waypoint
    if (army.q === currentWaypoint.q && army.r === currentWaypoint.r) {
      // Remove completed waypoint
      army.waypoints.shift();
      army.path = [];
      
      // If no more waypoints, we're done
      if (army.waypoints.length === 0) {
        return;
      }
    }

    // Calculate/update path to current waypoint if needed
    const targetWaypoint = army.waypoints[0];
    if (army.path.length === 0 || 
        army.path[army.path.length - 1].q !== targetWaypoint.q || 
        army.path[army.path.length - 1].r !== targetWaypoint.r) {
      const validHexes = getValidHexKeys(state);
      army.path = calculatePath(army.q, army.r, targetWaypoint.q, targetWaypoint.r, validHexes);
    }

    army.moveProgress += (dt / MOVE_TIME) * 100;

    if (army.moveProgress >= 100) {
      // Find next step in path
      if (army.path.length > 1) {
        // Remove current position from path and move to next
        army.path.shift();
        const next = army.path[0];
        if (next) {
          army.q = next.q;
          army.r = next.r;
        }
      }
      army.moveProgress = 0;
    }
  });
}

function updateCapture(state: GameState, dt: number): void {
  const CAPTURE_TIME = 15 * 60 * 1000;

  state.hexes.forEach((hex) => {
    const armiesHere = state.armies.filter(
      (a) => a.q === hex.q && a.r === hex.r,
    );

    if (armiesHere.length === 0) {
      hex.captureProgress = 0;
      hex.capturingPlayer = null;
      return;
    }

    const owner = armiesHere[0].owner;
    const allSameOwner = armiesHere.every((a) => a.owner === owner);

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
      console.log("Captured!", hex.q, hex.r);
    }
  });
}

function updateResources(state: GameState, dt: number): void {
  const RATE = 100;
  const MS_PER_HOUR = 60 * 60 * 1000;

  state.hexes.forEach((hex) => {
    if (hex.owner === null) return;
    if (hex.type !== "resource" && hex.type !== "city") return;

    const player = state.players[hex.owner];
    const amount = (dt / MS_PER_HOUR) * RATE;

    if (hex.type === "city") {
      player.resources.iron += amount * 0.5;
      player.resources.oil += amount * 0.5;
      player.resources.tech += amount * 0.5;
    } else if (hex.resourceType) {
      player.resources[hex.resourceType] += amount;
    }
  });

  state.players.forEach((p) => {
    p.resources.iron = Math.floor(p.resources.iron);
    p.resources.oil = Math.floor(p.resources.oil);
    p.resources.tech = Math.floor(p.resources.tech);
  });
}

function updateCombat(state: GameState, dt: number): void {
  const COMBAT_TICK = 5 * 60 * 1000;

  const hexArmies = new Map<string, Army[]>();
  state.armies.forEach((a) => {
    const key = `${a.q},${a.r}`;
    if (!hexArmies.has(key)) hexArmies.set(key, []);
    hexArmies.get(key)!.push(a);
  });

  hexArmies.forEach((armies) => {
    const owners = new Set(armies.map((a) => a.owner));
    if (owners.size < 2) return;

    const byOwner: Record<number, Army[]> = {};
    armies.forEach((a) => {
      if (!byOwner[a.owner]) byOwner[a.owner] = [];
      byOwner[a.owner].push(a);
    });

    Object.keys(byOwner).forEach((attackerId) => {
      const attackers = byOwner[Number(attackerId)];
      const totalDmg = attackers.reduce((sum, a) => sum + a.damage, 0);
      const targets = armies.filter((a) => a.owner !== Number(attackerId));
      const dmgPer = totalDmg / targets.length;

      targets.forEach((t) => {
        t.health -= dmgPer * (dt / COMBAT_TICK);
      });
    });
  });

  state.armies = state.armies.filter((a) => {
    if (a.health <= 0) {
      console.log("Army destroyed!", a.id);
      return false;
    }
    return true;
  });
}
