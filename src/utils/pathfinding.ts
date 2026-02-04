// Pathfinding utilities for hex grids
import { hexDistance, hexNeighbors, hexKey, type HexCoord } from './hexMath';

/**
 * A* pathfinding on a hex grid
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
      const f = g + h;
      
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
