// Army entity - visual representation of armies
import { hexToPixel, HEX_SIZE } from '../utils/hexMath.js';

const PLAYER_COLORS = [
  '#4a9eff', '#ff4a4a', '#4aff4a', '#ffff4a',
  '#ff4aff', '#4affff', '#ff8c4a', '#8c4aff',
];

export function createArmyData(state, playerId, q, r) {
  const army = {
    id: state.nextArmyId++,
    owner: playerId,
    q, r,
    health: 100,
    maxHealth: 100,
    damage: 10,
    stance: 'standard', // march, standard, capture, entrenched
    // Movement
    targetQ: null,
    targetR: null,
    moveProgress: 0, // 0-100
    path: [],
  };
  state.armies.push(army);
  return army;
}

export function createArmyVisual(k, armyData, onClick) {
  const { x, y } = hexToPixel(armyData.q, armyData.r);

  const army = k.add([
    k.pos(x, y),
    k.anchor('center'),
    k.area({ shape: new k.Rect(k.vec2(-12, -12), 24, 24) }),
    k.z(10), // above hexes
    'army',
    { armyData },
  ]);

  army.onDraw(() => {
    const data = army.armyData;
    const color = PLAYER_COLORS[data.owner] || '#ffffff';

    // Army body (triangle pointing up)
    k.drawPolygon({
      pts: [
        k.vec2(0, -12),
        k.vec2(-10, 10),
        k.vec2(10, 10),
      ],
      fill: k.Color.fromHex(color),
      outline: { width: 2, color: k.Color.fromHex('#ffffff') },
    });

    // Health bar
    const barWidth = 20;
    const healthPct = data.health / data.maxHealth;
    k.drawRect({
      pos: k.vec2(-barWidth / 2, 14),
      width: barWidth,
      height: 3,
      fill: k.Color.fromHex('#333333'),
    });
    k.drawRect({
      pos: k.vec2(-barWidth / 2, 14),
      width: barWidth * healthPct,
      height: 3,
      fill: k.Color.fromHex(healthPct > 0.5 ? '#00ff00' : healthPct > 0.25 ? '#ffff00' : '#ff0000'),
    });

    // Stance indicator (small letter)
    const stanceChar = data.stance[0].toUpperCase();
    k.drawText({
      text: stanceChar,
      pos: k.vec2(0, -2),
      size: 10,
      anchor: 'center',
      color: k.Color.fromHex('#000000'),
    });
  });

  army.onClick(() => onClick(armyData));

  return army;
}

// Update army visual position
export function updateArmyVisual(k, armyVisual, armyData) {
  armyVisual.armyData = armyData;
  const { x, y } = hexToPixel(armyData.q, armyData.r);
  armyVisual.pos.x = x;
  armyVisual.pos.y = y;
}

// Remove army from state
export function destroyArmy(state, armyId) {
  const idx = state.armies.findIndex(a => a.id === armyId);
  if (idx !== -1) {
    state.armies.splice(idx, 1);
  }
}
