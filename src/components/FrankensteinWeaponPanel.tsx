import React from 'react';
import { Hammer, Wrench, Zap } from 'lucide-react';
import { ELEMENT_LABELS } from '../data/gameData';
import {
  FieldToolItem,
  GraftSession,
  MonsterPart,
  WeaponSlotId,
  WeaponState,
} from '../types/game';

interface FrankensteinWeaponPanelProps {
  weapon: WeaponState;
  wisdom: number;
  maxUnlockedSlots: number;
  inventoryParts: MonsterPart[];
  fieldTools: FieldToolItem[];
  graftSession: GraftSession | null;
  inCombat: boolean;
  onStartGraft: (partIndex: number, useQuickWeld?: boolean) => void;
  onAdvanceGraftTurn: () => void;
  onCancelGraft: () => void;
  onUseFieldTool: (toolUid: string) => void;
}

const SLOT_ORDER: Array<{ id: WeaponSlotId; label: string; keyHint: string; unlockWisdom: number }> = [
  { id: 'TOP', label: 'High Chop', keyHint: 'Y / I', unlockWisdom: 1 },
  { id: 'BOTTOM', label: 'Low Sweep', keyHint: 'A / K', unlockWisdom: 1 },
  { id: 'LEFT', label: 'Left Slash', keyHint: 'X / J', unlockWisdom: 2 },
  { id: 'RIGHT', label: 'Right Slash', keyHint: 'B / L', unlockWisdom: 3 },
  { id: 'CORE', label: 'Central Core', keyHint: 'CORE', unlockWisdom: 4 },
];

export const FrankensteinWeaponPanel: React.FC<FrankensteinWeaponPanelProps> = ({
  weapon,
  wisdom,
  maxUnlockedSlots,
  inventoryParts,
  fieldTools,
  graftSession,
  inCombat,
  onStartGraft,
  onAdvanceGraftTurn,
  onCancelGraft,
  onUseFieldTool,
}) => {
  const getEquipped = (slot: WeaponSlotId): MonsterPart | null => {
    if (slot === 'TOP') return weapon.top;
    if (slot === 'BOTTOM') return weapon.bottom;
    if (slot === 'LEFT') return weapon.left;
    if (slot === 'RIGHT') return weapon.right;
    return weapon.core;
  };

  const hasQuickWeld = fieldTools.some((t) => t.type === 'QUICK_WELD');

  return (
    <div className="bg-[#13161B] border border-[#262D37] p-4 space-y-4">
      <div className="flex items-center justify-between gap-2 border-b border-[#262D37] pb-2.5">
        <div>
          <div className="text-xs text-slate-400 font-mono-tabular">
            Steel Pipe / Femur Base · Wisdom Lv.{wisdom}
          </div>
          <h2 className="font-display text-base font-bold text-slate-100">
            Frankenstein Weapon Slots
          </h2>
        </div>
        <span className="font-mono-tabular text-xs text-amber-400">
          {maxUnlockedSlots}/5 Slots
        </span>
      </div>

      {/* Active Graft Session Controls */}
      {graftSession && (
        <div className="bg-[#1C1810] border border-amber-500/50 p-3 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-mono-tabular">
            <span className="text-amber-400 font-semibold flex items-center gap-1.5">
              <Wrench className="w-3.5 h-3.5" />
              Kneeling Mid-Graft
            </span>
            <span className="text-slate-200">
              {graftSession.turnsRemaining}/{graftSession.totalTurns} Turns Left
            </span>
          </div>
          <p className="text-xs text-slate-300">
            Bolting <strong className="text-white">{graftSession.part.name}</strong> onto{' '}
            {graftSession.targetSlot}. Weapon is on the floor—enemies advance every turn!
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={onAdvanceGraftTurn}
              className="flex-1 py-2 px-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs transition-colors cursor-pointer"
            >
              Turn Wrench (G)
            </button>
            <button
              onClick={onCancelGraft}
              className="py-2 px-3 bg-[#262D37] hover:bg-[#333C4A] text-slate-200 text-xs font-medium transition-colors cursor-pointer"
            >
              Abort
            </button>
          </div>
        </div>
      )}

      {/* 5 Directional + Core Slots */}
      <div className="space-y-1.5">
        {SLOT_ORDER.map((s, idx) => {
          const unlocked = idx < maxUnlockedSlots;
          const part = getEquipped(s.id);
          const el = part ? ELEMENT_LABELS[part.element] : null;
          return (
            <div
              key={s.id}
              className={`px-3 py-2 border text-xs flex items-center justify-between gap-2 ${
                unlocked
                  ? 'bg-[#181C23] border-[#262D37]'
                  : 'bg-[#101216] border-[#1D222B] opacity-55'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono-tabular text-slate-400">{s.keyHint}</span>
                  <span className="font-medium text-slate-200 truncate">
                    {part ? part.name : unlocked ? `${s.label} (Pipe/Bone)` : `Locked (Wis ${s.unlockWisdom})`}
                  </span>
                </div>
              </div>
              {part && el ? (
                <span
                  className="font-mono-tabular font-semibold shrink-0"
                  style={{ color: el.color }}
                >
                  {el.short} +{part.bonusDamage}
                </span>
              ) : (
                <span className="font-mono-tabular text-slate-500 shrink-0">
                  {unlocked ? 'EMPTY' : 'LOCKED'}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Harvested Parts Ready to Graft or Smuggle */}
      <div className="space-y-2 pt-2 border-t border-[#262D37]">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>Severed Parts & Loot</span>
          <span className="font-mono-tabular">{inventoryParts.length} Held</span>
        </div>

        {inventoryParts.length === 0 ? (
          <div className="text-xs text-slate-500 py-2">
            Sever monster limbs cleanly in Punch-Out!! combat to harvest parts.
          </div>
        ) : (
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {inventoryParts.map((part, idx) => {
              const slotIndex = SLOT_ORDER.findIndex((s) => s.id === part.slot);
              const slotUnlocked = slotIndex < maxUnlockedSlots;
              const el = ELEMENT_LABELS[part.element];
              return (
                <div
                  key={`${part.id}_${idx}`}
                  className="bg-[#181C23] border border-[#2C3440] p-2.5 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-100 truncate">
                        {part.name}
                      </div>
                      <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                        <span style={{ color: el.color }}>{el.short}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {part.isJailbreakKey ? 'Jailbreak Key (Keep for Toilet Stash!)' : `Slot: ${part.slot}`}
                        </span>
                      </div>
                    </div>
                  </div>
                  {!part.isJailbreakKey && (
                    <div className="flex items-center gap-1.5">
                      <button
                        disabled={inCombat || Boolean(graftSession) || !slotUnlocked}
                        onClick={() => onStartGraft(idx, false)}
                        className="flex-1 py-1.5 px-2 bg-[#262D37] hover:bg-amber-500 hover:text-slate-950 disabled:opacity-40 text-slate-200 text-[11px] font-medium transition-colors cursor-pointer disabled:cursor-not-allowed flex items-center justify-center gap-1"
                      >
                        <Hammer className="w-3 h-3" />
                        {slotUnlocked ? `Graft (${part.slot})` : `Needs Wis ${SLOT_ORDER[slotIndex]?.unlockWisdom}`}
                      </button>
                      {hasQuickWeld && slotUnlocked && (
                        <button
                          disabled={inCombat || Boolean(graftSession)}
                          onClick={() => onStartGraft(idx, true)}
                          title="Use Quick-Weld Torch for instant 1-turn graft"
                          className="py-1.5 px-2 bg-amber-500/20 hover:bg-amber-500 hover:text-slate-950 text-amber-300 text-[11px] font-medium transition-colors cursor-pointer flex items-center gap-1"
                        >
                          <Zap className="w-3 h-3" />
                          Torch
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Sponsor Drone Field Tools */}
      {fieldTools.length > 0 && (
        <div className="space-y-1.5 pt-2 border-t border-[#262D37]">
          <div className="text-xs text-slate-400">Sponsor Field Tools</div>
          <div className="space-y-1.5">
            {fieldTools.map((tool) => (
              <div
                key={tool.uid}
                className="bg-[#181C23] border border-[#2C3440] px-2.5 py-2 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-xs font-medium text-amber-300 truncate">{tool.name}</div>
                  <div className="text-[11px] text-slate-400 truncate">{tool.description}</div>
                </div>
                {tool.type !== 'QUICK_WELD' && (
                  <button
                    onClick={() => onUseFieldTool(tool.uid)}
                    className="px-2.5 py-1 bg-[#262D37] hover:bg-emerald-600 text-slate-200 hover:text-white text-[11px] font-medium transition-colors cursor-pointer shrink-0"
                  >
                    Use
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
