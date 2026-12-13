import { BIOME_META, ELEMENT_LABELS, ENEMY_DEFINITIONS } from '../data/gameData';
import {
  BiomeId,
  CardinalDir,
  CombatState,
  CrowdMood,
  GraftSession,
  GridEnemy,
  GridTile,
  SponsorDroneVisual,
  SwingAngle,
  WeaponState,
} from '../types/game';
import { GRID_SIZE } from './dungeon';

const DIR_ANGLES: Record<CardinalDir, number> = {
  0: -Math.PI / 2, // North
  1: 0, // East
  2: Math.PI / 2, // South
  3: Math.PI, // West
};

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function shadeRgb([r, g, b]: [number, number, number], factor: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `rgb(${clamp(r * factor)}, ${clamp(g * factor)}, ${clamp(b * factor)})`;
}

export function renderFirstPersonDungeon(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  grid: GridTile[][],
  enemies: GridEnemy[],
  playerX: number,
  playerY: number,
  playerDir: CardinalDir,
  weapon: WeaponState,
  graftSession: GraftSession | null,
  drone: SponsorDroneVisual,
  crowdMood: CrowdMood,
  nowMs: number,
  crtStaticUntilMs: number
) {
  const currentTile = grid[playerY]?.[playerX];
  const currentBiome: BiomeId = currentTile?.biome || 'RING';
  const biomeMeta = BIOME_META[currentBiome];

  // Ceiling & Floor with studio depth gradient
  const ceilGrad = ctx.createLinearGradient(0, 0, 0, height / 2);
  ceilGrad.addColorStop(0, '#050608');
  ceilGrad.addColorStop(1, biomeMeta.ceilingColor);
  ctx.fillStyle = ceilGrad;
  ctx.fillRect(0, 0, width, height / 2);

  const floorGrad = ctx.createLinearGradient(0, height / 2, 0, height);
  floorGrad.addColorStop(0, '#0b0d10');
  floorGrad.addColorStop(1, biomeMeta.floorColor);
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, height / 2, width, height / 2);

  // Subtle floor grid perspective lines for step-grid clarity
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 1;
  for (let i = 1; i <= 5; i++) {
    const y = height / 2 + Math.pow(i / 5, 1.7) * (height / 2);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  const px = playerX + 0.5;
  const py = playerY + 0.5;
  const baseAngle = DIR_ANGLES[playerDir];
  const fov = Math.PI / 2.6;
  const numRays = 160; // Chunky PS1 vertical strips
  const colW = width / numRays;
  const zBuffer = new Array<number>(numRays).fill(999);

  interface FenceHit {
    col: number;
    dist: number;
    u: number;
    biome: BiomeId;
  }
  const fenceHits: FenceHit[] = [];

  for (let col = 0; col < numRays; col++) {
    const camX = (col / numRays) * 2 - 1;
    const rayAngle = baseAngle + Math.atan(camX * Math.tan(fov / 2));
    const rdx = Math.cos(rayAngle);
    const rdy = Math.sin(rayAngle);

    let mapX = Math.floor(px);
    let mapY = Math.floor(py);

    const deltaDistX = Math.abs(1 / (rdx || 1e-6));
    const deltaDistY = Math.abs(1 / (rdy || 1e-6));

    let stepX = 0;
    let stepY = 0;
    let sideDistX = 0;
    let sideDistY = 0;

    if (rdx < 0) {
      stepX = -1;
      sideDistX = (px - mapX) * deltaDistX;
    } else {
      stepX = 1;
      sideDistX = (mapX + 1 - px) * deltaDistX;
    }
    if (rdy < 0) {
      stepY = -1;
      sideDistY = (py - mapY) * deltaDistY;
    } else {
      stepY = 1;
      sideDistY = (mapY + 1 - py) * deltaDistY;
    }

    let side = 0;
    let hitSolid = false;
    let steps = 0;

    while (!hitSolid && steps < 28) {
      steps++;
      if (sideDistX < sideDistY) {
        sideDistX += deltaDistX;
        mapX += stepX;
        side = 0;
      } else {
        sideDistY += deltaDistY;
        mapY += stepY;
        side = 1;
      }

      if (mapX < 0 || mapX >= GRID_SIZE || mapY < 0 || mapY >= GRID_SIZE) {
        hitSolid = true;
        break;
      }

      const tile = grid[mapY][mapX];
      const rawDist =
        side === 0
          ? (mapX - px + (1 - stepX) / 2) / (rdx || 1e-6)
          : (mapY - py + (1 - stepY) / 2) / (rdy || 1e-6);
      const perpDist = Math.max(0.25, rawDist * Math.cos(rayAngle - baseAngle));

      const wallX =
        side === 0 ? py + rawDist * rdy : px + rawDist * rdx;
      const u = wallX - Math.floor(wallX);

      if (tile.type === 'CHAINLINK') {
        fenceHits.push({ col, dist: perpDist, u, biome: tile.biome });
        continue; // Ray keeps traveling through the fence!
      }

      if (tile.type === 'WALL') {
        hitSolid = true;
        zBuffer[col] = perpDist;

        const wallH = Math.min(height * 1.4, height / perpDist);
        const top = (height - wallH) / 2;
        const meta = BIOME_META[tile.biome];
        const baseRgb = hexToRgb(meta.wallBase);
        const trimRgb = hexToRgb(meta.wallTrim);

        // PS1 dithering & vertical panel seams
        const fog = Math.max(0.18, 1 - perpDist / 10.5);
        const sideShade = side === 1 ? 0.78 : 1.0;
        const dither = (col + Math.floor(u * 8)) % 2 === 0 ? 1.04 : 0.94;
        ctx.fillStyle = shadeRgb(baseRgb, fog * sideShade * dither);
        ctx.fillRect(col * colW, top, Math.ceil(colW), wallH);

        // Panel seam lines & biome hazard trim
        if (u < 0.06 || u > 0.94) {
          ctx.fillStyle = 'rgba(0,0,0,0.45)';
          ctx.fillRect(col * colW, top, Math.ceil(colW), wallH);
        } else {
          ctx.fillStyle = shadeRgb(trimRgb, fog * sideShade * 0.85);
          ctx.fillRect(col * colW, top + wallH * 0.14, Math.ceil(colW), Math.max(2, wallH * 0.05));
          ctx.fillRect(col * colW, top + wallH * 0.82, Math.ceil(colW), Math.max(2, wallH * 0.04));
        }
      }
    }
  }

  // Gather world billboards (Enemies + Objectives + Crates + Gates)
  interface Billboard {
    x: number;
    y: number;
    dist: number;
    kind: 'ENEMY' | 'OBJECTIVE' | 'CRATE' | 'GATE' | 'BOSS_PAD';
    enemy?: GridEnemy;
    tile?: GridTile;
  }

  const billboards: Billboard[] = [];

  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      const t = grid[y][x];
      if (
        (t.type === 'OBJECTIVE' && !t.objectiveDone) ||
        (t.type === 'CRATE' && !t.crateLooted) ||
        t.type === 'GATE' ||
        t.type === 'BOSS_PAD'
      ) {
        const dx = x + 0.5 - px;
        const dy = y + 0.5 - py;
        const dist = Math.hypot(dx, dy);
        if (dist < 11 && dist > 0.2) {
          billboards.push({ x: x + 0.5, y: y + 0.5, dist, kind: t.type as Billboard['kind'], tile: t });
        }
      }
    }
  }

  for (const enemy of enemies) {
    const dx = enemy.x + 0.5 - px;
    const dy = enemy.y + 0.5 - py;
    const dist = Math.hypot(dx, dy);
    if (dist < 11) {
      billboards.push({ x: enemy.x + 0.5, y: enemy.y + 0.5, dist, kind: 'ENEMY', enemy });
    }
  }

  billboards.sort((a, b) => b.dist - a.dist);

  for (const b of billboards) {
    const dx = b.x - px;
    const dy = b.y - py;
    let angleDiff = Math.atan2(dy, dx) - baseAngle;
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;

    if (Math.abs(angleDiff) > fov * 0.72) continue;

    const perpDist = Math.max(0.35, b.dist * Math.cos(angleDiff));
    const screenX = (0.5 + Math.tan(angleDiff) / (2 * Math.tan(fov / 2))) * width;
    const spriteSize = Math.min(height * 0.95, (height / perpDist) * 0.72);
    const colStart = Math.max(0, Math.floor((screenX - spriteSize * 0.35) / colW));
    const colEnd = Math.min(numRays - 1, Math.floor((screenX + spriteSize * 0.35) / colW));

    // Check z-buffer occlusion
    let visibleCols = 0;
    for (let c = colStart; c <= colEnd; c++) {
      if (perpDist < zBuffer[c]) visibleCols++;
    }
    if (visibleCols === 0) continue;

    const cy = height / 2 + (height / perpDist) * 0.08;
    const fog = Math.max(0.28, 1 - perpDist / 10);

    if (b.kind === 'GATE') {
      // Pneumatic threshold arch markers
      ctx.fillStyle = `rgba(245, 158, 11, ${0.42 * fog})`;
      ctx.fillRect(screenX - spriteSize * 0.45, cy - spriteSize * 0.55, spriteSize * 0.9, 6);
    } else if (b.kind === 'OBJECTIVE') {
      const pulse = 0.75 + 0.25 * Math.sin(nowMs * 0.006);
      ctx.fillStyle = `rgba(16, 185, 129, ${0.9 * fog * pulse})`;
      ctx.fillRect(screenX - spriteSize * 0.16, cy - spriteSize * 0.3, spriteSize * 0.32, spriteSize * 0.55);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(screenX - spriteSize * 0.16, cy - spriteSize * 0.3, spriteSize * 0.32, spriteSize * 0.55);
    } else if (b.kind === 'CRATE') {
      ctx.fillStyle = `rgba(245, 158, 11, ${0.9 * fog})`;
      ctx.fillRect(screenX - spriteSize * 0.24, cy + spriteSize * 0.08, spriteSize * 0.48, spriteSize * 0.34);
      ctx.strokeStyle = '#1f2937';
      ctx.lineWidth = 2;
      ctx.strokeRect(screenX - spriteSize * 0.24, cy + spriteSize * 0.08, spriteSize * 0.48, spriteSize * 0.34);
    } else if (b.kind === 'BOSS_PAD') {
      ctx.fillStyle = `rgba(239, 68, 68, ${0.45 * fog})`;
      ctx.beginPath();
      ctx.ellipse(screenX, cy + spriteSize * 0.35, spriteSize * 0.35, spriteSize * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (b.kind === 'ENEMY' && b.enemy) {
      const def = ENEMY_DEFINITIONS[b.enemy.defId];
      if (!def) continue;
      const bob = Math.sin(nowMs * 0.005 + b.enemy.x) * (spriteSize * 0.03);
      const ex = screenX;
      const ey = cy + bob;
      const w = spriteSize * 0.55;
      const h = spriteSize * 0.78;

      ctx.save();
      ctx.globalAlpha = Math.min(1, fog + 0.15);
      // Drop shadow
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.beginPath();
      ctx.ellipse(ex, cy + spriteSize * 0.38, w * 0.5, h * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();

      // Torso & silhouette
      ctx.fillStyle = def.primaryColor;
      ctx.fillRect(ex - w * 0.35, ey - h * 0.35, w * 0.7, h * 0.65);
      // Head / Crest
      ctx.fillStyle = def.accentColor;
      ctx.fillRect(ex - w * 0.24, ey - h * 0.52, w * 0.48, h * 0.2);
      // Glowing eyes
      ctx.fillStyle = b.enemy.alerted ? '#ef4444' : '#fef08a';
      ctx.fillRect(ex - w * 0.14, ey - h * 0.46, w * 0.09, h * 0.06);
      ctx.fillRect(ex + w * 0.05, ey - h * 0.46, w * 0.09, h * 0.06);

      // Tier 3 Apex crown marker
      if (def.tier === 3) {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.strokeRect(ex - w * 0.42, ey - h * 0.58, w * 0.84, h * 0.92);
      }
      ctx.restore();
    }
  }

  // Draw transparent Chain-Link Fences in front of everything behind them!
  for (const fh of fenceHits) {
    if (fh.dist >= zBuffer[fh.col]) continue;
    const wallH = Math.min(height * 1.4, height / fh.dist);
    const top = (height - wallH) / 2;
    const fog = Math.max(0.25, 1 - fh.dist / 9);
    const x = fh.col * colW;

    // Fence frame top & bottom rail
    ctx.fillStyle = `rgba(148, 163, 184, ${0.65 * fog})`;
    ctx.fillRect(x, top, Math.ceil(colW), 3);
    ctx.fillRect(x, top + wallH - 3, Math.ceil(colW), 3);

    // Diamond chain-link wire pattern
    const cellPx = Math.max(4, Math.floor(wallH / 12));
    const meshPhase = Math.floor(fh.u * 12) % 2;
    ctx.fillStyle = `rgba(203, 213, 225, ${0.42 * fog})`;
    for (let y = top + 4; y < top + wallH - 4; y += cellPx) {
      const offset = meshPhase === 0 ? 0 : cellPx * 0.5;
      ctx.fillRect(x, y + offset * 0.5, Math.ceil(colW * 0.65), 1.5);
    }
    if (fh.u < 0.07 || fh.u > 0.93) {
      ctx.fillStyle = `rgba(100, 116, 139, ${0.8 * fog})`;
      ctx.fillRect(x, top, Math.ceil(colW), wallH);
    }
  }

  // Real-Time Unphased Broadcast Spotlights (move smoothly even when player is frozen!)
  const spot1X = width * (0.5 + 0.42 * Math.sin(nowMs * 0.0011));
  const spot2X = width * (0.5 + 0.42 * Math.cos(nowMs * 0.00085));
  const drawSpotlight = (sx: number, color: string) => {
    const grad = ctx.createRadialGradient(sx, height * 0.65, 8, sx, height * 0.65, width * 0.22);
    grad.addColorStop(0, color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  };
  drawSpotlight(
    spot1X,
    crowdMood === 'BOOING' ? 'rgba(239, 68, 68, 0.22)' : 'rgba(245, 158, 11, 0.12)'
  );
  drawSpotlight(spot2X, 'rgba(56, 189, 248, 0.08)');

  // Real-Time Sponsor Drone Drop visual
  if (drone.active) {
    const dx = drone.x * width;
    const dy = height * 0.24 + Math.sin(nowMs * 0.01) * 6;
    ctx.save();
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(dx - 22, dy - 8, 44, 14);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(dx - 12, dy - 4, 24, 6);
    // Rotor blades
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    const rotorW = 14 + Math.sin(nowMs * 0.08) * 8;
    ctx.beginPath();
    ctx.moveTo(dx - 22 - rotorW, dy - 10);
    ctx.lineTo(dx - 22 + rotorW, dy - 10);
    ctx.moveTo(dx + 22 - rotorW, dy - 10);
    ctx.lineTo(dx + 22 + rotorW, dy - 10);
    ctx.stroke();

    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(drone.label, dx, dy + 22);
    ctx.restore();
  }

  // Foreground Weapon OR Weapon-On-Floor during Overworld Grafting!
  if (graftSession) {
    // Darkened kneeling vignette + weapon lying on concrete floor
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.fillRect(0, 0, width, height);
    drawFrankensteinWeapon(ctx, width * 0.5, height * 0.85, 0.72, weapon, null, 0, true, nowMs);
    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 13px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      `GRAFTING ${graftSession.part.name.toUpperCase()} (${graftSession.turnsRemaining} TURNS LEFT) — EXPOSED`,
      width / 2,
      height * 0.68
    );
  } else {
    drawFrankensteinWeapon(ctx, width * 0.5, height * 0.94, 0.75, weapon, null, 0, false, nowMs);
  }

  // CRT Static blind handicap overlay
  if (nowMs < crtStaticUntilMs) {
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    for (let i = 0; i < 65; i++) {
      const rx = Math.random() * width;
      const ry = Math.random() * height;
      ctx.fillRect(rx, ry, 28 + Math.random() * 60, 2);
    }
  }
}

export function renderPunchOutCombat(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  combat: CombatState,
  weapon: WeaponState,
  highlightWeakAngles: boolean,
  crowdMood: CrowdMood,
  nowMs: number,
  crtStaticUntilMs: number
) {
  const def = combat.def;
  const biomeMeta = BIOME_META[def.biome];

  // Broadcast Ring Background
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, '#090b0f');
  bgGrad.addColorStop(0.55, biomeMeta.wallBase);
  bgGrad.addColorStop(1, '#111318');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Crowd cage & animated silhouettes
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, height * 0.18, width, height * 0.34);
  const crowdSpeed = crowdMood === 'GOING_WILD' ? 0.016 : 0.005;
  for (let i = 0; i < 22; i++) {
    const cx = (i + 0.5) * (width / 22);
    const bob = Math.sin(nowMs * crowdSpeed + i * 1.4) * (crowdMood === 'GOING_WILD' ? 7 : 2.5);
    ctx.fillStyle = i % 3 === 0 ? '#1e2430' : '#141820';
    ctx.beginPath();
    ctx.arc(cx, height * 0.42 + bob, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - 11, height * 0.43 + bob, 22, 26);
  }

  // Arena ropes & floor mat
  ctx.fillStyle = '#1b1f27';
  ctx.fillRect(0, height * 0.54, width, height * 0.46);
  ctx.strokeStyle = biomeMeta.wallTrim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, height * 0.54);
  ctx.lineTo(width, height * 0.54);
  ctx.stroke();

  // Camera weave offset based on player dodge
  const camOffsetX =
    combat.playerDodgeDir === 'LEFT' ? -44 : combat.playerDodgeDir === 'RIGHT' ? 44 : 0;

  // Enemy position & animation offsets
  const ex = width * 0.5 - camOffsetX * 0.65;
  let ey = height * 0.52;
  let scale = 1.0;

  if (combat.enemyPhase === 'WINDUP') {
    ey -= 8;
    scale = 1.04;
  } else if (combat.enemyPhase === 'STRIKE') {
    ey += 18;
    scale = 1.18;
  } else if (combat.enemyPhase === 'RECOVER') {
    ey += 6;
    scale = 0.96;
  } else if (combat.enemyPhase === 'STUNNED') {
    ey += Math.sin(nowMs * 0.05) * 4;
  } else {
    ey += Math.sin(nowMs * 0.004) * 4;
  }

  ctx.save();
  ctx.translate(ex, ey);
  ctx.scale(scale, scale);

  // Hit flash tint
  const isFlashing = combat.hitFlashMs > 0;
  const bodyColor = isFlashing ? '#ffffff' : def.primaryColor;
  const accentColor = isFlashing ? '#fef08a' : def.accentColor;

  // Enemy shadow
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.beginPath();
  ctx.ellipse(0, 108, 76, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Facing perspective shift (FRONT / SIDE / BACK)
  const facingShift = combat.facing === 'SIDE' ? 18 : combat.facing === 'BACK' ? 0 : 0;

  // Torso
  ctx.fillStyle = bodyColor;
  ctx.fillRect(-58 + facingShift * 0.4, -55, 116 - Math.abs(facingShift) * 0.4, 125);

  // Legs
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(-46, 68, 32, 42);
  ctx.fillRect(14, 68, 32, 42);

  // Head / Silhouette details
  ctx.fillStyle = accentColor;
  if (def.silhouette === 'REX' || def.silhouette === 'RAPTOR') {
    ctx.fillRect(-34, -108, 68, 52);
    // Snout teeth
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-26, -68, 52, 10);
  } else if (def.silhouette === 'DRONE' || def.silhouette === 'KAISER') {
    ctx.fillRect(-46, -102, 92, 50);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-28, -86, 56, 14);
  } else {
    ctx.fillRect(-36, -104, 72, 48);
  }

  // Visualize Relative Facing (BACK exposes glowing spine/core, SIDE exposes ribs!)
  if (combat.facing === 'BACK') {
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-10, -45, 20, 95);
    ctx.fillStyle = '#fef08a';
    for (let r = -35; r <= 35; r += 18) {
      ctx.fillRect(-22, r, 44, 6);
    }
  } else if (combat.facing === 'SIDE') {
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(22, -32, 26, 58);
  } else {
    // Front eyes
    ctx.fillStyle = combat.enemyPhase === 'WINDUP' ? '#ef4444' : '#fef08a';
    ctx.fillRect(-22, -88, 12, 8);
    ctx.fillRect(10, -88, 12, 8);
  }

  // Visualize Blocked Guard Angles (Shields / Plating) when Facing FRONT
  if (combat.facing === 'FRONT') {
    ctx.fillStyle = 'rgba(148, 163, 184, 0.88)';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    for (const blocked of def.blockedAngles) {
      if (blocked === 'LEFT') {
        ctx.fillRect(-74, -48, 28, 96);
        ctx.strokeRect(-74, -48, 28, 96);
      } else if (blocked === 'RIGHT') {
        ctx.fillRect(46, -48, 28, 96);
        ctx.strokeRect(46, -48, 28, 96);
      } else if (blocked === 'TOP') {
        ctx.fillRect(-52, -118, 104, 24);
        ctx.strokeRect(-52, -118, 104, 24);
      } else if (blocked === 'BOTTOM') {
        ctx.fillRect(-56, 48, 112, 32);
        ctx.strokeRect(-56, 48, 112, 32);
      }
    }
  }

  // Highlight Harvest Angle / Weak Opening if Scanner or Arc-Capacitor Ration is active
  if (highlightWeakAngles || combat.scannerActive || combat.facing !== 'FRONT') {
    const hAngle = def.harvestAngle;
    const pulse = 0.55 + 0.45 * Math.sin(nowMs * 0.012);
    ctx.strokeStyle = `rgba(16, 185, 129, ${pulse})`;
    ctx.lineWidth = 3;
    if (hAngle === 'TOP') ctx.strokeRect(-32, -108, 64, 42);
    if (hAngle === 'BOTTOM') ctx.strokeRect(-42, 40, 84, 44);
    if (hAngle === 'LEFT') ctx.strokeRect(-66, -34, 40, 68);
    if (hAngle === 'RIGHT') ctx.strokeRect(26, -34, 40, 68);
  }

  // Apex Seal Shield indicator
  if (def.tier === 3 && !combat.sealBroken && def.requiredElementForKey) {
    const elInfo = ELEMENT_LABELS[def.requiredElementForKey];
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(-78, -144, 156, 22);
    ctx.strokeStyle = elInfo.color;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-78, -144, 156, 22);
    ctx.fillStyle = elInfo.color;
    ctx.font = 'bold 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`SEAL: ${elInfo.short} + ${def.harvestAngle}`, 0, -129);
  }

  // Attack Telegraph Arrow during WINDUP
  if (combat.enemyPhase === 'WINDUP') {
    const dirLabel =
      combat.enemyAttackAngle === 'LEFT'
        ? '<< DODGE RIGHT (D)'
        : combat.enemyAttackAngle === 'RIGHT'
          ? 'DODGE LEFT (A) >>'
          : 'GUARD / DODGE!';
    ctx.fillStyle = '#ef4444';
    ctx.font = 'bold 14px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`! TELEGRAPH: ${combat.enemyAttackAngle} — ${dirLabel}`, 0, -158);
  }

  ctx.restore();

  // Player Frankenstein Weapon or Bare Fists at bottom-center (Punch-Out!! framing)
  const swingAge = nowMs - combat.lastSwingTimestamp;
  const activeSwing = swingAge < 210 ? combat.lastSwingAngle : null;

  if (combat.weaponless) {
    // Bare bandaged fists + backup bone shiv
    const lx = width * 0.36 + camOffsetX + (activeSwing === 'LEFT' ? 50 : 0);
    const rx = width * 0.64 + camOffsetX - (activeSwing === 'RIGHT' ? 50 : 0);
    const fy = height * 0.86 - (activeSwing ? 38 : 0);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(lx - 26, fy - 24, 52, 56);
    ctx.fillRect(rx - 26, fy - 24, 52, 56);
    // Bone shiv in right hand
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.moveTo(rx, fy - 56);
    ctx.lineTo(rx - 10, fy - 18);
    ctx.lineTo(rx + 10, fy - 18);
    ctx.closePath();
    ctx.fill();
  } else {
    drawFrankensteinWeapon(
      ctx,
      width * 0.5 + camOffsetX * 0.8,
      height * 0.89,
      1.05,
      weapon,
      activeSwing,
      swingAge,
      false,
      nowMs
    );
  }

  // Guard stance bars
  if (combat.playerGuarding) {
    ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.fillRect(0, height * 0.62, width, height * 0.38);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.strokeRect(12, height * 0.64, width - 24, height * 0.34);
  }

  // Player hurt flash
  if (combat.playerHitFlashMs > 0) {
    ctx.fillStyle = 'rgba(239, 68, 68, 0.32)';
    ctx.fillRect(0, 0, width, height);
  }

  // CRT Static blind handicap overlay
  if (nowMs < crtStaticUntilMs) {
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    for (let i = 0; i < 80; i++) {
      ctx.fillRect(Math.random() * width, Math.random() * height, 40 + Math.random() * 80, 3);
    }
  }
}

function drawFrankensteinWeapon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  weapon: WeaponState,
  activeSwing: SwingAngle | null,
  swingAgeMs: number,
  onFloor: boolean,
  nowMs: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  if (onFloor) {
    ctx.rotate(-0.55);
  } else if (activeSwing) {
    const t = Math.min(1, swingAgeMs / 210);
    const punch = Math.sin(t * Math.PI);
    if (activeSwing === 'TOP') ctx.translate(0, -56 * punch);
    if (activeSwing === 'BOTTOM') ctx.translate(0, 24 * punch);
    if (activeSwing === 'LEFT') {
      ctx.translate(-56 * punch, -28 * punch);
      ctx.rotate(-0.45 * punch);
    }
    if (activeSwing === 'RIGHT') {
      ctx.translate(56 * punch, -28 * punch);
      ctx.rotate(0.45 * punch);
    }
  } else {
    ctx.translate(0, Math.sin(nowMs * 0.005) * 3);
  }

  // Base Steel Pipe / Femur Shaft
  ctx.fillStyle = '#64748b';
  ctx.fillRect(-10, -110, 20, 145);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(-6, -110, 5, 145);
  // Duct-tape grip
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-12, -15, 24, 42);

  // TOP Slot (Y)
  if (weapon.top) {
    ctx.fillStyle = ELEMENT_LABELS[weapon.top.element].color;
    ctx.fillRect(-28, -148, 56, 38);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.strokeRect(-28, -148, 56, 38);
  }

  // LEFT Slot (X)
  if (weapon.left) {
    ctx.fillStyle = ELEMENT_LABELS[weapon.left.element].color;
    ctx.fillRect(-52, -104, 40, 26);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.strokeRect(-52, -104, 40, 26);
  }

  // RIGHT Slot (B)
  if (weapon.right) {
    ctx.fillStyle = ELEMENT_LABELS[weapon.right.element].color;
    ctx.fillRect(12, -104, 40, 26);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.strokeRect(12, -104, 40, 26);
  }

  // BOTTOM Slot (A)
  if (weapon.bottom) {
    ctx.fillStyle = ELEMENT_LABELS[weapon.bottom.element].color;
    ctx.beginPath();
    ctx.moveTo(-22, -52);
    ctx.lineTo(22, -52);
    ctx.lineTo(0, -16);
    ctx.closePath();
    ctx.fill();
  }

  // CORE Slot
  if (weapon.core) {
    ctx.fillStyle = ELEMENT_LABELS[weapon.core.element].color;
    ctx.beginPath();
    ctx.arc(0, -82, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.restore();
}
