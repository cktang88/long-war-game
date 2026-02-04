// Sidebar UI - shows selected hex/army info
import { getArmiesAt } from '../state/gameState.js';

export function createSidebar(k, state, onProduceArmy) {
  const sidebar = k.add([
    k.pos(0, 40),
    k.fixed(),
    k.z(100),
    'sidebar',
  ]);

  // P key to produce army at selected city
  k.onKeyPress('p', () => {
    const { selectedHex, currentPlayerId } = state;
    if (selectedHex && selectedHex.type === 'city' && selectedHex.owner === currentPlayerId) {
      onProduceArmy(selectedHex);
    }
  });

  sidebar.onDraw(() => {
    const { selectedHex, selectedArmy } = state;

    // Background
    const bg = k.rgb(26, 26, 46);
    bg.a = 0.9;
    k.drawRect({
      pos: k.vec2(0, 0),
      width: 200,
      height: k.height() - 40,
      color: bg,
    });

    let y = 20;

    if (selectedArmy) {
      drawArmyInfo(k, selectedArmy, y);
    } else if (selectedHex) {
      drawHexInfo(k, state, selectedHex, y);
    } else {
      k.drawText({
        text: 'Click a hex or army',
        pos: k.vec2(100, y),
        size: 14,
        anchor: 'center',
        color: k.rgb(136, 136, 136),
      });
    }
  });

  return sidebar;
}

function drawArmyInfo(k, army, startY) {
  let y = startY;

  k.drawText({
    text: 'ARMY',
    pos: k.vec2(100, y),
    size: 16,
    anchor: 'center',
    color: k.rgb(255, 255, 255),
  });
  y += 30;

  const lines = [
    `HP: ${Math.floor(army.health)}/${army.maxHealth}`,
    `Damage: ${army.damage}`,
    `Stance: ${army.stance}`,
    `Pos: (${army.q}, ${army.r})`,
  ];

  lines.forEach(line => {
    k.drawText({
      text: line,
      pos: k.vec2(20, y),
      size: 13,
      color: k.rgb(200, 200, 200),
    });
    y += 20;
  });

  y += 20;
  k.drawText({
    text: 'Right-click to move',
    pos: k.vec2(20, y),
    size: 11,
    color: k.rgb(136, 136, 136),
  });
}

function drawHexInfo(k, state, hex, startY) {
  let y = startY;

  k.drawText({
    text: hex.type.toUpperCase(),
    pos: k.vec2(100, y),
    size: 16,
    anchor: 'center',
    color: k.rgb(255, 255, 255),
  });
  y += 30;

  k.drawText({
    text: `Pos: (${hex.q}, ${hex.r})`,
    pos: k.vec2(20, y),
    size: 13,
    color: k.rgb(200, 200, 200),
  });
  y += 20;

  if (hex.resourceType) {
    k.drawText({
      text: `Resource: ${hex.resourceType}`,
      pos: k.vec2(20, y),
      size: 13,
      color: k.rgb(200, 200, 200),
    });
    y += 20;
  }

  const ownerText = hex.owner !== null ? `Player ${hex.owner + 1}` : 'Neutral';
  k.drawText({
    text: `Owner: ${ownerText}`,
    pos: k.vec2(20, y),
    size: 13,
    color: k.rgb(200, 200, 200),
  });
  y += 30;

  // Armies on hex
  const armies = getArmiesAt(state, hex.q, hex.r);
  if (armies.length > 0) {
    k.drawText({
      text: `Armies here: ${armies.length}`,
      pos: k.vec2(20, y),
      size: 13,
      color: k.rgb(200, 200, 200),
    });
    y += 30;
  }

  // City production hint
  if (hex.type === 'city' && hex.owner === state.currentPlayerId) {
    k.drawText({
      text: 'Press P to produce army',
      pos: k.vec2(20, y),
      size: 12,
      color: k.rgb(74, 158, 255),
    });
    y += 18;
    k.drawText({
      text: '(100 Iron + 50 Oil)',
      pos: k.vec2(20, y),
      size: 11,
      color: k.rgb(136, 136, 136),
    });
  }
}
