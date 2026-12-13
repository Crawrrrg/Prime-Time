import React from 'react';
import { ArrowRight, Award, CheckCircle2, KeyRound, Package, Skull, XCircle } from 'lucide-react';
import { ELEMENT_LABELS } from '../data/gameData';
import { CombatVictorySummary } from '../types/game';

interface CombatVictoryScreenProps {
  summary: CombatVictorySummary;
  onContinue: () => void;
}

export const CombatVictoryScreen: React.FC<CombatVictoryScreenProps> = ({
  summary,
  onContinue,
}) => {
  const organPct = Math.max(0, Math.round(summary.organIntegrity));
  const ruinedByAngle = summary.organIntegrity >= 30 && !summary.organPreserved;

  return (
    <div className="mx-auto max-w-[780px] px-6 py-10">
      <div className="bg-[#13161B] border border-emerald-500/40 p-7 sm:p-8 space-y-6">
        {/* Victory Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#262D37] pb-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-mono-tabular text-emerald-400">
              <Award className="w-4 h-4" />
              <span>
                {summary.isMiniBoss
                  ? 'Commercial Break Elite Eliminated'
                  : summary.enemyTier === 3
                    ? 'Tier-3 Apex Boss Eliminated'
                    : 'Adrenaline Snap Victory'}
              </span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
              {summary.enemyName} Defeated
            </h1>
            <div className="text-xs font-mono-tabular text-slate-400">
              {summary.enemyEra} · Final Blow: {summary.finishingAngle} (
              {ELEMENT_LABELS[summary.finishingElement].short}) · Facing: {summary.finishingFacing}
            </div>
          </div>

          <div className="bg-[#0B0D10] border border-[#262D37] px-4 py-2.5 text-right font-mono-tabular">
            <div className="text-[11px] text-slate-400">Organ Integrity</div>
            <div
              className={`text-lg font-bold ${
                summary.organPreserved ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              {organPct}% {summary.organPreserved ? 'SEVERED' : 'RUINED'}
            </div>
          </div>
        </div>

        {/* Organ Harvest Status Banner */}
        {summary.organPreserved ? (
          <div className="bg-[#101C18] border border-emerald-500/40 p-4 flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div className="space-y-1 text-sm">
              <div className="font-display font-bold text-emerald-300">
                Clean Surgical Sever — Bestiary Intel Decoded
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Finished on the {summary.harvestAngle} harvest angle with {organPct}% organ
                integrity preserved. Salvaged anatomy added to your run inventory for overworld
                grafting.
              </p>
            </div>
          </div>
        ) : (
          <div className="bg-[#1B1315] border border-red-500/35 p-4 flex items-start gap-3">
            <XCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div className="space-y-1 text-sm">
              <div className="font-display font-bold text-red-300">
                Organ Ruined — No Monster Part Salvaged
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {ruinedByAngle
                  ? `You killed the target with a ${summary.finishingAngle} strike instead of its ${summary.harvestAngle} harvest angle, destroying the salvageable limb.`
                  : `Organ Integrity dropped to ${organPct}% (below 30% threshold) from blocked or off-angle hits.`}
              </p>
            </div>
          </div>
        )}

        {/* Salvaged Parts & Drops */}
        {(summary.droppedPart || summary.droppedKey || summary.miniBossToolName) && (
          <div className="space-y-2.5">
            <div className="text-xs font-mono-tabular text-slate-400 uppercase tracking-wider">
              Spoils Acquired
            </div>

            {summary.droppedPart && (
              <div className="bg-[#181C23] border border-[#2C3440] p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4 text-amber-400" />
                    <span className="font-display font-bold text-slate-100">
                      {summary.droppedPart.name}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">{summary.droppedPart.description}</p>
                </div>
                <div className="text-right font-mono-tabular text-xs shrink-0">
                  <div className="text-amber-400 font-semibold">
                    Slot: {summary.droppedPart.slot}
                  </div>
                  <div className="text-slate-300">
                    {ELEMENT_LABELS[summary.droppedPart.element].short} · +
                    {summary.droppedPart.bonusDamage} DMG
                  </div>
                </div>
              </div>
            )}

            {summary.droppedKey && (
              <div className="bg-[#1B1810] border border-amber-500/50 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-amber-400" />
                    <span className="font-display font-bold text-amber-300">
                      Jailbreak Key: {summary.droppedKey.name}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">{summary.droppedKey.description}</p>
                </div>
                <div className="text-xs font-mono-tabular text-amber-400 font-semibold shrink-0">
                  Smuggle at 00:00
                </div>
              </div>
            )}

            {summary.miniBossToolName && (
              <div className="bg-[#121B22] border border-sky-500/40 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="font-display font-bold text-sky-300 text-sm">
                    Platinum Sponsor Crate Unlocked
                  </div>
                  <div className="text-xs text-slate-300">
                    +{summary.miniBossHeal} Vitality restored · Field Tool added:{' '}
                    <span className="text-sky-200 font-medium">{summary.miniBossToolName}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {summary.hasJailbreakDrop && !summary.droppedKey && (
          <div className="bg-[#181C23] border border-[#2C3440] p-3.5 flex items-center gap-2.5 text-xs text-slate-400">
            <Skull className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              {!summary.sealBroken
                ? 'Apex Jailbreak Key stayed locked: its elemental seal was not shattered on the harvest angle before defeat.'
                : 'Apex Jailbreak Key was destroyed because the organ was not severed cleanly.'}
            </span>
          </div>
        )}

        {/* XP, Wisdom & Memory Shards */}
        <div className="grid grid-cols-3 gap-4 pt-4 border-t border-[#262D37] text-sm">
          <div>
            <div className="text-xs text-slate-400">Combat XP</div>
            <div className="font-mono-tabular text-xl font-bold text-slate-100">
              +{summary.xpGain} XP
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Wisdom Level</div>
            <div className="font-mono-tabular text-xl font-bold text-emerald-400">
              Lv.{summary.newWisdom}
              {summary.wisdomLeveledUp ? ' (UP!)' : ''}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Memory Shards</div>
            <div className="font-mono-tabular text-xl font-bold text-amber-400">
              +{summary.shardGain}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <div className="text-xs text-slate-500 font-mono-tabular">
            Press Enter or Space to resume arena patrol
          </div>
          <button
            onClick={onContinue}
            className="px-6 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm transition-colors cursor-pointer flex items-center gap-2"
          >
            Continue Broadcast
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
