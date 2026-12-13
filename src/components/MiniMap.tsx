import React from 'react';
import { BIOME_META, ENEMY_DEFINITIONS } from '../data/gameData';
import { CardinalDir, GridEnemy, GridTile } from '../types/game';
import { hasLineOfSight } from '../utils/dungeon';

interface MiniMapProps {
  grid: GridTile[][];
  enemies: GridEnemy[];
  playerX: number;
  playerY: number;
  playerDir: CardinalDir;
  overlay?: boolean;
}

const DIR_ARROWS: Record<CardinalDir, string> = {
  0: '▲',
  1: '▶',
  2: '▼',
  3: '◀',
};

export const MiniMap: React.FC<MiniMapProps> = ({
  grid,
  enemies,
  playerX,
  playerY,
  playerDir,
  overlay = false,
}) => {
  const enemyMap = new Map<string, GridEnemy>();
  for (const e of enemies) {
    // Chain-link walls allow scouting adjacent rooms!
    const dist = Math.abs(e.x - playerX) + Math.abs(e.y - playerY);
    if (dist <= 7 && hasLineOfSight(grid, playerX, playerY, e.x, e.y, true)) {
      enemyMap.set(`${e.x},${e.y}`, e);
    }
  }

  if (overlay) {
    return (
      <div className="bg-[#0B0D10]/72 backdrop-blur-[2px] border border-[#2C3440]/80 p-2 space-y-1.5 select-none pointer-events-none">
        <div className="flex items-center justify-between text-[10px] font-mono-tabular text-slate-300">
          <span className="font-display font-bold text-slate-100 uppercase tracking-wider">
            Grid
          </span>
          <span className="text-amber-400">
            [{playerX},{playerY}]
          </span>
        </div>

        <div
          className="grid gap-[1px] bg-[#060709]/80 p-0.5 border border-[#262D37]/80"
          style={{
            gridTemplateColumns: `repeat(${grid[0]?.length || 21}, minmax(0, 1fr))`,
            width: '148px',
          }}
        >
          {grid.flat().map((tile) => {
            const isPlayer = tile.x === playerX && tile.y === playerY;
            const visibleEnemy = enemyMap.get(`${tile.x},${tile.y}`);

            let bg = 'rgba(8, 9, 12, 0.65)';
            if (tile.explored || visibleEnemy) {
              if (tile.type === 'WALL') bg = BIOME_META[tile.biome].wallBase;
              else if (tile.type === 'CHAINLINK') bg = '#475569';
              else if (tile.type === 'GATE') bg = '#b45309';
              else if (tile.type === 'OBJECTIVE' && !tile.objectiveDone) bg = '#10b981';
              else if (tile.type === 'CRATE' && !tile.crateLooted) bg = '#f59e0b';
              else if (tile.type === 'BOSS_PAD') bg = '#7f1d1d';
              else bg = '#1e232d';
            }

            if (visibleEnemy) {
              const def = ENEMY_DEFINITIONS[visibleEnemy.defId];
              bg = def?.tier === 3 ? '#ef4444' : '#f97316';
            }

            return (
              <div
                key={`${tile.x}_${tile.y}`}
                className="aspect-square flex items-center justify-center text-[6px] leading-none font-bold"
                style={{
                  backgroundColor: isPlayer ? '#f59e0b' : bg,
                  color: isPlayer ? '#0b0d10' : '#ffffff',
                }}
              >
                {isPlayer ? DIR_ARROWS[playerDir] : visibleEnemy ? '!' : ''}
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between text-[9px] font-mono-tabular text-slate-400">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 inline-block bg-emerald-500" />
            Relay
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 inline-block bg-slate-500" />
            Fence
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 inline-block bg-red-500" />
            Hostile
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#13161B] border border-[#262D37] p-4 space-y-3">
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span className="font-display text-sm font-bold text-slate-100">Studio Tactical Grid</span>
        <span className="font-mono-tabular">
          [{playerX}, {playerY}]
        </span>
      </div>

      <div
        className="grid gap-[1px] bg-[#0B0D10] p-1 border border-[#262D37] mx-auto"
        style={{
          gridTemplateColumns: `repeat(${grid[0]?.length || 21}, minmax(0, 1fr))`,
          maxWidth: '252px',
        }}
      >
        {grid.flat().map((tile) => {
          const isPlayer = tile.x === playerX && tile.y === playerY;
          const visibleEnemy = enemyMap.get(`${tile.x},${tile.y}`);

          let bg = '#08090c';
          if (tile.explored || visibleEnemy) {
            if (tile.type === 'WALL') bg = BIOME_META[tile.biome].wallBase;
            else if (tile.type === 'CHAINLINK') bg = '#475569';
            else if (tile.type === 'GATE') bg = '#b45309';
            else if (tile.type === 'OBJECTIVE' && !tile.objectiveDone) bg = '#10b981';
            else if (tile.type === 'CRATE' && !tile.crateLooted) bg = '#f59e0b';
            else if (tile.type === 'BOSS_PAD') bg = '#7f1d1d';
            else bg = '#1e232d';
          }

          if (visibleEnemy) {
            const def = ENEMY_DEFINITIONS[visibleEnemy.defId];
            bg = def?.tier === 3 ? '#ef4444' : '#f97316';
          }

          return (
            <div
              key={`${tile.x}_${tile.y}`}
              className="aspect-square flex items-center justify-center text-[7px] leading-none font-bold"
              style={{
                backgroundColor: isPlayer ? '#f59e0b' : bg,
                color: isPlayer ? '#0b0d10' : '#ffffff',
              }}
            >
              {isPlayer ? DIR_ARROWS[playerDir] : visibleEnemy ? '!' : ''}
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] text-slate-400">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 inline-block bg-amber-500" />
          <span>You / Crate</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 inline-block bg-emerald-500" />
          <span>Biome Relay</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 inline-block bg-slate-500" />
          <span>Chain-Link</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 inline-block bg-red-500" />
          <span>Apex / Hostile</span>
        </div>
      </div>
    </div>
  );
};
