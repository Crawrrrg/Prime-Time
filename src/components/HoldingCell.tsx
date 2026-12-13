import React, { useState } from 'react';
import { BookOpen, Brain, KeyRound, ShieldAlert, Utensils } from 'lucide-react';
import {
  ELEMENT_LABELS,
  ENEMY_DEFINITIONS,
  PILLAR_DEFS,
} from '../data/gameData';
import {
  ActiveRunBuffs,
  MeditationPillars,
  MetaProgression,
  MonsterPart,
} from '../types/game';

interface HoldingCellProps {
  meta: MetaProgression;
  carriedInventory: MonsterPart[];
  actionTaken: 'NONE' | 'BESTIARY' | 'RATIONS' | 'MEDITATE';
  activeBuffs: ActiveRunBuffs;
  onWithdrawFromStash: (index: number) => void;
  onReturnToStash: (index: number) => void;
  onRevealBestiaryEntry: (enemyId: string) => void;
  onEatPaste: () => void;
  onEatSmuggledPart: (invIndex: number) => void;
  onBuyPillar: (key: keyof MeditationPillars, cost: number) => void;
  onEnterBroadcast: () => void;
  onAttemptJailbreak: () => void;
}

const REQUIRED_JAILBREAK_IDS = [
  'master_override_fob',
  'biolock_bypass_gland',
  'capacitor_surge_core',
  'temporal_phase_injector',
];

export const HoldingCell: React.FC<HoldingCellProps> = ({
  meta,
  carriedInventory,
  actionTaken,
  activeBuffs,
  onWithdrawFromStash,
  onReturnToStash,
  onRevealBestiaryEntry,
  onEatPaste,
  onEatSmuggledPart,
  onBuyPillar,
  onEnterBroadcast,
  onAttemptJailbreak,
}) => {
  const [activeTab, setActiveTab] = useState<'BESTIARY' | 'RATIONS' | 'MEDITATE'>('BESTIARY');
  const maxStashSlots = meta.pillars.pocketExpansion ? 4 : 2;

  const heldIds = new Set(carriedInventory.map((p) => p.id));
  const hasAllFourKeys = REQUIRED_JAILBREAK_IDS.every((id) => heldIds.has(id));

  const stashHasKeysCount = REQUIRED_JAILBREAK_IDS.filter(
    (id) => heldIds.has(id) || meta.toiletStash.some((p) => p.id === id)
  ).length;

  const canDoAction = (tab: 'BESTIARY' | 'RATIONS' | 'MEDITATE') =>
    actionTaken === 'NONE' || actionTaken === tab;

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-6 space-y-6">
      {/* Holding Cell Summary Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 bg-[#13161B] border border-[#262D37] p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 font-mono-tabular">
              <span>Holding Cell #404</span>
              <span aria-hidden="true">·</span>
              <span>Memory Intact</span>
              <span aria-hidden="true">·</span>
              <span>Runs Logged: {meta.totalRuns}</span>
              <span aria-hidden="true">·</span>
              <span>Jailbreak Keys Secured: {stashHasKeysCount}/4</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-100 text-balance">
              Pre-Broadcast Holding Cell
            </h1>
            <p className="text-sm text-slate-400 max-w-2xl leading-relaxed">
              Blank-eyed prisoners recover from the daily wipe around you. Before guards call your
              number, commit to one primary preparation action—or smuggle all four Apex Boss keys out
              of your Toilet Stash to breach the studio.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#262D37]">
            <div className="flex flex-wrap items-center gap-6 text-sm">
              <div>
                <div className="text-xs text-slate-400">Memory Shards</div>
                <div className="font-mono-tabular text-lg font-semibold text-amber-400">
                  {meta.memoryShards} Shards
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Pre-Run Focus</div>
                <div className="font-medium text-slate-200">
                  {actionTaken === 'NONE'
                    ? '1 Focus Available'
                    : actionTaken === 'BESTIARY'
                      ? 'Bestiary Updated'
                      : actionTaken === 'RATIONS'
                        ? 'Rations Consumed'
                        : 'Meditation Complete'}
                </div>
              </div>
              {activeBuffs.bonusMaxHp > 0 && (
                <div>
                  <div className="text-xs text-slate-400">Active Buffer</div>
                  <div className="font-mono-tabular text-emerald-400 font-medium">
                    +{activeBuffs.bonusMaxHp} Max HP
                  </div>
                </div>
              )}
            </div>

            {hasAllFourKeys ? (
              <button
                onClick={onAttemptJailbreak}
                className="px-6 py-3 bg-red-600 hover:bg-red-500 text-white font-display font-bold tracking-wide text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-2"
              >
                <KeyRound className="w-4 h-4" />
                Attempt Jailbreak
              </button>
            ) : (
              <button
                onClick={onEnterBroadcast}
                className="px-6 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold tracking-wide text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Enter Broadcast
              </button>
            )}
          </div>
        </div>

        {/* Toilet Pocket-Universe Stash */}
        <div className="lg:col-span-4 bg-[#13161B] border border-[#262D37] p-6 flex flex-col justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-400 font-mono-tabular">
              <span>Toilet Pocket-Universe Stash</span>
              <span>
                {meta.toiletStash.filter((p) => !p.isJailbreakKey).length}/{maxStashSlots} Slots (keys free)
              </span>
            </div>
            <h2 className="font-display text-lg font-bold text-slate-100">
              Spatial Anomaly Storage
            </h2>
            <p className="text-xs text-slate-400">
              Withdraw smuggled organs to eat, or hold all 4 Apex Jailbreak keys in inventory to
              replace standard pre-run options.
            </p>
          </div>

          <div className="space-y-2">
            {meta.toiletStash.length === 0 ? (
              <div className="border border-dashed border-[#2C3440] p-4 text-xs text-slate-500 text-center">
                Stash empty. Survive the 20:00 broadcast buzzer to smuggle 1 unequipped part back.
              </div>
            ) : (
              meta.toiletStash.map((part, idx) => (
                <div
                  key={`${part.id}_${idx}`}
                  className="bg-[#1A1F27] border border-[#2C3440] px-3 py-2 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-100 truncate">
                      {part.name}
                    </div>
                    <div className="text-xs text-slate-400 flex items-center gap-1.5">
                      <span>{ELEMENT_LABELS[part.element].short}</span>
                      <span aria-hidden="true">·</span>
                      <span>{part.isJailbreakKey ? 'Jailbreak Key' : `Slot: ${part.slot}`}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => onWithdrawFromStash(idx)}
                    className="px-2.5 py-1.5 text-xs font-medium bg-[#262D37] hover:bg-[#333C4A] text-slate-200 transition-colors cursor-pointer shrink-0"
                  >
                    Withdraw
                  </button>
                </div>
              ))
            )}
          </div>

          {carriedInventory.length > 0 && (
            <div className="pt-3 border-t border-[#262D37] space-y-2">
              <div className="text-xs text-slate-400">Held in Run Inventory</div>
              {carriedInventory.map((part, idx) => (
                <div
                  key={`held_${part.id}_${idx}`}
                  className="bg-[#182026] border border-amber-500/30 px-3 py-2 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-amber-200 truncate">{part.name}</div>
                    <div className="text-xs text-slate-400">
                      {part.isJailbreakKey ? 'Jailbreak Key Ready' : 'Ready to eat or carry'}
                    </div>
                  </div>
                  {(part.isJailbreakKey ||
                    meta.toiletStash.filter((p) => !p.isJailbreakKey).length < maxStashSlots) && (
                    <button
                      onClick={() => onReturnToStash(idx)}
                      className="px-2.5 py-1.5 text-xs font-medium bg-[#262D37] hover:bg-[#333C4A] text-slate-200 transition-colors cursor-pointer shrink-0"
                    >
                      Stash
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Primary Holding Cell Action Tabs */}
      {hasAllFourKeys ? (
        <div className="bg-[#181316] border border-red-500/40 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-red-400 text-xs font-mono-tabular">
              <ShieldAlert className="w-4 h-4" />
              <span>All 4 Apex Jailbreak Components Assembled</span>
            </div>
            <h2 className="font-display text-xl font-bold text-white">
              Overlord Temporal Security Override Ready
            </h2>
            <p className="text-sm text-slate-300">
              Standard pre-run actions are bypassed. Trigger Attempt Jailbreak above to overload the
              arena barrier and escape live on air.
            </p>
          </div>
          <button
            onClick={onAttemptJailbreak}
            className="px-6 py-3 bg-red-600 hover:bg-red-500 text-white font-display font-bold text-sm transition-colors cursor-pointer shrink-0"
          >
            Attempt Jailbreak
          </button>
        </div>
      ) : (
        <div className="bg-[#13161B] border border-[#262D37]">
          <div className="flex flex-wrap items-center gap-2 p-3 border-b border-[#262D37]">
            <button
              onClick={() => setActiveTab('BESTIARY')}
              className={`px-4 py-2 text-sm font-medium flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'BESTIARY'
                  ? 'bg-[#262D37] text-amber-400'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              1. Update Bestiary
            </button>
            <button
              onClick={() => setActiveTab('RATIONS')}
              className={`px-4 py-2 text-sm font-medium flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'RATIONS'
                  ? 'bg-[#262D37] text-amber-400'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Utensils className="w-4 h-4" />
              2. Eat Rations
            </button>
            <button
              onClick={() => setActiveTab('MEDITATE')}
              className={`px-4 py-2 text-sm font-medium flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'MEDITATE'
                  ? 'bg-[#262D37] text-amber-400'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Brain className="w-4 h-4" />
              3. Meditate
            </button>
          </div>

          <div className="p-6">
            {activeTab === 'BESTIARY' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-bold text-slate-100">
                      Muscle-Memory Bestiary Sketches
                    </h3>
                    <p className="text-sm text-slate-400">
                      {canDoAction('BESTIARY')
                        ? 'Select one unrevealed creature below to decode its directional weak angles and elemental seals for this cycle.'
                        : 'You already committed your Holding Cell action for this cycle.'}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {Object.values(ENEMY_DEFINITIONS).map((enemy) => {
                    const intel = meta.bestiary[enemy.id];
                    const revealed = intel?.weaknessRevealed;
                    return (
                      <div
                        key={enemy.id}
                        className="bg-[#181C23] border border-[#262D37] p-4 flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                            <span>{enemy.era}</span>
                            <span className="font-mono-tabular">
                              {enemy.tier === 3
                                ? 'Apex Boss'
                                : enemy.tier === 2
                                  ? 'Broadcast Star'
                                  : 'Arena Patrol'}
                            </span>
                          </div>
                          <div className="font-display text-base font-bold text-slate-100">
                            {enemy.name}
                          </div>
                          <p className="text-xs text-slate-400 leading-relaxed">
                            {enemy.patrolSummary}
                          </p>
                          {revealed ? (
                            <div className="pt-2 border-t border-[#262D37] space-y-1 text-xs font-mono-tabular">
                              <div className="text-slate-300">
                                Blocks: {enemy.blockedAngles.join(', ') || 'Adaptive'}
                              </div>
                              <div className="text-emerald-400">
                                Sever Angle: {enemy.harvestAngle} ({enemy.weakFacings.join('/')})
                              </div>
                              {enemy.requiredElementForKey && (
                                <div className="text-amber-400">
                                  Jailbreak Seal: {ELEMENT_LABELS[enemy.requiredElementForKey].label}
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="pt-2 border-t border-[#262D37] text-xs text-slate-500">
                              Directional weak angles & seal locked.
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
                          <span className="font-mono-tabular">
                            Kills: {intel?.kills || 0} · Severs: {intel?.severs || 0}
                          </span>
                          {!revealed && actionTaken === 'NONE' && (
                            <button
                              onClick={() => onRevealBestiaryEntry(enemy.id)}
                              className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-medium transition-colors cursor-pointer"
                            >
                              Decode Intel
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === 'RATIONS' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-[#181C23] border border-[#262D37] p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="text-xs text-slate-400">Standard Issue</div>
                    <h3 className="font-display text-lg font-bold text-slate-100">
                      Standard Arena Paste
                    </h3>
                    <p className="text-sm text-slate-400">
                      Bland, lukewarm nutrient slurry. Grants +25 Max HP and +20 Stamina buffer for
                      the broadcast with zero physiological drawbacks.
                    </p>
                  </div>
                  <button
                    disabled={
                      activeBuffs.pasteEaten ||
                      (!canDoAction('RATIONS') && !meta.pillars.dualRationPrep)
                    }
                    onClick={onEatPaste}
                    className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-[#262D37] disabled:text-slate-500 text-white text-sm font-medium transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    {activeBuffs.pasteEaten ? 'Paste Consumed' : 'Eat Standard Paste'}
                  </button>
                </div>

                <div className="bg-[#181C23] border border-[#262D37] p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="text-xs text-slate-400">High-Risk Bio-Mod</div>
                    <h3 className="font-display text-lg font-bold text-slate-100">
                      Eat Smuggled Monster Part
                    </h3>
                    <p className="text-sm text-slate-400">
                      Withdraw an organ from your Toilet Stash first, then consume it here for a
                      potent run mutation paired with a severe handicap.
                    </p>
                  </div>

                  {carriedInventory.filter((p) => !p.isJailbreakKey).length === 0 ? (
                    <div className="text-xs text-slate-500 border border-dashed border-[#2C3440] p-3">
                      No edible monster parts in run inventory. Withdraw one from your Toilet Stash
                      above.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {carriedInventory.map((part, idx) =>
                        part.isJailbreakKey ? null : (
                          <div
                            key={`eat_${part.id}_${idx}`}
                            className="bg-[#13161B] border border-[#2C3440] p-3 flex items-center justify-between gap-3"
                          >
                            <div className="text-xs space-y-0.5">
                              <div className="font-medium text-slate-100">{part.name}</div>
                              <div className="text-emerald-400">Buff: {part.rationBuff}</div>
                              <div className="text-red-400">Handicap: {part.rationHandicap}</div>
                            </div>
                            <button
                              disabled={
                                Boolean(activeBuffs.smuggledPartId) ||
                                (!canDoAction('RATIONS') && !meta.pillars.dualRationPrep)
                              }
                              onClick={() => onEatSmuggledPart(idx)}
                              className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 disabled:bg-[#262D37] disabled:text-slate-500 text-slate-950 text-xs font-semibold transition-colors cursor-pointer shrink-0 disabled:cursor-not-allowed"
                            >
                              Consume
                            </button>
                          </div>
                        )
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'MEDITATE' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-bold text-slate-100">
                      Permanent Meditation Pillars
                    </h3>
                    <p className="text-sm text-slate-400">
                      Spend Memory Shards on permanent temporal resistance and anatomical recall.
                    </p>
                  </div>
                  <div className="font-mono-tabular text-sm text-amber-400 font-semibold">
                    Available: {meta.memoryShards} Shards
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                  {PILLAR_DEFS.map((group) => (
                    <div
                      key={group.pillar}
                      className="bg-[#181C23] border border-[#262D37] p-4 space-y-3"
                    >
                      <h4 className="font-display text-base font-bold text-slate-100 border-b border-[#262D37] pb-2">
                        {group.pillar}
                      </h4>
                      <div className="space-y-3">
                        {group.items.map((item) => {
                          const owned = meta.pillars[item.key];
                          const affordable = meta.memoryShards >= item.cost;
                          const allowed = canDoAction('MEDITATE');
                          return (
                            <div key={item.key} className="space-y-1.5 pb-3 border-b border-[#262D37]/60 last:border-b-0 last:pb-0">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-sm font-medium text-slate-100">
                                  {item.name}
                                </span>
                                <span className="font-mono-tabular text-xs text-amber-400">
                                  {owned ? 'Unlocked' : `${item.cost} Shards`}
                                </span>
                              </div>
                              <p className="text-xs text-slate-400 leading-relaxed">
                                {item.effect}
                              </p>
                              {!owned && (
                                <button
                                  disabled={!affordable || !allowed}
                                  onClick={() => onBuyPillar(item.key, item.cost)}
                                  className="w-full py-1.5 text-xs font-medium bg-[#262D37] hover:bg-amber-500 hover:text-slate-950 disabled:opacity-45 disabled:hover:bg-[#262D37] disabled:hover:text-slate-400 text-slate-200 transition-colors cursor-pointer disabled:cursor-not-allowed"
                                >
                                  {!allowed
                                    ? 'Focus Spent This Cycle'
                                    : affordable
                                      ? 'Unlock Pillar'
                                      : 'Insufficient Shards'}
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
