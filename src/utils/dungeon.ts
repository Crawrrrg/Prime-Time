import { ENEMY_DEFINITIONS } from '../data/gameData';
import { BiomeId, CardinalDir, GridEnemy, GridTile } from '../types/game';

export const GRID_SIZE = 21;

export const DIR_VECTORS: Record<CardinalDir, { dx: number; dy: number }> = {
  0: { dx: 0, dy: -1 }, // North
  1: { dx: 1, dy: 0 }, // East
  2: { dx: 0, dy: 1 }, // South
  3: { dx: -1, dy: 0 }, // West
};

export function getBiomeForCoord(x: number, y: number): BiomeId {
  if (x >= 8 && x <= 12 && y >= 8 && y <= 12) return 'RING';
  if (x <= 10 && y <= 10) return 'SLAUGHTERHOUSE';
  if (x > 10 && y <= 10) return 'BIODOME';
  if (x <= 10 && y > 10) return 'TRENCH';
  return 'COLONY';
}

export function generateArena(sponsorHack: boolean, overtimeLevel: number): {
  grid: GridTile[][];
  enemies: GridEnemy[];
} {
  const grid: GridTile[][] = [];
  for (let y = 0; y < GRID_SIZE; y++) {
    const row: GridTile[] = [];
    for (let x = 0; x < GRID_SIZE; x++) {
      row.push({
        x,
        y,
        type: 'WALL',
        biome: getBiomeForCoord(x, y),
        explored: false,
      });
    }
    grid.push(row);
  }

  const carve = (x: number, y: number, type: GridTile['type'] = 'FLOOR') => {
    if (x > 0 && x < GRID_SIZE - 1 && y > 0 && y < GRID_SIZE - 1) {
      grid[y][x].type = type;
    }
  };

  // Carve Central Broadcast Ring (8..12, 8..12)
  for (let y = 8; y <= 12; y++) {
    for (let x = 8; x <= 12; x++) {
      carve(x, y, 'FLOOR');
    }
  }
  // Chainlink corners on the ring for dramatic scouting sightlines
  carve(8, 8, 'CHAINLINK');
  carve(12, 8, 'CHAINLINK');
  carve(8, 12, 'CHAINLINK');
  carve(12, 12, 'CHAINLINK');

  // Carve main cardinal avenues & biome loops
  const carveRect = (x1: number, y1: number, x2: number, y2: number) => {
    for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++) {
      for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++) {
        carve(x, y, 'FLOOR');
      }
    }
  };

  // Quadrant NW: SLAUGHTERHOUSE (1..9, 1..9)
  carveRect(2, 2, 8, 2);
  carveRect(2, 2, 2, 8);
  carveRect(2, 5, 8, 5);
  carveRect(5, 2, 5, 8);
  carveRect(2, 8, 8, 8);
  carveRect(7, 6, 8, 9); // Gate corridor to Ring

  // Quadrant NE: BIODOME (11..19, 1..9)
  carveRect(12, 2, 18, 2);
  carveRect(18, 2, 18, 8);
  carveRect(12, 5, 18, 5);
  carveRect(15, 2, 15, 8);
  carveRect(12, 8, 18, 8);
  carveRect(12, 6, 13, 9);

  // Quadrant SW: TRENCH (1..9, 11..19)
  carveRect(2, 12, 8, 12);
  carveRect(2, 12, 2, 18);
  carveRect(2, 15, 8, 15);
  carveRect(5, 12, 5, 18);
  carveRect(2, 18, 8, 18);
  carveRect(7, 11, 8, 13);

  // Quadrant SE: COLONY (11..19, 11..19)
  carveRect(12, 12, 18, 12);
  carveRect(18, 12, 18, 18);
  carveRect(12, 15, 18, 15);
  carveRect(15, 12, 15, 18);
  carveRect(12, 18, 18, 18);
  carveRect(12, 11, 13, 13);

  // Connect adjacent biomes with outer perimeter gates + chain-link sightlines
  carve(9, 2, 'FLOOR');
  carve(10, 2, 'GATE');
  carve(11, 2, 'FLOOR');

  carve(9, 18, 'FLOOR');
  carve(10, 18, 'GATE');
  carve(11, 18, 'FLOOR');

  carve(2, 9, 'FLOOR');
  carve(2, 10, 'GATE');
  carve(2, 11, 'FLOOR');

  carve(18, 9, 'FLOOR');
  carve(18, 10, 'GATE');
  carve(18, 11, 'FLOOR');

  // Place Chain-Link fences on interior pillars so you can peek across hallways!
  const chainlinkCoords: Array<[number, number]> = [
    [3, 3], [4, 3], [6, 4], [7, 4], [3, 6], [6, 7],
    [13, 3], [16, 4], [17, 3], [14, 6], [17, 7],
    [3, 13], [4, 14], [6, 13], [3, 16], [7, 17],
    [13, 14], [16, 13], [17, 14], [14, 16], [16, 17],
    // Ring sightline windows
    [10, 7], [10, 13], [7, 10], [13, 10],
  ];
  for (const [cx, cy] of chainlinkCoords) {
    if (grid[cy]?.[cx]) {
      grid[cy][cx].type = 'CHAINLINK';
    }
  }

  // Ensure direct Ring entrances
  carve(8, 9, 'GATE');
  carve(12, 9, 'GATE');
  carve(8, 11, 'GATE');
  carve(12, 11, 'GATE');

  // Place Biome Objectives (2 per biome, or 1 with Sponsor Hack!)
  const objectiveSpots: Record<Exclude<BiomeId, 'RING'>, Array<[number, number]>> = {
    SLAUGHTERHOUSE: [[5, 2], [2, 5]],
    BIODOME: [[15, 2], [18, 5]],
    TRENCH: [[5, 18], [2, 15]],
    COLONY: [[15, 18], [18, 15]],
  };

  (Object.keys(objectiveSpots) as Array<Exclude<BiomeId, 'RING'>>).forEach((biome) => {
    const spots = sponsorHack ? [objectiveSpots[biome][0]] : objectiveSpots[biome];
    for (const [ox, oy] of spots) {
      grid[oy][ox].type = 'OBJECTIVE';
      grid[oy][ox].objectiveDone = false;
    }
  });

  // Place Sponsor Crates in tactical corners
  const crateSpots: Array<[number, number]> = [
    [8, 5],
    [12, 5],
    [8, 15],
    [12, 15],
  ];
  for (const [cx, cy] of crateSpots) {
    grid[cy][cx].type = 'CRATE';
    grid[cy][cx].crateLooted = false;
  }

  // Place Apex Boss Pads in outer corners
  const bossPads: Array<{ x: number; y: number; defId: string }> = [
    { x: 2, y: 2, defId: 'iron_butcher' },
    { x: 18, y: 2, defId: 'alpha_rex' },
    { x: 2, y: 18, defId: 'kaiser_shell' },
    { x: 18, y: 18, defId: 'null_matriarch' },
  ];

  const hpScale = 1 + overtimeLevel * 0.25;
  const enemies: GridEnemy[] = [];
  let uidCounter = 1;

  const addEnemy = (defId: string, x: number, y: number, dir: CardinalDir = 2, isMiniBoss = false) => {
    const def = ENEMY_DEFINITIONS[defId];
    if (!def) return;
    const maxHp = Math.round(def.maxHp * hpScale);
    enemies.push({
      uid: `e_${uidCounter++}_${defId}`,
      defId,
      x,
      y,
      dir,
      hp: maxHp,
      maxHp,
      alerted: false,
      stepCounter: 0,
      isMiniBoss,
    });
  };

  for (const pad of bossPads) {
    grid[pad.y][pad.x].type = 'BOSS_PAD';
    addEnemy(pad.defId, pad.x, pad.y, 2);
  }

  // Populate standard biome patrols
  const standardSpawns: Array<[string, number, number, CardinalDir]> = [
    ['inquisition_juggernaut', 5, 5, 1],
    ['inquisition_juggernaut', 3, 8, 0],
    ['chrono_raptor', 15, 5, 3],
    ['chrono_raptor', 17, 8, 0],
    ['trench_wraith_drone', 5, 15, 1],
    ['trench_wraith_drone', 3, 12, 2],
    ['void_spitter_mantis', 15, 15, 3],
    ['void_spitter_mantis', 17, 12, 2],
  ];

  for (const [defId, ex, ey, edir] of standardSpawns) {
    addEnemy(defId, ex, ey, edir);
  }

  // Extra Overtime threat density
  if (overtimeLevel > 0) {
    addEnemy('chrono_raptor', 12, 8, 3);
    addEnemy('trench_wraith_drone', 8, 12, 1);
    if (overtimeLevel > 1) {
      addEnemy('primordial_gladiatrix', 10, 8, 2);
    }
  }

  // Reveal initial ring tiles
  revealAround(grid, 10, 10, 2);

  return { grid, enemies };
}

export function isWalkable(tile: GridTile | undefined): boolean {
  if (!tile) return false;
  return tile.type !== 'WALL' && tile.type !== 'CHAINLINK';
}

export function isSightTransparent(tile: GridTile | undefined): boolean {
  if (!tile) return false;
  return tile.type !== 'WALL'; // CHAINLINK allows seeing straight through!
}

export function revealAround(grid: GridTile[][], px: number, py: number, radius = 2) {
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const tx = px + dx;
      const ty = py + dy;
      if (grid[ty]?.[tx]) {
        grid[ty][tx].explored = true;
      }
    }
  }
}

export function hasLineOfSight(
  grid: GridTile[][],
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  throughChainlink: boolean
): boolean {
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  let cx = x0;
  let cy = y0;

  while (true) {
    if (cx === x1 && cy === y1) return true;
    if (!(cx === x0 && cy === y0)) {
      const tile = grid[cy]?.[cx];
      if (!tile || tile.type === 'WALL') return false;
      if (!throughChainlink && tile.type === 'CHAINLINK') return false;
    }
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      cx += sx;
    }
    if (e2 < dx) {
      err += dx;
      cy += sy;
    }
  }
}

export function advanceEnemies(
  grid: GridTile[][],
  enemies: GridEnemy[],
  playerX: number,
  playerY: number
): { updatedEnemies: GridEnemy[]; engagingEnemy: GridEnemy | null } {
  const occupied = new Set(enemies.map((e) => `${e.x},${e.y}`));
  let engagingEnemy: GridEnemy | null = null;

  const updatedEnemies = enemies.map((enemy) => {
    if (enemy.stunTurns) {
      return { ...enemy, stunTurns: enemy.stunTurns - 1 };
    }
    const def = ENEMY_DEFINITIONS[enemy.defId];
    if (!def) return enemy;

    const next = { ...enemy, stepCounter: enemy.stepCounter + 1 };
    const dist = Math.abs(playerX - next.x) + Math.abs(playerY - next.y);

    // Chain-link blocks aggro! Only alert when open-air LOS (not through chainlink) and dist <= 6
    const openLos = dist <= 6 && hasLineOfSight(grid, next.x, next.y, playerX, playerY, false);
    if (openLos) {
      next.alerted = true;
    }

    const canMoveTo = (nx: number, ny: number) => {
      const tile = grid[ny]?.[nx];
      if (!isWalkable(tile)) return false;
      if (nx === playerX && ny === playerY) return true;
      return !occupied.has(`${nx},${ny}`);
    };

    const stepToward = (tx: number, ty: number) => {
      const candidates: Array<{ x: number; y: number; dir: CardinalDir }> = [];
      if (tx > next.x) candidates.push({ x: next.x + 1, y: next.y, dir: 1 });
      if (tx < next.x) candidates.push({ x: next.x - 1, y: next.y, dir: 3 });
      if (ty > next.y) candidates.push({ x: next.x, y: next.y + 1, dir: 2 });
      if (ty < next.y) candidates.push({ x: next.x, y: next.y - 1, dir: 0 });

      for (const c of candidates) {
        if (canMoveTo(c.x, c.y)) {
          occupied.delete(`${next.x},${next.y}`);
          next.x = c.x;
          next.y = c.y;
          next.dir = c.dir;
          occupied.add(`${next.x},${next.y}`);
          return true;
        }
      }
      return false;
    };

    if (def.patrolStyle === 'TURRET') {
      // Stationary turret; retreats 1 tile if player gets within 2 tiles
      if (dist === 2 && openLos) {
        const awayX = next.x + Math.sign(next.x - playerX);
        const awayY = next.y + Math.sign(next.y - playerY);
        if (canMoveTo(awayX, next.y) && !(awayX === playerX && next.y === playerY)) {
          occupied.delete(`${next.x},${next.y}`);
          next.x = awayX;
          occupied.add(`${next.x},${next.y}`);
        } else if (canMoveTo(next.x, awayY) && !(next.x === playerX && awayY === playerY)) {
          occupied.delete(`${next.x},${next.y}`);
          next.y = awayY;
          occupied.add(`${next.x},${next.y}`);
        }
      }
    } else if (def.patrolStyle === 'JUGGERNAUT') {
      if (next.stepCounter % 2 === 0) {
        if (next.alerted) {
          stepToward(playerX, playerY);
        } else {
          const vec = DIR_VECTORS[next.dir];
          if (canMoveTo(next.x + vec.dx, next.y + vec.dy)) {
            occupied.delete(`${next.x},${next.y}`);
            next.x += vec.dx;
            next.y += vec.dy;
            occupied.add(`${next.x},${next.y}`);
          } else {
            next.dir = ((next.dir + 2) % 4) as CardinalDir;
          }
        }
      }
    } else if (def.patrolStyle === 'PATROL_LINE') {
      const steps = 2;
      for (let s = 0; s < steps; s++) {
        if (next.x === playerX && next.y === playerY) break;
        const vec = DIR_VECTORS[next.dir];
        if (canMoveTo(next.x + vec.dx, next.y + vec.dy)) {
          occupied.delete(`${next.x},${next.y}`);
          next.x += vec.dx;
          next.y += vec.dy;
          occupied.add(`${next.x},${next.y}`);
        } else {
          next.dir = ((next.dir + 2) % 4) as CardinalDir;
          break;
        }
      }
    } else if (def.patrolStyle === 'CHARGER') {
      const steps = next.alerted ? 2 : 1;
      for (let s = 0; s < steps; s++) {
        if (next.x === playerX && next.y === playerY) break;
        if (next.alerted) {
          stepToward(playerX, playerY);
        } else {
          const vec = DIR_VECTORS[next.dir];
          if (canMoveTo(next.x + vec.dx, next.y + vec.dy)) {
            occupied.delete(`${next.x},${next.y}`);
            next.x += vec.dx;
            next.y += vec.dy;
            occupied.add(`${next.x},${next.y}`);
          } else {
            next.dir = ((next.dir + 1) % 4) as CardinalDir;
          }
        }
      }
    } else if (def.patrolStyle === 'CHAMPION') {
      stepToward(playerX, playerY);
    } else if (def.patrolStyle === 'APEX') {
      // Apex Boss guards its quadrant; pursues if player is within 4 tiles
      if (dist <= 4 && openLos) {
        stepToward(playerX, playerY);
      }
    }

    if (next.x === playerX && next.y === playerY && !engagingEnemy) {
      engagingEnemy = next;
    }

    return next;
  });

  return { updatedEnemies, engagingEnemy };
}
