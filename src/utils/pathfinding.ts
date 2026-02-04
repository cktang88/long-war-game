// Pathfinding utilities for hex grids
import { hexDistance, hexNeighbors, hexKey, hexToPixel, type HexCoord } from './hexMath';

/**
 * Calculate Euclidean pixel distance between two hex coordinates
 * Used as tie-breaker for straighter paths
 */
function euclideanDistance(q1: number, r1: number, q2: number, r2: number): number {
  const p1 = hexToPixel(q1, r1);
  const p2 = hexToPixel(q2, r2);
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Cross product magnitude for tie-breaking - penalizes deviation from straight line
 */
function crossProductDeviation(
  startQ: number, startR: number,
  endQ: number, endR: number,
  currentQ: number, currentR: number,
): number {
  const start = hexToPixel(startQ, startR);
  const end = hexToPixel(endQ, endR);
  const current = hexToPixel(currentQ, currentR);
  
  // Vector from start to end
  const dx1 = end.x - start.x;
  const dy1 = end.y - start.y;
  
  // Vector from start to current
  const dx2 = current.x - start.x;
  const dy2 = current.y - start.y;
  
  // Cross product magnitude (absolute value)
  return Math.abs(dx1 * dy2 - dy1 * dx2);
}

/**
 * A* pathfinding on a hex grid with straight-line preference
 * Uses Euclidean distance tie-breaker to prefer paths closer to straight line
 * @param startQ Starting hex Q coordinate
 * @param startR Starting hex R coordinate
 * @param endQ Target hex Q coordinate
 * @param endR Target hex R coordinate
 * @param validHexes Set of valid hex keys (from hexKey function)
 * @returns Array of hex coordinates forming the path
 */
export function calculatePath(
  startQ: number,
  startR: number,
  endQ: number,
  endR: number,
  validHexes: Set<string>,
): HexCoord[] {
  // Small tie-breaker weight to prefer straighter paths
  const TIE_BREAKER = 0.001;
  
  const openSet: Array<{ q: number; r: number; g: number; f: number }> = [];
  const closedSet = new Set<string>();
  
  openSet.push({
    q: startQ,
    r: startR,
    g: 0,
    f: hexDistance(startQ, startR, endQ, endR),
  });
  
  const cameFrom = new Map<string, HexCoord | null>();
  cameFrom.set(hexKey(startQ, startR), null);
  
  while (openSet.length > 0) {
    // Find node with lowest f score
    openSet.sort((a, b) => a.f - b.f);
    const current = openSet.shift()!;
    const currentKey = hexKey(current.q, current.r);
    
    if (current.q === endQ && current.r === endR) {
      // Reconstruct path
      const path: HexCoord[] = [];
      let node: HexCoord | null = { q: current.q, r: current.r };
      while (node) {
        path.unshift(node);
        node = cameFrom.get(hexKey(node.q, node.r)) || null;
      }
      return path;
    }
    
    closedSet.add(currentKey);
    
    // Check neighbors
    const neighbors = hexNeighbors(current.q, current.r);
    for (const neighbor of neighbors) {
      const neighborKey = hexKey(neighbor.q, neighbor.r);
      
      // Skip if not on map or already visited
      if (!validHexes.has(neighborKey) || closedSet.has(neighborKey)) {
        continue;
      }
      
      const g = current.g + 1;
      const h = hexDistance(neighbor.q, neighbor.r, endQ, endR);
      
      // Add tie-breaker based on how close the path is to a straight line
      // Use cross-product deviation - lower means closer to straight line
      const deviation = crossProductDeviation(startQ, startR, endQ, endR, neighbor.q, neighbor.r);
      const euclidean = euclideanDistance(neighbor.q, neighbor.r, endQ, endR);
      
      // f = g + h + small tie-breakers for straight paths
      const f = g + h + (deviation * TIE_BREAKER * 0.01) + (euclidean * TIE_BREAKER);
      
      const existing = openSet.find((n) => n.q === neighbor.q && n.r === neighbor.r);
      if (existing) {
        if (g < existing.g) {
          existing.g = g;
          existing.f = f;
          cameFrom.set(neighborKey, { q: current.q, r: current.r });
        }
      } else {
        openSet.push({ q: neighbor.q, r: neighbor.r, g, f });
        cameFrom.set(neighborKey, { q: current.q, r: current.r });
      }
    }
  }
  
  // No path found, return direct line
  return [{ q: startQ, r: startR }, { q: endQ, r: endR }];
}
