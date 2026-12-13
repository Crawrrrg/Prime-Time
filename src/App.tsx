import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Download,
  Pause,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { CombatOverlay } from './components/CombatOverlay';
import { CombatVictoryScreen } from './components/CombatVictoryScreen';
import { ExplorationOverlay } from './components/ExplorationOverlay';
import { HoldingCell } from './components/HoldingCell';
import { JailbreakSequence } from './components/JailbreakSequence';
import { MiniMap } from './components/MiniMap';
import { PauseMenuModal } from './components/PauseMenuModal';
import {
  BIOME_META,
  ENEMY_DEFINITIONS,
  INITIAL_META,
  MONSTER_PARTS,
  getHostQuip,
} from './data/gameData';
import {
  ActiveRunBuffs,
  BroadcastLogEntry,
  CardinalDir,
  CombatState,
  CombatVictorySummary,
  CrowdMood,
  FieldToolItem,
  GamePhase,
  GraftSession,
  GridEnemy,
  GridTile,
  MeditationPillars,
  MetaProgression,
  MonsterPart,
  SponsorDroneVisual,
  SwingAngle,
  WeaponSlotId,
  WeaponState,
} from './types/game';
import { sfx } from './utils/audio';
import {
  DIR_VECTORS,
  advanceEnemies,
  generateArena,
  isWalkable,
  revealAround,
} from './utils/dungeon';
import { renderFirstPersonDungeon, renderPunchOutCombat } from './utils/renderer';

const STORAGE_KEY = 'pttm_meta_v1';
const CARRIED_STORAGE_KEY = 'pttm_carried_v1';

const DEFAULT_BUFFS: ActiveRunBuffs = {
  pasteEaten: false,
  smuggledPartId: null,
  bonusMaxHp: 0,
  bonusMaxStamina: 0,
  extraStartingWisdom: 0,
  freeStepEvery3: false,
  craftingTurnDelta: 0,
  dodgeRecoveryPenaltyMs: 0,
  bareFistCorrosive: false,
  healingMultiplier: 1,
  highlightWeakAngles: false,
  crtStaticOnHit: false,
  freezeClockWhileCrafting: false,
  missedSwingStaminaPenalty: 0,
};

const EMPTY_WEAPON: WeaponState = {
  top: null,
  bottom: null,
  left: null,
  right: null,
  core: null,
};

function loadMeta(): MetaProgression {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_META;
    const parsed = JSON.parse(raw) as MetaProgression;
    return {
      ...INITIAL_META,
      ...parsed,
      pillars: { ...INITIAL_META.pillars, ...parsed.pillars },
      bestiary: { ...INITIAL_META.bestiary, ...parsed.bestiary },
      toiletStash: Array.isArray(parsed.toiletStash) ? parsed.toiletStash : [],
    };
  } catch {
    return INITIAL_META;
  }
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export default function App() {
  const [meta, setMeta] = useState<MetaProgression>(() => loadMeta());
  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [muted, setMuted] = useState(false);

  // Holding Cell pre-run state
  const [cellActionTaken, setCellActionTaken] = useState<'NONE' | 'BESTIARY' | 'RATIONS' | 'MEDITATE'>('NONE');
  const [carriedParts, setCarriedParts] = useState<MonsterPart[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(CARRIED_STORAGE_KEY) || '[]');
    } catch {
      return [];
    }
  });
  const [activeBuffs, setActiveBuffs] = useState<ActiveRunBuffs>(DEFAULT_BUFFS);

  // Active Broadcast Run State
  const [grid, setGrid] = useState<GridTile[][]>([]);
  const [enemies, setEnemies] = useState<GridEnemy[]>([]);
  const [playerX, setPlayerX] = useState(10);
  const [playerY, setPlayerY] = useState(10);
  const [playerDir, setPlayerDir] = useState<CardinalDir>(0);
  const [hp, setHp] = useState(100);
  const [maxHp, setMaxHp] = useState(100);
  const [stamina, setStamina] = useState(100);
  const [maxStamina, setMaxStamina] = useState(100);
  const [xp, setXp] = useState(0);
  const [wisdom, setWisdom] = useState(1);
  const [weapon, setWeapon] = useState<WeaponState>(EMPTY_WEAPON);
  const [fieldTools, setFieldTools] = useState<FieldToolItem[]>([]);
  const [graftSession, setGraftSession] = useState<GraftSession | null>(null);

  const [broadcastSeconds, setBroadcastSeconds] = useState(1200);
  const [overtimeLevel, setOvertimeLevel] = useState(0);
  const [stepsTaken, setStepsTaken] = useState(0);
  const [commercialFlags, setCommercialFlags] = useState({ c15: false, c10: false, c05: false });
  const [crowdMood, setCrowdMood] = useState<CrowdMood>('HYPED');
  const [runShardsEarned, setRunShardsEarned] = useState(0);
  const [runKills, setRunKills] = useState(0);
  const [runSevers, setRunSevers] = useState(0);
  const [hostLog, setHostLog] = useState<BroadcastLogEntry[]>([]);
  const [droneVisual, setDroneVisual] = useState<SponsorDroneVisual>({
    active: false,
    x: 0.1,
    y: 0.25,
    label: '',
    timerMs: 0,
  });
  const [crtStaticUntilMs, setCrtStaticUntilMs] = useState(0);

  const [combat, setCombat] = useState<CombatState | null>(null);
  const [combatVictory, setCombatVictory] = useState<CombatVictorySummary | null>(null);
  const [paused, setPaused] = useState(false);
  const [deathReason, setDeathReason] = useState('');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Persist meta progression
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(meta));
    } catch {
      // Ignore storage quota issues
    }
  }, [meta]);

  // Persist carried parts while in Holding Cell
  useEffect(() => {
    if (phase === 'TITLE') return;
    try {
      if (phase === 'HOLDING_CELL') {
        localStorage.setItem(CARRIED_STORAGE_KEY, JSON.stringify(carriedParts));
      } else {
        localStorage.removeItem(CARRIED_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota issues
    }
  }, [phase, carriedParts]);

  const toggleMute = () => {
    sfx.muted = !muted;
    setMuted(!muted);
  };

  const pushHostLine = useCallback(
    (
      event: Parameters<typeof getHostQuip>[0] | 'CUSTOM',
      moodOverride?: CrowdMood,
      customText?: string
    ) => {
      const m = moodOverride || crowdMood;
      const text =
        event === 'CUSTOM' && customText
          ? customText
          : getHostQuip(event as Parameters<typeof getHostQuip>[0], m);
      setHostLog((prev) => [
        {
          id: `${Date.now()}_${Math.random()}`,
          text,
          mood: m,
          timestamp: formatClock(broadcastSeconds),
        },
        ...prev.slice(0, 7),
      ]);
    },
    [broadcastSeconds, crowdMood]
  );

  // Holding Cell Actions
  const resetHoldingCellCycle = useCallback(() => {
    setCellActionTaken('NONE');
    setActiveBuffs(DEFAULT_BUFFS);
  }, []);

  const handleWithdrawFromStash = (idx: number) => {
    const part = meta.toiletStash[idx];
    if (!part) return;
    setMeta((prev) => ({
      ...prev,
      toiletStash: prev.toiletStash.filter((_, i) => i !== idx),
    }));
    setCarriedParts((prev) => [...prev, part]);
  };

  const handleReturnToStash = (idx: number) => {
    const maxSlots = meta.pillars.pocketExpansion ? 4 : 2;
    const part = carriedParts[idx];
    if (!part) return;
    if (!part.isJailbreakKey && meta.toiletStash.filter((p) => !p.isJailbreakKey).length >= maxSlots) {
      return;
    }
    setCarriedParts((prev) => prev.filter((_, i) => i !== idx));
    setMeta((prev) => ({
      ...prev,
      toiletStash: [...prev.toiletStash, part],
    }));
  };

  const handleRevealBestiary = (enemyId: string) => {
    if (cellActionTaken !== 'NONE') return;
    setMeta((prev) => ({
      ...prev,
      bestiary: {
        ...prev.bestiary,
        [enemyId]: {
          ...(prev.bestiary[enemyId] || {
            encountered: true,
            kills: 0,
            severs: 0,
            weaknessRevealed: false,
            partHarvested: false,
          }),
          encountered: true,
          weaknessRevealed: true,
        },
      },
    }));
    setCellActionTaken('BESTIARY');
  };

  const handleEatPaste = () => {
    if (activeBuffs.pasteEaten) return;
    if (cellActionTaken !== 'NONE' && !(cellActionTaken === 'RATIONS' && meta.pillars.dualRationPrep)) {
      return;
    }
    setActiveBuffs((prev) => ({
      ...prev,
      pasteEaten: true,
      bonusMaxHp: prev.bonusMaxHp + 25,
      bonusMaxStamina: prev.bonusMaxStamina + 20,
    }));
    setCellActionTaken('RATIONS');
  };

  const handleEatSmuggledPart = (invIndex: number) => {
    const part = carriedParts[invIndex];
    if (!part || part.isJailbreakKey || activeBuffs.smuggledPartId) return;
    if (cellActionTaken !== 'NONE' && !(cellActionTaken === 'RATIONS' && meta.pillars.dualRationPrep)) {
      return;
    }
    const half = meta.pillars.toxinTolerance ? 0.5 : 1;
    setCarriedParts((prev) => prev.filter((_, i) => i !== invIndex));
    setActiveBuffs((prev) => {
      const next = { ...prev, smuggledPartId: part.id };
      if (part.id === 'serrated_tail_whip') {
        next.freeStepEvery3 = true;
        next.craftingTurnDelta += meta.pillars.toxinTolerance ? 1 : 2;
      } else if (part.id === 'piston_maul') {
        next.extraStartingWisdom += 1;
        next.dodgeRecoveryPenaltyMs += Math.round(250 * half);
      } else if (part.id === 'acid_gland') {
        next.bareFistCorrosive = true;
        next.healingMultiplier = meta.pillars.toxinTolerance ? 0.85 : 0.7;
      } else if (part.id === 'arc_capacitor') {
        next.highlightWeakAngles = true;
        next.crtStaticOnHit = true;
      } else if (part.id === 'chrono_shard') {
        next.freezeClockWhileCrafting = true;
        next.missedSwingStaminaPenalty = Math.round(12 * half);
      }
      return next;
    });
    setCellActionTaken('RATIONS');
  };

  const handleBuyPillar = (key: keyof MeditationPillars, cost: number) => {
    if (meta.memoryShards < cost || meta.pillars[key]) return;
    if (cellActionTaken !== 'NONE' && cellActionTaken !== 'MEDITATE') return;
    setMeta((prev) => ({
      ...prev,
      memoryShards: prev.memoryShards - cost,
      pillars: { ...prev.pillars, [key]: true },
    }));
    setCellActionTaken('MEDITATE');
  };

  // Start Broadcast Run
  const startBroadcastRun = () => {
    const { grid: newGrid, enemies: newEnemies } = generateArena(meta.pillars.sponsorHack, 0);
    const startMaxHp = 100 + activeBuffs.bonusMaxHp;
    const startMaxStam = 100 + activeBuffs.bonusMaxStamina;
    const startWis = 1 + (meta.pillars.muscleMemoryGrip ? 1 : 0) + activeBuffs.extraStartingWisdom;

    setGrid(newGrid);
    setEnemies(newEnemies);
    setPlayerX(10);
    setPlayerY(10);
    setPlayerDir(0);
    setMaxHp(startMaxHp);
    setHp(startMaxHp);
    setMaxStamina(startMaxStam);
    setStamina(startMaxStam);
    setXp(0);
    setWisdom(startWis);
    setWeapon(EMPTY_WEAPON);
    setFieldTools([]);
    setGraftSession(null);
    setBroadcastSeconds(1200);
    setOvertimeLevel(0);
    setStepsTaken(0);
    setCommercialFlags({ c15: false, c10: false, c05: false });
    setCrowdMood('HYPED');
    setRunShardsEarned(0);
    setRunKills(0);
    setRunSevers(0);
    setCombat(null);
    setCombatVictory(null);
    setPaused(false);
    setHostLog([
      {
        id: 'init',
        text: getHostQuip('START', 'HYPED'),
        mood: 'HYPED',
        timestamp: '20:00',
      },
    ]);
    setPhase('EXPLORING');
    sfx.buzzer();
  };

  const maxUnlockedSlots = Math.min(5, wisdom + 1); // Wis 1 = 2 slots, Wis 4+ = 5 slots

  const triggerEncounter = useCallback(
    (enemy: GridEnemy, weaponless: boolean) => {
      const def = ENEMY_DEFINITIONS[enemy.defId];
      if (!def) return;
      sfx.siren();
      setMeta((prev) => ({
        ...prev,
        bestiary: {
          ...prev.bestiary,
          [def.id]: {
            ...(prev.bestiary[def.id] || {
              encountered: true,
              kills: 0,
              severs: 0,
              weaknessRevealed: false,
              partHarvested: false,
            }),
            encountered: true,
          },
        },
      }));

      if (weaponless) {
        setCrowdMood('LAUGHING');
        pushHostLine('AMBUSH', 'LAUGHING');
      } else {
        pushHostLine(
          'CUSTOM',
          crowdMood,
          `ADRENALINE SNAP! Contestant #404 locks eyes with ${def.name}!`
        );
      }

      setCombat({
        enemyUid: enemy.uid,
        def,
        enemyHp: enemy.hp,
        enemyMaxHp: enemy.maxHp,
        organIntegrity: enemy.organIntegrity ?? 100,
        sealBroken: enemy.sealBroken || def.tier < 3,
        facing: 'FRONT',
        facingTimerMs: 0,
        enemyPhase: 'IDLE',
        enemyPhaseTimerMs: 900,
        enemyAttackAngle: def.weakAngles[0] || 'LEFT',
        playerDodgeDir: 'NONE',
        playerDodgeTimerMs: 0,
        playerGuarding: false,
        playerActionLockMs: 0,
        lastSwingAngle: null,
        lastSwingTimestamp: 0,
        lastHitResult: weaponless
          ? 'AMBUSHED MID-GRAFT! Weaponless—bare fists & bone shiv only!'
          : 'Read the directional guard & telegraph. Dodge to expose Side/Back!',
        consecutiveSameAngle: 0,
        openHits: 0,
        weaponless,
        scannerActive: false,
        bleedStacks: 0,
        acidStacks: 0,
        hitFlashMs: 0,
        playerHitFlashMs: 0,
        isMiniBoss: Boolean(enemy.isMiniBoss),
      });
      setPaused(false);
      setPhase('COMBAT');
    },
    [crowdMood, pushHostLine]
  );

  // Time & Commercial Break Handler
  const advanceBroadcastClock = useCallback(
    (secondsBurned: number, currentGrid: GridTile[][], currentEnemies: GridEnemy[], px: number, py: number) => {
      const nextSec = Math.max(0, broadcastSeconds - secondsBurned);
      setBroadcastSeconds(nextSec);

      // Check Commercial Breaks at 15:00 (900), 10:00 (600), 05:00 (300)
      const checkBreak = (threshold: number, flagKey: 'c15' | 'c10' | 'c05') => {
        if (!commercialFlags[flagKey] && nextSec <= threshold && nextSec > 0) {
          setCommercialFlags((prev) => ({ ...prev, [flagKey]: true }));
          sfx.siren();
          pushHostLine('COMMERCIAL', 'HYPED');
          // Spawn a Commercial Break Mini-Boss adjacent or at ring
          const elite: GridEnemy = {
            uid: `mini_${Date.now()}`,
            defId: 'primordial_gladiatrix',
            x: px,
            y: py,
            dir: 2,
            hp: 115 + overtimeLevel * 25,
            maxHp: 115 + overtimeLevel * 25,
            alerted: true,
            stepCounter: 0,
            isMiniBoss: true,
          };
          triggerEncounter(elite, Boolean(graftSession));
          return true;
        }
        return false;
      };

      if (checkBreak(900, 'c15') || checkBreak(600, 'c10') || checkBreak(300, 'c05')) {
        return;
      }

      if (nextSec <= 0) {
        sfx.buzzer();
        pushHostLine('BUZZER', 'GOING_WILD');
        setPaused(false);
        setPhase('BUZZER_SMUGGLE');
      } else if (currentGrid.length > 0 && currentEnemies.length === 0) {
        // Safety check
      }
    },
    [broadcastSeconds, commercialFlags, graftSession, overtimeLevel, pushHostLine, triggerEncounter]
  );

  // Step / Move on the Overworld Grid
  const handleStepOrTurn = useCallback(
    (action: 'FWD' | 'BACK' | 'TURN_L' | 'TURN_R' | 'STRAFE_L' | 'STRAFE_R') => {
      if (phase !== 'EXPLORING' || graftSession || paused) return;

      if (action === 'TURN_L' || action === 'TURN_R') {
        sfx.turn();
        setPlayerDir((d) => ((d + (action === 'TURN_L' ? 3 : 1)) % 4) as CardinalDir);
        const { updatedEnemies, engagingEnemy } = advanceEnemies(grid, enemies, playerX, playerY);
        setEnemies(updatedEnemies);
        if (engagingEnemy) {
          triggerEncounter(engagingEnemy, false);
        } else {
          advanceBroadcastClock(12, grid, updatedEnemies, playerX, playerY);
        }
        return;
      }

      let moveDir = playerDir;
      if (action === 'BACK') moveDir = ((playerDir + 2) % 4) as CardinalDir;
      if (action === 'STRAFE_L') moveDir = ((playerDir + 3) % 4) as CardinalDir;
      if (action === 'STRAFE_R') moveDir = ((playerDir + 1) % 4) as CardinalDir;

      const vec = DIR_VECTORS[moveDir];
      const nx = playerX + vec.dx;
      const ny = playerY + vec.dy;
      const targetTile = grid[ny]?.[nx];

      if (!isWalkable(targetTile)) {
        sfx.hitArmor();
        return;
      }

      sfx.step();
      const nextSteps = stepsTaken + 1;
      setStepsTaken(nextSteps);
      setPlayerX(nx);
      setPlayerY(ny);
      setStamina((s) => Math.min(maxStamina, s + 12));

      // Clone grid for exploration & objectives
      const nextGrid = grid.map((row) => row.map((t) => ({ ...t })));
      revealAround(nextGrid, nx, ny, 2);

      // Check Objective tile
      const steppedTile = nextGrid[ny][nx];
      if (steppedTile.type === 'OBJECTIVE' && !steppedTile.objectiveDone) {
        steppedTile.objectiveDone = true;
        const biome = steppedTile.biome;
        const remainingInBiome = nextGrid
          .flat()
          .filter((t) => t.biome === biome && t.type === 'OBJECTIVE' && !t.objectiveDone).length;

        setXp((x) => {
          const nxXp = x + 35;
          if (nxXp >= wisdom * 60 && wisdom < 5) {
            setWisdom((w) => Math.min(5, w + 1));
          }
          return nxXp;
        });

        if (remainingInBiome === 0) {
          // Real-Time Sponsor Drone Drop!
          sfx.drone();
          pushHostLine('DRONE', 'GOING_WILD');
          setCrowdMood('GOING_WILD');
          const toolRoll = Math.random();
          const droppedTool: FieldToolItem =
            toolRoll < 0.34
              ? {
                  uid: `tool_${Date.now()}`,
                  type: 'QUICK_WELD',
                  name: 'Quick-Weld Torch',
                  description: 'Instant 1-turn overworld weapon graft.',
                }
              : toolRoll < 0.67
                ? {
                    uid: `tool_${Date.now()}`,
                    type: 'STAMINA_RATION',
                    name: 'Adrenaline Stamina Ration',
                    description: 'Restores +35 HP & full Stamina.',
                  }
                : {
                    uid: `tool_${Date.now()}`,
                    type: 'GUARD_SCANNER',
                    name: 'Guard Scanner',
                    description: 'Highlights weak & harvest angles in next duel.',
                  };
          setFieldTools((prev) => [...prev, droppedTool]);
          setDroneVisual({
            active: true,
            x: 0.05,
            y: 0.25,
            label: `DRONE DROP: ${droppedTool.name.toUpperCase()}`,
            timerMs: 3600,
          });
        } else {
          pushHostLine(
            'CUSTOM',
            crowdMood,
            `${BIOME_META[biome].shortName} Relay smashed! ${remainingInBiome} remaining for Drone Drop.`
          );
        }
      }

      // Check Crate tile
      if (steppedTile.type === 'CRATE' && !steppedTile.crateLooted) {
        steppedTile.crateLooted = true;
        sfx.graftComplete();
        const healAmt = Math.round(25 * activeBuffs.healingMultiplier);
        setHp((h) => Math.min(maxHp, h + healAmt));
        setRunShardsEarned((s) => s + 10);
        pushHostLine('CUSTOM', crowdMood, `Sponsor Crate cracked! +${healAmt} HP & +10 Memory Shards.`);
      }

      setGrid(nextGrid);

      // Check direct collision with enemy before enemy movement
      const directHit = enemies.find((e) => e.x === nx && e.y === ny);
      if (directHit) {
        triggerEncounter(directHit, false);
        return;
      }

      // Free step check (Chrono-Slip or Chrono-Raptor ration)
      const isFreeChronoSlip = meta.pillars.chronoSlip && nextSteps % 5 === 0;
      const isFreeRaptorStep = activeBuffs.freeStepEvery3 && nextSteps % 3 === 0;

      // Advance enemies simultaneously (Mystery Dungeon rules!)
      const { updatedEnemies, engagingEnemy } = advanceEnemies(nextGrid, enemies, nx, ny);
      setEnemies(updatedEnemies);

      if (engagingEnemy) {
        triggerEncounter(engagingEnemy, false);
        return;
      }

      const secBurn = isFreeChronoSlip || isFreeRaptorStep ? 0 : 12;
      advanceBroadcastClock(secBurn, nextGrid, updatedEnemies, nx, ny);
    },
    [
      activeBuffs.freeStepEvery3,
      activeBuffs.healingMultiplier,
      advanceBroadcastClock,
      crowdMood,
      enemies,
      graftSession,
      grid,
      maxHp,
      maxStamina,
      meta.pillars.chronoSlip,
      paused,
      phase,
      playerDir,
      playerX,
      playerY,
      pushHostLine,
      stepsTaken,
      triggerEncounter,
      wisdom,
    ]
  );

  // Overworld Grafting Logic
  const handleStartGraft = (partIndex: number, useQuickWeld = false) => {
    if (phase !== 'EXPLORING' || graftSession) return;
    const part = carriedParts[partIndex];
    if (!part || part.isJailbreakKey) return;

    let quickWeldUid: string | null = null;
    if (useQuickWeld) {
      const found = fieldTools.find((t) => t.type === 'QUICK_WELD');
      if (!found) return;
      quickWeldUid = found.uid;
    }

    const baseTurns = Math.max(
      2,
      6 - wisdom - (meta.pillars.fieldSurgeonsKnot ? 1 : 0) + activeBuffs.craftingTurnDelta
    );
    const totalTurns = quickWeldUid ? 1 : baseTurns;

    if (quickWeldUid) {
      setFieldTools((prev) => prev.filter((t) => t.uid !== quickWeldUid));
    }
    setCarriedParts((prev) => prev.filter((_, i) => i !== partIndex));

    const inCenterRing = playerX >= 8 && playerX <= 12 && playerY >= 8 && playerY <= 12;
    if (inCenterRing) {
      setCrowdMood('GOING_WILD');
    }
    pushHostLine('GRAFT_START', inCenterRing ? 'GOING_WILD' : crowdMood);
    sfx.graftTick();

    setGraftSession({
      part,
      targetSlot: part.slot,
      turnsRemaining: totalTurns,
      totalTurns,
    });
  };

  const handleAdvanceGraftTurn = useCallback(() => {
    if (phase !== 'EXPLORING' || !graftSession) return;

    sfx.graftTick();
    // Enemies get free movement steps while you kneel!
    const { updatedEnemies, engagingEnemy } = advanceEnemies(grid, enemies, playerX, playerY);
    setEnemies(updatedEnemies);

    if (engagingEnemy) {
      // Ambushed mid-graft -> weaponless!
      setCarriedParts((prev) => [...prev, graftSession.part]);
      setGraftSession(null);
      triggerEncounter(engagingEnemy, true);
      return;
    }

    if (!activeBuffs.freezeClockWhileCrafting) {
      advanceBroadcastClock(10, grid, updatedEnemies, playerX, playerY);
    }

    if (graftSession.turnsRemaining <= 1) {
      // Complete Graft!
      const slotKey = graftSession.targetSlot.toLowerCase() as keyof WeaponState;
      setWeapon((prev) => ({ ...prev, [slotKey]: graftSession.part }));
      sfx.graftComplete();
      pushHostLine('GRAFT_FINISH', 'HYPED');
      setCrowdMood('HYPED');
      setGraftSession(null);
    } else {
      setGraftSession((prev) =>
        prev ? { ...prev, turnsRemaining: prev.turnsRemaining - 1 } : null
      );
    }
  }, [
    activeBuffs.freezeClockWhileCrafting,
    advanceBroadcastClock,
    enemies,
    graftSession,
    grid,
    phase,
    playerX,
    playerY,
    pushHostLine,
    triggerEncounter,
  ]);

  const handleCancelGraft = () => {
    if (!graftSession) return;
    setCarriedParts((prev) => [...prev, graftSession.part]);
    setGraftSession(null);
  };

  const handleUseFieldTool = (toolUid: string) => {
    const tool = fieldTools.find((t) => t.uid === toolUid);
    if (!tool) return;
    setFieldTools((prev) => prev.filter((t) => t.uid !== toolUid));
    if (tool.type === 'STAMINA_RATION') {
      sfx.graftComplete();
      const heal = Math.round(35 * activeBuffs.healingMultiplier);
      setHp((h) => Math.min(maxHp, h + heal));
      setStamina(maxStamina);
    } else if (tool.type === 'GUARD_SCANNER') {
      sfx.drone();
      if (combat) {
        setCombat((c) => (c ? { ...c, scannerActive: true } : null));
      } else {
        pushHostLine('CUSTOM', crowdMood, 'Guard Scanner primed for your next encounter.');
      }
    }
  };

  // Combat Actions (Punch-Out!!)
  const handlePlayerDeath = useCallback(
    (reason: string) => {
      sfx.buzzer();
      setDeathReason(reason);
      setMeta((prev) => ({
        ...prev,
        memoryShards: prev.memoryShards + runShardsEarned + 8,
        totalRuns: prev.totalRuns + 1,
        bestOvertimeWave: Math.max(prev.bestOvertimeWave, overtimeLevel),
      }));
      setCombat(null);
      setCombatVictory(null);
      setPaused(false);
      setPhase('DEATH_SUMMARY');
    },
    [overtimeLevel, runShardsEarned]
  );

  const handleSwing = useCallback(
    (angle: SwingAngle) => {
      if (phase !== 'COMBAT' || !combat || paused) return;
      const now = performance.now();
      if (combat.playerActionLockMs > 0) return;

      const stamCost = 14;
      if (stamina < stamCost) {
        setCombat((c) => (c ? { ...c, lastHitResult: 'Low Stamina! Weave or Guard to recover.' } : null));
        return;
      }

      sfx.swing();
      setStamina((s) => Math.max(0, s - stamCost));

      if (combat.enemyPhase !== 'STUNNED' && (combat.facing === 'FRONT' || combat.openHits <= 0)) {
        sfx.hitArmor();
        setCombat((c) =>
          c
            ? {
                ...c,
                playerActionLockMs: 420,
                lastSwingAngle: angle,
                lastSwingTimestamp: now,
                lastHitResult: 'CLANG! Guard is up. Weave an attack to open it.',
              }
            : null
        );
        return;
      }

      const slotPart =
        angle === 'TOP'
          ? weapon.top
          : angle === 'BOTTOM'
            ? weapon.bottom
            : angle === 'LEFT'
              ? weapon.left
              : weapon.right;

      const element = combat.weaponless
        ? activeBuffs.bareFistCorrosive
          ? 'ACID'
          : 'PHYSICAL'
        : slotPart?.element || 'PHYSICAL';

      const baseDmg = combat.weaponless ? 7 : 14 + (slotPart?.bonusDamage || 0) + (wisdom - 1) * 3;
      const coreEchoBonus = !combat.weaponless && weapon.core ? 7 + Math.round(weapon.core.bonusDamage * 0.4) : 0;

      // Check Guard Block
      const blocked = combat.facing === 'FRONT' && combat.def.blockedAngles.includes(angle);
      const isMirroredSpam =
        combat.def.id === 'primordial_gladiatrix' &&
        combat.lastSwingAngle === angle &&
        combat.consecutiveSameAngle >= 1;

      if (blocked || isMirroredSpam) {
        sfx.hitArmor();
        const organLoss = meta.pillars.limbPreservation ? 10 : 20;
        if (activeBuffs.missedSwingStaminaPenalty > 0) {
          setStamina((s) => Math.max(0, s - activeBuffs.missedSwingStaminaPenalty));
        }
        setCombat((c) => {
          if (!c) return null;
          return {
            ...c,
            enemyHp: Math.max(1, c.enemyHp - Math.round(baseDmg * 0.25)),
            organIntegrity: Math.max(0, c.organIntegrity - organLoss),
            playerActionLockMs: 260,
            lastSwingAngle: angle,
            lastSwingTimestamp: now,
            consecutiveSameAngle: c.lastSwingAngle === angle ? c.consecutiveSameAngle + 1 : 1,
            lastHitResult: isMirroredSpam
              ? 'Gladiatrix mirrored repeated swing! Alternate angles or strike Back!'
              : `CLANG! Blocked by ${angle} guard — Organ Integrity -${organLoss}%!`,
            hitFlashMs: 80,
          };
        });
        return;
      }

      // Clean / Surgical Hit!
      const isHarvestHit =
        angle === combat.def.harvestAngle &&
        (combat.facing !== 'FRONT' || combat.def.weakFacings.includes('FRONT'));

      const facingMult = combat.facing === 'BACK' ? 1.55 : combat.facing === 'SIDE' ? 1.3 : 1.0;
      const totalDmg = Math.round((baseDmg + coreEchoBonus) * facingMult);

      let newSealBroken = combat.sealBroken;
      let sealJustBroke = false;
      if (
        combat.def.tier === 3 &&
        !combat.sealBroken &&
        combat.def.requiredElementForKey &&
        angle === combat.def.harvestAngle &&
        element === combat.def.requiredElementForKey
      ) {
        newSealBroken = true;
        sealJustBroke = true;
        sfx.sever();
        pushHostLine('SEAL_BREAK', 'GOING_WILD');
      } else {
        sfx.hitClean();
      }

      const nextHp = combat.enemyHp - totalDmg;

      if (nextHp <= 0) {
        // Enemy Defeated!
        const organPreserved = combat.organIntegrity >= 30 && angle === combat.def.harvestAngle;
        const droppedStandard = MONSTER_PARTS[combat.def.dropPartId];
        const droppedKey =
          combat.def.jailbreakDropId && newSealBroken
            ? MONSTER_PARTS[combat.def.jailbreakDropId]
            : null;

        if (organPreserved) {
          sfx.sever();
          pushHostLine('SEVER', 'GOING_WILD');
          if (droppedStandard) {
            setCarriedParts((prev) => [...prev, droppedStandard]);
          }
          if (droppedKey) {
            setCarriedParts((prev) => [...prev, droppedKey]);
          }
          setRunSevers((s) => s + 1);
        } else {
          pushHostLine('RUINED_ORGAN', 'LAUGHING');
        }

        // Update Bestiary, XP, Wisdom, and Memory Shards
        const xpGain = combat.def.tier === 3 ? 90 : combat.def.tier === 2 ? 60 : 35;
        const shardGain = combat.def.tier === 3 ? 30 : combat.def.tier === 2 ? 20 : 8;
        const nextXpTotal = xp + xpGain;
        const nextWisdom = Math.min(
          5,
          1 +
            Math.floor(nextXpTotal / 65) +
            (meta.pillars.muscleMemoryGrip ? 1 : 0) +
            activeBuffs.extraStartingWisdom
        );
        const wisdomLeveledUp = nextWisdom > wisdom;
        setRunShardsEarned((s) => s + shardGain);
        setRunKills((k) => k + 1);
        setXp(nextXpTotal);
        setWisdom(nextWisdom);

        setMeta((prev) => {
          const oldEntry = prev.bestiary[combat.def.id] || {
            encountered: true,
            kills: 0,
            severs: 0,
            weaknessRevealed: false,
            partHarvested: false,
          };
          return {
            ...prev,
            bestiary: {
              ...prev.bestiary,
              [combat.def.id]: {
                ...oldEntry,
                encountered: true,
                kills: oldEntry.kills + 1,
                severs: oldEntry.severs + (organPreserved ? 1 : 0),
                weaknessRevealed: oldEntry.weaknessRevealed || organPreserved,
                partHarvested: oldEntry.partHarvested || organPreserved,
              },
            },
          };
        });

        // Commercial Mini-Boss reward
        let miniBossHeal = 0;
        let miniBossToolName: string | null = null;
        if (combat.isMiniBoss) {
          miniBossHeal = Math.round(35 * activeBuffs.healingMultiplier);
          miniBossToolName = 'Platinum Quick-Weld';
          setHp((h) => Math.min(maxHp, h + miniBossHeal));
          setFieldTools((prev) => [
            ...prev,
            {
              uid: `plat_${Date.now()}`,
              type: 'QUICK_WELD',
              name: 'Platinum Quick-Weld',
              description: 'Commercial Crate tool: instant 1-turn graft.',
            },
          ]);
        }

        setEnemies((prev) => prev.filter((e) => e.uid !== combat.enemyUid));
        setCombatVictory({
          enemyName: combat.def.name,
          enemyEra: combat.def.era,
          enemyTier: combat.def.tier,
          isMiniBoss: combat.isMiniBoss,
          finishingAngle: angle,
          finishingElement: element,
          finishingFacing: combat.facing,
          harvestAngle: combat.def.harvestAngle,
          organIntegrity: combat.organIntegrity,
          organPreserved,
          sealBroken: newSealBroken,
          hasJailbreakDrop: Boolean(combat.def.jailbreakDropId),
          droppedPart: organPreserved ? droppedStandard || null : null,
          droppedKey: organPreserved ? droppedKey : null,
          xpGain,
          shardGain,
          newWisdom: nextWisdom,
          wisdomLeveledUp,
          miniBossHeal,
          miniBossToolName,
        });
        setCombat(null);
        setPaused(false);
        setPhase('COMBAT_VICTORY');
        return;
      }

      // Enemy survives hit -> update phase / stun from Shock or Concussive
      const triggerStun =
        combat.openHits > 0 &&
        (element === 'SHOCK' || element === 'CONCUSSIVE') &&
        Math.random() < 0.45;

      setCombat((c) => {
        if (!c) return null;
        return {
          ...c,
          enemyHp: nextHp,
          sealBroken: newSealBroken,
          enemyPhase: triggerStun ? 'STUNNED' : c.enemyPhase,
          enemyPhaseTimerMs: triggerStun ? 1200 : c.enemyPhaseTimerMs,
          bleedStacks: c.bleedStacks + (element === 'BLEED' ? 1 : 0),
          acidStacks: c.acidStacks + (element === 'ACID' ? 1 : 0),
          playerActionLockMs: 190,
          lastSwingAngle: angle,
          lastSwingTimestamp: now,
          consecutiveSameAngle: c.lastSwingAngle === angle ? c.consecutiveSameAngle + 1 : 1,
          hitFlashMs: 120,
          openHits: Math.max(0, c.openHits - 1),
          organIntegrity:
            angle === c.def.harvestAngle
              ? c.organIntegrity
              : Math.max(0, c.organIntegrity - (meta.pillars.limbPreservation ? 6 : 12)),
          lastHitResult: sealJustBroke
            ? `APEX SEAL SHATTERED! ${totalDmg} dmg — Jailbreak component exposed!`
            : isHarvestHit
              ? `SURGICAL HIT (${combat.facing})! ${totalDmg} dmg — Organ intact!`
              : `${totalDmg} dmg (${element})${triggerStun ? ' — STUNNED!' : ''}`,
        };
      });
    },
    [
      activeBuffs.bareFistCorrosive,
      activeBuffs.extraStartingWisdom,
      activeBuffs.healingMultiplier,
      activeBuffs.missedSwingStaminaPenalty,
      combat,
      maxHp,
      meta.pillars.limbPreservation,
      meta.pillars.muscleMemoryGrip,
      paused,
      phase,
      pushHostLine,
      stamina,
      weapon,
      wisdom,
      xp,
    ]
  );

  const handleDismissCombatVictory = useCallback(() => {
    setCombatVictory(null);
    setPhase('EXPLORING');
  }, []);

  const handleDodge = useCallback(
    (dir: 'LEFT' | 'RIGHT') => {
      if (phase !== 'COMBAT' || !combat || paused || combat.playerActionLockMs > 0) return;
      if (stamina < 10 || combat.playerDodgeTimerMs > 0) return;

      sfx.dodge();
      setStamina((s) => Math.max(0, s - 10));

      setCombat((c) => {
        if (!c) return null;
        return {
          ...c,
          playerDodgeDir: dir,
          playerDodgeTimerMs: 420,
          playerActionLockMs: 600 + Math.round(activeBuffs.dodgeRecoveryPenaltyMs * 0.4),
          lastHitResult: `Weaved ${dir}.`,
        };
      });
    },
    [activeBuffs.dodgeRecoveryPenaltyMs, combat, paused, phase, stamina]
  );

  const handleToggleGuard = useCallback(
    (active: boolean) => {
      if (phase !== 'COMBAT' || !combat || (active && paused)) return;
      setCombat((c) => (c ? { ...c, playerGuarding: active } : null));
    },
    [combat, paused, phase]
  );

  const handleEscapeCombat = useCallback(() => {
    if (phase !== 'COMBAT' || !combat || paused) return;
    if (combat.isMiniBoss) {
      setCombat((c) => (c ? { ...c, lastHitResult: 'Broadcast lock active—cannot retreat from Commercial Mini-Boss!' } : null));
      return;
    }
    sfx.dodge();
    setEnemies((prev) =>
      prev.map((e) =>
        e.uid === combat.enemyUid
          ? {
              ...e,
              hp: combat.enemyHp,
              organIntegrity: combat.organIntegrity,
              sealBroken: combat.sealBroken,
              stunTurns: 3,
            }
          : e
      )
    );
    const stepBack = [2, 3, 1, 0]
      .map((offset) => DIR_VECTORS[((playerDir + offset) % 4) as CardinalDir])
      .map((vec) => ({ x: playerX + vec.dx, y: playerY + vec.dy }))
      .find((pos) => {
        const tile = grid[pos.y]?.[pos.x];
        return isWalkable(tile) && !enemies.some((e) => e.x === pos.x && e.y === pos.y);
      });
    if (stepBack) {
      setPlayerX(stepBack.x);
      setPlayerY(stepBack.y);
    }
    setBroadcastSeconds((s) => Math.max(0, s - 12));
    setCombat(null);
    setPaused(false);
    setPhase('EXPLORING');
    pushHostLine('CUSTOM', 'LAUGHING', 'Contestant #404 scrambles backward out of arm’s reach!');
  }, [combat, enemies, grid, paused, phase, playerDir, playerX, playerY, pushHostLine]);

  const togglePauseMenu = useCallback(() => {
    if (phase !== 'EXPLORING' && phase !== 'COMBAT') return;
    setPaused((prev) => {
      const next = !prev;
      if (next) {
        setCombat((c) => (c ? { ...c, playerGuarding: false } : null));
      }
      return next;
    });
  }, [phase]);

  // Keyboard Controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.key === 'Escape' || e.key === 'p' || e.key === 'P') && (phase === 'EXPLORING' || phase === 'COMBAT')) {
        if (!e.repeat) {
          e.preventDefault();
          togglePauseMenu();
        }
        return;
      }

      if (paused) return;

      if (phase === 'EXPLORING') {
        if (graftSession && (e.key === 'g' || e.key === 'G')) {
          e.preventDefault();
          handleAdvanceGraftTurn();
          return;
        }
        if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') {
          e.preventDefault();
          handleStepOrTurn('FWD');
        } else if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') {
          e.preventDefault();
          handleStepOrTurn('BACK');
        } else if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') {
          e.preventDefault();
          handleStepOrTurn('TURN_L');
        } else if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') {
          e.preventDefault();
          handleStepOrTurn('TURN_R');
        } else if (e.key === 'q' || e.key === 'Q') {
          e.preventDefault();
          handleStepOrTurn('STRAFE_L');
        } else if (e.key === 'e' || e.key === 'E') {
          e.preventDefault();
          handleStepOrTurn('STRAFE_R');
        }
      } else if (phase === 'COMBAT') {
        if (e.key === 'i' || e.key === 'I' || e.key === 'ArrowUp') {
          e.preventDefault();
          handleSwing('TOP');
        } else if (e.key === 'k' || e.key === 'K' || e.key === 'ArrowDown') {
          e.preventDefault();
          handleSwing('BOTTOM');
        } else if (e.key === 'j' || e.key === 'J' || e.key === 'ArrowLeft') {
          e.preventDefault();
          handleSwing('LEFT');
        } else if (e.key === 'l' || e.key === 'L' || e.key === 'ArrowRight') {
          e.preventDefault();
          handleSwing('RIGHT');
        } else if (e.key === 'a' || e.key === 'A') {
          e.preventDefault();
          handleDodge('LEFT');
        } else if (e.key === 'd' || e.key === 'D') {
          e.preventDefault();
          handleDodge('RIGHT');
        } else if (e.key === ' ') {
          e.preventDefault();
          handleToggleGuard(true);
        } else if (e.key === 'f' || e.key === 'F') {
          e.preventDefault();
          handleEscapeCombat();
        }
      } else if (phase === 'COMBAT_VICTORY') {
        if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
          e.preventDefault();
          handleDismissCombatVictory();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (phase === 'COMBAT' && e.key === ' ') {
        handleToggleGuard(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    graftSession,
    handleAdvanceGraftTurn,
    handleDismissCombatVictory,
    handleDodge,
    handleEscapeCombat,
    handleStepOrTurn,
    handleSwing,
    handleToggleGuard,
    paused,
    phase,
    togglePauseMenu,
  ]);

  // Buzzer check while in real-time combat
  useEffect(() => {
    if (phase === 'COMBAT' && broadcastSeconds <= 0 && !paused) {
      setCombat(null);
      setPaused(false);
      sfx.buzzer();
      pushHostLine('BUZZER', 'GOING_WILD');
      setPhase('BUZZER_SMUGGLE');
    }
  }, [phase, broadcastSeconds, paused, pushHostLine]);

  const lastFrameTimeRef = useRef(0);
  const combatClockAccRef = useRef(0);

  // Real-Time Broadcast Loop (Spotlights, Drones, Real-Time Punch-Out!! Combat Tick & Canvas Render)
  useEffect(() => {
    if ((phase !== 'EXPLORING' && phase !== 'COMBAT') || paused) {
      lastFrameTimeRef.current = 0;
      return;
    }

    let rafId = 0;
    let lastTime = lastFrameTimeRef.current || performance.now();

    const frame = (now: number) => {
      const dt = Math.max(0, Math.min(80, now - lastTime));
      lastTime = now;
      lastFrameTimeRef.current = now;

      // Update Real-Time Drone visual
      setDroneVisual((prev) => {
        if (!prev.active) return prev;
        const nextTimer = prev.timerMs - dt;
        if (nextTimer <= 0) return { ...prev, active: false };
        return {
          ...prev,
          x: (prev.x + dt * 0.00028) % 1.1,
          timerMs: nextTimer,
        };
      });

      // Regenerate Stamina in real time
      setStamina((s) => Math.min(maxStamina, s + dt * 0.012));

      // Real-time Combat AI & DOT tick
      if (phase === 'COMBAT' && combat) {
        combatClockAccRef.current += dt;
        if (combatClockAccRef.current >= 1000) {
          combatClockAccRef.current -= 1000;
          setBroadcastSeconds((prev) => Math.max(0, prev - 1));
        }

        setCombat((c) => {
          if (!c) return null;
          const next = { ...c };
          next.playerActionLockMs = Math.max(0, next.playerActionLockMs - dt);
          next.hitFlashMs = Math.max(0, next.hitFlashMs - dt);
          next.playerHitFlashMs = Math.max(0, next.playerHitFlashMs - dt);

          if (next.playerDodgeTimerMs > 0) {
            next.playerDodgeTimerMs = Math.max(0, next.playerDodgeTimerMs - dt);
            if (next.playerDodgeTimerMs === 0) next.playerDodgeDir = 'NONE';
          }

          if (next.facingTimerMs > 0) {
            next.facingTimerMs = Math.max(0, next.facingTimerMs - dt);
            if (next.facingTimerMs === 0) next.facing = 'FRONT';
          }

          // Bleed / Acid DOT
          if (next.bleedStacks > 0 || next.acidStacks > 0) {
            const dot = (next.bleedStacks * 1.6 + next.acidStacks * 1.4) * (dt / 1000);
            next.enemyHp = Math.max(1, next.enemyHp - dot);
          }

          next.enemyPhaseTimerMs -= dt;
          if (next.enemyPhaseTimerMs <= 0) {
            if (next.enemyPhase === 'IDLE' || next.enemyPhase === 'STUNNED') {
              const angles: SwingAngle[] = ['LEFT', 'RIGHT', 'TOP'];
              next.enemyPhase = 'WINDUP';
              next.enemyAttackAngle = angles[Math.floor(Math.random() * angles.length)];
              next.enemyPhaseTimerMs = next.def.attackWindupMs;
            } else if (next.enemyPhase === 'WINDUP') {
              next.enemyPhase = 'STRIKE';
              next.enemyPhaseTimerMs = 240;

              // Check if player dodged away from the attack angle or guarded!
              const dodged =
                next.playerDodgeDir !== 'NONE' && next.playerDodgeDir !== next.enemyAttackAngle;
              if (dodged) {
                next.facing = next.playerDodgeTimerMs > 240 ? 'BACK' : 'SIDE';
                next.facingTimerMs = Math.max(
                  600,
                  1400 +
                    (meta.pillars.adrenalineHangover ? 350 : 0) -
                    activeBuffs.dodgeRecoveryPenaltyMs
                );
                next.openHits = 3;
                next.playerActionLockMs = 0;
                next.lastHitResult = `EVADED! ${next.facing} exposed. Three clean swings!`;
              } else {
                const rawDmg = next.def.baseDamage + overtimeLevel * 3;
                const dmg = next.playerGuarding ? Math.max(3, Math.round(rawDmg * 0.35)) : rawDmg;
                sfx.playerHurt();
                next.playerHitFlashMs = 220;
                if (activeBuffs.crtStaticOnHit) {
                  setCrtStaticUntilMs(now + 850);
                }
                setHp((prevHp) => {
                  const rem = prevHp - dmg;
                  if (rem <= 0) {
                    handlePlayerDeath(`Executed live on Prime Time by ${next.def.name}.`);
                    return 0;
                  }
                  if (rem < maxHp * 0.18 && crowdMood !== 'GOING_WILD') {
                    setCrowdMood('GOING_WILD');
                    pushHostLine('LOW_HP', 'GOING_WILD');
                  }
                  return rem;
                });
                next.lastHitResult = next.playerGuarding
                  ? `GUARDED! Took ${dmg} chip damage.`
                  : `SMASHED! Took ${dmg} damage — watch the red telegraph!`;
              }
            } else if (next.enemyPhase === 'STRIKE') {
              next.enemyPhase = 'RECOVER';
              next.enemyPhaseTimerMs = next.def.recoveryMs;
            } else if (next.enemyPhase === 'RECOVER') {
              next.enemyPhase = 'IDLE';
              next.enemyPhaseTimerMs = 700;
            }
          }
          return next;
        });
      }

      // Draw Canvas
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          if (phase === 'COMBAT' && combat) {
            const revealed = Boolean(meta.bestiary[combat.def.id]?.weaknessRevealed);
            renderPunchOutCombat(
              ctx,
              canvas.width,
              canvas.height,
              combat,
              weapon,
              revealed || activeBuffs.highlightWeakAngles,
              crowdMood,
              now,
              crtStaticUntilMs
            );
          } else {
            renderFirstPersonDungeon(
              ctx,
              canvas.width,
              canvas.height,
              grid,
              enemies,
              playerX,
              playerY,
              playerDir,
              weapon,
              graftSession,
              droneVisual,
              crowdMood,
              now,
              crtStaticUntilMs
            );
          }
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [
    activeBuffs.crtStaticOnHit,
    activeBuffs.dodgeRecoveryPenaltyMs,
    activeBuffs.highlightWeakAngles,
    combat,
    crowdMood,
    crtStaticUntilMs,
    droneVisual,
    enemies,
    graftSession,
    grid,
    handlePlayerDeath,
    maxHp,
    maxStamina,
    meta.bestiary,
    meta.pillars.adrenalineHangover,
    overtimeLevel,
    paused,
    phase,
    playerDir,
    playerX,
    playerY,
    pushHostLine,
    weapon,
  ]);

  // Buzzer Smuggle -> Overtime Transition
  const handleSmugglePartAndContinueOvertime = (partIndex: number | null) => {
    const maxSlots = meta.pillars.pocketExpansion ? 4 : 2;
    if (partIndex !== null) {
      const part = carriedParts[partIndex];
      const hasStashRoom =
        part &&
        (part.isJailbreakKey || meta.toiletStash.filter((p) => !p.isJailbreakKey).length < maxSlots);
      if (part && hasStashRoom) {
        setMeta((prev) => ({
          ...prev,
          toiletStash: [...prev.toiletStash, part],
        }));
        setCarriedParts((prev) => prev.filter((_, i) => i !== partIndex));
      }
    }

    const nextOvertime = overtimeLevel + 1;
    const { grid: newGrid, enemies: newEnemies } = generateArena(
      meta.pillars.sponsorHack,
      nextOvertime
    );
    setOvertimeLevel(nextOvertime);
    setGrid(newGrid);
    setEnemies(newEnemies);
    setPlayerX(10);
    setPlayerY(10);
    setPlayerDir(0);
    setBroadcastSeconds(600); // 10-minute Overtime rounds!
    setCommercialFlags({ c15: true, c10: true, c05: false });
    pushHostLine(
      'CUSTOM',
      'GOING_WILD',
      `OVERTIME ROUND #${nextOvertime}! Weapon intact, threat density escalated!`
    );
    setPhase('EXPLORING');
  };

  const currentBiomeId = grid[playerY]?.[playerX]?.biome || 'RING';
  const currentBiomeMeta = BIOME_META[currentBiomeId];

  return (
    <div className="min-h-screen bg-[#0B0D10] text-[#E6E9EF] flex flex-col">
      {/* Top Broadcast Bar (Clean 3-Zone Header) */}
      <header className="border-b border-[#262D37] bg-[#101318] px-3 py-3 flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={() => {
            if (phase === 'HOLDING_CELL') setPhase('HOLDING_CELL');
          }}
          className="font-display text-lg font-bold tracking-wider text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
        >
          PRIME TIME: TEMPORAL MEAT
        </button>

        <nav className="hidden md:flex items-center gap-6 text-xs font-mono-tabular text-slate-400">
          <span className="whitespace-nowrap shrink-0">
            Broadcast #404
          </span>
          <span className="whitespace-nowrap shrink-0">
            {phase === 'HOLDING_CELL'
              ? 'Holding Cell'
              : phase === 'EXPLORING'
                ? currentBiomeMeta.name
                : phase === 'COMBAT'
                  ? 'Adrenaline Snap Duel'
                  : phase === 'COMBAT_VICTORY'
                    ? 'Bout Victory'
                    : phase === 'JAILBREAK'
                      ? 'Signal Hijack'
                      : 'Studio Feed'}
          </span>
          <span className="whitespace-nowrap shrink-0">
            Shards: <strong className="text-amber-400">{meta.memoryShards}</strong>
          </span>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={async () => {
              let htmlContent = '';
              try {
                const res = await fetch('/prime-time-temporal-meat.html', { cache: 'no-store' });
                if (res.ok && res.headers.get('content-type')?.includes('html')) {
                  const fetched = await res.text();
                  if (fetched.length > 100000 && fetched.includes('id="root"')) {
                    htmlContent = fetched;
                  }
                }
              } catch {
                // Offline standalone fallback
              }
              if (!htmlContent) {
                const clone = document.documentElement.cloneNode(true) as HTMLElement;
                const rootEl = clone.querySelector('#root');
                if (rootEl) rootEl.innerHTML = '';
                htmlContent = '<!doctype html>\n' + clone.outerHTML;
              }
              const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = 'prime-time-temporal-meat.html';
              document.body.appendChild(a);
              a.click();
              a.remove();
              window.setTimeout(() => URL.revokeObjectURL(url), 5000);
            }}
            className="px-3 py-1.5 bg-[#1C2129] hover:bg-[#262D37] border border-[#2C3440] text-xs font-medium text-amber-400 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Export .HTML
          </button>
          <button
            onClick={toggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="px-3 py-1.5 bg-[#1C2129] hover:bg-[#262D37] border border-[#2C3440] text-xs font-medium text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            {muted ? 'Muted' : 'Audio On'}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {phase === 'TITLE' && (
          <div className="mx-auto max-w-[1120px] px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 bg-[#13161B] border border-[#262D37] p-8 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="text-xs font-mono-tabular text-amber-400">
                  Interdimensional Gladiatorial Broadcast · Contestant #404
                </div>
                <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white text-balance leading-[1.08]">
                  Prime Time: Temporal Meat
                </h1>
                <p className="text-base text-slate-300 leading-relaxed max-w-xl">
                  Your memory survived the daily wipe. Scout four stitched arena biomes step-by-step
                  through chain-link cages, snap into real-time directional duels to sever monster
                  limbs, and bolt their anatomy onto a single mutating Frankenstein weapon before the
                  20-minute buzzer rings.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[#262D37] text-xs">
                <div>
                  <div className="font-display font-bold text-slate-100 text-sm">
                    Step-Grid Overworld
                  </div>
                  <p className="text-slate-400 mt-1">
                    Every step moves enemies simultaneously & burns broadcast seconds.
                  </p>
                </div>
                <div>
                  <div className="font-display font-bold text-slate-100 text-sm">
                    Surgical Punch-Out!!
                  </div>
                  <p className="text-slate-400 mt-1">
                    Weave telegraphs to expose Side/Back and sever organs intact.
                  </p>
                </div>
                <div>
                  <div className="font-display font-bold text-slate-100 text-sm">
                    Toilet Stash Jailbreak
                  </div>
                  <p className="text-slate-400 mt-1">
                    Smuggle all 4 Apex Boss elemental keys past the buzzer to escape.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  onClick={() => {
                    resetHoldingCellCycle();
                    setPhase('HOLDING_CELL');
                  }}
                  className="px-7 py-3.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-base tracking-wide transition-colors cursor-pointer"
                >
                  Enter Holding Cell
                </button>
                {meta.totalRuns > 0 && (
                  <button
                    onClick={() => {
                      localStorage.removeItem(STORAGE_KEY);
                      localStorage.removeItem(CARRIED_STORAGE_KEY);
                      setMeta(INITIAL_META);
                      setCarriedParts([]);
                      resetHoldingCellCycle();
                    }}
                    className="px-4 py-3 text-xs text-slate-400 hover:text-red-400 transition-colors cursor-pointer"
                  >
                    Wipe Save Data
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#13161B] border border-[#262D37] p-8 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <h2 className="font-display text-lg font-bold text-slate-100 border-b border-[#262D37] pb-2">
                  Broadcast Rules & Tactical Manual
                </h2>
                <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
                  <p>
                    <strong className="text-amber-400">20:00 Broadcast Block:</strong> Every grid
                    step advances patrolling monsters and burns clock seconds. Commercial Break
                    Mini-Bosses ambush at 15:00, 10:00, and 05:00.
                  </p>
                  <p>
                    <strong className="text-amber-400">Weapon Grafting:</strong> Open the Pause
                    &amp; Inventory menu anytime during exploration to bolt severed organs onto
                    your Frankenstein weapon, inspect controls, or pause combat timers.
                  </p>
                </div>
              </div>

              <div className="bg-[#0B0D10] border border-[#262D37] p-4 space-y-2 text-xs">
                <div className="text-amber-400 font-semibold">Escape Sequence Reminder</div>
                <p className="text-slate-400 leading-relaxed">
                  Sloppy hits destroy monster organs. Strike the unarmored harvest angle—and match
                  the Apex Boss’s elemental seal—to smuggle Jailbreak keys back behind your cell
                  toilet when the 20:00 buzzer rings.
                </p>
              </div>
            </div>
          </div>
        )}

        {phase === 'HOLDING_CELL' && (
          <HoldingCell
            meta={meta}
            carriedInventory={carriedParts}
            actionTaken={cellActionTaken}
            activeBuffs={activeBuffs}
            onWithdrawFromStash={handleWithdrawFromStash}
            onReturnToStash={handleReturnToStash}
            onRevealBestiaryEntry={handleRevealBestiary}
            onEatPaste={handleEatPaste}
            onEatSmuggledPart={handleEatSmuggledPart}
            onBuyPillar={handleBuyPillar}
            onEnterBroadcast={startBroadcastRun}
            onAttemptJailbreak={() => setPhase('JAILBREAK')}
          />
        )}

        {(phase === 'EXPLORING' || phase === 'COMBAT') && (
          <div className="mx-auto max-w-[1160px] px-3 sm:px-6 pt-3 pb-14 space-y-3">
            {/* Compact Broadcast HUD Strip */}
            <div className="bg-[#13161B] border border-[#262D37] px-4 py-2.5 grid grid-cols-2 sm:grid-cols-6 gap-3 items-center">
              <div>
                <div className="text-[11px] text-slate-400">Broadcast Clock</div>
                <div className="font-mono-tabular text-xl font-bold text-amber-400">
                  {formatClock(broadcastSeconds)}
                  {overtimeLevel > 0 ? ` OT-${overtimeLevel}` : ''}
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                  <span>Vitality</span>
                  <span className="font-mono-tabular text-slate-200">
                    {hp}/{maxHp}
                  </span>
                </div>
                <div className="h-2 bg-[#0B0D10] border border-[#262D37]">
                  <div
                    className="h-full bg-red-600 transition-all duration-150"
                    style={{ width: `${Math.max(0, (hp / maxHp) * 100)}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                  <span>Stamina</span>
                  <span className="font-mono-tabular text-slate-200">
                    {Math.round(stamina)}/{maxStamina}
                  </span>
                </div>
                <div className="h-2 bg-[#0B0D10] border border-[#262D37]">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-100"
                    style={{ width: `${Math.max(0, (stamina / maxStamina) * 100)}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="text-[11px] text-slate-400">Crowd Mood</div>
                <div className="font-display text-sm font-bold text-slate-100">
                  {crowdMood === 'GOING_WILD'
                    ? 'Going Wild'
                    : crowdMood === 'LAUGHING'
                      ? 'Laughing & Jeering'
                      : crowdMood === 'BOOING'
                        ? 'Booing & Hostile'
                        : 'Hyped'}
                </div>
              </div>

              <div className="font-mono-tabular text-xs text-slate-300">
                <div>
                  Kills: {runKills} · Severs: {runSevers}
                </div>
                <div className="text-amber-400">
                  Wisdom Lv.{wisdom} ({xp} XP)
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  onClick={togglePauseMenu}
                  className="px-3.5 py-2 bg-[#1C2129] hover:bg-[#262D37] border border-amber-500/50 text-xs font-display font-bold text-amber-400 flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {phase === 'COMBAT' ? (
                    <Pause className="w-3.5 h-3.5" />
                  ) : (
                    <Wrench className="w-3.5 h-3.5" />
                  )}
                  <span>Pause / Gear</span>
                  {carriedParts.length + fieldTools.length > 0 && (
                    <span className="px-1.5 py-0.5 bg-amber-500 text-slate-950 font-mono-tabular text-[10px] leading-none">
                      {carriedParts.length + fieldTools.length}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* Large Centered 32-bit FOV Viewport */}
            <div className="relative bg-[#050608] border border-[#2C3440] overflow-hidden">
              <canvas
                ref={canvasRef}
                width={640}
                height={360}
                className="w-full h-auto block"
                style={{ imageRendering: 'pixelated' }}
              />
              <div className="crt-scanlines absolute inset-0" />
              <div className="crt-vignette absolute inset-0" />

              {/* Translucent Minimap + Exploration Joystick & Strafe Overlay */}
              {phase === 'EXPLORING' && (
                <>
                  <ExplorationOverlay
                    biomeName={currentBiomeMeta.name}
                    graftSession={graftSession}
                    paused={paused}
                    onMove={handleStepOrTurn}
                    onAdvanceGraftTurn={handleAdvanceGraftTurn}
                    onCancelGraft={handleCancelGraft}
                  />
                  <div className="absolute top-3 right-3 z-20">
                    <MiniMap
                      overlay
                      grid={grid}
                      enemies={enemies}
                      playerX={playerX}
                      playerY={playerY}
                      playerDir={playerDir}
                    />
                  </div>
                </>
              )}

              {/* Virtual Joystick & Attack Diamond Overlay During Combat */}
              {phase === 'COMBAT' && combat && (
                <CombatOverlay
                  combat={combat}
                  weapon={weapon}
                  bestiaryRevealed={Boolean(meta.bestiary[combat.def.id]?.weaknessRevealed)}
                  onSwing={handleSwing}
                  onDodge={handleDodge}
                  onToggleGuard={handleToggleGuard}
                  onEscape={handleEscapeCombat}
                />
              )}
            </div>
          </div>
        )}

        {/* 24/7 News-Channel Style Audience & Host PA Bottom Ticker */}
        {(phase === 'EXPLORING' || phase === 'COMBAT') && (
          <div className="fixed bottom-0 inset-x-0 z-30 border-t border-amber-500/40 bg-[#0A0C10]/95 backdrop-blur-sm h-9 flex items-center overflow-hidden">
            <div className="bg-amber-500 text-slate-950 px-3 h-full flex items-center gap-2 font-display font-bold text-xs tracking-wider uppercase shrink-0">
              <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse" />
              <span>
                LIVE PA ·{' '}
                {crowdMood === 'GOING_WILD'
                  ? 'GOING WILD'
                  : crowdMood === 'LAUGHING'
                    ? 'JEERING'
                    : crowdMood === 'BOOING'
                      ? 'HOSTILE'
                      : 'HYPED'}
              </span>
            </div>
            <div className="ticker-wrap flex-1 overflow-hidden">
              <div className="ticker-track font-mono-tabular text-xs text-slate-200 whitespace-nowrap">
                {[0, 1].map((dup) => (
                  <div key={dup} className="flex items-center gap-8 pr-8">
                    {(hostLog.length > 0
                      ? hostLog
                      : [
                          {
                            id: 'fallback',
                            timestamp: '20:00',
                            text: 'Broadcast live from Arena #404 — fight for ratings!',
                            mood: 'HYPED' as CrowdMood,
                          },
                        ]
                    ).map((entry) => (
                      <span key={`${dup}_${entry.id}`} className="inline-flex items-center gap-2">
                        <span className="text-amber-400">[{entry.timestamp}]</span>
                        <span>{entry.text}</span>
                        <span className="text-slate-600">///</span>
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Pause, Weapon Inventory & Controls Manual Modal */}
        {paused && (phase === 'EXPLORING' || phase === 'COMBAT') && (
          <PauseMenuModal
            inCombat={phase === 'COMBAT'}
            weapon={weapon}
            wisdom={wisdom}
            maxUnlockedSlots={maxUnlockedSlots}
            inventoryParts={carriedParts}
            fieldTools={fieldTools}
            graftSession={graftSession}
            onStartGraft={handleStartGraft}
            onAdvanceGraftTurn={handleAdvanceGraftTurn}
            onCancelGraft={handleCancelGraft}
            onUseFieldTool={handleUseFieldTool}
            onResume={togglePauseMenu}
          />
        )}

        {phase === 'COMBAT_VICTORY' && combatVictory && (
          <CombatVictoryScreen
            summary={combatVictory}
            onContinue={handleDismissCombatVictory}
          />
        )}

        {phase === 'BUZZER_SMUGGLE' && (
          <div className="mx-auto max-w-[720px] px-6 py-12">
            <div className="bg-[#13161B] border border-amber-500/40 p-8 space-y-6">
              <div className="space-y-2">
                <div className="text-xs font-mono-tabular text-amber-400">
                  00:00 Broadcast Buzzer Reached
                </div>
                <h1 className="font-display text-3xl font-bold text-white">
                  Smuggle 1 Part Into Toilet Stash
                </h1>
                <p className="text-sm text-slate-300 leading-relaxed">
                  You survived the 20-minute broadcast! Select one unequipped monster part or Apex
                  Jailbreak key to hide behind your cell toilet before producers shove you straight
                  back into Overtime with your mutated weapon intact.
                </p>
              </div>

              <div className="space-y-2">
                {carriedParts.length === 0 ? (
                  <div className="text-sm text-slate-400 border border-dashed border-[#262D37] p-4">
                    No unequipped parts held in inventory to smuggle this round.
                  </div>
                ) : (
                  carriedParts.map((part, idx) => {
                    const stashFull =
                      !part.isJailbreakKey &&
                      meta.toiletStash.filter((p) => !p.isJailbreakKey).length >=
                        (meta.pillars.pocketExpansion ? 4 : 2);
                    return (
                      <div
                        key={`smuggle_${part.id}_${idx}`}
                        className="bg-[#181C23] border border-[#2C3440] p-4 flex items-center justify-between gap-4"
                      >
                        <div>
                          <div className="font-medium text-slate-100">{part.name}</div>
                          <div className="text-xs text-slate-400">{part.description}</div>
                        </div>
                        <button
                          disabled={stashFull}
                          onClick={() => handleSmugglePartAndContinueOvertime(idx)}
                          className="px-4 py-2 bg-amber-500 hover:bg-amber-400 disabled:bg-[#262D37] disabled:text-slate-500 text-slate-950 text-xs font-bold transition-colors cursor-pointer shrink-0"
                        >
                          {stashFull ? 'Stash Full' : 'Smuggle & Enter Overtime'}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>

              <button
                onClick={() => handleSmugglePartAndContinueOvertime(null)}
                className="px-5 py-2.5 bg-[#262D37] hover:bg-[#333C4A] text-slate-200 text-sm font-medium transition-colors cursor-pointer"
              >
                Skip Smuggle & Enter Overtime
              </button>
            </div>
          </div>
        )}

        {phase === 'DEATH_SUMMARY' && (
          <div className="mx-auto max-w-[680px] px-6 py-12">
            <div className="bg-[#13161B] border border-red-500/40 p-8 space-y-6">
              <div className="space-y-2">
                <div className="text-xs font-mono-tabular text-red-400">
                  Signal Lost · Daily Body Reset
                </div>
                <h1 className="font-display text-3xl font-bold text-white">
                  Mind Survives; Body Recycled
                </h1>
                <p className="text-sm text-slate-300">{deathReason}</p>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-[#262D37] text-sm">
                <div>
                  <div className="text-xs text-slate-400">Shards Banked</div>
                  <div className="font-mono-tabular text-xl font-bold text-amber-400">
                    +{runShardsEarned + 8}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Kills / Severs</div>
                  <div className="font-mono-tabular text-xl font-bold text-slate-100">
                    {runKills} / {runSevers}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Overtime Reached</div>
                  <div className="font-mono-tabular text-xl font-bold text-slate-100">
                    OT-{overtimeLevel}
                  </div>
                </div>
              </div>

              <button
                onClick={() => {
                  setCarriedParts([]);
                  resetHoldingCellCycle();
                  setPhase('HOLDING_CELL');
                }}
                className="px-6 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm transition-colors cursor-pointer"
              >
                Wake Up in Holding Cell
              </button>
            </div>
          </div>
        )}

        {phase === 'JAILBREAK' && (
          <JailbreakSequence
            totalRuns={meta.totalRuns}
            onFinishEscape={() => {
              setMeta((prev) => ({
                ...prev,
                jailbreaksCompleted: prev.jailbreaksCompleted + 1,
                memoryShards: prev.memoryShards + 100,
              }));
              setCarriedParts([]);
              resetHoldingCellCycle();
              setPhase('HOLDING_CELL');
            }}
          />
        )}
      </main>
    </div>
  );
}
