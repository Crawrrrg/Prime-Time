import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Wrench } from 'lucide-react';
import { GraftSession } from '../types/game';

export type ExplorationMoveAction =
  | 'FWD'
  | 'BACK'
  | 'TURN_L'
  | 'TURN_R'
  | 'STRAFE_L'
  | 'STRAFE_R';

interface ExplorationOverlayProps {
  biomeName: string;
  graftSession: GraftSession | null;
  paused: boolean;
  onMove: (action: ExplorationMoveAction) => void;
  onAdvanceGraftTurn: () => void;
  onCancelGraft: () => void;
}

export const ExplorationOverlay: React.FC<ExplorationOverlayProps> = ({
  biomeName,
  graftSession,
  paused,
  onMove,
  onAdvanceGraftTurn,
  onCancelGraft,
}) => {
  const stickRef = useRef<HTMLDivElement | null>(null);
  const [stickOffset, setStickOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const activeDirRef = useRef<'NONE' | 'FWD' | 'BACK' | 'TURN_L' | 'TURN_R'>('NONE');
  const repeatTimerRef = useRef<number | null>(null);
  const onMoveRef = useRef(onMove);
  onMoveRef.current = onMove;

  const disabled = Boolean(graftSession) || paused;

  const stopRepeat = () => {
    if (repeatTimerRef.current !== null) {
      window.clearInterval(repeatTimerRef.current);
      repeatTimerRef.current = null;
    }
  };

  const resetStick = () => {
    stopRepeat();
    activeDirRef.current = 'NONE';
    setStickOffset({ x: 0, y: 0 });
  };

  useEffect(() => {
    if (disabled) {
      resetStick();
    }
    return () => stopRepeat();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [disabled]);

  const handleStickPointer = (clientX: number, clientY: number) => {
    if (disabled) return;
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

    const threshold = 11;
    if (dist < threshold) {
      stopRepeat();
      activeDirRef.current = 'NONE';
      return;
    }

    let dir: 'FWD' | 'BACK' | 'TURN_L' | 'TURN_R';
    if (Math.abs(dy) >= Math.abs(dx)) {
      dir = dy < 0 ? 'FWD' : 'BACK';
    } else {
      dir = dx < 0 ? 'TURN_L' : 'TURN_R';
    }

    if (activeDirRef.current !== dir) {
      activeDirRef.current = dir;
      stopRepeat();
      onMoveRef.current(dir);
      repeatTimerRef.current = window.setInterval(() => {
        onMoveRef.current(dir);
      }, 250);
    }
  };

  return (
    <div className="absolute inset-0 z-20 pointer-events-none flex flex-col justify-between p-2.5 sm:p-4">
      {/* Top-Left: Biome Sector Badge (Top-Right holds Minimap Overlay) */}
      <div className="flex items-start justify-start">
        <div className="bg-[#0B0D10]/78 backdrop-blur-[2px] border border-[#2C3440]/85 px-3 py-1.5">
          <div className="font-display text-xs sm:text-sm font-bold text-slate-100">
            {biomeName}
          </div>
        </div>
      </div>

      {/* Bottom Overlay: Left Walk/Turn Joystick + Center Graft Alert + Right Strafe Buttons */}
      <div className="flex items-end justify-between gap-2">
        {/* Left: Virtual Walk & Turn Joystick */}
        <div className="pointer-events-auto flex flex-col items-center gap-1.5">
          <div
            ref={stickRef}
            onPointerDown={(e) => {
              if (disabled) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              handleStickPointer(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (disabled) return;
              if (e.buttons === 0 && e.pointerType === 'mouse') return;
              handleStickPointer(e.clientX, e.clientY);
            }}
            onPointerUp={resetStick}
            onPointerCancel={resetStick}
            className={`relative w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[#0B0D10]/70 border-2 border-[#333C4A]/90 backdrop-blur-[2px] touch-none select-none flex items-center justify-center ${
              disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-grab active:cursor-grabbing'
            }`}
            title="Push Up/Down to Step, Left/Right to Turn"
          >
            <span className="absolute top-1 text-[10px] font-mono-tabular text-amber-400/90 pointer-events-none">
              ▲
            </span>
            <span className="absolute bottom-1 text-[10px] font-mono-tabular text-slate-400 pointer-events-none">
              ▼
            </span>
            <span className="absolute left-1.5 text-[10px] font-mono-tabular text-slate-300/85 pointer-events-none">
              ◀
            </span>
            <span className="absolute right-1.5 text-[10px] font-mono-tabular text-slate-300/85 pointer-events-none">
              ▶
            </span>

            <div
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-full border-2 bg-[#1C2129]/95 border-amber-400/85 transition-transform duration-75 pointer-events-none flex items-center justify-center"
              style={{
                transform: `translate(${stickOffset.x}px, ${stickOffset.y}px)`,
              }}
            >
              <div className="w-3 h-3 rounded-full bg-white/75" />
            </div>
          </div>
          <span className="text-[10px] font-mono-tabular text-slate-300 bg-[#0B0D10]/70 px-2 py-0.5 border border-[#262D37]/80">
            Step / Turn
          </span>
        </div>

        {/* Center: Active Floor Graft Controls (if kneeling) */}
        {graftSession && (
          <div className="pointer-events-auto bg-[#0B0D10]/88 backdrop-blur-[2px] border border-amber-500/60 px-3 py-2 flex flex-wrap items-center justify-center gap-2.5">
            <div className="flex items-center gap-1.5 text-xs text-amber-300 font-medium">
              <Wrench className="w-3.5 h-3.5" />
              <span>
                {graftSession.part.name} ({graftSession.turnsRemaining} turns left)
              </span>
            </div>
            <button
              onClick={onAdvanceGraftTurn}
              className="px-3 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors cursor-pointer"
            >
              Turn Wrench
            </button>
            <button
              onClick={onCancelGraft}
              className="px-2.5 py-1 bg-[#262D37] hover:bg-[#333C4A] text-slate-300 text-xs transition-colors cursor-pointer"
            >
              Abort
            </button>
          </div>
        )}

        {/* Right: Strafe Left / Right Buttons */}
        <div className="pointer-events-auto flex flex-col items-center gap-1.5">
          <div className="flex items-center gap-2">
            <button
              disabled={disabled}
              onClick={() => onMove('STRAFE_L')}
              aria-label="Strafe Left"
              className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#0B0D10]/80 hover:bg-[#1C2129] active:scale-95 disabled:opacity-40 border-2 border-[#333C4A] flex items-center justify-center transition-all cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-slate-100" />
            </button>
            <button
              disabled={disabled}
              onClick={() => onMove('STRAFE_R')}
              aria-label="Strafe Right"
              className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#0B0D10]/80 hover:bg-[#1C2129] active:scale-95 disabled:opacity-40 border-2 border-[#333C4A] flex items-center justify-center transition-all cursor-pointer"
            >
              <ArrowRight className="w-4 h-4 text-slate-100" />
            </button>
          </div>
          <span className="text-[10px] font-mono-tabular text-slate-300 bg-[#0B0D10]/70 px-2 py-0.5 border border-[#262D37]/80">
            Strafe
          </span>
        </div>
      </div>
    </div>
  );
};
