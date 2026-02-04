// Hex entity - creates visual hex game objects
import { hexToPixel, hexCorners, HEX_SIZE } from '../utils/hexMath.js';

const TYPE_COLORS = {
  empty: '#2a2a4a',
  resource: '#3a3a5a',
  city: '#4a4a6a',
};

const RESOURCE_COLORS = {
  iron: '#8b7355',
  oil: '#4a4a4a',
  tech: '#5588aa',
};

export function createHexVisual(k, hexData, onClick) {
  const { q, r, type, resourceType, owner } = hexData;
  const { x, y } = hexToPixel(q, r);

  const hex = k.add([
    k.pos(x, y),
    k.anchor('center'),
    k.area({ shape: new k.Polygon(hexCorners(0, 0).map(c => k.vec2(c.x, c.y))) }),
    'hex',
    { hexData, q, r },
  ]);

  // Draw the hex
  hex.onDraw(() => {
    const data = hex.hexData;
    const baseColor = TYPE_COLORS[data.type] || TYPE_COLORS.empty;
    const corners = hexCorners(0, 0);

    // Fill
    k.drawPolygon({
      pts: corners.map(c => k.vec2(c.x, c.y)),
      fill: k.Color.fromHex(baseColor),
    });

    // Owner tint
    if (data.owner !== null) {
      const ownerColor = k.Color.fromHex(getOwnerColor(data.owner));
      ownerColor.a = 0.3;
      k.drawPolygon({
        pts: corners.map(c => k.vec2(c.x, c.y)),
        fill: ownerColor,
      });
    }

    // Resource indicator
    if (data.type === 'resource' && data.resourceType) {
      const resColor = RESOURCE_COLORS[data.resourceType];
      k.drawCircle({
        pos: k.vec2(0, 0),
        radius: 8,
        fill: k.Color.fromHex(resColor),
      });
    }

    // City indicator
    if (data.type === 'city') {
      k.drawRect({
        pos: k.vec2(-8, -8),
        width: 16,
        height: 16,
        fill: k.Color.fromHex('#ffffff'),
      });
    }

    // Border
    k.drawPolygon({
      pts: corners.map(c => k.vec2(c.x, c.y)),
      fill: false,
      outline: { width: 1, color: k.Color.fromHex('#555577') },
    });

    // Capture progress bar
    if (data.captureProgress > 0) {
      const barWidth = HEX_SIZE * 1.2;
      const progress = data.captureProgress / 100;
      k.drawRect({
        pos: k.vec2(-barWidth / 2, HEX_SIZE * 0.6),
        width: barWidth,
        height: 4,
        fill: k.Color.fromHex('#333333'),
      });
      k.drawRect({
        pos: k.vec2(-barWidth / 2, HEX_SIZE * 0.6),
        width: barWidth * progress,
        height: 4,
        fill: k.Color.fromHex('#ffff00'),
      });
    }
  });

  hex.onClick(() => onClick(hexData));

  return hex;
}

// Helper to get owner color
function getOwnerColor(playerId) {
  const colors = [
    '#4a9eff', '#ff4a4a', '#4aff4a', '#ffff4a',
    '#ff4aff', '#4affff', '#ff8c4a', '#8c4aff',
  ];
  return colors[playerId] || '#ffffff';
}

// Update hex visual to match data
export function updateHexVisual(hexVisual, hexData) {
  hexVisual.hexData = hexData;
}
