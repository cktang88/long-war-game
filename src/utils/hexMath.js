// Hex math using axial coordinates (q, r)
// Pointy-top hexagons

export const HEX_SIZE = 30; // radius from center to corner

// Convert axial (q, r) to pixel (x, y)
export function hexToPixel(q, r) {
  const x = HEX_SIZE * (Math.sqrt(3) * q + Math.sqrt(3) / 2 * r);
  const y = HEX_SIZE * (3 / 2 * r);
  return { x, y };
}

// Convert pixel (x, y) to axial (q, r)
export function pixelToHex(x, y) {
  const q = (Math.sqrt(3) / 3 * x - 1 / 3 * y) / HEX_SIZE;
  const r = (2 / 3 * y) / HEX_SIZE;
  return hexRound(q, r);
}

// Round fractional hex coords to nearest hex
export function hexRound(q, r) {
  const s = -q - r;
  let rq = Math.round(q);
  let rr = Math.round(r);
  let rs = Math.round(s);

  const qDiff = Math.abs(rq - q);
  const rDiff = Math.abs(rr - r);
  const sDiff = Math.abs(rs - s);

  if (qDiff > rDiff && qDiff > sDiff) {
    rq = -rr - rs;
  } else if (rDiff > sDiff) {
    rr = -rq - rs;
  }

  return { q: rq, r: rr };
}

// Get all 6 neighbors of a hex
export function hexNeighbors(q, r) {
  const directions = [
    { q: 1, r: 0 }, { q: 1, r: -1 }, { q: 0, r: -1 },
    { q: -1, r: 0 }, { q: -1, r: 1 }, { q: 0, r: 1 }
  ];
  return directions.map(d => ({ q: q + d.q, r: r + d.r }));
}

// Distance between two hexes
export function hexDistance(q1, r1, q2, r2) {
  return (Math.abs(q1 - q2) + Math.abs(q1 + r1 - q2 - r2) + Math.abs(r1 - r2)) / 2;
}

// Generate hex key for maps
export function hexKey(q, r) {
  return `${q},${r}`;
}

// Parse hex key back to coords
export function parseHexKey(key) {
  const [q, r] = key.split(',').map(Number);
  return { q, r };
}

// Get hexes within radius of center
export function hexesInRadius(centerQ, centerR, radius) {
  const results = [];
  for (let q = -radius; q <= radius; q++) {
    for (let r = Math.max(-radius, -q - radius); r <= Math.min(radius, -q + radius); r++) {
      results.push({ q: centerQ + q, r: centerR + r });
    }
  }
  return results;
}

// Get corner points of a hex for drawing
export function hexCorners(centerX, centerY) {
  const corners = [];
  for (let i = 0; i < 6; i++) {
    const angle = Math.PI / 180 * (60 * i - 30); // pointy top
    corners.push({
      x: centerX + HEX_SIZE * Math.cos(angle),
      y: centerY + HEX_SIZE * Math.sin(angle)
    });
  }
  return corners;
}
