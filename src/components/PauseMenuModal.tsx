import React, { useState } from 'react';
import { BookOpen, Pause, Play, Wrench, X } from 'lucide-react';
import { FieldToolItem, GraftSession, MonsterPart, WeaponState } from '../types/game';
import { FrankensteinWeaponPanel } from './FrankensteinWeaponPanel';

interface PauseMenuModalProps {
  inCombat: boolean;
  weapon: WeaponState;
  wisdom: number;
  maxUnlockedSlots: number;
  inventoryParts: MonsterPart[];
  fieldTools: FieldToolItem[];
  graftSession: GraftSession | null;
  onStartGraft: (partIndex: number, useQuickWeld?: boolean) => void;
  onAdvanceGraftTurn: () => void;
  onCancelGraft: () => void;
  onUseFieldTool: (toolUid: string) => void;
  onResume: () => void;
}

export const PauseMenuModal: React.FC<PauseMenuModalProps> = ({
  inCombat,
  weapon,
  wisdom,
  maxUnlockedSlots,
  inventoryParts,
  fieldTools,
  graftSession,
  onStartGraft,
  onAdvanceGraftTurn,
  onCancelGraft,
  onUseFieldTool,
  onResume,
}) => {
  const [tab, setTab] = useState<'GEAR' | 'MANUAL'>('GEAR');

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#13161B] border border-[#2C3440] w-full max-w-[780px] max-h-[90vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-[#262D37] bg-[#101318] flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 text-xs font-mono-tabular text-amber-400">
              <Pause className="w-3.5 h-3.5" />
              <span>
                {inCombat
                  ? 'Broadcast Paused · Combat Clock & Enemy Attacks Frozen'
                  : 'Broadcast Paused · Weapon Inventory & Field Manual'}
              </span>
            </div>
            <h2 className="font-display text-xl font-bold text-white">
              Contestant #404 — Tactical Menu
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onResume}
              className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-xs tracking-wide flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              Resume (Esc)
            </button>
            <button
              onClick={onResume}
              aria-label="Close pause menu"
              className="p-2 bg-[#1C2129] hover:bg-[#262D37] border border-[#2C3440] text-slate-300 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2 px-5 py-2.5 border-b border-[#262D37] bg-[#0E1115]">
          <button
            onClick={() => setTab('GEAR')}
            className={`px-4 py-2 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
              tab === 'GEAR'
                ? 'bg-[#262D37] text-amber-400'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            Weapon & Inventory ({inventoryParts.length})
          </button>
          <button
            onClick={() => setTab('MANUAL')}
            className={`px-4 py-2 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
              tab === 'MANUAL'
                ? 'bg-[#262D37] text-amber-400'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            Controls & Gameplay Manual
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 overflow-y-auto space-y-5">
          {tab === 'GEAR' ? (
            <FrankensteinWeaponPanel
              weapon={weapon}
              wisdom={wisdom}
              maxUnlockedSlots={maxUnlockedSlots}
              inventoryParts={inventoryParts}
              fieldTools={fieldTools}
              graftSession={graftSession}
              inCombat={inCombat}
              onStartGraft={onStartGraft}
              onAdvanceGraftTurn={onAdvanceGraftTurn}
              onCancelGraft={onCancelGraft}
              onUseFieldTool={onUseFieldTool}
            />
          ) : (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-[#181C23] border border-[#262D37] p-4 space-y-3">
                  <h3 className="font-display text-sm font-bold text-amber-400 border-b border-[#262D37] pb-2">
                    Overworld Exploration Controls
                  </h3>
                  <div className="space-y-2 text-xs font-mono-tabular">
                    <div className="flex justify-between gap-4">
                      <span className="text-slate-400">Step Forward / Back</span>
                      <span className="text-slate-100">W / S, ↑ / ↓, or Joystick ▲/▼</span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-slate-400">Turn Left / Right</span>
                      <span className="text-slate-100">A / D, ← / →, or Joystick ◀/▶</span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-slate-400">Strafe Left / Right</span>
                      <span className="text-slate-100">Q / E or Strafe Buttons</span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-slate-400">Advance Floor Graft</span>
                      <span className="text-slate-100">G</span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-slate-400">Pause / Gear / Manual</span>
                      <span className="text-slate-100">Esc or P</span>
                    </div>
                  </div>
                </div>

                <div className="bg-[#181C23] border border-[#262D37] p-4 space-y-3">
                  <h3 className="font-display text-sm font-bold text-amber-400 border-b border-[#262D37] pb-2">
                    Adrenaline Snap Combat Controls
                  </h3>
                  <div className="space-y-2 text-xs font-mono-tabular">
                    <div className="flex justify-between gap-4">
                      <span className="text-slate-400">High Chop (Top Slot)</span>
                      <span className="text-slate-100">I / ↑ or Top Button</span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-slate-400">Low Sweep (Bottom Slot)</span>
                      <span className="text-slate-100">K / ↓ or Bottom Button</span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-slate-400">Left Hook (Left Slot)</span>
                      <span className="text-slate-100">J / ← or Left Button</span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-slate-400">Right Hook (Right Slot)</span>
                      <span className="text-slate-100">L / → or Right Button</span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-slate-400">Weave Left / Right</span>
                      <span className="text-slate-100">A / D or Joystick L/R</span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-slate-400">Guard / Retreat</span>
                      <span className="text-slate-100">Space (Stick Down) / F</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-[#181C23] border border-[#262D37] p-4 space-y-2.5 text-xs text-slate-300 leading-relaxed">
                <h3 className="font-display text-sm font-bold text-slate-100">
                  Arena Survival & Surgical Sever Rules
                </h3>
                <p>
                  <strong className="text-amber-400">Temporal Dilation:</strong> Every grid step or
                  turn moves patrolling enemies simultaneously and burns broadcast seconds. Scout
                  through translucent chain-link fences without triggering aggro.
                </p>
                <p>
                  <strong className="text-amber-400">Guard & Counter-Weave:</strong> Enemies guard
                  frontal attacks. Watch the red telegraph and weave away from the incoming side to
                  expose their Side or Back for three clean swings.
                </p>
                <p>
                  <strong className="text-amber-400">Surgical Severing & Jailbreak:</strong> Keep
                  Organ Integrity at 30%+ and land the killing blow on the monster&apos;s harvest
                  angle to salvage parts. Tier-3 Apex Bosses drop Jailbreak keys when you first
                  shatter their elemental seal on their harvest angle.
                </p>
                <p>
                  <strong className="text-amber-400">Exposed Grafting:</strong> Starting a weapon
                  graft in the Gear tab lays your weapon on the floor for 2–6 turns. Advance turns
                  outside combat—if an enemy catches you mid-graft, you fight weaponless!
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
