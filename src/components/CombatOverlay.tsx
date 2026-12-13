import React, { useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, LogOut, Shield } from 'lucide-react';
import { ELEMENT_LABELS } from '../data/gameData';
import { CombatState, SwingAngle, WeaponState } from '../types/game';

interface CombatOverlayProps {
  combat: CombatState;
  weapon: WeaponState;
  bestiaryRevealed: boolean;
  onSwing: (angle: SwingAngle) => void;
  onDodge: (dir: 'LEFT' | 'RIGHT') => void;
  onToggleGuard: (active: boolean) => void;
  onEscape: () => void;
}

export const CombatOverlay: React.FC<CombatOverlayProps> = ({
  combat,
  weapon,
  bestiaryRevealed,
  onSwing,
  onDodge,
  onToggleGuard,
  onEscape,
}) => {
  const def = combat.def;
  const hpPct = Math.max(0, Math.round((combat.enemyHp / combat.enemyMaxHp) * 100));
  const organPct = Math.max(0, Math.round(combat.organIntegrity));

  // Virtual Joystick state (Left = Weave Left, Right = Weave Right, Down = Guard)
  const stickRef = useRef<HTMLDivElement | null>(null);
  const [stickOffset, setStickOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const stickActionRef = useRef<'NONE' | 'LEFT' | 'RIGHT' | 'GUARD'>('NONE');

  const getSlotColor = (angle: SwingAngle) => {
    const part =
      angle === 'TOP'
        ? weapon.top
        : angle === 'BOTTOM'
          ? weapon.bottom
          : angle === 'LEFT'
            ? weapon.left
            : weapon.right;
    if (!part) return '#94a3b8';
    return ELEMENT_LABELS[part.element].color;
  };

  const getSlotTitle = (angle: SwingAngle) => {
    const part =
      angle === 'TOP'
        ? weapon.top
        : angle === 'BOTTOM'
          ? weapon.bottom
          : angle === 'LEFT'
            ? weapon.left
            : weapon.right;
    if (!part) return combat.weaponless ? 'Bare Fist' : 'Pipe/Bone';
    return `${part.name} (${ELEMENT_LABELS[part.element].short})`;
  };

  const handleStickPointer = (clientX: number, clientY: number) => {
    const el = stickRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.34;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setStickOffset({ x: dx, y: dy });

    const threshold = 10;
    if (dist < threshold) return;

    if (dy > Math.abs(dx) * 1.05 && dy > threshold) {
      if (stickActionRef.current !== 'GUARD') {
        stickActionRef.current = 'GUARD';
        onToggleGuard(true);
      }
    } else if (dx < -threshold) {
      if (stickActionRef.current === 'GUARD') onToggleGuard(false);
      if (stickActionRef.current !== 'LEFT') {
        stickActionRef.current = 'LEFT';
        onDodge('LEFT');
      }
    } else if (dx > threshold) {
      if (stickActionRef.current === 'GUARD') onToggleGuard(false);
      if (stickActionRef.current !== 'RIGHT') {
        stickActionRef.current = 'RIGHT';
        onDodge('RIGHT');
      }
    }
  };

  const resetStick = () => {
    if (stickActionRef.current === 'GUARD') {
      onToggleGuard(false);
    }
    stickActionRef.current = 'NONE';
    setStickOffset({ x: 0, y: 0 });
  };

  return (
    <div className="absolute inset-0 z-20 pointer-events-none flex flex-col justify-between p-2.5 sm:p-4">
      {/* Top Overlay: Enemy Vitality / Organ Integrity + Retreat */}
      <div className="flex items-start justify-between gap-2">
        <div className="bg-[#0B0D10]/78 backdrop-blur-[2px] border border-[#2C3440]/85 px-3 py-2 w-60 sm:w-72 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-display text-sm sm:text-base font-bold text-slate-100 truncate">
              {def.name}
            </span>
            <span className="text-[11px] font-mono-tabular text-amber-400 font-bold shrink-0">
              {combat.facing}
            </span>
          </div>

          {(bestiaryRevealed || combat.scannerActive) && (
            <div className="text-[10px] font-mono-tabular text-emerald-400">
              Harvest: {def.harvestAngle} ({def.weakFacings.join('/')})
            </div>
          )}

          <div className="space-y-1">
            <div className="flex justify-between text-[10px] font-mono-tabular">
              <span className="text-slate-300">HP</span>
              <span className="text-red-400">
                {Math.max(0, Math.ceil(combat.enemyHp))}/{combat.enemyMaxHp}
              </span>
            </div>
            <div className="h-1.5 bg-[#050608] border border-[#262D37]">
              <div
                className="h-full bg-red-600 transition-all duration-100"
                style={{ width: `${hpPct}%` }}
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[10px] font-mono-tabular">
              <span className="text-slate-300">Organ</span>
              <span className={organPct >= 30 ? 'text-emerald-400' : 'text-red-400'}>
                {organPct}%
              </span>
            </div>
            <div className="h-1.5 bg-[#050608] border border-[#262D37]">
              <div
                className={`h-full transition-all duration-100 ${
                  organPct >= 60 ? 'bg-emerald-500' : organPct >= 30 ? 'bg-amber-500' : 'bg-red-600'
                }`}
                style={{ width: `${organPct}%` }}
              />
            </div>
          </div>
        </div>

        <button
          onClick={onEscape}
          className="pointer-events-auto px-3 py-1.5 bg-[#0B0D10]/80 hover:bg-red-900/75 border border-[#2C3440] text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Retreat
        </button>
      </div>

      {/* Bottom Overlay: Left Weave/Guard Joystick + Center Result Pill + Right Attack Diamond */}
      <div className="flex items-end justify-between gap-2">
        {/* Left: Virtual Weave & Guard Joystick */}
        <div className="pointer-events-auto flex flex-col items-center gap-1.5">
          <div
            ref={stickRef}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              handleStickPointer(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (e.buttons === 0 && e.pointerType === 'mouse') return;
              handleStickPointer(e.clientX, e.clientY);
            }}
            onPointerUp={resetStick}
            onPointerCancel={resetStick}
            className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[#0B0D10]/70 border-2 border-[#333C4A]/90 backdrop-blur-[2px] touch-none select-none cursor-grab active:cursor-grabbing flex items-center justify-center"
            title="Slide Left/Right to Weave, Down to Guard"
          >
            <span className="absolute left-1.5 text-[10px] font-mono-tabular text-sky-300/80 pointer-events-none">
              ◀
            </span>
            <span className="absolute right-1.5 text-[10px] font-mono-tabular text-sky-300/80 pointer-events-none">
              ▶
            </span>
            <span className="absolute bottom-1 text-[9px] font-mono-tabular text-slate-400 pointer-events-none">
              GUARD
            </span>
            <div
              className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full border-2 transition-transform duration-75 pointer-events-none flex items-center justify-center ${
                combat.playerGuarding
                  ? 'bg-sky-500/80 border-sky-200'
                  : 'bg-[#1C2129]/95 border-amber-400/85'
              }`}
              style={{
                transform: `translate(${stickOffset.x}px, ${stickOffset.y}px)`,
              }}
            >
              <div className="w-3 h-3 rounded-full bg-white/75" />
            </div>
          </div>
          <span className="text-[10px] font-mono-tabular text-slate-300 bg-[#0B0D10]/70 px-2 py-0.5 border border-[#262D37]/80">
            Weave / Guard
          </span>
        </div>

        {/* Center: Compact Live Combat Callout */}
        <div className="hidden sm:block max-w-xs text-center bg-[#0B0D10]/78 border border-[#2C3440]/85 px-3 py-1.5 text-xs font-mono-tabular text-amber-300">
          {combat.lastHitResult}
        </div>

        {/* Right: 4-Direction Attack Buttons + Guard Button */}
        <div className="pointer-events-auto flex items-end gap-2">
          <button
            onPointerDown={() => onToggleGuard(true)}
            onPointerUp={() => onToggleGuard(false)}
            onPointerLeave={() => onToggleGuard(false)}
            onPointerCancel={() => onToggleGuard(false)}
            aria-label="Guard"
            className={`w-12 h-12 rounded-full border-2 flex items-center justify-center transition-colors cursor-pointer touch-none select-none ${
              combat.playerGuarding
                ? 'bg-sky-600/90 border-sky-300 text-white'
                : 'bg-[#0B0D10]/75 hover:bg-[#1C2129]/90 border-[#333C4A] text-slate-200'
            }`}
          >
            <Shield className="w-5 h-5" />
          </button>

          <div className="grid grid-cols-3 grid-rows-3 gap-1 w-32 h-32 sm:w-36 sm:h-36">
            <div />
            <button
              onClick={() => onSwing('TOP')}
              title={getSlotTitle('TOP')}
              aria-label="High Chop"
              className="rounded-full bg-[#0B0D10]/80 hover:bg-[#1C2129] active:scale-95 border-2 flex items-center justify-center transition-all cursor-pointer"
              style={{ borderColor: getSlotColor('TOP') }}
            >
              <ArrowUp className="w-4 h-4 text-slate-100" />
            </button>
            <div />

            <button
              onClick={() => onSwing('LEFT')}
              title={getSlotTitle('LEFT')}
              aria-label="Left Hook"
              className="rounded-full bg-[#0B0D10]/80 hover:bg-[#1C2129] active:scale-95 border-2 flex items-center justify-center transition-all cursor-pointer"
              style={{ borderColor: getSlotColor('LEFT') }}
            >
              <ArrowLeft className="w-4 h-4 text-slate-100" />
            </button>
            <div className="flex items-center justify-center text-[9px] font-mono-tabular text-slate-400">
              ATK
            </div>
            <button
              onClick={() => onSwing('RIGHT')}
              title={getSlotTitle('RIGHT')}
              aria-label="Right Hook"
              className="rounded-full bg-[#0B0D10]/80 hover:bg-[#1C2129] active:scale-95 border-2 flex items-center justify-center transition-all cursor-pointer"
              style={{ borderColor: getSlotColor('RIGHT') }}
            >
              <ArrowRight className="w-4 h-4 text-slate-100" />
            </button>

            <div />
            <button
              onClick={() => onSwing('BOTTOM')}
              title={getSlotTitle('BOTTOM')}
              aria-label="Low Sweep"
              className="rounded-full bg-[#0B0D10]/80 hover:bg-[#1C2129] active:scale-95 border-2 flex items-center justify-center transition-all cursor-pointer"
              style={{ borderColor: getSlotColor('BOTTOM') }}
            >
              <ArrowDown className="w-4 h-4 text-slate-100" />
            </button>
            <div />
          </div>
        </div>
      </div>
    </div>
  );
};
