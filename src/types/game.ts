export type BiomeId = 'RING' | 'SLAUGHTERHOUSE' | 'BIODOME' | 'TRENCH' | 'COLONY';

export type SwingAngle = 'TOP' | 'BOTTOM' | 'LEFT' | 'RIGHT';

export type WeaponSlotId = SwingAngle | 'CORE';

export type EnemyFacing = 'FRONT' | 'SIDE' | 'BACK';

export type ElementStyle = 'PHYSICAL' | 'BLEED' | 'CONCUSSIVE' | 'SHOCK' | 'ACID' | 'TEMPORAL';

export type CrowdMood = 'HYPED' | 'GOING_WILD' | 'LAUGHING' | 'BOOING';

export type GamePhase =
  | 'TITLE'
  | 'HOLDING_CELL'
  | 'EXPLORING'
  | 'COMBAT'
  | 'COMBAT_VICTORY'
  | 'BUZZER_SMUGGLE'
  | 'DEATH_SUMMARY'
  | 'JAILBREAK';

export type TileType =
  | 'FLOOR'
  | 'WALL'
  | 'CHAINLINK'
  | 'GATE'
  | 'OBJECTIVE'
  | 'CRATE'
  | 'BOSS_PAD';

export type CardinalDir = 0 | 1 | 2 | 3; // 0: North (-y), 1: East (+x), 2: South (+y), 3: West (-x)

export interface MonsterPart {
  id: string;
  sourceMonsterId: string;
  name: string;
  slot: WeaponSlotId;
  element: ElementStyle;
  bonusDamage: number;
  description: string;
  rationBuff: string;
  rationHandicap: string;
  isJailbreakKey?: boolean;
  jailbreakBiome?: BiomeId;
  breakoutFunction?: string;
}

export interface EnemyDefinition {
  id: string;
  name: string;
  era: string;
  biome: BiomeId;
  tier: 1 | 2 | 3; // 1 = standard, 2 = commercial mini-boss / stalker, 3 = Apex Boss
  maxHp: number;
  baseDamage: number;
  patrolStyle: 'STALKER' | 'CHARGER' | 'JUGGERNAUT' | 'TURRET' | 'PATROL_LINE' | 'CHAMPION' | 'APEX';
  patrolSummary: string;
  blockedAngles: SwingAngle[];
  weakAngles: SwingAngle[];
  weakFacings: EnemyFacing[];
  harvestAngle: SwingAngle;
  requiredElementForKey?: ElementStyle; // For Tier 3 Apex Boss Jailbreak component
  dropPartId: string;
  jailbreakDropId?: string;
  attackWindupMs: number;
  recoveryMs: number;
  primaryColor: string;
  accentColor: string;
  silhouette: 'RAPTOR' | 'JUGGERNAUT' | 'MANTIS' | 'DRONE' | 'GLADIATRIX' | 'BUTCHER' | 'REX' | 'KAISER' | 'MATRIARCH';
}

export interface GridEnemy {
  uid: string;
  defId: string;
  x: number;
  y: number;
  dir: CardinalDir;
  hp: number;
  maxHp: number;
  alerted: boolean;
  stepCounter: number;
  isMiniBoss?: boolean;
  stunTurns?: number;
  organIntegrity?: number;
  sealBroken?: boolean;
}

export interface GridTile {
  x: number;
  y: number;
  type: TileType;
  biome: BiomeId;
  explored: boolean;
  objectiveDone?: boolean;
  crateLooted?: boolean;
  gateOpen?: boolean;
}

export interface FieldToolItem {
  uid: string;
  type: 'QUICK_WELD' | 'STAMINA_RATION' | 'GUARD_SCANNER';
  name: string;
  description: string;
}

export interface WeaponState {
  top: MonsterPart | null;
  bottom: MonsterPart | null;
  left: MonsterPart | null;
  right: MonsterPart | null;
  core: MonsterPart | null;
}

export interface MeditationPillars {
  // I. Anatomical Recall
  muscleMemoryGrip: boolean; // +1 starting Wisdom
  fieldSurgeonsKnot: boolean; // -1 turn to grafts
  limbPreservation: boolean; // harder to destroy organs
  // II. Temporal Resistance
  chronoSlip: boolean; // every 5th grid step costs 0 broadcast seconds
  adrenalineHangover: boolean; // +300ms punish window after dodging
  sponsorHack: boolean; // -20% biome objective requirements
  // III. Cast-Iron Stomach
  toxinTolerance: boolean; // halves smuggled ration handicaps
  pocketExpansion: boolean; // Toilet stash expands from 2 to 4 slots
  dualRationPrep: boolean; // eat paste + smuggled organ together
}

export interface BestiaryIntel {
  encountered: boolean;
  kills: number;
  severs: number;
  weaknessRevealed: boolean;
  partHarvested: boolean;
}

export interface MetaProgression {
  memoryShards: number;
  totalRuns: number;
  bestOvertimeWave: number;
  jailbreaksCompleted: number;
  toiletStash: MonsterPart[];
  pillars: MeditationPillars;
  bestiary: Record<string, BestiaryIntel>;
}

export interface ActiveRunBuffs {
  pasteEaten: boolean;
  smuggledPartId: string | null;
  bonusMaxHp: number;
  bonusMaxStamina: number;
  extraStartingWisdom: number;
  freeStepEvery3: boolean;
  craftingTurnDelta: number;
  dodgeRecoveryPenaltyMs: number;
  bareFistCorrosive: boolean;
  healingMultiplier: number;
  highlightWeakAngles: boolean;
  crtStaticOnHit: boolean;
  freezeClockWhileCrafting: boolean;
  missedSwingStaminaPenalty: number;
}

export interface GraftSession {
  part: MonsterPart;
  targetSlot: WeaponSlotId;
  turnsRemaining: number;
  totalTurns: number;
}

export interface CombatState {
  enemyUid: string;
  def: EnemyDefinition;
  enemyHp: number;
  enemyMaxHp: number;
  organIntegrity: number; // 0-100; hitting armored blocks degrades it; surgical hits preserve it
  sealBroken: boolean; // For Apex bosses, requires matching elemental + directional strike
  facing: EnemyFacing;
  facingTimerMs: number;
  enemyPhase: 'IDLE' | 'WINDUP' | 'STRIKE' | 'RECOVER' | 'STUNNED';
  enemyPhaseTimerMs: number;
  enemyAttackAngle: SwingAngle;
  playerDodgeDir: 'NONE' | 'LEFT' | 'RIGHT';
  playerDodgeTimerMs: number;
  playerGuarding: boolean;
  playerActionLockMs: number;
  lastSwingAngle: SwingAngle | null;
  lastSwingTimestamp: number;
  lastHitResult: string;
  consecutiveSameAngle: number;
  openHits: number;
  weaponless: boolean;
  scannerActive: boolean;
  bleedStacks: number;
  acidStacks: number;
  hitFlashMs: number;
  playerHitFlashMs: number;
  isMiniBoss: boolean;
}

export interface BroadcastLogEntry {
  id: string;
  text: string;
  mood: CrowdMood;
  timestamp: string;
}

export interface SponsorDroneVisual {
  active: boolean;
  x: number; // normalized 0..1 across viewport
  y: number;
  label: string;
  timerMs: number;
}

export interface CombatVictorySummary {
  enemyName: string;
  enemyEra: string;
  enemyTier: 1 | 2 | 3;
  isMiniBoss: boolean;
  finishingAngle: SwingAngle;
  finishingElement: ElementStyle;
  finishingFacing: EnemyFacing;
  harvestAngle: SwingAngle;
  organIntegrity: number;
  organPreserved: boolean;
  sealBroken: boolean;
  hasJailbreakDrop: boolean;
  droppedPart: MonsterPart | null;
  droppedKey: MonsterPart | null;
  xpGain: number;
  shardGain: number;
  newWisdom: number;
  wisdomLeveledUp: boolean;
  miniBossHeal: number;
  miniBossToolName: string | null;
}
