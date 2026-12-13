import React, { useState } from 'react';
import { KeyRound, Radio } from 'lucide-react';

interface JailbreakSequenceProps {
  totalRuns: number;
  onFinishEscape: () => void;
}

const BREAKOUT_STAGES = [
  {
    keyName: 'Master Override Key-Fob',
    source: 'The Iron Butcher (Brutalist Slaughterhouse)',
    actionLabel: 'Unlock Service Hatch',
    broadcastLine:
      'HOST: "Wait—why is Contestant #404 opening the Slaughterhouse maintenance hatch?! Producers, cut camera three!"',
    detail:
      'The bloody key-fob snaps the hydraulic deadbolt open behind the meat-hook gantry, bypassing the arena perimeter.',
  },
  {
    keyName: 'Bio-Lock Bypass Gland',
    source: 'Alpha Rex-09 (Cretaceous Bio-Dome)',
    actionLabel: 'Spoof Biometric Lift',
    broadcastLine:
      'OVERLORD PRODUCER: "Impossible! The broadcast lift just read an Alpha Rex genetic signature—lock down the executive corridor!"',
    detail:
      'Pressing the severed Bio-Lock gland against the retinal-DNA plate tricks the Overlord studio lift into ascending.',
  },
  {
    keyName: 'Capacitor Surge Core',
    source: 'Dreadnought Kaiser-Shell (1918 Verdun Trench)',
    actionLabel: 'Overload Temporal Gate',
    broadcastLine:
      'HOST: "Folks, we are experiencing—uh—technical lightning?! The 1918 containment gate just blew off its hinges live on Prime Time!"',
    detail:
      'Arcing shock energy surges through the studio bulkhead, frying the Time Masters’ daily memory-wipe relay.',
  },
  {
    keyName: 'Temporal Phase-Injector',
    source: 'Null-Spitter Matriarch (24th-C. Colony Lab)',
    actionLabel: 'Breach Fluid Timeline',
    broadcastLine:
      'OVERLORD COUNCIL: "STOP THEM! THEY’RE MOVING BETWEEN FRAMES! DO NOT LET #404 INTO THE BROADCAST BOOTH—"',
    detail:
      'You inject the phase catalyst into your Frankenstein weapon—bridging your frozen step-grid perception directly into the Overlords’ fluid timeline and slipping out into the studio catwalks.',
  },
];

export const JailbreakSequence: React.FC<JailbreakSequenceProps> = ({
  totalRuns,
  onFinishEscape,
}) => {
  const [stageIdx, setStageIdx] = useState(0);
  const completed = stageIdx >= BREAKOUT_STAGES.length;
  const stage = BREAKOUT_STAGES[Math.min(stageIdx, BREAKOUT_STAGES.length - 1)];

  return (
    <div className="mx-auto max-w-[920px] px-6 py-12">
      <div className="bg-[#13161B] border border-red-500/40 p-8 space-y-6">
        <div className="flex items-center justify-between text-xs font-mono-tabular text-red-400">
          <span className="flex items-center gap-2">
            <Radio className="w-4 h-4" />
            Unscheduled Signal Hijack
          </span>
          <span>Stage {Math.min(stageIdx + 1, 4)} / 4</span>
        </div>

        {!completed ? (
          <div className="space-y-6">
            <div className="space-y-2">
              <div className="text-xs text-slate-400 font-mono-tabular">
                Component Deployed: {stage.keyName} · {stage.source}
              </div>
              <h1 className="font-display text-3xl font-bold text-white text-balance">
                Protocol: Temporal Barrier Breach
              </h1>
            </div>

            <div className="bg-[#0B0D10] border border-[#262D37] p-5 space-y-3">
              <div className="text-xs text-amber-400 font-mono-tabular">Live Studio PA Feed</div>
              <p className="text-base text-slate-100 leading-relaxed">{stage.broadcastLine}</p>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">{stage.detail}</p>

            <div className="flex items-center justify-between pt-2">
              <div className="flex gap-2">
                {BREAKOUT_STAGES.map((s, i) => (
                  <div
                    key={s.keyName}
                    className={`h-1.5 w-12 ${
                      i < stageIdx
                        ? 'bg-emerald-500'
                        : i === stageIdx
                          ? 'bg-amber-500'
                          : 'bg-[#262D37]'
                    }`}
                  />
                ))}
              </div>

              <button
                onClick={() => setStageIdx((s) => s + 1)}
                className="px-6 py-3 bg-red-600 hover:bg-red-500 text-white font-display font-bold text-sm transition-colors cursor-pointer flex items-center gap-2"
              >
                <KeyRound className="w-4 h-4" />
                {stage.actionLabel}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="space-y-2">
              <div className="text-xs text-emerald-400 font-mono-tabular">
                Broadcast Signal Severed · Contestant #404 Escaped
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-white text-balance">
                Jailbreak Complete — Off The Air
              </h1>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">
              The Time Master Overlords scramble across dead control-room monitors as the studio
              lights blow out. Somewhere beyond the backstage temporal corridor, alarms echo across
              a thousand syndicated timelines—and you still have your Frankenstein weapon in hand.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-2 border-t border-[#262D37] text-sm">
              <div>
                <div className="text-xs text-slate-400">Broadcasts Survived</div>
                <div className="font-mono-tabular text-lg font-bold text-slate-100">{totalRuns}</div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Apex Keys Used</div>
                <div className="font-mono-tabular text-lg font-bold text-emerald-400">4 / 4</div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Outcome</div>
                <div className="font-mono-tabular text-lg font-bold text-amber-400">
                  Sequel Hook Unlocked
                </div>
              </div>
            </div>

            <button
              onClick={onFinishEscape}
              className="px-6 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm transition-colors cursor-pointer"
            >
              Return to Holding Cell (New Cycle)
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
