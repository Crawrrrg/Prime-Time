import React from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Shield, LogOut } from 'lucide-react';
import { ELEMENT_LABELS } from '../data/gameData';
import { CombatState, SwingAngle, WeaponState } from '../types/game';

interface CombatControlsProps {
  combat: CombatState;
  weapon: WeaponState;
  stamina: number;
  maxStamina: number;
  bestiaryRevealed: boolean;
  onSwing: (angle: SwingAngle) => void;
  onDodge: (dir: 'LEFT' | 'RIGHT') => void;
  onToggleGuard: (active: boolean) => void;
  onEscape: () => void;
}

export const CombatControls: React.FC<CombatControlsProps> = ({
  combat,
  weapon,
  stamina,
  maxStamina,
  bestiaryRevealed,
  onSwing,
  onDodge,
  onToggleGuard,
  onEscape,
}) => {
  const def = combat.def;
  const hpPct = Math.max(0, Math.round((combat.enemyHp / combat.enemyMaxHp) * 100));
  const organPct = Math.max(0, Math.round(combat.organIntegrity));

  const getSlotTag = (angle: SwingAngle) => {
    const part =
      angle === 'TOP'
        ? weapon.top
        : angle === 'BOTTOM'
          ? weapon.bottom
          : angle === 'LEFT'
            ? weapon.left
            : weapon.right;
    if (!part) return combat.weaponless ? 'Bare Fist' : 'Pipe/Bone';
    return `${ELEMENT_LABELS[part.element].short} · ${part.name}`;
  };

  return (
    <div className="bg-[#13161B] border border-[#262D37] p-4 space-y-4">
      {/* Enemy Status & Organ Integrity */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
        <div>
          <div className="text-xs text-slate-400 font-mono-tabular">
            {def.era} · Facing: <strong className="text-amber-400">{combat.facing}</strong>
          </div>
          <div className="font-display text-lg font-bold text-slate-100">
            {def.name}
            {combat.isMiniBoss ? ' (Commercial Elite)' : ''}
          </div>
          {(bestiaryRevealed || combat.scannerActive) && (
            <div className="text-xs text-emerald-400 font-mono-tabular">
              Harvest Angle: {def.harvestAngle} ({def.weakFacings.join('/')})
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-mono-tabular">
            <span className="text-slate-300">Vitality</span>
            <span className="text-red-400">
              {Math.max(0, Math.ceil(combat.enemyHp))} / {combat.enemyMaxHp} HP
            </span>
          </div>
          <div className="h-2.5 bg-[#0B0D10] border border-[#262D37]">
            <div
              className="h-full bg-red-600 transition-all duration-100"
              style={{ width: `${hpPct}%` }}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-mono-tabular">
            <span className="text-slate-300">Organ Integrity</span>
            <span
              className={
                organPct >= 60
                  ? 'text-emerald-400'
                  : organPct >= 25
                    ? 'text-amber-400'
                    : 'text-red-400'
              }
            >
              {organPct}% {organPct >= 30 ? 'PRESERVED' : 'RUINED'}
            </span>
          </div>
          <div className="h-2.5 bg-[#0B0D10] border border-[#262D37]">
            <div
              className={`h-full transition-all duration-100 ${
                organPct >= 60
                  ? 'bg-emerald-500'
                  : organPct >= 25
                    ? 'bg-amber-500'
                    : 'bg-red-600'
              }`}
              style={{ width: `${organPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Feedback Banner */}
      <div className="bg-[#0B0D10] border border-[#262D37] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tabular">
        <span className="text-amber-300">{combat.lastHitResult}</span>
        <span className="text-slate-400">
          Stamina: {Math.round(stamina)}/{maxStamina}
        </span>
      </div>

      {/* Directional Swing Matrix + Dodge / Guard */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        <div className="md:col-span-7 grid grid-cols-2 gap-2">
          <button
            onClick={() => onSwing('TOP')}
            className="px-3 py-2.5 bg-[#1C2129] hover:bg-[#2A323E] border border-[#333C4A] text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs font-mono-tabular text-amber-400">
              <span>Y / I / ↑ — High Chop</span>
              <ArrowUp className="w-3.5 h-3.5" />
            </div>
            <div className="text-xs font-medium text-slate-100 truncate mt-0.5">
              {getSlotTag('TOP')}
            </div>
          </button>

          <button
            onClick={() => onSwing('BOTTOM')}
            className="px-3 py-2.5 bg-[#1C2129] hover:bg-[#2A323E] border border-[#333C4A] text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs font-mono-tabular text-amber-400">
              <span>A / K / ↓ — Low Sweep</span>
              <ArrowDown className="w-3.5 h-3.5" />
            </div>
            <div className="text-xs font-medium text-slate-100 truncate mt-0.5">
              {getSlotTag('BOTTOM')}
            </div>
          </button>

          <button
            onClick={() => onSwing('LEFT')}
            className="px-3 py-2.5 bg-[#1C2129] hover:bg-[#2A323E] border border-[#333C4A] text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs font-mono-tabular text-amber-400">
              <span>X / J / ← — Left Hook</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </div>
            <div className="text-xs font-medium text-slate-100 truncate mt-0.5">
              {getSlotTag('LEFT')}
            </div>
          </button>

          <button
            onClick={() => onSwing('RIGHT')}
            className="px-3 py-2.5 bg-[#1C2129] hover:bg-[#2A323E] border border-[#333C4A] text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs font-mono-tabular text-amber-400">
              <span>B / L / → — Right Hook</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
            <div className="text-xs font-medium text-slate-100 truncate mt-0.5">
              {getSlotTag('RIGHT')}
            </div>
          </button>
        </div>

        <div className="md:col-span-5 grid grid-cols-2 gap-2">
          <button
            onClick={() => onDodge('LEFT')}
            className="py-3 px-3 bg-[#18222C] hover:bg-sky-900/60 border border-sky-500/30 text-sky-200 text-xs font-semibold transition-colors cursor-pointer"
          >
            Weave Left (A)
          </button>
          <button
            onClick={() => onDodge('RIGHT')}
            className="py-3 px-3 bg-[#18222C] hover:bg-sky-900/60 border border-sky-500/30 text-sky-200 text-xs font-semibold transition-colors cursor-pointer"
          >
            Weave Right (D)
          </button>
          <button
            onMouseDown={() => onToggleGuard(true)}
            onMouseUp={() => onToggleGuard(false)}
            onMouseLeave={() => onToggleGuard(false)}
            onTouchStart={() => onToggleGuard(true)}
            onTouchEnd={() => onToggleGuard(false)}
            className={`py-2.5 px-3 border text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
              combat.playerGuarding
                ? 'bg-sky-600 border-sky-400 text-white'
                : 'bg-[#1C2129] hover:bg-[#262D37] border-[#333C4A] text-slate-200'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            Guard (Space)
          </button>
          <button
            onClick={onEscape}
            className="py-2.5 px-3 bg-[#1C2129] hover:bg-red-900/50 border border-[#333C4A] text-slate-300 text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            Retreat (F)
          </button>
        </div>
      </div>
    </div>
  );
};
