import {
  BiomeId,
  CrowdMood,
  ElementStyle,
  EnemyDefinition,
  MetaProgression,
  MonsterPart,
} from '../types/game';

export const BIOME_META: Record<
  BiomeId,
  {
    name: string;
    shortName: string;
    era: string;
    wallBase: string;
    wallTrim: string;
    floorColor: string;
    ceilingColor: string;
    objectiveName: string;
    apexBossId: string;
  }
> = {
  RING: {
    name: 'Central Broadcast Ring',
    shortName: 'Broadcast Ring',
    era: 'Prime Time Studio',
    wallBase: '#272c36',
    wallTrim: '#f59e0b',
    floorColor: '#15181f',
    ceilingColor: '#0b0d11',
    objectiveName: 'Studio Center',
    apexBossId: '',
  },
  SLAUGHTERHOUSE: {
    name: 'Brutalist Slaughterhouse',
    shortName: 'Slaughterhouse',
    era: 'Industrial Sector',
    wallBase: '#3a2224',
    wallTrim: '#b91c1c',
    floorColor: '#1a1112',
    ceilingColor: '#0e090a',
    objectiveName: 'Sever Meat-Hook Relays',
    apexBossId: 'iron_butcher',
  },
  BIODOME: {
    name: 'Cretaceous Bio-Dome',
    shortName: 'Cretaceous Dome',
    era: '66M BCE Bio-Mod',
    wallBase: '#1e3528',
    wallTrim: '#10b981',
    floorColor: '#111b15',
    ceilingColor: '#09110d',
    objectiveName: 'Shatter Amber Incubators',
    apexBossId: 'alpha_rex',
  },
  TRENCH: {
    name: '1918 Verdun Trench Set',
    shortName: 'Verdun Trench',
    era: 'Alt-1918 Steam-Horror',
    wallBase: '#383226',
    wallTrim: '#d97706',
    floorColor: '#191610',
    ceilingColor: '#0d0c09',
    objectiveName: 'Short Arc-Pylons',
    apexBossId: 'kaiser_shell',
  },
  COLONY: {
    name: '24th-C. Colony Lab',
    shortName: 'Colony Lab',
    era: '24th-C. Quarantine',
    wallBase: '#222f3c',
    wallTrim: '#38bdf8',
    floorColor: '#10171d',
    ceilingColor: '#090d11',
    objectiveName: 'Purge Bio-Containment Valves',
    apexBossId: 'null_matriarch',
  },
};

export const MONSTER_PARTS: Record<string, MonsterPart> = {
  serrated_tail_whip: {
    id: 'serrated_tail_whip',
    sourceMonsterId: 'chrono_raptor',
    name: 'Serrated Tail-Whip',
    slot: 'BOTTOM',
    element: 'BLEED',
    bonusDamage: 14,
    description: 'Low (A) Bleed sweep that trips chargers and tears open industrial seals.',
    rationBuff: '+1 Free Step every 3 grid tiles.',
    rationHandicap: '+2 turns to all overworld crafting.',
  },
  piston_maul: {
    id: 'piston_maul',
    sourceMonsterId: 'inquisition_juggernaut',
    name: 'Piston Maul',
    slot: 'TOP',
    element: 'CONCUSSIVE',
    bonusDamage: 18,
    description: 'High (Y) Concussive shockwave that shatters heavy shields and reinforced bone.',
    rationBuff: 'Heavy stagger +1 starting Wisdom.',
    rationHandicap: 'Slower Punch-Out!! dodge recovery.',
  },
  acid_gland: {
    id: 'acid_gland',
    sourceMonsterId: 'void_spitter_mantis',
    name: 'Acid-Gland',
    slot: 'RIGHT',
    element: 'ACID',
    bonusDamage: 15,
    description: 'Right (B) Acid spray cone that melts heavy armor plating.',
    rationBuff: 'Bare fists/shiv deal corrosive damage.',
    rationHandicap: '-30% healing effectiveness.',
  },
  arc_capacitor: {
    id: 'arc_capacitor',
    sourceMonsterId: 'trench_wraith_drone',
    name: 'Arc-Capacitor',
    slot: 'LEFT',
    element: 'SHOCK',
    bonusDamage: 15,
    description: 'Left (X) Shock lightning stun on horizontal swings.',
    rationBuff: 'Highlights enemy weak angles automatically.',
    rationHandicap: 'Taking damage triggers brief CRT static blind.',
  },
  chrono_shard: {
    id: 'chrono_shard',
    sourceMonsterId: 'primordial_gladiatrix',
    name: 'Chrono-Shard',
    slot: 'CORE',
    element: 'TEMPORAL',
    bonusDamage: 12,
    description: 'Core slot: every swing triggers a delayed temporal echo hit.',
    rationBuff: 'Freezes broadcast clock while grafting.',
    rationHandicap: 'Extra stamina drain on missed swings.',
  },
  // 4 Rare Jailbreak Components from Apex Bosses
  master_override_fob: {
    id: 'master_override_fob',
    sourceMonsterId: 'iron_butcher',
    name: 'Master Override Key-Fob',
    slot: 'CORE',
    element: 'BLEED',
    bonusDamage: 20,
    description: 'Jailbreak Component (1/4): Unlocks the maintenance service hatch from the arena side.',
    rationBuff: 'Dangerous to eat — save for Jailbreak!',
    rationHandicap: 'Irreversible loss of Jailbreak key if eaten.',
    isJailbreakKey: true,
    jailbreakBiome: 'SLAUGHTERHOUSE',
    breakoutFunction: 'Unlocks the maintenance/elevator service hatch from the arena side.',
  },
  biolock_bypass_gland: {
    id: 'biolock_bypass_gland',
    sourceMonsterId: 'alpha_rex',
    name: 'Bio-Lock Bypass Gland',
    slot: 'CORE',
    element: 'CONCUSSIVE',
    bonusDamage: 20,
    description: 'Jailbreak Component (2/4): Spoofs the genetic/biometric scanner on the broadcast lift.',
    rationBuff: 'Dangerous to eat — save for Jailbreak!',
    rationHandicap: 'Irreversible loss of Jailbreak key if eaten.',
    isJailbreakKey: true,
    jailbreakBiome: 'BIODOME',
    breakoutFunction: 'Spoofs the genetic/biometric scanner on the broadcast lift.',
  },
  capacitor_surge_core: {
    id: 'capacitor_surge_core',
    sourceMonsterId: 'kaiser_shell',
    name: 'Capacitor Surge Core',
    slot: 'CORE',
    element: 'SHOCK',
    bonusDamage: 20,
    description: 'Jailbreak Component (3/4): Supplies the power spike needed to force open a sealed temporal gate.',
    rationBuff: 'Dangerous to eat — save for Jailbreak!',
    rationHandicap: 'Irreversible loss of Jailbreak key if eaten.',
    isJailbreakKey: true,
    jailbreakBiome: 'TRENCH',
    breakoutFunction: 'Supplies the power spike needed to force open a sealed temporal gate.',
  },
  temporal_phase_injector: {
    id: 'temporal_phase_injector',
    sourceMonsterId: 'null_matriarch',
    name: 'Temporal Phase-Injector',
    slot: 'CORE',
    element: 'ACID',
    bonusDamage: 20,
    description: 'Jailbreak Component (4/4): Bridges your step-grid perception with the Overlords fluid timeline.',
    rationBuff: 'Dangerous to eat — save for Jailbreak!',
    rationHandicap: 'Irreversible loss of Jailbreak key if eaten.',
    isJailbreakKey: true,
    jailbreakBiome: 'COLONY',
    breakoutFunction: 'Bridges your step-grid perception with the Overlords fluid timeline.',
  },
};

export const ENEMY_DEFINITIONS: Record<string, EnemyDefinition> = {
  chrono_raptor: {
    id: 'chrono_raptor',
    name: 'Chrono-Raptor',
    era: 'Cretaceous Bio-Mod',
    biome: 'BIODOME',
    tier: 1,
    maxHp: 75,
    baseDamage: 14,
    patrolStyle: 'CHARGER',
    patrolSummary: 'Moves 1 tile/step; sprints 2 tiles when spotting player.',
    blockedAngles: ['TOP'],
    weakAngles: ['BOTTOM'],
    weakFacings: ['SIDE', 'BACK'],
    harvestAngle: 'BOTTOM',
    dropPartId: 'serrated_tail_whip',
    attackWindupMs: 850,
    recoveryMs: 1100,
    primaryColor: '#16a34a',
    accentColor: '#bef264',
    silhouette: 'RAPTOR',
  },
  inquisition_juggernaut: {
    id: 'inquisition_juggernaut',
    name: 'Inquisition Juggernaut',
    era: '15th-C. Cyber-Zealot',
    biome: 'SLAUGHTERHOUSE',
    tier: 1,
    maxHp: 95,
    baseDamage: 18,
    patrolStyle: 'JUGGERNAUT',
    patrolSummary: 'Moves 1 tile every 2 steps. Heavy tower shield.',
    blockedAngles: ['LEFT'],
    weakAngles: ['RIGHT', 'TOP'],
    weakFacings: ['SIDE', 'BACK'],
    harvestAngle: 'TOP',
    dropPartId: 'piston_maul',
    attackWindupMs: 1050,
    recoveryMs: 1250,
    primaryColor: '#dc2626',
    accentColor: '#fbbf24',
    silhouette: 'JUGGERNAUT',
  },
  void_spitter_mantis: {
    id: 'void_spitter_mantis',
    name: 'Void-Spitter Mantis',
    era: '24th-C. Colony',
    biome: 'COLONY',
    tier: 1,
    maxHp: 70,
    baseDamage: 15,
    patrolStyle: 'TURRET',
    patrolSummary: 'Stationary turret; retreats 1 tile if approached.',
    blockedAngles: ['BOTTOM'],
    weakAngles: ['RIGHT', 'TOP'],
    weakFacings: ['FRONT', 'SIDE'],
    harvestAngle: 'RIGHT',
    dropPartId: 'acid_gland',
    attackWindupMs: 900,
    recoveryMs: 1050,
    primaryColor: '#0284c7',
    accentColor: '#4ade80',
    silhouette: 'MANTIS',
  },
  trench_wraith_drone: {
    id: 'trench_wraith_drone',
    name: 'Trench-Wraith Drone',
    era: 'Alt-1918 Steam-Horror',
    biome: 'TRENCH',
    tier: 1,
    maxHp: 80,
    baseDamage: 16,
    patrolStyle: 'PATROL_LINE',
    patrolSummary: 'Moves 2 tiles/step in straight lines; turns at walls.',
    blockedAngles: ['BOTTOM'],
    weakAngles: ['LEFT', 'RIGHT'],
    weakFacings: ['BACK', 'SIDE'],
    harvestAngle: 'LEFT',
    dropPartId: 'arc_capacitor',
    attackWindupMs: 800,
    recoveryMs: 1000,
    primaryColor: '#d97706',
    accentColor: '#38bdf8',
    silhouette: 'DRONE',
  },
  primordial_gladiatrix: {
    id: 'primordial_gladiatrix',
    name: 'Primordial Gladiatrix',
    era: 'Broadcast Star Champion',
    biome: 'RING',
    tier: 2,
    maxHp: 120,
    baseDamage: 20,
    patrolStyle: 'CHAMPION',
    patrolSummary: 'Hunts player directly during commercial breaks & final minutes.',
    blockedAngles: [],
    weakAngles: ['LEFT', 'RIGHT', 'TOP', 'BOTTOM'],
    weakFacings: ['BACK'],
    harvestAngle: 'TOP',
    dropPartId: 'chrono_shard',
    attackWindupMs: 750,
    recoveryMs: 950,
    primaryColor: '#f59e0b',
    accentColor: '#fef08a',
    silhouette: 'GLADIATRIX',
  },
  // 4 Tier-3 Apex Bosses
  iron_butcher: {
    id: 'iron_butcher',
    name: 'The Iron Butcher',
    era: 'Slaughterhouse Apex',
    biome: 'SLAUGHTERHOUSE',
    tier: 3,
    maxHp: 185,
    baseDamage: 24,
    patrolStyle: 'APEX',
    patrolSummary: 'Apex Boss guarding the Slaughterhouse maintenance hatch key.',
    blockedAngles: ['LEFT', 'TOP'],
    weakAngles: ['BOTTOM', 'RIGHT'],
    weakFacings: ['SIDE', 'BACK'],
    harvestAngle: 'BOTTOM',
    requiredElementForKey: 'BLEED',
    dropPartId: 'piston_maul',
    jailbreakDropId: 'master_override_fob',
    attackWindupMs: 950,
    recoveryMs: 1100,
    primaryColor: '#991b1b',
    accentColor: '#f87171',
    silhouette: 'BUTCHER',
  },
  alpha_rex: {
    id: 'alpha_rex',
    name: 'Alpha Rex-09',
    era: 'Bio-Dome Apex',
    biome: 'BIODOME',
    tier: 3,
    maxHp: 195,
    baseDamage: 25,
    patrolStyle: 'APEX',
    patrolSummary: 'Apex Boss guarding the Bio-Lock Bypass Gland behind an armored skull crest.',
    blockedAngles: ['LEFT', 'RIGHT'],
    weakAngles: ['TOP'],
    weakFacings: ['SIDE', 'BACK'],
    harvestAngle: 'TOP',
    requiredElementForKey: 'CONCUSSIVE',
    dropPartId: 'serrated_tail_whip',
    jailbreakDropId: 'biolock_bypass_gland',
    attackWindupMs: 920,
    recoveryMs: 1150,
    primaryColor: '#15803d',
    accentColor: '#facc15',
    silhouette: 'REX',
  },
  kaiser_shell: {
    id: 'kaiser_shell',
    name: 'Dreadnought Kaiser-Shell',
    era: '1918 Trench Apex',
    biome: 'TRENCH',
    tier: 3,
    maxHp: 205,
    baseDamage: 23,
    patrolStyle: 'APEX',
    patrolSummary: 'Apex Boss shielded by brass bulkheads; core exposed to Shock/Arc left hooks.',
    blockedAngles: ['TOP', 'BOTTOM'],
    weakAngles: ['LEFT'],
    weakFacings: ['SIDE', 'BACK'],
    harvestAngle: 'LEFT',
    requiredElementForKey: 'SHOCK',
    dropPartId: 'arc_capacitor',
    jailbreakDropId: 'capacitor_surge_core',
    attackWindupMs: 1000,
    recoveryMs: 1200,
    primaryColor: '#92400e',
    accentColor: '#38bdf8',
    silhouette: 'KAISER',
  },
  null_matriarch: {
    id: 'null_matriarch',
    name: 'Null-Spitter Matriarch',
    era: '24th-C. Colony Apex',
    biome: 'COLONY',
    tier: 3,
    maxHp: 190,
    baseDamage: 24,
    patrolStyle: 'APEX',
    patrolSummary: 'Apex Boss encased in temporal chitin; melts under Acid/Corrosive right slashes.',
    blockedAngles: ['BOTTOM', 'LEFT'],
    weakAngles: ['RIGHT', 'TOP'],
    weakFacings: ['SIDE', 'BACK'],
    harvestAngle: 'RIGHT',
    requiredElementForKey: 'ACID',
    dropPartId: 'acid_gland',
    jailbreakDropId: 'temporal_phase_injector',
    attackWindupMs: 880,
    recoveryMs: 1050,
    primaryColor: '#0369a1',
    accentColor: '#a3e635',
    silhouette: 'MATRIARCH',
  },
};

export const ELEMENT_LABELS: Record<ElementStyle, { label: string; color: string; short: string }> = {
  PHYSICAL: { label: 'Steel/Bone', color: '#94a3b8', short: 'PHYS' },
  BLEED: { label: 'Bleed / Serrated', color: '#ef4444', short: 'BLEED' },
  CONCUSSIVE: { label: 'Concussive / Blast', color: '#f59e0b', short: 'BLAST' },
  SHOCK: { label: 'Shock / Arc', color: '#38bdf8', short: 'SHOCK' },
  ACID: { label: 'Acid / Corrosive', color: '#4ade80', short: 'ACID' },
  TEMPORAL: { label: 'Temporal Echo', color: '#e879f9', short: 'TIME' },
};

export const PILLAR_DEFS = [
  {
    pillar: 'I. Anatomical Recall',
    items: [
      {
        key: 'muscleMemoryGrip' as const,
        name: 'Muscle Memory Grip',
        cost: 25,
        effect: 'Start every broadcast with +1 Wisdom (3 immediate graft slots).',
      },
      {
        key: 'fieldSurgeonsKnot' as const,
        name: "Field Surgeon's Knot",
        cost: 35,
        effect: 'Reduce all overworld weapon graft durations by 1 turn.',
      },
      {
        key: 'limbPreservation' as const,
        name: 'Limb Preservation',
        cost: 30,
        effect: 'Halves organ integrity damage when hitting armored zones.',
      },
    ],
  },
  {
    pillar: 'II. Temporal Resistance',
    items: [
      {
        key: 'chronoSlip' as const,
        name: 'Chrono-Slip',
        cost: 30,
        effect: 'Every 5th grid step costs 0 seconds on the broadcast clock.',
      },
      {
        key: 'adrenalineHangover' as const,
        name: 'Adrenaline Hangover',
        cost: 35,
        effect: '+0.35s extra punish window after weaving an enemy strike.',
      },
      {
        key: 'sponsorHack' as const,
        name: 'Sponsor Hack',
        cost: 40,
        effect: 'Trigger biome Drone Drops faster with reduced objective quotas.',
      },
    ],
  },
  {
    pillar: 'III. Cast-Iron Stomach',
    items: [
      {
        key: 'toxinTolerance' as const,
        name: 'Toxin Tolerance',
        cost: 25,
        effect: 'Halves physiological handicaps from eating smuggled parts.',
      },
      {
        key: 'pocketExpansion' as const,
        name: 'Pocket Expansion',
        cost: 45,
        effect: 'Expands your Toilet Pocket-Universe Stash from 2 to 4 slots.',
      },
      {
        key: 'dualRationPrep' as const,
        name: 'Dual-Ration Prep',
        cost: 40,
        effect: 'Consume Standard Arena Paste AND a Smuggled Part in the same cycle.',
      },
    ],
  },
];

export const INITIAL_META: MetaProgression = {
  memoryShards: 35, // Enough for 1 early upgrade after first look or save up
  totalRuns: 0,
  bestOvertimeWave: 0,
  jailbreaksCompleted: 0,
  toiletStash: [],
  pillars: {
    muscleMemoryGrip: false,
    fieldSurgeonsKnot: false,
    limbPreservation: false,
    chronoSlip: false,
    adrenalineHangover: false,
    sponsorHack: false,
    toxinTolerance: false,
    pocketExpansion: false,
    dualRationPrep: false,
  },
  bestiary: Object.keys(ENEMY_DEFINITIONS).reduce(
    (acc, id) => {
      acc[id] = {
        encountered: id === 'chrono_raptor' || id === 'inquisition_juggernaut',
        kills: 0,
        severs: 0,
        weaknessRevealed: id === 'chrono_raptor',
        partHarvested: false,
      };
      return acc;
    },
    {} as MetaProgression['bestiary']
  ),
};

export function getHostQuip(
  event:
    | 'START'
    | 'STEP'
    | 'GRAFT_START'
    | 'GRAFT_FINISH'
    | 'AMBUSH'
    | 'SEVER'
    | 'RUINED_ORGAN'
    | 'COMMERCIAL'
    | 'DRONE'
    | 'SEAL_BREAK'
    | 'BUZZER'
    | 'LOW_HP'
    | 'CAMPING',
  mood: CrowdMood
): string {
  const pool: Record<typeof event, string[]> = {
    START: [
      'LIVE from the Temporal Ring! Contestant #404 still thinks their memories belong to them!',
      'Twenty minutes on the slaughter clock, folks! Place your bets on which limb flies first!',
    ],
    STEP: [
      'Ooh, look at that cautious footwork—time ticks away with every trembling boot!',
      'Sponsors love a contestant who scouts through the chain-link!',
    ],
    GRAFT_START: [
      'Kneeling on the bloody concrete mid-broadcast?! Bold surgical hubris!',
      'Drop the pipe, grab the wrenches! Let’s see if a predator interrupts the operation!',
    ],
    GRAFT_FINISH: [
      'Disgusting! Magnificent! That Frankenstein monstrosity just gained a fresh appendage!',
      'Bolt tightened! Our ratings spike 14% whenever an organ starts twitching on steel!',
    ],
    AMBUSH: [
      'CAUGHT WITH THEIR PANTS DOWN AND PIPE ON THE FLOOR! Bare fists only, folks!',
      'HAHAHAHA! Mid-surgery ambush! The Overlords couldn’t script slapstick this pure!',
    ],
    SEVER: [
      'CLEAN SURGICAL SEVER! Look at that glistening trophy pop right off the joint!',
      'Prime-time precision! Keep the organ chilled—if you survive the buzzer!',
    ],
    RUINED_ORGAN: [
      'Sloppy hack-job! You pulverized the good meat into worthless telemetry!',
      'All brute force, zero finesse! The culinary sponsors are weeping!',
    ],
    COMMERCIAL: [
      'AND NOW A WORD FROM OUR CHRONO-SPONSORS! Introducing an unscheduled Commercial Mini-Boss!',
      'Commercial Break! Survive this timeline anomaly to crack open the Platinum Crate!',
    ],
    DRONE: [
      'A Real-Time Sponsor Drone screams past temporal dilation with fresh field hardware!',
      'Biome objective cleared! Catch that care package before the floor floods with teeth!',
    ],
    SEAL_BREAK: [
      'WAIT—THE APEX SEAL JUST SHATTERED?! Security, check that contestant’s weapon schematic!',
      'Impossible! Elemental lock bypassed! That component wasn’t meant to leave the arena!',
    ],
    BUZZER: [
      'TWENTY MINUTES REACHED! Congratulations, champion—enjoy your complimentary Overtime death match!',
      'Buzzer rings! Stash one souvenir if you can—you’re going straight back into Overtime!',
    ],
    LOW_HP: [
      'UNDER 15% BLOOD PRESSURE! The crowd is going ABSOLUTELY WILD for an underdog miracle!',
      'One sneeze away from a studio mop-up! Stand and swing, #404!',
    ],
    CAMPING: [
      'Hiding in a dead-end corridor?! BOOOO! Producers, turn up the hazard spotlights!',
      'Dead air kills ratings! Move those boots or we drop a turret on your forehead!',
    ],
  };

  const lines = pool[event];
  const idx = Math.floor(Math.random() * lines.length);
  const prefix =
    mood === 'GOING_WILD'
      ? '[CROWD FRENZY] '
      : mood === 'LAUGHING'
        ? '[JEERING] '
        : mood === 'BOOING'
          ? '[HOSTILE BOOS] '
          : '';
  return prefix + lines[idx];
}
