/**
 * The Play Calling prototype's rules: a deterministic Goblin Raid game of 12 party possessions,
 * each followed by an enemy turn. Pure functions over plain data; the UI replays the frames they return.
 */
import {
  CLASS_INFO,
  CLASSES,
  MOVE,
  MOVES,
  TIER_MULT,
  isFinisher,
  tierIndex,
  type BotPath,
  type Cls,
  type Enabler,
  type Encounter,
  FIRE_MOVES,
  type EnemyKind,
  type HordePlay,
  type Move,
  type Play,
  type PlayStep,
  type Tier,
  enemyInfo,
  hordePlays,
} from './content';
import { getWeek, type WeekLine } from './week';
import type { DisabledWhat, PointSplit, Tag } from './events';

export interface Tuning {
  gateHp: number;
  goblinHp: number;
  /** The Crypt's skeletons (each minion type has its own HP). */
  skeletonHp: number;
  shotPoints: number;
  championPoints: number;
  bossPoints: number;
  bountyPoints: number;
  usagePerTouch: number;
  hordeDamage: number;
  championHp: number;
  /** Hard: Champions' HP and damage ×. */
  hardMult: number;
  hordeHitPoints: number;
  /** Hard: a Champion's hit scores this instead of hordeHitPoints (0 = the same). */
  hardHitPoints: number;
  /** The ram scores 1 per this much damage to the gate. */
  ramPer: number;
  /** The objective's push: +this each turn the ram hits the gate or the Ritual grows. */
  pushPoints: number;
  /** A Champion (not the boss) taken down comes back at half HP this many possessions later, once (0 = never). */
  champReturn: number;
  /** Defense: each hero off the ball adds this chance (× its defensive tier) to stop the horde's play. */
  stopBase: number;
  /** The most that defense can reach. */
  stopCap: number;
  /** Armor on the hero the horde's play is aimed at adds this to the stop chance per point (0 = off; the cap still holds). */
  armorStop?: number;
  /** Provoke's Armor goes to the hero the horde's play is aimed at (the Warrior if its striker is Taunted), not the finisher (1 = on). */
  armorGuard?: number;
  /** The Hexer's Hex (Enervate in the Crypt) takes away a hero's Dodge. */
  hexClearsQuick?: boolean;
  /** The horde's fast break when your finisher is stopped. */
  turnoverPoints: number;
  /** The Crypt: what the ritual scores each enemy turn while it lasts (to halftime, or until the Necromancer falls). */
  ritualClock: number;
  /** The Necromancer is warded while at least this many skeletons stand. */
  wardMin: number;
  /** The bounty for taking down the Necromancer before halftime (the ritual breaks). */
  necroBounty: number;
  /** The Lich's takedown value. */
  lichPoints: number;
  /** The Lich's HP ×, over the boss's (it's the fight the ritual was for). */
  lichHp: number;
  /** The Death Bolt: this × the Lich's hit, every enemy turn, ignoring Armor. */
  boltMult: number;
  /** Hard: the ritual scores this much more each turn. */
  hardClock: number;
  /** The phylactery's HP (holy damage only). */
  phylacteryHp: number;
  /** The phylactery's takedown value. */
  phylacteryPoints: number;
  /** The Wraith's Wail: this share of its hit, every enemy turn, ignoring Armor. */
  wailMult: number;
  /** The Wraith re-forms this many possessions after it's destroyed, while the phylactery stands. */
  wraithReform: number;
  /** The Crypt raises 1 skeleton per this many opposing points. */
  skeletonPer: number;
  /** At most this many goblins crew the ram (each of the first four pushes a quarter of the hit, each extra adds 1). */
  ramCap: number;
  /** The Wight's Unholy Vigor: the ritual scores this much more each turn while it stands. */
  vigor: number;
  /** The Crypt's Shambling Mass starts at this share of its Champion's hit. */
  massStart: number;
  /** Its hit grows this much for each skeleton it absorbs (one each enemy turn). */
  massGrowth: number;
  /** The Crypt's open graves at the start (each raises a skeleton every enemy turn while the ritual lasts). */
  graves: number;
  /** Each open grave adds this much to the ritual every enemy turn (0 = off). */
  graveRitual: number;
  /** After the ritual, the phylactery can't be hit while this many skeletons stand (0 = off). */
  phylWard: number;
  /** The skeletons guard the phylactery from the start, not only after the ritual. */
  phylWardAlways?: boolean;
  /** The dead are loose: once the ritual ends, standing skeletons score 1 each enemy turn, up to this many (0 = off). */
  deadLoose: number;
  /** …not counting this many skeletons. */
  deadLooseFree: number;
  /** At halftime the open graves sink: no more points for closing them (1 = on, 0 = off). */
  graveSink: number;
  /** Destroying the horde (clearing the board) scores this for each possession left, at least once. */
  clearBonus: number;
  /** The Crypt's dead: 1 = a weapon kill leaves a bone pile that rises again; 0 = any kill sticks; 2 = only fire and holy damage touch skeletons. */
  restless: number;
  /** The Crypt: wounded skeletons heal to full at the end of every possession (1 = on). */
  reknit: number;
  /** The Goblin Raid: how many Sappers (one a quarter from Q1), their HP and takedown points. */
  sappers: number;
  sapperHp: number;
  sapperPoints: number;
  /** A charge's gate damage (× the Sapper's tier). */
  chargeGate: number;
  /** A charge's HP: a real hit defuses it, a splash (Spacing's 2 to all) doesn't. */
  chargeHp: number;
  /** A Sapper plants again this many enemy turns after its last charge. */
  sapperReplant: number;
  /** The Goblin Raid: the Sharpshooter's arrival quarter. */
  sharpQ: number;
  /** The Chieftain strikes when no other Champion can (1 = on). */
  chiefStrikes: number;
  /** What the Chieftain adds to his own strike. */
  chiefBonus: number;
  /**
   * The Wolf Riders: this many outriders arrive in quarter wolfQ (0 = none), with wolfHp HP, Dodge, worth wolfPoints.
   * The rout doesn't send them home. Each torches the gate for wolfGate a turn while it stands, then raids for wolfRaid.
   */
  wolfRiders: number;
  wolfQ: number;
  wolfHp: number;
  wolfGate: number;
  wolfRaid: number;
  wolfPoints: number;
  /**
   * The Chieftain leads from behind the lines (1 = on): out of reach (no hit, splash or pick touches him) until the
   * horde calls him as its finisher, which shows in Horde calls a possession before he strikes. He still Rallies and Commands.
   */
  chiefAloof: number;
  /** What the gate falling scores. */
  breachBonus: number;
  /** The Bugbear Brute (1 = on): arrives in quarter bruteQ with Taunt and bruteArmor, bruteHp × the average Champion's HP. */
  brute: number;
  bruteQ: number;
  bruteArmor: number;
  bruteHp: number;
  /** The Brute answers the call (1 = on): it arrives the turn after the last hitter falls, if that's before bruteQ. */
  bruteEarly: number;
  /**
   * The horde hunts your top scorer (1 = on): in the second half, Storm the Walls aims at the hero who has scored the
   * most (lowest HP breaks a tie) instead of the one with the least HP left.
   */
  huntStar: number;
  /** The Goblin Firebomber (1 = on): arrives with the Brute (bruteQ), fbHp × the average Champion's HP; its Firepot hits every hero for fbSplash. */
  firebomber: number;
  fbHp: number;
  fbSplash: number;
  /** A called strike that lands on the hunted top scorer scores this much more. */
  huntBonus: number;
  /** The Wolf Riders are Dodge (1 = on). */
  wolfQuick: number;
  /** At the rout, the goblins on the field flee too unless the gate has fallen (1 = on). */
  routGoblins: number;
  /** The berserk Troll can't be Taunted or Disabled (1 = on). */
  berserkImmune: number;
  /** A hit of at least this much on the Shaman about to strike breaks its spell (a splash doesn't). */
  boltBreak: number;
  /** The Shaman's Earthquake: strikes every this many enemy turns, for this much gate damage (× its tier). */
  boltCharge: number;
  boltGate: number;
  /** The Troll's HP × (over its Champion's), and its toll: this × its hit on each finisher that damages the Chieftain. */
  trollHp: number;
  tollMult: number;
  /** The toll is also paid by finishers on the Troll itself (1 = on). */
  tollOnTroll: number;
  /** Enablers that damage the Chieftain (or the Troll) pay the toll too (1 = on). */
  tollEnablers: number;
  /** The berserk Troll's Rampage: this × its hit, every enemy turn, ignoring Armor. */
  rampageMult: number;
  /** The Troll's toll and Rampage can't be dodged by a hero with Dodge (1 = on). */
  trollSure: number;
  /** The Chieftain's Rally: this many goblins every other enemy turn. */
  rallyGoblins: number;
  /** Pillage scores at most this much a turn (0 = no cap). */
  pillageCap: number;
  /** The Dragon's Lair: the kobolds' HP. */
  koboldHp: number;
  /** The sleep meter: the dragon wakes when the noise reaches this. */
  sleepMax: number;
  /** Noise: a chest opened, a kobold taken down, a Champion taken down, an area move (Spacing, Chain Lightning, Volley, Meteor). */
  noiseChest: number;
  noiseKobold: number;
  noiseChampion: number;
  noiseArea: number;
  /** The sleeping breath: snoreBase a turn, +1 for every snoreStep noise on the meter. */
  snoreBase: number;
  snoreStep: number;
  /** Hard: the sleeping breath scores this much more each turn. */
  hardSnore: number;
  /** Treasure chests: how many (two in Q1, then one in Q2 and one in Q3), their HP, points and gold. One is a Mimic. */
  chests: number;
  chestHp: number;
  /** At most this many kobolds guard each chest (the rest are loose). */
  chestGuards: number;
  /** Each enemy turn, up to this many loose kobolds move to guard chests short of guards (one per chest; 0 = off). */
  koboldRoam: number;
  chestPoints: number;
  chestGold: number;
  /** The Mimic, once revealed: HP, hit and takedown points. */
  mimicHp: number;
  mimicDamage: number;
  /** The Scale Priest's chant: completes every chantCharge enemy turns for chantNoise on the meter (awake: heals the dragon chantHeal × its tier). */
  chantCharge: number;
  chantNoise: number;
  chantHeal: number;
  /** The Kobold Trapper's snares: one every snareEvery turns, hitting for snareDamage × its tier; a snare's HP. */
  snareEvery: number;
  snareDamage: number;
  snareHp: number;
  /** The fixed fire vents: how many, HP, damage, and how often each erupts. */
  vents: number;
  ventHp: number;
  ventDamage: number;
  ventEvery: number;
  /** The Wyrmling snatches up to this much gold a turn. */
  stealGold: number;
  /** The dragon: HP × (over the boss's), the ambush's damage ×, its takedown points. */
  dragonHp: number;
  ambushMult: number;
  dragonPoints: number;
  /** Fire Breath, awake: this × the dragon's hit to every hero (Armor counts), +1 for every furyPer gold held right now (live fury); it scores breathPoints. */
  breathMult: number;
  breathPoints: number;
  /** Awake, the dragon strikes in the horde's called plays: 0 off, 1 after the other hitters, 2 first. */
  dragonCalls: number;
  furyPer: number;
  /** The Gorger (Q3): HP gorgerHp + gorgerPerMeal per first-half body, at most gorgerCap. */
  gorgerHp: number;
  gorgerPerMeal: number;
  gorgerCap: number;
  /** Its digestion each turn: gorgerDmg, +1 per gorgerDmgStep meals (ignores Armor). */
  gorgerDmg: number;
  gorgerDmgStep: number;
  /** A single hit this big breaks its rear. */
  gorgerBreak: number;
  /** Damage on it that cuts a swallowed hero out (+cutPoints). */
  cutOut: number;
  cutPoints: number;
  /** The horde scores this per turn of digestion. */
  digestPoints: number;
  gorgerPoints: number;
  /** Its arrival's noise on the sleep meter. */
  gorgerNoise: number;
  /** A digested hero: it heals and grows by this. */
  gorgerFeed: number;
  /** Slaying the dragon opens the hoard: this much gold. */
  hoardGold: number;
}
export const DEFAULT_TUNING: Tuning = {
  gateHp: 70,
  goblinHp: 9,
  skeletonHp: 7,
  shotPoints: 2,
  championPoints: 4,
  bossPoints: 8,
  bountyPoints: 6,
  // A drafted lineup's picked games total about 136 true usage (median over weeks 1–20 and all four draft modes), so 3.8 gives about 36 touches.
  usagePerTouch: 3.8,
  hordeDamage: 0.75,
  championHp: 1,
  hardMult: 1,
  hordeHitPoints: 2,
  hardHitPoints: 3,
  ramPer: 3,
  pushPoints: 0,
  champReturn: 0,
  stopBase: 0.12,
  stopCap: 0.6,
  armorStop: 0.05,
  armorGuard: 1,
  hexClearsQuick: true,
  turnoverPoints: 2,
  ritualClock: 4,
  wardMin: 3,
  necroBounty: 3,
  lichPoints: 8,
  lichHp: 3,
  boltMult: 1.25,
  hardClock: 1,
  phylacteryHp: 30,
  phylacteryPoints: 4,
  wailMult: 0.75,
  wraithReform: 1,
  skeletonPer: 60,
  ramCap: 6,
  vigor: 1,
  massStart: 0.5,
  massGrowth: 4,
  graves: 4,
  graveRitual: 0,
  phylWard: 0,
  deadLoose: 8,
  deadLooseFree: 3,
  graveSink: 1,
  clearBonus: 2,
  restless: 0,
  reknit: 1,
  sappers: 3,
  sapperHp: 20,
  sapperPoints: 2,
  chargeGate: 12,
  chargeHp: 6,
  sapperReplant: 2,
  boltCharge: 2,
  boltBreak: 6,
  sharpQ: 1,
  chiefStrikes: 1,
  chiefBonus: 3,
  berserkImmune: 1,
  routGoblins: 1,
  wolfRiders: 3,
  wolfQ: 3,
  wolfHp: 12,
  wolfGate: 1,
  wolfRaid: 1,
  wolfPoints: 2,
  wolfQuick: 1,
  chiefAloof: 1,
  breachBonus: 5,
  brute: 1,
  bruteQ: 2,
  bruteArmor: 1,
  bruteHp: 0.8,
  bruteEarly: 0,
  huntStar: 1,
  firebomber: 1,
  fbHp: 0.7,
  fbSplash: 3,
  huntBonus: 3,
  boltGate: 10,
  trollHp: 1.5,
  tollMult: 0.6,
  tollOnTroll: 1,
  tollEnablers: 0,
  rampageMult: 0.75,
  trollSure: 1,
  rallyGoblins: 1,
  pillageCap: 4,
  koboldHp: 8,
  sleepMax: 30,
  noiseChest: 3,
  noiseKobold: 1,
  noiseChampion: 2,
  noiseArea: 2,
  snoreBase: 1,
  snoreStep: 8,
  hardSnore: 1,
  chests: 4,
  chestHp: 12,
  chestGuards: 2,
  koboldRoam: 1,
  chestPoints: 2,
  chestGold: 25,
  mimicHp: 24,
  mimicDamage: 8,
  chantCharge: 2,
  chantNoise: 4,
  chantHeal: 10,
  snareEvery: 2,
  snareDamage: 6,
  snareHp: 5,
  vents: 2,
  ventHp: 10,
  ventDamage: 6,
  ventEvery: 3,
  stealGold: 25,
  dragonHp: 2.25,
  ambushMult: 1.5,
  dragonPoints: 20,
  breathMult: 0.35,
  breathPoints: 3,
  dragonCalls: 2,
  furyPer: 25,
  gorgerHp: 40,
  gorgerPerMeal: 3,
  gorgerCap: 80,
  gorgerDmg: 6,
  gorgerDmgStep: 4,
  gorgerBreak: 12,
  cutOut: 15,
  cutPoints: 2,
  digestPoints: 2,
  gorgerPoints: 6,
  gorgerNoise: 5,
  gorgerFeed: 10,
  hoardGold: 50,
};
export type Difficulty = 'normal' | 'hard';

export interface Hero {
  cls: Cls;
  player: string;
  team: string;
  opp: string;
  line: WeekLine;
  tier: Tier;
  defTier: Tier;
  maxHp: number;
  hp: number;
  touches: number;
  touchesMax: number;
  dd: boolean;
  td: boolean;
  usedSpecial: string[];
  /** Party possessions left on the bench after falling (0 = playing). */
  benched: number;
  /** No game this week: sits out the whole game (never returns from the bench). */
  out?: boolean;
  armor: number;
  exposed: boolean;
  untargetable: boolean;
  /** The Dragon's Lair: inside the Gorger (out of the game until cut out). */
  swallowed?: boolean;
  /** Dodge (Spacing's pass): dodges the first horde hit this turn. */
  quick: boolean;
  lastStand: boolean;
}

export interface Enemy {
  id: string;
  kind: EnemyKind;
  name: string;
  player?: string;
  team?: string;
  tier?: Tier;
  /** A Champion (from a player's game), not a goblin, skeleton or object. */
  champ?: boolean;
  /** Champions come back: the possession it returns, once. */
  returnAt?: number;
  returned?: boolean;
  maxHp: number;
  hp: number;
  damage: number;
  armor: number;
  points: number;
  boss: boolean;
  onRam: boolean;
  quarter: number;
  arrived: boolean;
  taunted: boolean;
  exposed: number;
  disabled: boolean;
  /** Knocked off the ram by Strip the Ball for this enemy turn. */
  stripped: boolean;
  /** Loses Dodge, and its next hit deals half. */
  slowed: boolean;
  /** Defenses: Taunt, Dodge, casting the horde's Barrier, and Block. */
  taunts: boolean;
  quick: boolean;
  quickUsed: boolean;
  /** Raises the Barrier at the start of each party possession (the Shaman). */
  barrier: boolean;
  block: boolean;
  summonedThisTurn: boolean;
  /** Taken down and already scored. */
  down: boolean;
  /** The Crypt's Restless Dead: how many more times a weapon kill leaves a bone pile instead of ending it. */
  undead?: number;
  /** A bone pile: crumbled by a weapon kill, it rises next possession with this enemy's (halved) max HP. */
  pile?: boolean;
  /** Its max HP before it last crumbled (Raise Dead brings it back at this). */
  prevMax?: number;
  /** The last hit on it was fire or holy (so a kill destroys the dead for good). */
  pureHit?: boolean;
  /** The Wraith: only spells and holy hits touch it, and the first one makes it solid for the possession. */
  intangible?: boolean;
  solid?: boolean;
  /** The Necromancer: works the ritual, warded while skeletons stand. */
  necro?: boolean;
  /** The Shambling Mass: how many skeletons it has absorbed (each one grows its hit). */
  absorbed?: number;
  /** The Wight: Unholy Vigor feeds the ritual; it casts Raise Dead. */
  wight?: boolean;
  /** The Lich after the Ritual raised it: Death Bolt every enemy turn. */
  enraged?: boolean;
  /**
   * The Goblin Raid's countdowns, in enemy turns: a Sapper plants when it reaches 1 (then waits sapperReplant); the
   * Shaman's Earthquake strikes when it reaches 1 (then charges again). A charge blows on the next enemy turn.
   */
  fuse?: number;
  /** A Sapper (it plants charges at the gate). */
  sapper?: boolean;
  /** The Troll: guards the Chieftain with its toll; berserk once he falls. */
  troll?: boolean;
  berserk?: boolean;
  /** The Goblin Raid's Chieftain, leading from behind the lines: out of reach until he's called as the finisher. */
  aloof?: boolean;
  /** A charge's damage to the gate. */
  gateDmg?: number;
  /** The last hero who damaged it (the berserk Troll goes after them). */
  lastHitBy?: Cls;
  /** The Dragon's Lair: the chest this kobold guards. */
  guardOf?: string;
  /** A chest that's really a Mimic (it looks like any other chest until it's hit). */
  mimic?: boolean;
  /** The dragon, asleep on its hoard. */
  asleep?: boolean;
  /** The Wyrmling's stolen gold, on its way to the hoard. */
  carrying?: number;
  /** A snare's or a fire vent's hit. */
  trapDmg?: number;
  /** The Gorger: the hero it's rearing at (it swallows them next enemy turn). */
  rearAt?: Cls;
  /** The Gorger: the hero inside it, and the damage dealt toward cutting them out. */
  inside?: Cls;
  cut?: number;
}

export interface HordeCall {
  playId: string;
  name: string;
  /** Enemy ids by step (null where no actor is available). */
  actors: (string | null)[];
  target: Cls | null;
  text: string;
}

export interface Adjustment {
  id: 'scout' | 'allHands' | 'lead';
  name: string;
  text: string;
  playId?: string;
}

/** Defense is the count of heroes off the ball (stopChance); nothing to set per hero. Kept as a type so callers pass one value. */
export type Defense = Record<string, never>;

export interface Stats {
  heroes: Record<Cls, { pts: number; ast: number; stops: number; touches: number; dmg: number }>;
  plays: Record<string, { calls: number; pts: number }>;
  party: { shots: number; takedowns: number; objectives: number; stops: number };
  /** gate: the objective's points (the ram on the gate, or the Crypt's Ritual). */
  horde: {
    hits: number;
    takedowns: number;
    gate: number;
    pillage: number;
    turnovers: number;
    toll?: number;
    fuses?: number;
    wolves?: number;
    /** The Dragon's Lair: Fire Breath, and snares and vents. */
    breath?: number;
    traps?: number;
    /** The Gorger's digestion (its takedowns count as takedowns). */
    gorger?: number;
  };
}

export interface LogLine {
  t: string;
  side: 'party' | 'horde' | 'info';
  pts?: number;
}

/** The quarter's scheduled arrivals, shown as a banner on the possession they land. */
export interface Wave {
  quarter: number;
  goblins: number;
  onRam: number;
  others: string[];
}

export interface Game {
  /** Arrivals that just landed this possession (Q2 and Q3 waves). */
  wave?: Wave | null;
  tuning: Tuning;
  difficulty: Difficulty;
  possession: number;
  phase: 'party' | 'halftime' | 'final';
  score: { party: number; horde: number };
  heroes: Record<Cls, Hero>;
  enemies: Enemy[];
  gate: { hp: number; max: number; breached: boolean; dmg: number };
  ramBase: number;
  ramBonus: number;
  bounty: 'open' | 'won' | 'lost';
  gold: number;
  call: HordeCall | null;
  lastPlayId: string | null;
  adjustment: Adjustment | null;
  timeouts: number;
  nextId: number;
  last: { crewDowns: Partial<Record<Cls, number>>; clericHealed: number };
  stats: Stats;
  log: LogLine[];
  chieftainTurns: number;
  /** An Elite Protect has blocked a hit this enemy turn. */
  blocked: boolean;
  /** The horde's Block has been used this possession. */
  blockUsed: boolean;
  /** The Shaman's Barrier stands in front of the whole horde until a hit breaks it. */
  barrierUp: boolean;
  encounter: Encounter;
  /**
   * The Crypt's ritual: 'ritual' while the Necromancer works it (to halftime), 'broken' once he falls before halftime,
   * 'lich' once he has transformed. scored = the horde's points from it.
   */
  ritual: { phase: 'ritual' | 'broken' | 'lich'; scored: number };
  /** Seeds the defense rolls: one roll per possession, the same on a replay or after a timeout. */
  seed: number;
  /** Sanctuary: enemy turns left with the horde's objective frozen and every hero at Armor +3. */
  sanctuary: number;
  /** A stop last enemy turn: the next finisher gets Crit (Sure too if it already has Crit). */
  fastBreak?: boolean;
  /** The horde was destroyed: the heroes cleared the board, and the game ended there with a bonus. */
  mercy?: boolean;
  /** The bonus for destroying the horde. */
  clearBonus?: number;
  /** Stops in the enemy turn being played (sets fastBreak at its end). */
  stopsThisTurn?: number;
  /**
   * The Goblin Raid: routed once the Chieftain falls (the goblins, Sappers and Shaman flee before a breach, no more waves);
   * avenger: the hero who took him down (the berserk Troll's first target); tolled: heroes the Troll hit back this possession.
   */
  siege?: { routed: boolean; avenger?: Cls; tolled: Cls[] };
  /** The Dragon's Lair: the heist (see LairState). */
  lair?: LairState;
}

/**
 * The Dragon's Lair's heist. meter: the noise so far (the dragon wakes at sleepMax). loot: gold the party holds (kept
 * only by winning or slaying the dragon); stolen: gold the Wyrmling got back to the hoard; fury: Fire Breath's bonus
 * from the gold held right now. finisher: the hero who finished the last play (snares and vents spring on
 * them). bite: a Mimic revealed this step bites back.
 */
export interface LairState {
  meter: number;
  /** Bodies the first half left on the floor (a kobold 1, a guardian 2): the Gorger's size. */
  meals?: number;
  /** For the simulator: the Gorger's HP when it rose, the possession (0-based) it went down on, its swallows, lunges broken, heroes cut out. */
  gorger?: { size: number; downAt?: number; swallows: number; breaks: number; cuts: number };
  max: number;
  awake: boolean;
  /** The possession the dragon woke on (undefined while it sleeps). */
  wokeAt?: number;
  ambushed: boolean;
  loot: number;
  stolen: number;
  opened: number;
  fury: number;
  slain: boolean;
  finisher?: Cls;
  bite?: Cls;
  /** Gold kept at the final buzzer (set when the game ends). */
  kept?: number;
  /** What woke the dragon: a hit while it slept, or the meter filling. */
  wokeBy?: 'ambush' | 'noise';
  /** This possession's noise by source (shown after the party's play, then cleared). */
  noiseTurn?: Record<string, { n: number; pts: number; want?: number }>;
  /** The game's noise by source. */
  noiseBy?: Record<string, number>;
}

export interface Frame {
  game: Game;
  text: string;
  side: 'party' | 'horde' | 'info';
  actor?: Cls | string;
  target?: Cls | string;
  pts?: number;
  /** Which half of the possession: the party's play, the horde's turn, or the closing state. */
  phase?: 'party' | 'horde' | 'end';
  /** The play step this beat belongs to. */
  step?: number;
  kind?: 'step' | 'ko' | 'putback';
  /** The step's result in a few words (for the step strip). */
  result?: string;
  /** The defense's roll against the horde's called play (for the possession summary). */
  stop?: { stopped: boolean; chance: number; onDefense: number; call: string };
  /** How the step's extra targets were reached: the Split pass's +1 target, or Smite arcing to the next skeleton. */
  roles?: Record<string, 'split' | 'arc'>;
  /** The play the horde switches to when the party's play took out one of its called play's actors. */
  call?: HordeCall;
  /** What this beat is, as data (src/events.ts): the recap, the summary and Horde calls read this, not the text. */
  tag: Tag;
}

const clone = <T>(x: T): T => structuredClone(x);

/** The game's scoring stats as a point split (see PointSplit in events.ts). */
function statSnap(g: Game): Required<PointSplit> {
  const p = g.stats.party;
  const h = g.stats.horde;
  return {
    shots: p.shots,
    takedowns: p.takedowns,
    objectives: p.objectives,
    hits: h.hits,
    heroTakedowns: h.takedowns,
    gate: h.gate,
    pillage: h.pillage,
    breath: h.breath ?? 0,
    traps: h.traps ?? 0,
    gorger: h.gorger ?? 0,
    turnovers: h.turnovers,
    wolves: h.wolves ?? 0,
  };
}
/** What the stats gained since `from`: the points a beat scored, by source. */
function splitSince(g: Game, from: Required<PointSplit>): PointSplit {
  const now = statSnap(g);
  const out: PointSplit = {};
  for (const k of Object.keys(now) as (keyof PointSplit)[]) if (now[k] !== from[k]) out[k] = now[k] - from[k];
  return out;
}
/** The tag for an enemy that's Disabled and skips what it would do. */
const disabledTag = (e: Enemy, what: DisabledWhat): Tag => ({ ev: 'disabled', who: e.name, what });
/** Adds a later change in the stats to the last frame's split (a hit the caller re-counts, the Wolf Riders' share). */
function addSplit(frames: Frame[], extra: PointSplit) {
  const t = frames[frames.length - 1]?.tag;
  if (!t || !('split' in t)) return;
  const sp: PointSplit = { ...(t.split ?? {}) };
  for (const [k, v] of Object.entries(extra) as [keyof PointSplit, number][]) if (v) sp[k] = (sp[k] ?? 0) + v;
  (t as { split?: PointSplit }).split = sp;
}
/** Bench count for a hero who sits out the whole game. */
const OUT = 99;
const tm = (t: Tier) => TIER_MULT[t];
export const quarterOf = (possession: number) => Math.min(4, Math.floor(possession / 3) + 1);

// ---------- Setup ----------

export const ROLE_OF: Record<string, EnemyKind> = {
  warlock: 'hexer',
  hunter: 'sharpshooter',
  ogre: 'ogre',
  assassin: 'cutthroat',
  shaman: 'shaman',
  chieftain: 'chieftain',
  lich: 'lich',
  dragon: 'dragon',
};

export function ramDamageFromFg(pct: number): number {
  if (pct < 0.44) return 5;
  if (pct < 0.48) return 6;
  if (pct < 0.52) return 7;
  return 8;
}
export const opponentsFg = () => {
  const t = getWeek().teams;
  // Weighted by goblins would hide low-scoring teams; a plain average of team FG% is easier to explain.
  return t.reduce((s, x) => s + x.fgPct, 0) / t.length;
};

/**
 * A new game. `salt` makes this game's defense rolls its own (the app picks one at tip-off); the game keeps its seed,
 * so a timeout replays the same roll. The simulator leaves it out, so its numbers stay comparable run to run.
 */
export function newGame(tuning: Tuning = DEFAULT_TUNING, difficulty: Difficulty = 'normal', salt = 0): Game {
  const week = getWeek();
  const enc: Encounter = week.encounter === 'crypt' ? 'crypt' : week.encounter === 'dragon-lair' ? 'dragon-lair' : 'goblin-horde';
  const crypt = enc === 'crypt';
  const lair = enc === 'dragon-lair';
  const seed = ((week.week.index * 7919 + (crypt ? 104729 : lair ? 130363 : 0) + (difficulty === 'hard' ? 31 : 0)) ^ salt) >>> 0;
  const heroes = {} as Record<Cls, Hero>;
  for (const h of week.heroes) {
    const cls = h.cls as Cls;
    const maxHp = CLASS_INFO[cls].hp;
    // A hero with no game this week sits out: no touches, and on the bench for the whole game.
    const touches = h.out ? 0 : Math.max(2, Math.round(h.trueUsage / tuning.usagePerTouch));
    heroes[cls] = {
      cls,
      player: h.player,
      team: h.team,
      opp: h.opp,
      line: h.line,
      tier: h.tier as Tier,
      defTier: h.defTier as Tier,
      maxHp,
      hp: maxHp,
      touches,
      touchesMax: touches,
      dd: h.doubleDouble || h.tripleDouble,
      td: h.tripleDouble,
      usedSpecial: [],
      benched: h.out ? OUT : 0,
      out: !!h.out,
      armor: 0,
      exposed: false,
      untargetable: false,
      quick: false,
      lastStand: false,
    };
  }
  const mult = difficulty === 'normal' ? 1 : tuning.hardMult;
  let id = 1;
  const siege = !crypt && !lair;
  const champs = week.champions.map((c) => {
    const kind = ROLE_OF[c.kind];
    const elite = c.tier === 'elite';
    // The Goblin Raid: the Troll is big (trollHp), the Sapper a specialist between a goblin and a Champion.
    const hp =
      siege && kind === 'ogre'
        ? c.hp * tuning.trollHp
        : siege && kind === 'cutthroat'
          ? tuning.sapperHp / tuning.championHp / mult
          : lair && kind === 'dragon'
            ? c.hp * tuning.dragonHp
            : c.hp;
    return {
      id: `e${id++}`,
      kind,
      name: enemyInfo(kind, enc).name,
      player: c.player,
      team: c.team,
      tier: c.tier as Tier,
      maxHp: Math.round(hp * mult * tuning.championHp),
      hp: Math.round(hp * mult * tuning.championHp),
      // The Crypt's Shambling Mass (the rebounder's role) starts small and grows by absorbing skeletons.
      damage: Math.round(c.damage * mult * tuning.hordeDamage * (crypt && kind === 'ogre' ? tuning.massStart : 1)),
      armor: kind === 'chieftain' ? 2 : lair && kind === 'ogre' ? 1 : 0,
      points:
        lair && c.boss
          ? tuning.dragonPoints
          : c.boss
            ? tuning.bossPoints
            : siege && kind === 'cutthroat'
              ? tuning.sapperPoints
              : tuning.championPoints + (elite ? 2 : 0),
      boss: c.boss,
      champ: true,
      onRam: false,
      quarter: 0,
      arrived: false,
      taunted: false,
      exposed: 0,
      disabled: false,
      stripped: false,
      slowed: false,
      taunts: false,
      quick: (kind === 'sharpshooter' && siege) || (lair && kind === 'cutthroat'),
      quickUsed: false,
      barrier: false,
      block: false,
      summonedThisTurn: false,
      down: false,
      ...(crypt && kind === 'shaman' ? { wight: true } : {}),
      ...(crypt && kind === 'hexer' ? { necro: true } : {}),
      ...(crypt && kind === 'ogre' ? { absorbed: 0 } : {}),
      ...(siege && kind === 'ogre' ? { troll: true } : {}),
      ...(siege && kind === 'cutthroat' ? { sapper: true, fuse: 1 } : {}),
      ...(siege && kind === 'shaman' ? { fuse: tuning.boltCharge } : {}),
      // The Dragon's Lair: the Scale Priest's chant, the Trapper's snares, and the dragon asleep on its hoard.
      ...(lair && kind === 'shaman' ? { fuse: tuning.chantCharge } : {}),
      ...(lair && kind === 'sharpshooter' ? { fuse: 1 } : {}),
      ...(lair && kind === 'dragon' ? { asleep: true } : {}),
    } as Enemy;
  });
  // The Goblin Raid: more Sappers, one a quarter (the steals leader's is the first).
  const sapper = champs.find((e) => e.sapper);
  if (sapper)
    for (let i = 1; i < tuning.sappers; i++) champs.push({ ...sapper, id: `e${id++}`, player: undefined, team: undefined, champ: false, quarter: i + 1 });
  // Quarter script: Shaman and Hexer open; the two weaker of the rest arrive in Q2; the strongest and the Chieftain in Q3.
  const tierStrength = (e: Enemy) => tierIndex(e.tier ?? 'cold') * 1000 + e.maxHp;
  for (const e of champs) if (e.kind === 'shaman' || e.kind === 'hexer') e.quarter = 1;
  const rest = champs.filter((e) => !e.quarter && !e.boss).sort((a, b) => tierStrength(a) - tierStrength(b));
  // The Crypt: the Shambling Mass is there from the start (it eats the guard), the Ghoul comes in Q2, and the
  // Death Knight (the second scorer's role) arrives at halftime as the Lich's lieutenant, on either path.
  if (crypt) rest.forEach((e) => (e.quarter = e.kind === 'ogre' ? 1 : e.kind === 'sharpshooter' ? 3 : 2));
  // The Dragon's Lair: the guardians are home from tip-off; the Kobold Trapper comes in Q2 to set its snares.
  else if (lair) rest.forEach((e) => (e.quarter = e.kind === 'sharpshooter' ? 2 : 1));
  // The Goblin Raid: the Chieftain, his Troll, the Sharpshooter and the first Sapper are there from tip-off.
  else rest.forEach((e) => (e.quarter = e.quarter || (e.kind === 'sharpshooter' ? tuning.sharpQ : 1)));
  // The Crypt's Lich only comes from the Necromancer's transformation at halftime.
  for (const e of champs) if (e.boss) e.quarter = crypt ? 99 : 1;

  // Goblins: 1 per 40 opposing points; the Crypt raises fewer, tougher dead (1 per 45).
  const goblins = crypt ? week.teams.reduce((s, t) => s + Math.floor(t.pts / tuning.skeletonPer), 0) : week.teams.reduce((s, t) => s + t.goblins, 0);
  const q1 = Math.round(goblins * 0.3);
  const q2 = Math.round(goblins * 0.35);
  const enemies: Enemy[] = [...champs];
  // The Crypt's skeletons all stand guard from the start; the open graves add more each turn.
  for (let i = 0; i < goblins; i++) enemies.push(goblin(`e${id++}`, tuning, crypt ? 1 : i < q1 ? 1 : i < q1 + q2 ? 2 : 3, enc));
  // The Dragon's Lair's chests: two in Q1, then one a quarter; one of them is a Mimic. Each quarter's kobolds guard its chests.
  if (lair) {
    const mimicAt = seed % Math.max(1, tuning.chests);
    const chests: Enemy[] = [];
    for (let i = 0; i < tuning.chests; i++) {
      const c = goblin(`e${id++}`, tuning, i < 2 ? 1 : i === 2 ? 2 : 3, enc);
      chests.push({
        ...c,
        kind: 'chest',
        name: enemyInfo('chest', enc).name,
        maxHp: tuning.chestHp,
        hp: tuning.chestHp,
        damage: 0,
        points: tuning.chestPoints,
        ...(i === mimicAt ? { mimic: true } : {}),
      });
    }
    const kobolds = enemies.filter((e) => e.kind === 'goblin');
    for (const q of [1, 2, 3]) {
      const cs = chests.filter((c) => c.quarter === q);
      if (!cs.length) continue;
      // At most chestGuards per chest; the rest are loose on the floor.
      kobolds
        .filter((k) => k.quarter === q)
        .slice(0, cs.length * tuning.chestGuards)
        .forEach((k, i) => (k.guardOf = cs[i % cs.length].id));
    }
    enemies.push(...chests);
    // The fire vents: built into the lair, each erupting every ventEvery turns, staggered.
    for (let i = 0; i < tuning.vents; i++)
      enemies.push({
        ...goblin(`e${id++}`, tuning, 1, enc),
        kind: 'vent',
        name: enemyInfo('vent', enc).name,
        maxHp: tuning.ventHp,
        hp: tuning.ventHp,
        damage: 0,
        points: 1,
        fuse: Math.min(tuning.ventEvery, 2 + i),
        trapDmg: tuning.ventDamage,
      });
    // The Gorger: rises at halftime, sized by the first half's bodies (set when it arrives).
    enemies.push({
      ...goblin(`e${id++}`, tuning, 3, enc),
      kind: 'gorger',
      name: enemyInfo('gorger', enc).name,
      maxHp: tuning.gorgerHp,
      hp: tuning.gorgerHp,
      damage: tuning.gorgerDmg,
      points: tuning.gorgerPoints,
    });
  }
  const object = (kind: EnemyKind, quarter: number, hp: number, armor: number, points: number): Enemy => ({
    ...goblin(`e${id++}`, tuning, quarter, enc),
    kind,
    name: enemyInfo(kind, enc).name,
    maxHp: hp,
    hp,
    damage: 0,
    armor,
    points,
    undead: undefined,
  });
  // The Goblin Raid's Chieftain leads from behind the lines until he's needed as a finisher.
  if (siege && tuning.chiefAloof) for (const e of champs) if (e.kind === 'chieftain') e.aloof = true;
  // The Goblin Raid's Bugbear Brute: a Q2 shield with Taunt and Armor, sized from the week's other strikers.
  if (siege && tuning.brute) {
    const base = champs.filter((e) => e.kind === 'hexer' || e.kind === 'sharpshooter' || e.kind === 'shaman');
    if (base.length) {
      const avg = (f: (e: Enemy) => number) => base.reduce((s, e) => s + f(e), 0) / base.length;
      const tierOf = [...base].sort((a, b) => tierIndex(a.tier ?? 'cold') - tierIndex(b.tier ?? 'cold'))[Math.floor(base.length / 2)].tier;
      const hp = Math.round(avg((e) => e.maxHp) * tuning.bruteHp);
      enemies.push({
        ...base[0],
        id: `e${id++}`,
        kind: 'brute',
        name: enemyInfo('brute', enc).name,
        player: undefined,
        team: undefined,
        tier: tierOf,
        maxHp: hp,
        hp,
        damage: Math.round(avg((e) => e.damage)),
        armor: tuning.bruteArmor,
        points: tuning.championPoints + (tierOf === 'elite' ? 2 : 0),
        quarter: tuning.bruteQ,
        taunts: true,
        quick: false,
        fuse: undefined,
        wight: undefined,
        necro: undefined,
      });
    }
  }
  // The Goblin Raid's Goblin Firebomber: arrives with the Brute, a splash setup for the horde's strike.
  if (siege && tuning.firebomber) {
    const base = champs.filter((e) => e.kind === 'hexer' || e.kind === 'sharpshooter' || e.kind === 'shaman');
    if (base.length) {
      const hp = Math.round((base.reduce((s, e) => s + e.maxHp, 0) / base.length) * tuning.fbHp);
      const tierOf = [...base].sort((a, b) => tierIndex(a.tier ?? 'cold') - tierIndex(b.tier ?? 'cold'))[Math.floor(base.length / 2)].tier;
      enemies.push({
        ...base[0],
        id: `e${id++}`,
        kind: 'firebomber',
        name: enemyInfo('firebomber', enc).name,
        player: undefined,
        team: undefined,
        tier: tierOf,
        maxHp: hp,
        hp,
        damage: tuning.fbSplash,
        armor: 0,
        points: tuning.championPoints + (tierOf === 'elite' ? 2 : 0),
        quarter: tuning.bruteQ,
        taunts: false,
        quick: false,
        fuse: undefined,
        wight: undefined,
        necro: undefined,
      });
    }
  }
  // The Goblin Raid's Wolf Riders: outriders at halftime, Dodge.
  if (siege)
    for (let i = 0; i < tuning.wolfRiders; i++)
      enemies.push({ ...object('wolf', tuning.wolfQ, tuning.wolfHp, 0, tuning.wolfPoints), damage: 3, quick: !!tuning.wolfQuick });
  if (crypt) {
    // The open graves (tuning.graves) raise a skeleton each enemy turn while the ritual lasts, until consecrated; the phylactery holds his soul.
    for (let i = 0; i < tuning.graves; i++) enemies.push(object('grave', 1, 6, 0, 3));
    enemies.push(object('phylactery', 1, tuning.phylacteryHp, 0, tuning.phylacteryPoints));
  }

  const stats: Stats = {
    heroes: Object.fromEntries(CLASSES.map((c) => [c, { pts: 0, ast: 0, stops: 0, touches: 0, dmg: 0 }])) as Stats['heroes'],
    plays: {},
    party: { shots: 0, takedowns: 0, objectives: 0, stops: 0 },
    horde: { hits: 0, takedowns: 0, gate: 0, pillage: 0, turnovers: 0 },
  };
  const g: Game = {
    tuning,
    difficulty,
    possession: 0,
    phase: 'party',
    score: { party: 0, horde: 0 },
    heroes,
    enemies,
    gate: { hp: tuning.gateHp, max: tuning.gateHp, breached: false, dmg: 0 },
    ramBase: ramDamageFromFg(opponentsFg()),
    ramBonus: 0,
    bounty: crypt ? 'open' : 'lost',
    gold: 0,
    call: null,
    lastPlayId: null,
    adjustment: null,
    timeouts: 2,
    nextId: id,
    last: { crewDowns: {}, clericHealed: 0 },
    stats,
    log: [],
    chieftainTurns: 0,
    blocked: false,
    blockUsed: false,
    barrierUp: false,
    encounter: enc,
    ritual: { phase: 'ritual', scored: 0 },
    seed,
    sanctuary: 0,
    ...(siege ? { siege: { routed: false, tolled: [] } } : {}),
    ...(lair ? { lair: { meter: 0, max: tuning.sleepMax, awake: false, ambushed: false, loot: 0, stolen: 0, opened: 0, fury: 0, slain: false } } : {}),
  };
  arrive(g);
  callHorde(g);
  return g;
}

/** Each minion type's HP: goblins in the Goblin Raid, skeletons in the Crypt. */
export const minionHp = (t: Tuning, enc: Encounter) => (enc === 'crypt' ? t.skeletonHp : enc === 'dragon-lair' ? t.koboldHp : t.goblinHp);

function goblin(id: string, tuning: Tuning, quarter: number, enc: Encounter = 'goblin-horde'): Enemy {
  return {
    id,
    kind: 'goblin',
    name: enemyInfo('goblin', enc).name,
    ...(enc === 'crypt' ? { undead: 99 } : {}),
    maxHp: minionHp(tuning, enc),
    hp: minionHp(tuning, enc),
    damage: 3,
    armor: 0,
    points: 1,
    boss: false,
    onRam: false,
    quarter,
    arrived: false,
    taunted: false,
    exposed: 0,
    disabled: false,
    stripped: false,
    slowed: false,
    taunts: false,
    quick: false,
    quickUsed: false,
    barrier: false,
    block: false,
    summonedThisTurn: false,
    down: false,
  };
}

/** The Gorger's HP for this many first-half bodies. */
export const gorgerSize = (t: Tuning, meals: number) => Math.min(t.gorgerCap, t.gorgerHp + t.gorgerPerMeal * meals);
export const gorgerOf = (g: Game) => onField(g).find((e) => e.kind === 'gorger');

/** Bring in this quarter's arrivals; goblins fill the ram to 4 first. */
function arrive(g: Game) {
  const q = quarterOf(g.possession);
  // The Goblin Raid's Bugbear Brute answers the call: with no hitter left on the field, it comes now.
  if (g.siege && g.tuning.bruteEarly && !g.siege.routed && !onField(g).some((e) => HITTERS.includes(e.kind)))
    for (const e of g.enemies) if (e.kind === 'brute' && !e.arrived && e.hp > 0 && e.quarter > q && e.quarter <= 4) e.quarter = q;
  const came: Enemy[] = [];
  for (const e of g.enemies)
    if (!e.arrived && e.quarter <= q && e.hp > 0) {
      e.arrived = true;
      came.push(e);
      if (e.kind === 'gorger' && g.lair) {
        const meals = g.lair.meals ?? 0;
        e.maxHp = e.hp = gorgerSize(g.tuning, meals);
        g.lair.gorger = { size: e.maxHp, swallows: 0, breaks: 0, cuts: 0 };
        e.damage = g.tuning.gorgerDmg + Math.floor(meals / g.tuning.gorgerDmgStep);
        makeNoise(g, g.tuning.gorgerNoise, 'the Gorger rising');
      }
      if (e.kind === 'goblin' && (g.encounter === 'crypt' || (!g.lair && !g.gate.breached && crew(g).length < Math.min(4, g.tuning.ramCap)))) e.onRam = true;
    }
  g.wave = null;
  if (came.length && g.possession > 0) {
    g.log.push({ t: `Quarter ${q}: new arrivals take the floor.`, side: 'info' });
    const gobs = came.filter((e) => e.kind === 'goblin');
    g.wave = {
      quarter: q,
      goblins: gobs.length,
      onRam: gobs.filter((e) => e.onRam).length,
      others: came.filter((e) => e.kind !== 'goblin').map((e) => (e.player ? `${e.name} (${e.player})` : e.name)),
    };
  }
}

// ---------- Queries ----------

export const onField = (g: Game) => g.enemies.filter((e) => e.arrived && e.hp > 0);
export const crew = (g: Game) => onField(g).filter((e) => e.kind === 'goblin' && e.onRam);
/** Goblins actually pushing the ram this turn. */
export const pushing = (g: Game) => crew(g).filter((e) => !e.stripped);
/** What the ram hits the gate for with this many goblins pushing: each of the first four pushes a quarter of the hit, each extra adds 1. */
export function ramHit(g: Game, pushers: number, boost = 0): number {
  if (pushers <= 0) return 0;
  pushers = Math.min(pushers, g.tuning.ramCap);
  const full = g.ramBase + boost + g.ramBonus + warDrum(g);
  return Math.max(1, Math.round((full * Math.min(pushers, 4)) / 4)) + Math.max(0, pushers - 4);
}
/** The Crypt's bone piles: crumbled skeletons waiting to rise. */
export const piles = (g: Game) => g.enemies.filter((e) => e.arrived && e.pile);
/** The Wight standing (and not Disabled). */
export const wight = (g: Game) => onField(g).find((e) => e.wight && !e.disabled);
/** The skeletons guarding the Necromancer now: standing (not bone piles). */
export const wardCount = (g: Game) => onField(g).filter((e) => e.kind === 'goblin').length;
/** The Necromancer can't be hit while the ritual lasts and enough skeletons guard him. */
export const warded = (g: Game) => g.encounter === 'crypt' && g.ritual.phase === 'ritual' && wardCount(g) >= g.tuning.wardMin;
/** What the ritual scores this enemy turn. */
export const ritualPoints = (g: Game) =>
  g.encounter === 'crypt' && g.ritual.phase === 'ritual'
    ? g.tuning.ritualClock +
      (g.difficulty === 'hard' ? g.tuning.hardClock : 0) +
      (wight(g) ? g.tuning.vigor : 0) +
      Math.floor(g.tuning.graveRitual * onField(g).filter((e) => e.kind === 'grave').length)
    : 0;
/** After the ritual, the skeletons guard the phylactery (tuning.phylWard; 0 = off). */
export const phylWarded = (g: Game) =>
  g.encounter === 'crypt' && g.tuning.phylWard > 0 && (g.ritual.phase !== 'ritual' || !!g.tuning.phylWardAlways) && wardCount(g) >= g.tuning.phylWard;
export const phylactery = (g: Game) => onField(g).find((e) => e.kind === 'phylactery');
/** Whether the Wight will cast Raise Dead (it needs bone piles on the floor). */
export const wightCast = (g: Game): 'raise' | null => (wight(g) && piles(g).length ? 'raise' : null);
/**
 * The Crypt's dead, for holy damage (×1.5) and Smite's arcs: skeletons and every undead Champion (the Wight,
 * Ghoul, Shambling Mass, Death Knight, Lich and Wraith). The Necromancer is alive; graves and the phylactery are objects.
 */
export const isDead = (g: Game, e: Enemy) =>
  g.encounter === 'crypt' && (e.undead !== undefined || ['shaman', 'cutthroat', 'sharpshooter', 'ogre', 'lich', 'wraith'].includes(e.kind));
export const skeletonsStand = (g: Game) => onField(g).some((e) => e.kind === 'goblin');
/** The Crypt's open graves: each raises a skeleton every enemy turn while the ritual lasts. */
export function graveForecast(g: Game): { graves: number } | null {
  if (g.encounter !== 'crypt' || g.ritual.phase !== 'ritual') return null;
  const graves = onField(g).filter((e) => e.kind === 'grave').length;
  return graves ? { graves } : null;
}
/** The Goblin Raid's Troll, standing. */
export const troll = (g: Game) => onField(g).find((e) => e.troll);

// ---------- The Dragon's Lair ----------

/** The dragon (asleep or awake), standing. */
export const dragon = (g: Game) => onField(g).find((e) => e.kind === 'dragon');
/** The kobolds still guarding a chest: it can't be touched until they're down. */
export const guardsOf = (g: Game, chest: Enemy) => onField(g).filter((e) => e.kind === 'goblin' && e.guardOf === chest.id);
/** Whether a chest (or a Mimic still posing as one) is locked by its guards. */
export const chestLocked = (g: Game, e: Enemy) => e.kind === 'chest' && guardsOf(g, e).length > 0;
/** Dragonkin take half damage from fire (Dragonscale): the dragon, the Magma Drake and the Wyrmling. */
export const isDragonkin = (g: Game, e: Enemy) => !!g.lair && (e.kind === 'dragon' || e.kind === 'ogre' || e.kind === 'cutthroat');
/** What the sleeping breath scores this enemy turn: snoreBase, +1 for every snoreStep of noise on the meter. */
export const snorePoints = (g: Game) =>
  g.lair && !g.lair.awake && dragon(g)
    ? g.tuning.snoreBase + (g.difficulty === 'hard' ? g.tuning.hardSnore : 0) + Math.floor(g.lair.meter / g.tuning.snoreStep)
    : 0;
/** Fire Breath's damage to every hero: breathMult × the dragon's hit, + its fury (live: the gold held now). */
export const breathDamage = (g: Game) => {
  const d = dragon(g);
  return d && g.lair ? Math.round(d.damage * g.tuning.breathMult) + furyNow(g) : 0;
};
/** The fury the dragon would wake with now: +1 to Fire Breath for every furyPer gold the party holds (the Wyrmling's haul too). */
export const furyNow = (g: Game) => {
  if (!g.lair) return 0;
  const held = g.lair.loot + onField(g).reduce((s, e) => s + (e.carrying ?? 0), 0);
  return Math.floor(held / g.tuning.furyPer);
};
/** The dragon will wake on this enemy turn: the meter is full, or a hit has stirred it. */
export const wakesNow = (g: Game) => !!g.lair && !g.lair.awake && !!dragon(g) && (g.lair.ambushed || g.lair.meter >= g.lair.max);
/** Noise on the meter (the dragon wakes when it fills). */
function makeNoise(g: Game, n: number, source: string) {
  if (!g.lair || g.lair.awake || n <= 0) return;
  const before = g.lair.meter;
  g.lair.meter = Math.min(g.lair.max, g.lair.meter + n);
  const added = g.lair.meter - before;
  if (!added) return;
  const wanted = n;
  // The chant has its own line in the horde's turn; everything else is the party's play.
  const t = source === 'chant' ? {} : (g.lair.noiseTurn ??= {});
  t[source] = { n: (t[source]?.n ?? 0) + 1, pts: (t[source]?.pts ?? 0) + added, want: (t[source]?.want ?? 0) + wanted };
  const by = (g.lair.noiseBy ??= {});
  by[source] = (by[source] ?? 0) + added;
}
/** How a noise source reads: "Spacing 2", "3 kobolds 3", "a guardian 2", "a chest 3". */
export function noiseParts(t: Record<string, { n: number; pts: number; want?: number }>): string[] {
  return Object.entries(t).map(([k, v]) => {
    const many = v.n > 1;
    const name =
      k === 'kobold'
        ? many
          ? `${v.n} kobolds`
          : 'a kobold'
        : k === 'guardian'
          ? many
            ? `${v.n} guardians`
            : 'a guardian'
          : k === 'chest'
            ? many
              ? `${v.n} chests`
              : 'a chest'
            : k === 'chant'
              ? 'the chant'
              : many
                ? `${k} ×${v.n}`
                : k;
    return `${name} ${v.pts}${v.want && v.pts < v.want ? ` of ${v.want}, the meter is full` : ''}`;
  });
}
/** After the party's play: what it added to the sleep meter, and from what (then it starts over). */
function noiseFrame(g: Game, frames: Frame[]) {
  const t = g.lair?.noiseTurn;
  if (!g.lair || !t || !Object.keys(t).length) return;
  const total = Object.values(t).reduce((a, v) => a + v.pts, 0);
  frames.push({
    game: clone(g),
    text: `Noise +${total} (${noiseParts(t).join(', ')}): the sleep meter is at ${g.lair.meter}/${g.lair.max}${g.lair.meter >= g.lair.max ? ', and the Dragon wakes' : ''}.`,
    side: 'info',
    target: 'gate',
    tag: { ev: 'noise', total, parts: noiseParts(t).join(', '), meter: g.lair.meter, max: g.lair.max },
  });
  g.lair.noiseTurn = {};
}
/** The snares and fire vents on the floor. */
export const traps = (g: Game) => onField(g).filter((e) => e.kind === 'trap' || e.kind === 'vent');
/** The hero a snare or a vent springs on: the one who finished the last play, else the one with the least HP. */
export function trapTarget(g: Game): Cls | null {
  const hs = activeHeroes(g).filter((h) => !h.untargetable);
  if (!hs.length) return null;
  const f = g.lair?.finisher;
  if (f && hs.some((h) => h.cls === f)) return f;
  return [...hs].sort((a, b) => a.hp - b.hp)[0].cls;
}
/** The gold the party would keep if the game ended now with a win. */
export const lootHeld = (g: Game) => g.lair?.loot ?? 0;
/** The charges planted at the gate (each blows on the next enemy turn). */
export const charges = (g: Game) => onField(g).filter((e) => e.kind === 'charge');
/** The siege's fuses still matter: the gate stands and the army hasn't routed. */
export const siegeOn = (g: Game) => !!g.siege && !g.gate.breached && !g.siege.routed;
/** What a charge or the Shaman's Earthquake would deal to the gate. */
export const chargeDamage = (g: Game, sapper: Enemy) => Math.round(g.tuning.chargeGate * tm(sapper.tier ?? 'average'));
export const boltDamage = (g: Game, shaman: Enemy) => Math.round(g.tuning.boltGate * tm(shaman.tier ?? 'average'));
/** The points a hit on the gate scores: 1 per ramPer of damage (counting what's already been dealt), +breachBonus if it falls. */
export const gatePoints = (g: Game, d: number) => {
  const dd = Math.min(d, g.gate.hp);
  return Math.floor((g.gate.dmg + dd) / g.tuning.ramPer) - Math.floor(g.gate.dmg / g.tuning.ramPer) + (dd >= g.gate.hp && dd > 0 ? g.tuning.breachBonus : 0);
};
export const freeGoblins = (g: Game) => onField(g).filter((e) => e.kind === 'goblin' && !e.onRam);
export const activeHeroes = (g: Game) => CLASSES.map((c) => g.heroes[c]).filter((h) => h.benched === 0 && h.hp > 0 && !h.swallowed);
const isChampion = (e: Enemy) => e.kind !== 'goblin' && !isObject(e);

const adjusting = (g: Game, id: Adjustment['id']) => g.adjustment?.id === id && (g.difficulty === 'hard' || quarterOf(g.possession) === 3);

/** The enemy whose Taunt is forcing hits onto itself, if any. */
export const taunter = (g: Game) => onField(g).find((e) => e.taunts && !e.disabled);
/** Whether this enemy will evade the next hit. */
export const hasQuick = (e: Enemy) => e.quick && !e.quickUsed && !e.slowed && !e.disabled;
/** War Drum: the ram hits +2 while the Shaman stands and isn't Disabled. */
export const warDrum = (g: Game) => (onField(g).some((e) => e.barrier && !e.disabled) ? 2 : 0);

/** What the Shaman will cast on the enemy turn: Call the Pack when fewer than 4 goblins are on the ram, otherwise the Barrier (if it isn't already up). */
export function shamanCast(g: Game): 'pack' | 'barrier' | null {
  const shaman = onField(g).find((e) => e.barrier);
  if (!shaman || shaman.disabled) return null;
  // Goblins knocked loose or Pinned still count as crew, so defense doesn't trigger reinforcements.
  if (!g.gate.breached && crew(g).length < 4) return 'pack';
  return g.barrierUp ? 'pack' : 'barrier';
}
/** Whether the horde's Block is still up this possession. */
export const blockUp = (g: Game) => !g.blockUsed && onField(g).some((e) => e.block);
/** Everything that reduces a hit on this enemy. */
export const armorOf = (g: Game, e: Enemy) => e.armor + (adjusting(g, 'lead') && isChampion(e) ? 1 : 0);

export function playAvailable(g: Game, play: Play): { ok: boolean; why?: string } {
  const need: Partial<Record<Cls, number>> = {};
  for (const s of play.steps) need[s.cls] = (need[s.cls] ?? 0) + 1;
  for (const [c, n] of Object.entries(need) as [Cls, number][]) {
    const h = g.heroes[c];
    if (h.benched > 0 || h.hp <= 0) return { ok: false, why: `${CLASS_INFO[c].name} is on the bench` };
    if (h.swallowed) return { ok: false, why: `${CLASS_INFO[c].name} is inside the Gorger` };
    if (h.touches < n) return { ok: false, why: `${CLASS_INFO[c].name} is out of touches` };
  }
  for (const s of play.steps) {
    const m = MOVE[s.move];
    if (m.kind === 'signature' && !g.heroes[s.cls].dd) return { ok: false, why: `${m.name} needs a double-double` };
    if (m.kind === 'legendary' && !g.heroes[s.cls].td) return { ok: false, why: `${m.name} needs a triple-double` };
    if ((m.kind === 'signature' || m.kind === 'legendary') && g.heroes[s.cls].usedSpecial.includes(m.id)) return { ok: false, why: `${m.name} is used` };
  }
  return { ok: true };
}

/** Problems with a play's shape (for the designer). */
export function validatePlay(steps: { cls: Cls; move: string }[]): string[] {
  const out: string[] = [];
  if (steps.length < 2 || steps.length > 4) out.push('A play has 2 to 4 steps.');
  steps.forEach((s, i) => {
    if (MOVE[s.move]?.cls !== s.cls) out.push(`Step ${i + 1}: pick a move for this hero.`);
    const m = MOVE[s.move];
    if (m && isFinisher(m) && i !== steps.length - 1) out.push(`Step ${i + 1}: finishers go last.`);
  });
  const last = steps[steps.length - 1];
  if (last && MOVE[last.move] && !isFinisher(MOVE[last.move])) out.push('The last step must be a finisher.');
  const counts: Record<string, number> = {};
  for (const s of steps) counts[s.cls] = (counts[s.cls] ?? 0) + 1;
  for (const [c, n] of Object.entries(counts)) if (n > 1) out.push(`${CLASS_INFO[c as Cls].name} can only take part once.`);
  return out;
}

/** Whether an enabler helps the step it's passed to. */
export function passHelps(from: Move, to: Move | undefined): boolean {
  const e = from.enabler;
  if (!e || !to) return false;
  const deals = (to.damage ?? 0) > 0;
  if (e.kind === 'armor') return true;
  if (e.kind === 'split') return deals && to.targets !== 'all';
  if (e.kind === 'guided') return deals && to.targets !== 'all';
  return deals;
}

// ---------- The horde's call ----------

/** The first enemy on the floor of the kinds listed (in order of preference) who isn't already in the play. */
function actorFor(g: Game, kinds: EnemyKind[], taken: Set<string>, skip?: (e: Enemy) => boolean): Enemy | undefined {
  const field = onField(g).filter((x) => !taken.has(x.id) && !skip?.(x));
  for (const k of kinds) {
    const e = field.find((x) => x.kind === k);
    if (e) return e;
  }
  return undefined;
}

/** The hero the horde hunts in the second half (huntStar): your top scorer, if they've scored; lowest HP breaks a tie. */
export function huntStarOf(g: Game): Cls | null {
  if (!g.siege || !g.tuning.huntStar || quarterOf(g.possession) < 3) return null;
  const hs = activeHeroes(g).filter((h) => !h.untargetable && g.stats.heroes[h.cls].pts > 0);
  if (!hs.length) return null;
  return [...hs].sort((a, b) => g.stats.heroes[b.cls].pts - g.stats.heroes[a.cls].pts || a.hp - b.hp)[0].cls;
}

function heroTarget(g: Game, rule: HordePlay['target']): Cls | null {
  const hs = activeHeroes(g).filter((h) => !h.untargetable);
  if (!hs.length) return null;
  const lowest = [...hs].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0].cls;
  if (rule === 'cleric') return hs.some((h) => h.cls === 'cleric') ? 'cleric' : lowest;
  if (rule === 'disruptor') {
    const d = (Object.entries(g.last.crewDowns) as [Cls, number][]).filter(([c]) => hs.some((h) => h.cls === c)).sort((a, b) => b[1] - a[1])[0];
    return d ? d[0] : lowest;
  }
  if (rule === 'wounded') return lowest;
  // The Goblin Raid, second half: Storm the Walls goes after the hero who has scored the most.
  const star = huntStarOf(g);
  if (rule === 'lowest' && star) return star;
  // 'lowest': the hero with the least HP left.
  return [...hs].sort((a, b) => a.hp - b.hp)[0].cls;
}

function triggered(g: Game, p: HordePlay): boolean {
  switch (p.id) {
    case 'hunt':
      return Object.values(g.last.crewDowns).some((n) => (n ?? 0) >= 2);
    case 'healer':
      return g.last.clericHealed >= 10 && activeHeroes(g).some((h) => h.cls === 'cleric');
    case 'toss':
      return activeHeroes(g).some((h) => h.hp < h.maxHp / 3);
    default:
      return true;
  }
}

/** The horde's hitters: the Champions who strike in its plays before the Chieftain has to. */
const HITTERS: EnemyKind[] = ['sharpshooter', 'hexer', 'brute'];

/** The Dragon's Lair: once awake, the dragon strikes in the horde's plays (first, or after the other hitters: dragonCalls). */
function lairActors(g: Game, s: HordePlay['steps'][number]): EnemyKind[] {
  if (!g.lair || s.kind !== 'hit' || !g.tuning.dragonCalls) return s.actors;
  return g.tuning.dragonCalls === 2 ? ['dragon', ...s.actors] : [...s.actors, 'dragon'];
}

/** The horde calls its next play. A Chieftain called as the finisher comes into reach (Horde calls shows it before he strikes). */
function callHorde(g: Game) {
  g.call = chooseCall(g);
  const fin = [...(g.call?.actors ?? [])].reverse().find((a): a is string => !!a);
  const chief = g.enemies.find((e) => e.id === fin && e.aloof);
  if (chief) chief.aloof = false;
}

/**
 * The horde's play. `midTurn`: a switch during the enemy turn (the party's play took out an actor), when a Chieftain
 * still out of reach can't step in as the finisher: he's only called at the end of a turn, so Horde calls shows him
 * a possession before he strikes.
 */
export function chooseCall(g: Game, midTurn = false): HordeCall | null {
  // Who can't strike: the Chieftain with chiefStrikes off; out of reach, in a mid-turn switch or while a hitter is
  // still to arrive (the Bugbear Brute in Q2): every hitter has to come and fall before he's called.
  const hitterDue = g.enemies.some((e) => !e.arrived && e.hp > 0 && e.quarter <= 4 && HITTERS.includes(e.kind));
  const benched = (e: Enemy) => e.kind === 'chieftain' && (!g.tuning.chiefStrikes || (!!e.aloof && (midTurn || hitterDue)));
  for (const p of hordePlays(g.encounter)) {
    if (!triggered(g, p)) continue;
    // Each step takes the first actor on the floor who isn't already in the play.
    const taken = new Set<string>();
    const actors = p.steps.map((s) => {
      // The Goblin Raid's Chieftain strikes only with chiefStrikes on (a tuning switch for comparisons).
      const a = actorFor(g, lairActors(g, s), taken, s.kind === 'hit' && !!g.siege ? benched : g.lair ? (e) => !!e.asleep : undefined);
      if (a) taken.add(a.id);
      return a ?? null;
    });
    // An attacker missing: a helper on an optional pass who can also attack does it instead (the Goblin Raid's
    // Chieftain strikes himself when no other Champion can).
    p.steps.forEach((s, i) => {
      if (actors[i] || s.optional || (!g.siege && !g.lair)) return;
      const j = p.steps.findIndex((o, k) => o.optional && actors[k] && s.actors.includes(actors[k]!.kind) && !benched(actors[k]!));
      if (j >= 0) {
        actors[i] = actors[j];
        actors[j] = null;
      }
    });
    // A play needs its finisher; a missing optional pass is skipped.
    if (p.steps.some((s, i) => !actors[i] && !s.optional)) continue;
    const target = heroTarget(g, p.target);
    if (!target) return null;
    const names = actors.filter((a): a is Enemy => !!a).map((a) => a.name.replace('Goblin ', ''));
    return { playId: p.id, name: p.name, actors: actors.map((a) => a?.id ?? null), target, text: `${names.join(' → ')} → ${CLASS_INFO[target].name}` };
  }
  return null;
}

// ---------- The party's possession ----------

/** The buffs the possession's helpers have built up for the finisher. Each counts once; Armor keeps the biggest. */
export interface Carry {
  armor: number;
  sure: boolean;
  crit: boolean;
  pierce: boolean;
  split: boolean;
  /** Guided: the finisher ignores Taunt. */
  guided: boolean;
  /** Dodge (Spacing): the finisher dodges the first horde hit this turn. */
  quick?: boolean;
  /** Heroes whose buffs are in the shot (credited with assists if it scores). */
  helpers: Cls[];
}
export const emptyCarry = (): Carry => ({ armor: 0, sure: false, crit: false, pierce: false, split: false, guided: false, helpers: [] });

/** Add a helper's buff to the shot. Buffs don't stack: a second Crit adds nothing. */
function addBuff(c0: Carry, e: Enabler | undefined, mult: number, from: Cls): Carry {
  const c = { ...c0, helpers: [...c0.helpers] };
  if (!e) return c;
  c.helpers.push(from);
  if (e.quick) c.quick = true;
  if (e.kind === 'armor') c.armor = Math.max(c.armor, Math.round(e.amount * mult));
  else c[e.kind] = true;
  return c;
}

function pickTargets(g: Game, primary: Enemy, n: number): Enemy[] {
  const others = onField(g)
    .filter(
      (e) =>
        e.id !== primary.id &&
        !['wagon', 'grave', 'phylactery', 'chest'].includes(e.kind) &&
        !(e.necro && warded(g)) &&
        !e.aloof &&
        // The Dragon's Lair: a sleeping dragon is only hit on purpose.
        !e.asleep,
    )
    .sort((a, b) => Number(b.onRam) - Number(a.onRam) || a.hp - b.hp);
  return [primary, ...others].slice(0, n);
}

function takedown(g: Game, e: Enemy, by: Cls, frames: Frame[], rec: boolean, playId?: string) {
  if (e.hp > 0 || e.down) return;
  const from = statSnap(g);
  e.hp = 0;
  e.down = true;
  // Restless Dead: a weapon kill leaves a bone pile that rises next possession with half the HP. No points.
  if (g.tuning.restless === 1 && e.undead && !e.pureHit && e.maxHp > 2) {
    e.pile = true;
    e.undead -= 1;
    e.prevMax = e.maxHp;
    e.maxHp = Math.max(2, Math.floor(e.maxHp / 2));
    e.onRam = false;
    const text = `${e.name} crumbles into a bone pile (rises next possession with ${e.maxHp} HP)`;
    if (rec) frames.push({ game: clone(g), text, side: 'info', actor: by, target: e.id, kind: 'ko', tag: { ev: 'bone-pile', who: e.name } });
    return;
  }
  const wasCrew = e.kind === 'goblin' && e.onRam;
  e.onRam = false;
  let pts = e.points;
  let text = `${e.name} goes down: +${pts}`;
  /** What the recap needs to know about this takedown. */
  const ko: { forGood?: boolean; bounty?: string; ritualBreaks?: boolean; routs?: boolean } = {};
  if (e.kind === 'wagon') {
    g.gold += 5;
    g.stats.party.objectives += pts;
    text = `The loot wagon breaks open: +${pts} and 5 gold`;
  } else if (e.kind === 'grave') {
    g.stats.party.objectives += pts;
    text = `The grave is consecrated and closes for good: +${pts}`;
  } else if (e.kind === 'charge') {
    g.stats.party.objectives += pts;
    text = `The charge is defused: +${pts}`;
  } else if (e.kind === 'chest' && g.lair) {
    g.stats.party.objectives += pts;
    g.lair.loot += g.tuning.chestGold;
    g.lair.opened += 1;
    makeNoise(g, g.tuning.noiseChest, 'chest');
    g.last.crewDowns[by] = (g.last.crewDowns[by] ?? 0) + 2;
    text = `The chest bursts open: +${pts} and ${g.tuning.chestGold} gold (loud: noise +${g.tuning.noiseChest})`;
  } else if (e.kind === 'trap' || e.kind === 'vent') {
    g.stats.party.objectives += pts;
    text = e.kind === 'trap' ? `The snare is disarmed: +${pts}` : `The fire vent is blocked for good: +${pts}`;
  } else if (e.kind === 'dragon' && g.lair) {
    g.stats.party.takedowns += pts;
    g.lair.slain = true;
    text = `The Dragon is slain: +${pts}. The hoard is yours, and the heroes win`;
  } else if (e.kind === 'phylactery') {
    g.stats.party.objectives += pts;
    const wr = g.enemies.find((x) => x.kind === 'wraith');
    if (wr && wr.returnAt !== undefined) wr.returnAt = undefined;
    text = `The phylactery shatters: +${pts}. ${
      g.ritual.phase === 'lich'
        ? 'The Lich takes full damage now'
        : g.ritual.phase === 'broken'
          ? 'The Necromancer’s soul has nowhere left to go: the Wraith won’t re-form'
          : 'His soul has nowhere to flee: if the Necromancer falls now, he stays down'
    }`;
  } else g.stats.party.takedowns += pts;
  if (e.undead !== undefined && g.encounter === 'crypt' && g.tuning.restless === 1) {
    text = `${e.name} is destroyed for good: +${pts}`;
    ko.forGood = true;
  }
  if (g.encounter === 'crypt') {
    // The Necromancer before halftime: the ritual breaks, and he rises as a Wraith while the phylactery holds his soul.
    if (e.necro && g.ritual.phase === 'ritual') {
      g.ritual.phase = 'broken';
      pts += g.tuning.necroBounty;
      g.stats.party.objectives += g.tuning.necroBounty;
      text += `, and the ritual breaks: +${g.tuning.necroBounty}`;
      ko.ritualBreaks = true;
      if (phylactery(g)) {
        g.enemies.push({
          ...goblin(`e${g.nextId++}`, g.tuning, 1, 'crypt'),
          kind: 'wraith',
          name: enemyInfo('wraith', 'crypt').name,
          player: e.player,
          team: e.team,
          tier: e.tier,
          undead: undefined,
          maxHp: Math.round(e.maxHp * 0.7),
          hp: Math.round(e.maxHp * 0.7),
          damage: e.damage,
          points: g.tuning.championPoints,
          champ: true,
          intangible: true,
          solid: false,
          arrived: false,
          returnAt: g.possession + 1,
        });
        text += '. His soul flees into the phylactery: he rises as a Wraith next possession';
      }
    }
    // The Wraith re-forms while the phylactery stands.
    if (e.kind === 'wraith') {
      if (phylactery(g)) {
        e.returnAt = g.possession + g.tuning.wraithReform;
        text += ` (re-forms in ${g.tuning.wraithReform} possessions: the phylactery holds his soul)`;
      } else {
        text = `${e.name} is destroyed for good: +${pts}`;
        ko.forGood = true;
      }
    }
    if (e.kind === 'lich') {
      const ph = phylactery(g);
      if (ph) {
        ph.hp = 0;
        ph.down = true;
        text += '; its phylactery crumbles';
      }
    }
  }
  // The Goblin Raid: the Chieftain falls, and the army routs.
  if (e.kind === 'chieftain' && g.siege && !g.siege.routed) {
    text += rout(g, by);
    ko.routs = true;
  }
  if (e.kind === 'shaman' && g.bounty === 'open') {
    g.bounty = 'won';
    pts += g.tuning.bountyPoints;
    g.stats.party.objectives += g.tuning.bountyPoints;
    text += `, and the ${e.name.replace('Goblin ', '')} bounty: +${g.tuning.bountyPoints}`;
    ko.bounty = e.name.replace('Goblin ', '');
  }
  // Champions come back (tuning): once, at half HP, a few possessions later.
  if (g.tuning.champReturn && e.champ && !e.boss && !e.returned && e.kind !== 'wraith') {
    e.returnAt = g.possession + g.tuning.champReturn;
    text += ` (back in ${g.tuning.champReturn} possession${g.tuning.champReturn > 1 ? 's' : ''})`;
  }
  // Crew takedowns (and Sappers and charges in the Goblin Raid) provoke the horde's Hunt.
  if (wasCrew || e.sapper || e.kind === 'charge') g.last.crewDowns[by] = (g.last.crewDowns[by] ?? 0) + 1;
  // The Dragon's Lair: takedowns make noise; guards taken down provoke Stop, Thief!; a Wyrmling down drops its haul.
  if (g.lair && !isObject(e) && e.kind !== 'dragon' && e.kind !== 'gorger' && quarterOf(g.possession) <= 2)
    g.lair.meals = (g.lair.meals ?? 0) + (e.kind === 'goblin' ? 1 : 2);
  if (g.lair?.gorger && e.kind === 'gorger') g.lair.gorger.downAt = g.possession;
  if (g.lair && e.kind === 'gorger' && e.inside) {
    const h = g.heroes[e.inside];
    h.swallowed = false;
    text += ` and the ${CLASS_INFO[e.inside].name} climbs out`;
    e.inside = undefined;
  }
  if (g.lair && !isObject(e) && e.kind !== 'dragon') {
    makeNoise(g, e.kind === 'goblin' ? g.tuning.noiseKobold : g.tuning.noiseChampion, e.kind === 'goblin' ? 'kobold' : 'guardian');
    if (e.kind === 'goblin' && e.guardOf) g.last.crewDowns[by] = (g.last.crewDowns[by] ?? 0) + 1;
    if (e.carrying) {
      g.lair.loot += e.carrying;
      text += ` and drops the ${e.carrying} gold it was carrying`;
      e.carrying = 0;
    }
  }
  award(g, by, pts, playId);
  if (rec)
    frames.push({
      game: clone(g),
      text,
      side: 'party',
      actor: by,
      target: e.id,
      pts,
      kind: 'ko',
      tag: { ev: 'takedown', who: e.name, kind: e.kind, ...ko, split: splitSince(g, from) },
    });
}

/**
 * The rout: the Chieftain is down, and nothing holds the army together. The ram is abandoned, the Sappers and the
 * Shaman flee (their charges with them), and so do the goblins unless the gate has fallen; no more waves come, and a standing Troll goes berserk. Returns the log's words.
 */
function rout(g: Game, by: Cls): string {
  g.siege = { ...(g.siege ?? { tolled: [] }), routed: true, avenger: by };
  let sappers = 0;
  let shaman = false;
  let goblins = 0;
  // Before a breach the goblins flee with the rest (routGoblins); inside the town they keep pillaging.
  const scatter = !g.gate.breached && !!g.tuning.routGoblins;
  for (const x of g.enemies) {
    // The Wolf Riders answer to no one: the rout doesn't stop them coming, or send them home.
    if (x.kind === 'wolf') continue;
    if (!x.arrived && x.hp > 0) x.quarter = 99;
    if (!x.arrived || x.hp <= 0) continue;
    x.onRam = false;
    if (x.sapper || x.kind === 'shaman' || x.kind === 'charge') {
      x.hp = 0;
      x.down = true;
      if (x.sapper) sappers += 1;
      if (x.kind === 'shaman') shaman = true;
    } else if (scatter && x.kind === 'goblin') {
      x.hp = 0;
      x.down = true;
      goblins += 1;
    }
  }
  const t = troll(g);
  if (t) {
    t.berserk = true;
    t.taunted = false;
    t.disabled = false;
  }
  const who = [
    goblins ? `${goblins > 1 ? `${goblins} goblins` : 'the last goblin'}` : '',
    sappers > 1 ? 'the Sappers' : sappers ? 'the Sapper' : '',
    shaman ? 'the Shaman' : '',
  ].filter(Boolean);
  const many = goblins + sappers + (shaman ? 1 : 0) > 1;
  const flee = who.length ? `${who.length > 1 ? `${who.slice(0, -1).join(', ')} and ${who[who.length - 1]}` : who[0]} flee${many ? '' : 's'}, ` : '';
  const lead = `${g.gate.breached ? '' : 'the ram is abandoned, '}${flee}`;
  return `. The army routs: ${lead ? `${lead}and no` : 'no'} more goblins are coming${g.enemies.some((e) => e.kind === 'wolf' && !e.arrived && e.hp > 0) ? ' (the Wolf Riders still ride in at halftime)' : ''}${t ? '. The Troll goes berserk' : ''}`;
}

/** A chest that's really a Mimic: it turns into a guardian with its own HP, and bites the hero who struck it after the step. */
function revealMimic(g: Game, e: Enemy, by: Cls, note: (s: string) => void) {
  const mult = g.difficulty === 'normal' ? 1 : g.tuning.hardMult;
  e.kind = 'mimic';
  e.name = enemyInfo('mimic', g.encounter).name;
  e.maxHp = Math.round(g.tuning.mimicHp * mult);
  e.hp = e.maxHp;
  e.damage = Math.round(g.tuning.mimicDamage * mult);
  e.points = g.tuning.championPoints;
  e.tier = 'average';
  if (g.lair) g.lair.bite = by;
  note('it’s a Mimic');
}

/** The Mimic's bite on the hero who opened it (Dodge can't avoid it). */
function mimicBite(g: Game, frames: Frame[]) {
  const by = g.lair?.bite;
  if (!g.lair || !by) return;
  g.lair.bite = undefined;
  const m = onField(g).find((e) => e.kind === 'mimic');
  if (!m) return;
  hordeHit(g, m, by, 0, {}, new Set(), frames, 'bite', { sure: true });
}

/** The Troll's toll: it hits back the hero who damaged the Chieftain (or itself), once a possession. */
function payToll(g: Game, cls: Cls, frames: Frame[]) {
  const t = troll(g);
  if (!t || !g.siege || g.siege.tolled.includes(cls)) return;
  const h = g.heroes[cls];
  if (h.benched > 0 || h.hp <= 0) return;
  g.siege.tolled.push(cls);
  if (t.disabled) {
    frames.push({ game: clone(g), text: `${t.name} is Disabled: no toll.`, side: 'party', actor: t.id, tag: { ev: 'disabled', who: t.name, what: 'toll' } });
    return;
  }
  const before = g.score.horde;
  hordeHit(g, t, cls, Math.round(t.damage * (g.tuning.tollMult - 1)), {}, new Set(), frames, 'toll', { sure: !!g.tuning.trollSure });
  g.stats.horde.toll = (g.stats.horde.toll ?? 0) + (g.score.horde - before);
}

/** Score every enemy that has just gone down. */
function sweep(g: Game, by: Cls, frames: Frame[], rec: boolean, playId?: string) {
  for (const e of g.enemies) if (e.arrived && e.hp <= 0 && !e.down) takedown(g, e, by, frames, rec, playId);
}

function award(g: Game, by: Cls, pts: number, playId?: string) {
  g.score.party += pts;
  g.stats.heroes[by].pts += pts;
  if (playId) {
    g.stats.plays[playId] ??= { calls: 0, pts: 0 };
    g.stats.plays[playId].pts += pts;
  }
}

/**
 * Run the party's play on a primary target, then (unless preview) the enemy turn.
 * Returns every frame so the UI can replay the possession.
 */
interface StepCtx {
  g: Game;
  frames: Frame[];
  rec: boolean;
  carry: Carry;
  scouted: boolean;
  playId: string;
}

/** Points off turnovers: your finisher was stopped, so the horde scores on the fast break. */
function turnover(g: Game, frames: Frame[], rec: boolean, why: string) {
  const pts = g.tuning.turnoverPoints;
  g.score.horde += pts;
  g.stats.horde.turnovers += pts;
  frames.push({
    game: rec ? clone(g) : g,
    text: `Turnover (${why}): the horde runs the fast break: +${pts}.`,
    side: 'horde',
    pts,
    tag: { ev: 'turnover', split: { turnovers: pts } },
  });
}

/** One hero's step: receive the pass, act, score, then pass on. */
/** `picks`: the targets the player chose, in order (live moves). Without picks, the move fills its own targets. */
function doStep(ctx: StepCtx, step: PlayStep, i: number, primaryId: string, picks?: string[]) {
  const { g, frames, rec, scouted } = ctx;
  const snap = () => (rec ? clone(g) : g);
  const carry = ctx.carry;
  const firstFrame = frames.length;
  const from = statSnap(g);
  /** The step's tag: what the summary's step card needs, filled in as the step plays. */
  const tag: Extract<Tag, { ev: 'step' }> = { ev: 'step' };
  const h = g.heroes[step.cls];
  const m = MOVE[step.move];
  const mult = tm(h.tier);
  h.touches -= 1;
  g.stats.heroes[h.cls].touches += 1;
  const fin = isFinisher(m);
  // Every buff the helpers built up goes to the finisher; helpers' own hits get none.
  let buff = fin ? carry : emptyCarry();
  let fastBreak = false;
  if (fin && g.fastBreak) {
    buff = { ...buff, crit: true, sure: buff.sure || buff.crit };
    g.fastBreak = false;
    fastBreak = true;
  }
  // Provoke's Armor: on the finisher, or with armorGuard on the hero the horde's play is aimed at.
  const guard = buff.armor && g.tuning.armorGuard ? calledHero(g) : null;
  const armored = guard && guard.benched === 0 && guard.hp > 0 ? guard : h;
  if (buff.armor) armored.armor += buff.armor;
  if (buff.quick) h.quick = true;
  if (m.kind === 'signature' || m.kind === 'legendary') h.usedSpecial.push(m.id);
  const scoreBefore = g.score.party;
  const parts: string[] = [];
  if (fastBreak) {
    tag.fastBreak = buff.sure && carry.crit ? 'Sure' : 'Crit';
    parts.push(`fast break: ${tag.fastBreak}`);
  }
  if (buff.quick) parts.push(`the ${CLASS_INFO[h.cls].name} has Dodge`);
  if (buff.armor && armored !== h) parts.push(`the ${CLASS_INFO[armored.cls].name} has Armor +${buff.armor}`);
  const chosen = g.enemies.find((e) => e.id === primaryId && e.hp > 0 && e.arrived) ?? onField(g)[0];

  // Effects on the party.
  switch (m.effect) {
    case 'partyArmor': {
      const a = Math.round((m.amount ?? 0) * mult);
      for (const x of activeHeroes(g)) x.armor += a;
      parts.push(`every hero Armor +${a}`);
      break;
    }
    case 'healAlly': {
      // The most injured heroes; a Split finisher heals a second one.
      const ts = [...activeHeroes(g)].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp).slice(0, buff.split ? 2 : 1);
      const healedText: string[] = [];
      for (const t of ts) {
        const healed = Math.min(t.maxHp - t.hp, Math.round((m.amount ?? 0) * mult));
        t.hp += healed;
        g.last.clericHealed += healed;
        if (healed) healedText.push(`the ${CLASS_INFO[t.cls].name} ${healed}`);
      }
      if (ts.length) parts.push(healedText.length ? `heals ${healedText.join(' and ')}` : 'no one needs healing');
      break;
    }
    case 'healParty': {
      let total = 0;
      for (const x of activeHeroes(g)) {
        const healed = Math.min(x.maxHp - x.hp, Math.round((m.amount ?? 0) * mult));
        x.hp += healed;
        total += healed;
      }
      g.last.clericHealed += total;
      parts.push(`heals the party ${total}`);
      break;
    }
    case 'sanctuary':
      g.sanctuary = 2;
      parts.push(
        g.lair
          ? g.lair.awake
            ? 'every hero has Armor +3 against Fire Breath and the horde’s play, this enemy turn and the next'
            : 'the sleeping breath is held back and every hero has Armor +3, this enemy turn and the next'
          : 'the horde’s objective is frozen and every hero has Armor +3, this enemy turn and the next',
      );
      break;
    case 'lastStand':
      h.lastStand = true;
      parts.push("can't fall for the rest of the game");
      break;
    case 'shadow':
      h.untargetable = true;
      break;
    case 'revive':
      for (const x of CLASSES.map((c) => g.heroes[c]))
        if (x.benched > 0 && !x.out) {
          x.benched = 0;
          x.hp = x.maxHp;
          parts.push(`the ${CLASS_INFO[x.cls].name} returns`);
        }
      break;
  }

  if (m.enabler?.kind === 'guided') parts.push('lights a lane: the finisher ignores Taunt');

  if (chosen && g.barrierUp && (m.targets ?? 'none') !== 'none') {
    // The Barrier stands in front of everyone: whatever a move aims at, the Barrier takes it, and the first damaging move breaks it.
    const deals = (m.damage ?? 0) > 0;
    if (deals) {
      g.barrierUp = false;
      parts.push('the Barrier absorbs it and breaks');
    } else parts.push('the Barrier takes it: no effect gets through');
    if (fin) {
      parts.push('no bucket');
      tag.noBucket = true;
    }
    tag.barrier = true;
    frames.push({
      game: snap(),
      text: `${CLASS_INFO[h.cls].name} · ${m.name}: ${parts.join(', ')}`,
      side: 'party',
      actor: h.cls,
      target: 'barrier',
      kind: 'step',
      result: parts.join(', '),
      tag,
    });
    if (fin && deals) turnover(g, frames, rec, 'the Barrier swallowed the shot');
  } else if (chosen) {
    const sure = !!m.sure || buff.sure;
    const pierce = !!m.pierce || buff.pierce;
    const deals = (m.damage ?? 0) > 0;
    const extra = buff.split ? 1 : 0;
    const short = (e: Enemy) => e.name.replace('Goblin ', '');
    // The Crypt: fire (Fireball, Meteor) and holy damage (a Cleric hit, or a Blessed finisher: Guide passed to it) destroy the dead for good.
    const crypt = g.encounter === 'crypt';
    const fire = FIRE_MOVES.includes(m.id);
    // Holy: a Cleric hit, or a finisher Guide passed to (Guided, and in the Crypt, Blessed).
    const holy = crypt && deals && (h.cls === 'cleric' || (fin && buff.guided));
    const spell = h.cls === 'wizard';
    if (holy && h.cls !== 'cleric') parts.push('Blessed');

    // Taunt: a single-target hit must go to the taunter; a wider one must include it.
    const t = deals && !buff.guided ? taunter(g) : undefined;
    if (deals && buff.guided && taunter(g)) parts.push('Guided: past the Taunt');
    let primary = chosen;
    if (t && m.targets === 'primary' && t.id !== chosen.id) {
      primary = t;
      parts.push(`the ${short(t)} Taunts: the hit goes to it`);
    }
    let targets: Enemy[] = [];
    const picked = (picks ?? []).map((id) => g.enemies.find((e) => e.id === id && e.hp > 0 && e.arrived)).filter((e): e is Enemy => !!e);
    const n = maxPicks(m, buff);
    if (m.targets === 'all') targets = onField(g).filter((e) => !e.asleep && !chestLocked(g, e));
    else if (picked.length && n > 1) {
      // The player's own picks; a Taunting big must be one of them.
      targets = picked.slice(0, n);
      if (t && !targets.some((x) => x.id === t.id)) {
        targets = [t, ...targets].slice(0, n);
        parts.push(`the ${short(t)} Taunts: it takes one of the picks`);
      }
      primary = targets[0];
    } else if (m.targets === 'multi') {
      targets = pickTargets(g, chosen, n);
      if (t && !targets.some((x) => x.id === t.id)) targets = [t, ...targets].slice(0, n);
    } else if (m.targets === 'primary') targets = extra && !m.hits ? pickTargets(g, primary, 2) : [primary];
    const roles: Record<string, 'split' | 'arc'> = {};
    if (extra && m.targets !== 'all' && targets.length > 1) roles[targets[targets.length - 1].id] = 'split';

    let champDamaged = false;
    /** The Goblin Raid: this step damaged the Chieftain (or the Troll), so the Troll hits back. */
    let tolled = false;
    const notes: string[] = [];
    const note = (s: string) => {
      if (!notes.includes(s)) notes.push(s);
    };
    /** One hit. Returns the damage dealt, or -1 if it was cancelled or evaded. */
    const hit = (e: Enemy, base: number): number => {
      if (e.hp <= 0) return 0;
      if (e.aloof) {
        note(`the ${short(e)} is out of reach`);
        return -1;
      }
      if (chestLocked(g, e)) {
        const n = guardsOf(g, e).length;
        note(`the chest is guarded by ${n} kobold${n > 1 ? 's' : ''}`);
        return -1;
      }
      if (crypt) {
        if (e.kind === 'grave' && !holy) {
          note('only holy damage consecrates a grave');
          return -1;
        }
        if (e.kind === 'phylactery' && !holy) {
          note('only holy damage touches the phylactery');
          return -1;
        }
        if (g.tuning.restless === 2 && e.kind === 'goblin' && !fire && !holy) {
          note('only fire or holy damage touches skeletons');
          return -1;
        }
        if (e.kind === 'phylactery' && phylWarded(g)) {
          note(`the phylactery is guarded by ${wardCount(g)} skeletons`);
          return -1;
        }
        if (e.necro && warded(g)) {
          note(`the Necromancer is warded by ${wardCount(g)} skeletons`);
          return -1;
        }
        if (e.intangible && !e.solid) {
          if (!spell && !holy) {
            note(`passes through the ${short(e)}`);
            return -1;
          }
          e.solid = true;
          note(`the ${short(e)} turns solid`);
        }
      }
      // Backstab is Sure against a target that's Taunted (looking at the Warrior) or Disabled.
      if (!sure && !(m.doubleVsShaken && (e.taunted || e.disabled))) {
        if (blockUp(g)) {
          g.blockUsed = true;
          const blocker = onField(g).find((x) => x.block);
          note(`Blocked by the ${blocker ? short(blocker) : 'horde'}${blocker && blocker.id !== e.id ? ` (aimed at the ${short(e)})` : ''}`);
          return -1;
        }
        if (hasQuick(e)) {
          e.quickUsed = true;
          note(`the ${short(e)} evades`);
          if (!tag.evaded?.includes(short(e))) tag.evaded = [...(tag.evaded ?? []), short(e)];
          return -1;
        }
      }
      e.quickUsed = true;
      // The Dragon's Lair: a chest that's really a Mimic shows its teeth (and bites back after this step).
      // Only a played step reveals it: the builder's preview and the bots see a chest like any other.
      if (e.mimic && e.kind === 'chest' && rec) revealMimic(g, e, h.cls, note);
      let d = base * mult;
      // The Crypt: holy damage is ×1.5 against the dead.
      if (crypt && holy && isDead(g, e)) d *= 1.5;
      if (e.exposed > 0) d += 3;
      if (m.doubleVsShaken && (e.taunted || e.disabled)) d *= 2.5;
      if (buff.crit) d *= 1.5;
      if (!pierce) d -= armorOf(g, e);
      // The phylactery shields the Lich and its Death Knight: half damage while it stands.
      if (crypt && (e.kind === 'lich' || e.kind === 'sharpshooter') && phylactery(g)) {
        d = d / 2;
        note(`the phylactery shields the ${e.name}: half damage`);
      }
      // The Dragon's Lair: Dragonscale halves fire; a hit on the sleeping dragon is an ambush, and it wakes.
      if (g.lair) {
        if (fire && isDragonkin(g, e)) {
          d = d / 2;
          note(`Dragonscale: the ${short(e)} takes half from fire`);
        }
        if (e.asleep) {
          d *= g.tuning.ambushMult;
          g.lair.ambushed = true;
          note(`an ambush on the sleeping Dragon (×${g.tuning.ambushMult}): it wakes after your play`);
        }
      }
      const dealt = Math.max(0, Math.min(e.hp, Math.round(d)));
      e.hp -= dealt;
      if (crypt) e.pureHit = fire || holy;
      // The Scale Priest: any damage breaks its chant, and it starts over.
      if (g.lair && dealt > 0 && e.kind === 'shaman' && e.hp > 0 && (e.fuse ?? 0) <= 1 && e.fuse !== undefined) {
        e.fuse = g.tuning.chantCharge;
        note(`the ${short(e)}’s chant breaks`);
        g.last.crewDowns[h.cls] = (g.last.crewDowns[h.cls] ?? 0) + 1;
      }
      // The Wyrmling: any damage makes it drop the gold it's running off with.
      if (g.lair && dealt > 0 && e.kind === 'cutthroat' && e.hp > 0 && e.carrying) {
        g.lair.loot += e.carrying;
        note(`the ${short(e)} drops the ${e.carrying} gold it was carrying`);
        e.carrying = 0;
        g.last.crewDowns[h.cls] = (g.last.crewDowns[h.cls] ?? 0) + 1;
      }
      // The Gorger: a big enough hit breaks its rear; any damage cuts toward a swallowed hero.
      if (g.lair && dealt > 0 && e.kind === 'gorger' && e.hp > 0) {
        if (e.rearAt && dealt >= g.tuning.gorgerBreak) {
          note(`the Gorger’s lunge at the ${CLASS_INFO[e.rearAt].name} breaks`);
          if (g.lair.gorger) g.lair.gorger.breaks += 1;
          e.rearAt = undefined;
        } else if (e.rearAt) note(`too light to break the Gorger’s lunge (${g.tuning.gorgerBreak} in one hit)`);
        if (e.inside) {
          e.cut = (e.cut ?? 0) + dealt;
          if (e.cut >= g.tuning.cutOut) {
            const freed = e.inside;
            if (g.lair.gorger) g.lair.gorger.cuts += 1;
            g.heroes[freed].swallowed = false;
            e.inside = undefined;
            e.cut = 0;
            g.score.party += g.tuning.cutPoints;
            g.stats.party.objectives += g.tuning.cutPoints;
            g.stats.heroes[h.cls].pts += g.tuning.cutPoints;
            note(`the ${CLASS_INFO[freed].name} is cut out of the Gorger (+${g.tuning.cutPoints})`);
          } else note(`${e.cut} of ${g.tuning.cutOut} to cut the ${CLASS_INFO[e.inside].name} out`);
        }
      }
      if (g.siege && dealt > 0) {
        e.lastHitBy = h.cls;
        // The Shaman about to strike: any damage breaks the spell, and it starts charging again.
        if (e.kind === 'shaman' && e.fuse === 1 && e.hp > 0 && siegeOn(g) && dealt < g.tuning.boltBreak)
          note(`too light to break the ${short(e)}’s spell (${g.tuning.boltBreak} needed)`);
        else if (e.kind === 'shaman' && e.fuse === 1 && e.hp > 0 && siegeOn(g)) {
          e.fuse = g.tuning.boltCharge;
          note(`the ${short(e)}’s Earthquake is broken`);
          g.last.crewDowns[h.cls] = (g.last.crewDowns[h.cls] ?? 0) + 1;
        }
        if (e.kind === 'chieftain' || (e.troll && g.tuning.tollOnTroll)) tolled = true;
      }
      g.stats.heroes[h.cls].dmg += dealt;
      if (dealt > 0 && isChampion(e)) champDamaged = true;
      return dealt;
    };

    // Whether the move connected with its main target (statuses need that).
    let connected = !deals;
    /** Every hit was Blocked or evaded: a finisher like that is a turnover. */
    let stopped = false;
    if (m.effect === 'assassinate' && !primary.boss) {
      g.stats.heroes[h.cls].dmg += primary.hp;
      if (isChampion(primary)) champDamaged = true;
      primary.hp = 0;
      connected = true;
      parts.push(`assassinates the ${short(primary)}`);
    } else if (deals && m.hits) {
      const total = m.hits + extra;
      let idx = 0;
      let dmg = 0;
      let landed = 0;
      for (let k = 0; k < total; k++) {
        const alive = targets.filter((x) => x.hp > 0);
        let e: Enemy | undefined;
        if (m.spread) e = targets[idx % Math.max(1, targets.length)];
        else e = targets[Math.min(k, targets.length - 1)];
        // Leftover hits find another foe, but never a sleeping dragon (it's only hit on purpose) or a locked chest.
        if (!e || e.hp <= 0) e = alive[0] ?? onField(g).find((x) => x.kind !== 'wagon' && !x.asleep && !chestLocked(g, x));
        if (!e) break;
        const r = hit(e, m.damage!);
        if (r >= 0) {
          dmg += r;
          landed += 1;
          if (e.id === primary.id) connected = true;
          if (m.spread) idx += 1;
        }
      }
      parts.push(`${dmg} damage from ${landed} of ${total} hits`);
      stopped = landed === 0;
    } else if (deals) {
      const res = targets.map((x) => ({ x, d: hit(x, m.damage!) }));
      // The Crypt: a Smite that destroys one of the dead arcs to the next skeleton, up to 3 kills.
      if (crypt && m.id === 'smite') {
        let kills = res.filter((r) => isDead(g, r.x) && r.x.hp <= 0).length;
        let arcs = 0;
        while (kills > 0 && kills < 3) {
          const next = onField(g).find((e) => e.kind === 'goblin' && !res.some((r) => r.x.id === e.id));
          if (!next) break;
          const d = hit(next, m.damage!);
          res.push({ x: next, d });
          roles[next.id] = 'arc';
          arcs += 1;
          if (next.hp > 0) break;
          kills += 1;
        }
        if (arcs) note(`Smite arcs to ${arcs} more skeleton${arcs > 1 ? 's' : ''}`);
      }
      if (m.effect === 'markAll') {
        const marked = res.filter((r) => r.d >= 0 && r.x.hp > 0);
        for (const r of marked) r.x.exposed = 2;
        if (marked.length) note(`${marked.length > 1 ? 'both' : 'the target'} Marked`);
      }
      connected = res.some((r) => r.x.id === primary.id && r.d >= 0);
      const landed = res.filter((r) => r.d >= 0);
      const dmg = landed.reduce((s, r) => s + r.d, 0);
      stopped = res.length > 0 && landed.length === 0;
      // A hit that's Blocked or evaded is explained by its note, so it isn't also called a miss.
      if (res.length === 1) {
        if (landed.length) parts.push(`${dmg} to the ${short(res[0].x)}`);
      } else parts.push(`${dmg} across ${landed.length} of ${res.length} enemies`);
    }
    for (const n of notes) parts.push(n);

    // Statuses on the enemy.
    if (m.effect === 'tauntAll') {
      // An aloof Chieftain is out of reach: Anchor's Taunt doesn't touch him either.
      for (const e of onField(g)) if (!(e.berserk && g.tuning.berserkImmune) && !e.aloof) e.taunted = true;
      parts.push('every enemy Taunted');
    } else if (connected && primary.hp > 0 && primary.berserk && g.tuning.berserkImmune && (m.effect === 'taunt' || m.effect === 'strip')) {
      parts.push(`Berserk: it can’t be ${m.effect === 'taunt' ? 'Taunted' : 'Disabled'}`);
    } else if (connected && primary.hp > 0) {
      switch (m.effect) {
        case 'taunt':
          primary.taunted = true;
          parts.push('Taunted');
          break;
        case 'expose':
          primary.exposed = Math.max(primary.exposed, 1);
          parts.push('Exposed');
          break;
        case 'mark':
          primary.exposed = 2;
          parts.push('Marked');
          break;
        case 'strip':
          if (isChampion(primary) && !primary.boss) {
            primary.disabled = true;
            parts.push('Disabled');
          } else {
            primary.exposed = Math.max(primary.exposed, 1);
            parts.push('Exposed');
          }
          break;
        case 'slow':
          primary.slowed = true;
          parts.push('Slowed');
          break;
      }
    }

    if (fin) {
      if (champDamaged) {
        const pts = g.tuning.shotPoints;
        g.stats.party.shots += pts;
        award(g, h.cls, pts, ctx.playId);
        for (const helper of buff.helpers) g.stats.heroes[helper].ast += 1;
        parts.push(`bucket: +${pts}`);
        tag.bucket = pts;
      } else {
        parts.push('no bucket');
        tag.noBucket = true;
      }
    }
    frames.push({
      game: snap(),
      text: `${CLASS_INFO[h.cls].name} · ${m.name}: ${parts.join(', ')}`,
      side: 'party',
      actor: h.cls,
      target: primary.id,
      pts: g.score.party - scoreBefore || undefined,
      kind: 'step',
      result: parts.join(', '),
      roles: Object.keys(roles).length ? roles : undefined,
      tag: { ...tag, split: splitSince(g, from) },
    });
    if (fin && stopped) turnover(g, frames, rec, notes.join(' and ') || 'the shot was stopped');
    // The Dragon's Lair: an area move is loud.
    if (g.lair && deals && m.targets === 'all') makeNoise(g, g.tuning.noiseArea, m.name);
    sweep(g, h.cls, frames, rec, ctx.playId);
    if (tolled && (fin || g.tuning.tollEnablers)) payToll(g, h.cls, frames);
    if (g.lair?.bite) mimicBite(g, frames);
  } else {
    frames.push({
      game: snap(),
      text: `${CLASS_INFO[h.cls].name} · ${m.name}: ${parts.join(', ') || 'no target'}`,
      side: 'party',
      actor: h.cls,
      kind: 'step',
      result: parts.join(', ') || 'no target',
      tag,
    });
  }

  // The Dragon's Lair: snares and vents spring on the hero who finished the play.
  if (fin && g.lair) g.lair.finisher = h.cls;
  // Pass on.
  ctx.carry = fin ? emptyCarry() : addBuff(carry, m.enabler, mult, h.cls);
  void scouted;
  for (let k = firstFrame; k < frames.length; k++) frames[k].step = i;
}

export function runPossession(g0: Game, play: Play, primaryId: string, defense: Defense, opts: { preview?: boolean } = {}): { game: Game; frames: Frame[] } {
  const g = clone(g0);
  const frames: Frame[] = [];
  const rec = !opts.preview;
  // Saved plays are presets now: no scouting penalty for calling one again.
  const scouted = false;
  g.stats.plays[play.id] ??= { calls: 0, pts: 0 };
  g.stats.plays[play.id].calls += 1;
  g.last = { crewDowns: {}, clericHealed: 0 };
  if (scouted)
    frames.push({
      game: rec ? clone(g) : g,
      text: `${play.name} was just run: the defense has it scouted, so its passes count for half.`,
      side: 'info',
      tag: { ev: 'scouted' },
    });
  const startScore = g.score.party;

  const ctx: StepCtx = { g, frames, rec, carry: emptyCarry(), scouted, playId: play.id };
  play.steps.forEach((step, i) => doStep(ctx, step, i, primaryId));

  g.log.push({ t: `${play.name}: +${g.score.party - startScore}`, side: 'party', pts: g.score.party - startScore });
  g.lastPlayId = play.id;
  // Exposed fades at the end of the possession (a Mark lasts one more).
  for (const e of g.enemies) e.exposed = Math.max(0, e.exposed - 1);

  if (opts.preview) return { game: g, frames };

  const inPlay = new Set(play.steps.map((s) => s.cls));
  const partyEnd = frames.length;
  enemyTurn(g, inPlay, defense, frames);
  endPossession(g, frames);
  markPhases(frames, partyEnd);
  return { game: g, frames };
}

// ---------- Live possessions: one step at a time ----------

export interface Live {
  ctx: StepCtx;
  steps: PlayStep[];
  startScore: number;
}

/** Starts a possession the player builds step by step. `playId` credits the calls and points to a saved play the steps match (halftime's play stats); otherwise they go to 'live'. */
export function beginLive(g0: Game, playId = 'live'): Live {
  const g = clone(g0);
  g.last = { crewDowns: {}, clericHealed: 0 };
  g.stats.plays[playId] ??= { calls: 0, pts: 0 };
  g.stats.plays[playId].calls += 1;
  return { ctx: { g, frames: [], rec: true, carry: emptyCarry(), scouted: false, playId }, steps: [], startScore: g.score.party };
}

/** How many targets the player picks for this move: several for multi-target moves and multi-hit finishers, one more with Split. */
export function maxPicks(m: Move, carry: Carry): number {
  const extra = carry.split && isFinisher(m) ? 1 : 0;
  if (m.targets === 'multi') return (m.count ?? 1) + extra;
  if (m.targets === 'primary' && m.hits) return m.hits + extra;
  if (m.targets === 'primary') return 1 + extra;
  return 0;
}

export function liveStep(l0: Live, step: PlayStep, targetId?: string, picks?: string[]): Live {
  const l = structuredClone(l0);
  doStep(l.ctx, step, l.steps.length, targetId ?? picks?.[0] ?? onField(l.ctx.g)[0]?.id ?? '', picks);
  l.steps.push(step);
  return l;
}

/** A step without the replay frames, for searching many possessions quickly. */
export function liveStepFast(l: Live, step: PlayStep, targetId?: string, picks?: string[]): Live {
  const ctx: StepCtx = { ...l.ctx, g: clone(l.ctx.g), frames: [], rec: false, carry: { ...l.ctx.carry } };
  doStep(ctx, step, l.steps.length, targetId ?? picks?.[0] ?? onField(ctx.g)[0]?.id ?? '', picks);
  return { ctx, steps: [...l.steps, step], startScore: l.startScore };
}

/** What a step would do, without recording it. */
export function previewLive(l: Live, step: PlayStep, targetId?: string, picks?: string[]): { damage: number; kills: number; points: number; open: boolean } {
  const ctx: StepCtx = { ...l.ctx, g: clone(l.ctx.g), frames: [], rec: false, carry: { ...l.ctx.carry } };
  const before = new Map(ctx.g.enemies.map((e) => [e.id, e.hp]));
  const shots = ctx.g.stats.party.shots;
  doStep(ctx, step, l.steps.length, targetId ?? picks?.[0] ?? onField(ctx.g)[0]?.id ?? '', picks);
  let damage = 0;
  let kills = 0;
  for (const e of ctx.g.enemies) {
    const b = before.get(e.id) ?? 0;
    if (b > 0) damage += b - Math.max(0, e.hp);
    if (b > 0 && e.hp <= 0) kills += 1;
  }
  return { damage, kills, points: ctx.g.score.party - l.ctx.g.score.party, open: ctx.g.stats.party.shots > shots };
}

/** Which heroes can take the next step, and whether the shot clock leaves only finishers. */
export function liveOptions(l: Live): { heroes: Cls[]; finishersOnly: boolean; done: boolean } {
  const g = l.ctx.g;
  const last = l.steps[l.steps.length - 1];
  const finished = !!last && isFinisher(MOVE[last.move]);
  const heroes = activeHeroes(g)
    .filter((h) => h.touches > 0 && !l.steps.some((s) => s.cls === h.cls))
    .map((h) => h.cls);
  return { heroes, finishersOnly: l.steps.length >= 3, done: finished || l.steps.length >= 4 };
}

export function describeCarry(c: Carry): string[] {
  const out: string[] = [];
  if (c.armor) out.push(`Armor +${c.armor}`);
  if (c.sure) out.push('Sure');
  if (c.crit) out.push('Crit (+50%)');
  if (c.pierce) out.push('Pierce');
  if (c.split) out.push('Split (+1 target)');
  if (c.guided) out.push('Guided (ignores Taunt)');
  if (c.quick) out.push('Dodge (dodges the first hit)');
  return out;
}

/** End the party's half (with or without a finisher) and play the horde's turn. */
export function finishLive(l: Live, defense: Defense, opts: { preview?: boolean } = {}): { game: Game; frames: Frame[] } {
  const g = clone(l.ctx.g);
  const frames = [...l.ctx.frames];
  const last = l.steps[l.steps.length - 1];
  if (!last || !isFinisher(MOVE[last.move]))
    frames.push({ game: clone(g), text: 'Shot-clock violation: the possession ends without a shot.', side: 'info', tag: { ev: 'shot-clock' } });
  g.log.push({ t: `Live possession: +${g.score.party - l.startScore}`, side: 'party', pts: g.score.party - l.startScore });
  g.lastPlayId = null;
  for (const e of g.enemies) e.exposed = Math.max(0, e.exposed - 1);
  const inPlay = new Set(l.steps.map((s) => s.cls));
  const partyEnd = frames.length;
  enemyTurn(g, inPlay, defense, frames, !opts.preview);
  endPossession(g, frames);
  markPhases(frames, Math.max(1, partyEnd));
  return { game: g, frames };
}

function markPhases(frames: Frame[], partyEnd: number) {
  frames.forEach((f, k) => (f.phase = k < partyEnd ? 'party' : 'horde'));
  frames[frames.length - 1].phase = 'end';
}

/** The always-available fallback: one hero takes a finisher alone. */
export function isoPlay(cls: Cls): Play {
  const fin = { warrior: 'slam', cleric: 'smite', rogue: 'backstab', wizard: 'lightning', ranger: 'aimed' }[cls];
  return { id: `iso-${cls}`, name: `Iso: ${CLASS_INFO[cls].name}`, steps: [{ cls, move: fin }], tags: ['iso'] };
}

/** No one can touch the ball: the horde gets its turn with every hero on defense. */
export function holdPossession(g0: Game, defense: Defense): { game: Game; frames: Frame[] } {
  const g = clone(g0);
  const frames: Frame[] = [{ game: clone(g), text: 'Nobody has touches left: the party holds the ball and defends.', side: 'info', tag: { ev: 'hold' } }];
  g.last = { crewDowns: {}, clericHealed: 0 };
  for (const e of g.enemies) e.exposed = Math.max(0, e.exposed - 1);
  enemyTurn(g, new Set(), defense, frames);
  endPossession(g, frames);
  markPhases(frames, 1);
  return { game: g, frames };
}

// ---------- Defense ----------

export function defenders(g: Game, inPlay: Set<Cls>): Cls[] {
  return activeHeroes(g)
    .map((h) => h.cls)
    .filter((c) => !inPlay.has(c));
}

/** Defense has nothing to choose any more: kept so callers keep one shape. */
export function autoDefense(g: Game, inPlay: Set<Cls>): Defense {
  void g;
  void inPlay;
  return {};
}

/** The hero the horde's called play will strike: its target, or the Warrior if the striker is Taunted. */
export function calledHero(g: Game, call: HordeCall | null = g.call): Hero | null {
  if (!call) return null;
  const play = hordePlays(g.encounter).find((p) => p.id === call.playId);
  const i = play ? play.steps.findIndex((s) => s.kind === 'hit') : -1;
  const striker = i >= 0 ? g.enemies.find((e) => e.id === call.actors[i] && e.hp > 0) : undefined;
  const w = g.heroes.warrior;
  if (striker?.taunted && w.benched === 0 && w.hp > 0) return w;
  const cls = call.target ?? heroTarget(g, 'lowest');
  return cls ? g.heroes[cls] : null;
}

/** The stop chance Armor on the called hero adds (armorStop per point). */
export const armorStopBonus = (g: Game, call: HordeCall | null = g.call): number =>
  g.tuning.armorStop ? (calledHero(g, call)?.armor ?? 0) * g.tuning.armorStop : 0;

/** The chance the heroes off the ball stop the horde's play: stopBase × each defender's tier, plus Armor on the called hero (armorStop), capped at stopCap. */
export function stopChance(g: Game, inPlay: Set<Cls>, call: HordeCall | null = g.call): number {
  const sum = defenders(g, inPlay).reduce((s, c) => s + g.tuning.stopBase * tm(g.heroes[c].defTier), 0) + armorStopBonus(g, call);
  return Math.min(g.tuning.stopCap, sum);
}

/** This possession's defense roll, 0–1: seeded by the game and the possession, so a replay rolls the same. */
export function defenseRoll(g: Game): number {
  let x = (g.seed ^ Math.imul(g.possession + 1, 0x9e3779b1)) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  x = (x ^ (x >>> 16)) >>> 0;
  return x / 4294967296;
}

// ---------- The enemy turn ----------

/** A horde hit held to nothing: counts the stop, credits its defenders, and sets up a fast break. */

function recordStop(g: Game, by: Cls[]) {
  g.stats.party.stops += 1;
  for (const c of by) g.stats.heroes[c].stops += 1;
  g.stopsThisTurn = (g.stopsThisTurn ?? 0) + 1;
}

function hordeHit(
  g: Game,
  actor: Enemy,
  targetCls: Cls,
  bonus: number,
  defense: Defense,
  off: Set<Cls>,
  frames: Frame[],
  label: string,
  opts: { ignoreArmor?: boolean; sure?: boolean } = {},
) {
  void defense;
  void off;
  let cls = targetCls;
  const w = g.heroes.warrior;
  if (actor.taunted && w.benched === 0 && w.hp > 0) cls = 'warrior';
  let h = g.heroes[cls];
  if (h.benched > 0 || h.hp <= 0 || h.untargetable) {
    const alt = activeHeroes(g)
      .filter((x) => !x.untargetable)
      .sort((a, b) => a.hp - b.hp)[0];
    if (!alt) return;
    h = alt;
    cls = alt.cls;
  }
  const notes: string[] = [];
  // Dodge (Spacing's pass): the hero dodges the first hit, a stop.
  // The Troll's swing (toll and Rampage) is Sure when trollSure is on: a hero with Dodge keeps Dodge for the next hit.
  if (h.quick && !opts.sure) {
    h.quick = false;
    recordStop(g, []);
    frames.push({
      game: clone(g),
      text: `${actor.name} · ${label}: the ${CLASS_INFO[cls].name} Dodges it: a stop`,
      side: 'party',
      actor: actor.id,
      target: cls,
      tag: { ev: 'hit', who: actor.name, how: label, hero: cls, dmg: 0, dodged: true },
    });
    return;
  }
  const from = statSnap(g);
  let slowed = false;
  let heroDown = false;
  let d = actor.damage + bonus + (h.exposed ? 3 : 0);
  if (actor.slowed) {
    d = Math.floor(d / 2);
    actor.slowed = false;
    notes.push('Slowed: half damage');
    slowed = true;
  }
  const before = d;
  if (opts.ignoreArmor) {
    if (h.armor > 0) notes.push('ignores Armor');
  } else {
    d = Math.max(0, d - h.armor);
    if (h.armor > 0 && before > 0) notes.push(`Armor ${h.armor}`);
  }
  h.hp -= d;
  let pts = 0;
  if (d > 0) {
    const hitPts = g.difficulty === 'hard' && g.tuning.hardHitPoints ? g.tuning.hardHitPoints : g.tuning.hordeHitPoints;
    // The hunted top scorer: a called strike on them is worth more.
    const bounty = label === 'strike' && g.tuning.huntBonus && huntStarOf(g) === cls ? g.tuning.huntBonus : 0;
    if (bounty) notes.push(`top scorer +${bounty}`);
    pts += hitPts + bounty;
    g.stats.horde.hits += hitPts + bounty;
  } else {
    notes.push('no bucket: a stop');
    recordStop(g, []);
  }
  if (h.hp <= 0) {
    if (h.lastStand) h.hp = 1;
    else {
      h.hp = 0;
      h.benched = 3;
      pts += 4;
      g.stats.horde.takedowns += 4;
      notes.push(`the ${CLASS_INFO[cls].name} goes down`);
      heroDown = true;
    }
  }
  g.score.horde += pts;
  frames.push({
    game: clone(g),
    text: `${actor.name} · ${label}: ${d} to the ${CLASS_INFO[cls].name}${notes.length ? ` (${notes.join(', ')})` : ''}${pts ? `: +${pts}` : ''}`,
    side: 'horde',
    actor: actor.id,
    target: cls,
    pts: pts || undefined,
    tag: {
      ev: 'hit',
      who: actor.name,
      how: label,
      hero: cls,
      dmg: d,
      ...(heroDown ? { heroDown } : {}),
      ...(slowed ? { slowed } : {}),
      ...(h.armor > 0 && !opts.ignoreArmor && before > 0 ? { armor: h.armor } : {}),
      split: splitSince(g, from),
    },
  });
}

/**
 * The Goblin Firebomber's Firepot: fbSplash to every hero on the floor (Armor counts; Dodge doesn't avoid it, and it
 * doesn't spend Dodge). It scores nothing unless it takes a hero down (+4), like Spacing's damage for the party.
 */
function firepot(g: Game, actor: Enemy, frames: Frame[]) {
  const from = statSnap(g);
  const downs: Cls[] = [];
  let pts = 0;
  for (const h of activeHeroes(g)) {
    if (h.untargetable) continue;
    const d = Math.max(0, g.tuning.fbSplash - h.armor);
    h.hp -= d;
    if (h.hp <= 0) {
      if (h.lastStand) h.hp = 1;
      else {
        h.hp = 0;
        h.benched = 3;
        pts += 4;
        g.stats.horde.takedowns += 4;
        downs.push(h.cls);
      }
    }
  }
  g.score.horde += pts;
  frames.push({
    game: clone(g),
    text: `${actor.name} · Firepot: ${g.tuning.fbSplash} to every hero${downs.length ? ` (${downs.map((c) => `the ${CLASS_INFO[c].name}`).join(' and ')} ${downs.length > 1 ? 'go' : 'goes'} down)` : ''}${pts ? `: +${pts}` : ''}`,
    side: 'horde',
    actor: actor.id,
    pts: pts || undefined,
    tag: { ev: 'firepot', who: actor.name, split: splitSince(g, from) },
  });
}

function summon(g: Game, n: number, frames: Frame[], by: Enemy) {
  const who = by.name;
  for (let i = 0; i < n; i++) {
    const e = goblin(`e${g.nextId++}`, g.tuning, quarterOf(g.possession), g.encounter);
    e.arrived = true;
    e.summonedThisTurn = true;
    e.onRam = !g.gate.breached && crew(g).length < g.tuning.ramCap;
    g.enemies.push(e);
  }
  const rally = g.encounter !== 'crypt' && by.kind === 'chieftain';
  frames.push({
    game: clone(g),
    text: rally
      ? `${who} · Rally: ${n === 1 ? 'a goblin joins' : `${n} goblins join`} ${g.gate.breached ? 'the pillage' : 'the ram'}.`
      : `${who} calls the pack: ${n} goblins${g.gate.breached ? '' : ' head for the ram'}.`,
    side: 'horde',
    actor: by.id,
    tag: { ev: 'summon', who, n, rally },
  });
}

function enemyTurn(g: Game, inPlay: Set<Cls>, defense: Defense, frames: Frame[], roll = true) {
  const off = new Set(defenders(g, inPlay));
  g.blocked = false;
  g.fastBreak = false;
  g.stopsThisTurn = 0;
  // The Dragon's Lair: a slain dragon ends the game before the horde can answer.
  if (g.lair?.slain) return;
  // The Dragon's Lair: what the party's play added to the sleep meter.
  if (g.lair) noiseFrame(g, frames);
  // Sanctuary: every hero has Armor +3 while it holds.
  if (g.sanctuary > 0) for (const h of activeHeroes(g)) h.armor += 3;
  // The Shaman casts: Call the Pack when the ram is short of crew, otherwise the Barrier.
  const shaman = onField(g).find((e) => e.barrier);
  if (shaman && !shaman.disabled) {
    const cast = shamanCast(g);
    if (cast === 'pack') summon(g, tierIndex(shaman.tier ?? 'average') >= tierIndex('great') ? 3 : 2, frames, shaman);
    else if (cast === 'barrier') {
      g.barrierUp = true;
      frames.push({
        game: clone(g),
        text: `${shaman.name} raises the Barrier: it stands in front of the horde for your next possession.`,
        side: 'horde',
        actor: shaman.id,
        tag: { ev: 'barrier', who: shaman.name },
      });
    }
  } else if (shaman?.disabled)
    frames.push({
      game: clone(g),
      text: `${shaman.name} is Disabled: no cast and no War Drum this turn.`,
      side: 'party',
      actor: shaman.id,
      tag: disabledTag(shaman, 'cast'),
    });

  // The Wight casts Raise Dead when there are bone piles to raise.
  const w = onField(g).find((e) => e.wight);
  if (w && w.disabled)
    frames.push({
      game: clone(g),
      text: `${w.name} is Disabled: no cast and no Unholy Vigor this turn.`,
      side: 'party',
      actor: w.id,
      tag: disabledTag(w, 'vigor'),
    });
  else if (w) {
    const ps = piles(g);
    if (ps.length) {
      for (const e of ps) {
        e.pile = false;
        e.down = false;
        e.maxHp = e.prevMax ?? e.maxHp;
        e.hp = e.maxHp;
        e.undead = (e.undead ?? 0) + 1;
        e.onRam = e.kind === 'goblin';
        e.summonedThisTurn = true;
      }
      frames.push({
        game: clone(g),
        text: `${w.name} · Raise Dead: ${ps.length} bone pile${ps.length > 1 ? 's rise' : ' rises'} at full strength.`,
        side: 'horde',
        actor: w.id,
        tag: { ev: 'raise-dead', who: w.name, n: ps.length },
      });
    }
  }

  // The Dragon's Lair: the Scale Priest's chant, then the dragon wakes if the meter is full or a hit stirred it.
  if (g.lair) {
    chantTurn(g, frames);
    if (wakesNow(g)) wake(g, frames);
  }

  // The called play, or a new one if its actors are gone.
  let call = g.call;
  const alive = (id: string | null) => !!id && g.enemies.some((e) => e.id === id && e.hp > 0 && e.arrived);
  if (!call || call.actors.some((a) => a !== null && !alive(a))) {
    const fresh = chooseCall(g, true);
    if (fresh && call)
      frames.push({ game: clone(g), text: `The horde switches to ${fresh.name}.`, side: 'horde', call: clone(fresh), tag: { ev: 'switch', call: fresh.name } });
    call = fresh;
  }
  let ramBoost = 0;
  // Defense: the heroes off the ball may stop the horde's play (a steal or a block). Previews don't roll: they show the play landing.
  const chance = call ? stopChance(g, inPlay, call) : 0;
  let stopped = false;
  if (call && chance > 0) {
    if (roll && defenseRoll(g) < chance) {
      stopped = true;
      // With no one off the ball, only Armor on the called hero (armorStop) can make the stop: it's theirs.
      const by = [...off].sort((a, b) => tierIndex(g.heroes[b].defTier) - tierIndex(g.heroes[a].defTier))[0] ?? calledHero(g, call)?.cls ?? 'warrior';
      const steal = by === 'rogue' || by === 'ranger';
      g.stats.heroes[by].stops += 1;
      recordStop(g, []);
      frames.push({
        game: clone(g),
        text: `${CLASS_INFO[by].name} · ${steal ? 'Steal' : 'Block'}: the horde’s ${call.name} is stopped, a stop (${off.size} on defense, ${Math.round(chance * 100)}%).`,
        side: 'party',
        actor: by,
        stop: { stopped: true, chance, onDefense: off.size, call: call.name },
        tag: { ev: 'stop', hero: by, how: steal ? 'Steal' : 'Block', call: call.name, chance },
      });
    } else if (roll)
      frames.push({
        game: clone(g),
        text: `The defense contests (${off.size} on defense, ${Math.round(chance * 100)}%), but the horde runs ${call.name}.`,
        side: 'info',
        stop: { stopped: false, chance, onDefense: off.size, call: call.name },
        tag: { ev: 'contest', call: call.name, chance },
      });
  }
  if (call && !stopped) {
    const play = hordePlays(g.encounter).find((p) => p.id === call!.playId)!;
    let bonus = 0;
    play.steps.forEach((s, i) => {
      const actor = g.enemies.find((e) => e.id === call!.actors[i]);
      if (!actor || actor.hp <= 0) return;
      if (actor.disabled) {
        frames.push({
          game: clone(g),
          text: `${actor.name} is Disabled and drops out of ${call!.name}.`,
          side: 'party',
          actor: actor.id,
          tag: disabledTag(actor, 'drops-out'),
        });
        bonus = 0;
        return;
      }
      const mult = tm(actor.tier ?? 'average');
      switch (s.kind) {
        case 'callPack': {
          const n = tierIndex(actor.tier ?? 'average') >= tierIndex('great') ? 3 : 2;
          summon(g, n, frames, actor);
          bonus = 3;
          break;
        }
        case 'warDrum':
          ramBoost += 2;
          bonus = 2;
          frames.push({
            game: clone(g),
            text: `${actor.name} · War Drum: the ram and the next hit +2.`,
            side: 'horde',
            actor: actor.id,
            tag: { ev: 'war-drum', who: actor.name },
          });
          break;
        case 'command':
          // The Goblin Raid: the Chieftain Commands on the turns he doesn't Rally, and only the horde's play.
          if (siegeRally(g) && actor.kind === 'chieftain') {
            bonus = 0;
            break;
          }
          if (g.encounter === 'crypt' || !g.siege) ramBoost += 3;
          bonus = 3;
          frames.push({
            game: clone(g),
            text: `${actor.name} · ${g.encounter === 'crypt' ? 'Dark Command: the next hit' : g.siege ? 'Command: the next hit' : 'Command: the ram and the next hit'} +3.`,
            side: 'horde',
            actor: actor.id,
            tag: { ev: 'command', who: actor.name, dark: g.encounter === 'crypt' },
          });
          break;
        case 'enervate': {
          const t = call!.target ? g.heroes[call!.target] : undefined;
          const drained = !!t && t.benched === 0 && t.touches > 0;
          if (drained) t!.touches -= 1;
          const unquick = !!t && t.quick && !!g.tuning.hexClearsQuick;
          if (unquick) t!.quick = false;
          bonus = 2;
          frames.push({
            game: clone(g),
            text: `${actor.name} · ${g.encounter === 'crypt' ? 'Paralyzing Claws' : 'Enervate'}: the ${t ? CLASS_INFO[t.cls].name : 'party'} ${drained ? 'loses a touch' : 'has no touch to lose'}${unquick ? ' and loses Dodge' : ''}, and the next hit +2.`,
            side: 'horde',
            actor: actor.id,
            target: t?.cls,
            tag: { ev: 'enervate', who: actor.name, hero: t?.cls, claws: g.encounter === 'crypt', drained, loseDodge: unquick },
          });
          break;
        }
        case 'firepot': {
          firepot(g, actor, frames);
          break;
        }
        case 'hex': {
          const t = call!.target ? g.heroes[call!.target] : undefined;
          if (t && t.benched === 0) t.exposed = true;
          const unquick = !!t && t.quick && !!g.tuning.hexClearsQuick;
          if (unquick) t!.quick = false;
          bonus = 3;
          frames.push({
            game: clone(g),
            text: `${actor.name} · ${g.lair ? 'Scorch' : 'Hex'}: the ${t ? CLASS_INFO[t.cls].name : 'party'} is Exposed${unquick ? ' and loses Dodge' : ''}.`,
            side: 'horde',
            actor: actor.id,
            target: t?.cls,
            tag: { ev: 'hex', who: actor.name, how: g.lair ? 'Scorch' : 'Hex', hero: t?.cls, loseDodge: unquick },
          });
          break;
        }
        case 'hit':
        case 'toss': {
          let label = s.kind === 'toss' ? 'Goblin Toss' : 'strike';
          let extra = 0;
          if (s.kind === 'toss') {
            const thrown = freeGoblins(g)[0] ?? crew(g)[0];
            if (thrown) {
              thrown.hp = 0;
              thrown.down = true;
              thrown.onRam = false;
              extra = 3;
            } else label = 'punch';
          }
          const target = call!.target ?? heroTarget(g, 'lowest');
          // The Goblin Raid's Chieftain strikes only when no other Champion can, and puts his Command behind it.
          if (g.siege && actor.kind === 'chieftain') extra += g.tuning.chiefBonus;
          if (target) hordeHit(g, actor, target, bonus + extra, defense, off, frames, label);
          bonus = 0;
          break;
        }
      }
      void mult;
    });
  }

  // The Chieftain calls two goblins every other enemy turn.
  const chief = onField(g).find((e) => e.kind === 'chieftain');
  if (chief) {
    g.chieftainTurns += 1;
    if (g.chieftainTurns % 2 === 0 && !chief.disabled) summon(g, g.encounter === 'crypt' ? 2 : g.tuning.rallyGoblins, frames, chief);
  }
  // The berserk Troll: a Rampage every enemy turn, on the hero who took the Chieftain down (then whoever hit it last).
  const berserk = onField(g).find((e) => e.berserk);
  if (berserk && !berserk.disabled) {
    const hs = activeHeroes(g).filter((x) => !x.untargetable);
    const pick = [g.siege?.avenger, berserk.lastHitBy].find((c) => c && hs.some((x) => x.cls === c)) ?? [...hs].sort((a, b) => a.hp - b.hp)[0]?.cls;
    if (pick)
      hordeHit(g, berserk, pick, Math.round(berserk.damage * (g.tuning.rampageMult - 1)), defense, off, frames, 'Rampage', {
        ignoreArmor: true,
        sure: !!g.tuning.trollSure,
      });
  } else if (berserk?.disabled)
    frames.push({
      game: clone(g),
      text: `${berserk.name} is Disabled: no Rampage this turn.`,
      side: 'party',
      actor: berserk.id,
      tag: disabledTag(berserk, 'rampage'),
    });
  // Sanctuary in the Crypt after the ritual: the holy ground keeps the Death Bolt and the Wail from the heroes.
  const hallowed = g.encounter === 'crypt' && g.sanctuary > 0 && g.ritual.phase !== 'ritual';
  const unholy = onField(g).find((e) => (e.kind === 'lich' || e.kind === 'wraith') && !e.disabled);
  if (hallowed && unholy)
    frames.push({
      game: clone(g),
      text: `Sanctuary holds: the ${unholy.kind === 'lich' ? 'Lich’s Death Bolt' : 'Wraith’s Wail'} can’t reach the heroes this turn.`,
      side: 'party',
      actor: unholy.id,
      tag: { ev: 'held', what: unholy.kind === 'lich' ? 'bolt' : 'wail' },
    });
  // The Lich: Death Bolt every enemy turn: 1.5× to the lowest-HP hero, ignoring Armor.
  const lich = hallowed ? undefined : onField(g).find((e) => e.kind === 'lich');
  if (lich) {
    const target = activeHeroes(g)
      .filter((x) => !x.untargetable)
      .sort((a, b) => a.hp - b.hp)[0];
    if (target && !lich.disabled)
      hordeHit(g, lich, target.cls, Math.round(lich.damage * (g.tuning.boltMult - 1)), defense, off, frames, 'Death Bolt', { ignoreArmor: true });
  }
  // The Wraith: a Wail every enemy turn, part of its hit (wailMult) on the lowest-HP hero, ignoring Armor (a lesser Death Bolt).
  const wraith = hallowed ? undefined : onField(g).find((e) => e.kind === 'wraith');
  if (wraith && !wraith.disabled) {
    const target = activeHeroes(g)
      .filter((x) => !x.untargetable)
      .sort((a, b) => a.hp - b.hp)[0];
    if (target) hordeHit(g, wraith, target.cls, Math.round(wraith.damage * (g.tuning.wailMult - 1)), defense, off, frames, 'Wail', { ignoreArmor: true });
  }
  // The Crypt's Shambling Mass absorbs a standing skeleton (unless Disabled): its hit grows, and the guard thins.
  massTurn(g, frames);
  // The Dragon's Lair: snares and vents, the Wyrmling, and the dragon's breath.
  if (g.lair) lairTurn(g, frames);
  // Sanctuary freezes the horde's objective: no ram, no pillage, no Ritual (in the Crypt after the ritual, see above).
  else if (g.sanctuary > 0 && !(g.encounter === 'crypt' && g.ritual.phase !== 'ritual'))
    frames.push({
      game: clone(g),
      text: `Sanctuary holds: ${g.encounter === 'crypt' ? 'the Ritual is' : g.gate.breached ? 'the pillage is' : 'the ram is'} frozen this turn.`,
      side: 'party',
      target: 'gate',
      tag: { ev: 'held', what: 'objective' },
    });
  // The Crypt's ritual: a steady score while the Necromancer works it, and the open graves raise skeletons.
  else if (g.encounter === 'crypt') {
    if (g.sanctuary <= 0) {
      ritualTurn(g, off, defense, frames);
      deadTurn(g, frames);
    } else if (deadPoints(g) > 0)
      frames.push({ game: clone(g), text: 'Sanctuary holds: the loose dead are held back this turn.', side: 'party', tag: { ev: 'held', what: 'dead' } });
  }
  // The siege: charges, Sappers, the Shaman's Earthquake and the ram on the gate; once it falls, the pillage.
  else if (!g.gate.breached) siegeTurn(g, ramBoost, frames);
  else {
    const pillagers = onField(g).filter((e) => e.kind === 'goblin' && !e.summonedThisTurn);
    const pts = g.tuning.pillageCap > 0 ? Math.min(g.tuning.pillageCap, pillagers.length) : pillagers.length;
    if (pts) {
      g.score.horde += pts;
      g.stats.horde.pillage += pts;
      frames.push({
        game: clone(g),
        text: `${pillagers.length} goblins pillage the city: +${pts}${pts < pillagers.length ? ` (at most ${pts} a turn)` : ''}.`,
        side: 'horde',
        pts,
        tag: { ev: 'pillage', goblins: pillagers.length, split: { pillage: pts } },
      });
    }
  }

  wolfTurn(g, frames);

  // A stop starts a fast break: the next finisher gets Crit.
  if (g.stopsThisTurn) {
    g.fastBreak = true;
    frames.push({
      game: clone(g),
      text: `Fast break: ${g.stopsThisTurn > 1 ? `${g.stopsThisTurn} stops` : 'a stop'}, so your next finisher gets Crit.`,
      side: 'party',
      tag: { ev: 'fast-break' },
    });
  }
}

/** The Scale Priest chants: a turn to begin, then the chant fills the sleep meter (awake, it heals the dragon instead). */
function chantTurn(g: Game, frames: Frame[]) {
  const p = onField(g).find((e) => e.kind === 'shaman' && e.fuse !== undefined);
  if (!p || !g.lair) return;
  if (p.disabled) {
    frames.push({ game: clone(g), text: `${p.name} is Disabled: no chant this turn.`, side: 'party', actor: p.id, tag: disabledTag(p, 'chant') });
    return;
  }
  const d = dragon(g);
  if (!d) return;
  if ((p.fuse ?? 1) > 1) {
    p.fuse = (p.fuse ?? 1) - 1;
    frames.push({
      game: clone(g),
      text: g.lair.awake
        ? `${p.name} begins a chant: it heals the Dragon next turn unless a hit breaks it.`
        : `${p.name} begins a chant: it stirs the Dragon next turn (noise +${g.tuning.chantNoise}) unless a hit breaks it.`,
      side: 'horde',
      actor: p.id,
      tag: { ev: 'chant', who: p.name, step: 'begins' },
    });
    return;
  }
  p.fuse = g.tuning.chantCharge;
  if (g.lair.awake) {
    const heal = Math.min(d.maxHp - d.hp, Math.round(g.tuning.chantHeal * tm(p.tier ?? 'average')));
    d.hp += heal;
    frames.push({
      game: clone(g),
      text: `${p.name}’s chant heals the Dragon ${heal}.`,
      side: 'horde',
      actor: p.id,
      target: d.id,
      tag: { ev: 'chant', who: p.name, step: 'heals' },
    });
    return;
  }
  makeNoise(g, g.tuning.chantNoise, 'chant');
  frames.push({
    game: clone(g),
    text: `${p.name}’s chant stirs the Dragon: noise +${g.tuning.chantNoise} (${g.lair.meter}/${g.lair.max}).`,
    side: 'horde',
    actor: p.id,
    tag: { ev: 'chant', who: p.name, step: 'stirs' },
  });
}

/** The dragon wakes: its fury is set by the gold the party holds, and it breathes fire from this turn on. */
function wake(g: Game, frames: Frame[]) {
  const d = dragon(g);
  if (!g.lair || !d) return;
  g.lair.awake = true;
  g.lair.wokeAt = g.possession;
  g.lair.fury = furyNow(g);
  g.lair.meter = g.lair.max;
  d.asleep = false;
  g.lair.wokeBy = g.lair.ambushed ? 'ambush' : 'noise';

  const ambush = g.lair.ambushed;
  const why = ambush ? 'The ambush wakes the Dragon' : 'The noise wakes the Dragon';
  g.lair.ambushed = false;
  frames.push({
    game: clone(g),
    text: `${why}!${g.lair.fury ? ` It smells its stolen gold: Fire Breath +${g.lair.fury}.` : ''}`,
    side: 'horde',
    actor: d.id,
    tag: { ev: 'wake', ambush },
  });
  // Awake, the dragon takes over the horde's play this turn.
  const fresh = g.tuning.dragonCalls ? chooseCall(g, true) : null;
  if (fresh && fresh.actors.includes(d.id)) {
    g.call = fresh;
    frames.push({
      game: clone(g),
      text: `The Dragon joins the horde’s play: ${fresh.name}.`,
      side: 'horde',
      actor: d.id,
      call: clone(fresh),
      tag: { ev: 'dragon-joins' },
    });
  }
}

/** The hero the Gorger rears at: the taunter if it's Taunted, else the biggest meal (the most HP). */
export function gorgerTarget(g: Game, w: Enemy): Cls | null {
  const hs = activeHeroes(g).filter((h) => !h.untargetable);
  if (!hs.length) return null;
  if (w.taunted && hs.some((h) => h.cls === 'warrior')) return 'warrior';
  return [...hs].sort((a, b) => b.hp - a.hp)[0].cls;
}

/**
 * The Gorger's turn: digest the hero inside, or swallow the hero it reared at, or rear at the biggest meal. Disabled,
 * it does nothing (a rear breaks); Sanctuary holds back digestion; Slowed halves it.
 */
function gorgerTurn(g: Game, frames: Frame[]) {
  const w = gorgerOf(g);
  if (!w || !g.lair) return;
  if (w.disabled) {
    const was = w.rearAt;
    w.rearAt = undefined;
    frames.push({
      game: clone(g),
      text: `The Gorger is Disabled: ${w.inside ? 'no digestion this turn' : was ? `its lunge at the ${CLASS_INFO[was].name} breaks` : 'it lies still this turn'}.`,
      side: 'party',
      actor: w.id,
      tag: disabledTag(w, 'gorger'),
    });
    return;
  }
  if (w.inside) {
    const h = g.heroes[w.inside];
    if (g.sanctuary > 0) {
      frames.push({
        game: clone(g),
        text: `Sanctuary holds: the ${CLASS_INFO[h.cls].name} isn’t digested this turn.`,
        side: 'party',
        actor: w.id,
        tag: { ev: 'held', what: 'digest', hero: h.cls },
      });
      return;
    }
    const from = statSnap(g);
    const dmg = w.slowed ? Math.ceil(w.damage / 2) : w.damage;
    h.hp -= dmg;
    let pts = g.tuning.digestPoints;
    g.stats.horde.gorger = (g.stats.horde.gorger ?? 0) + pts;
    let end = '';
    if (h.hp <= 0) {
      if (h.lastStand) h.hp = 1;
      else {
        h.hp = 0;
        h.benched = 3;
        h.swallowed = false;
        pts += 4;
        g.stats.horde.takedowns += 4;
        w.inside = undefined;
        w.cut = 0;
        w.maxHp += g.tuning.gorgerFeed;
        w.hp = Math.min(w.maxHp, w.hp + g.tuning.gorgerFeed);
        end = ` The ${CLASS_INFO[h.cls].name} is digested: the Gorger heals ${g.tuning.gorgerFeed} and grows.`;
      }
    }
    g.score.horde += pts;
    frames.push({
      game: clone(g),
      text: `The Gorger digests the ${CLASS_INFO[h.cls].name}: ${dmg}${w.slowed ? ' (Slowed: half)' : ''}: +${pts}.${end}`,
      side: 'horde',
      actor: w.id,
      pts,
      tag: { ev: 'gorger', step: 'digests', hero: h.cls, ...(end ? { heroDown: true } : {}), split: splitSince(g, from) },
    });
    return;
  }
  if (w.rearAt) {
    const h = g.heroes[w.rearAt];
    w.rearAt = undefined;
    if (activeHeroes(g).includes(h) && !h.untargetable) {
      h.swallowed = true;
      if (g.lair.gorger) g.lair.gorger.swallows += 1;
      w.inside = h.cls;
      w.cut = 0;
      frames.push({
        game: clone(g),
        text: `The Gorger swallows the ${CLASS_INFO[h.cls].name}: out of the game until ${g.tuning.cutOut} damage on the Gorger cuts them out.`,
        side: 'horde',
        actor: w.id,
        tag: { ev: 'gorger', step: 'swallows', hero: h.cls },
      });
      return;
    }
  }
  const t = gorgerTarget(g, w);
  if (!t) return;
  w.rearAt = t;
  frames.push({
    game: clone(g),
    text: `The Gorger rears at the ${CLASS_INFO[t].name}${w.taunted ? ' (Taunted)' : ', the biggest meal'}: it swallows them next turn unless a hit of ${g.tuning.gorgerBreak} or more lands on it, or it’s Disabled.`,
    side: 'horde',
    actor: w.id,
    tag: { ev: 'gorger', step: 'rears', hero: t },
  });
}

/**
 * The Dragon's Lair's turn after the horde's play: snares and vents spring on the hero who finished your play, the
 * Trapper sets a new snare, the Wyrmling runs off with gold or snatches more, and the dragon breathes: the sleeping
 * breath (by the meter) while it sleeps, Fire Breath on every hero once it's awake. Sanctuary holds back the snore.
 */
function lairTurn(g: Game, frames: Frame[]) {
  const lair = g.lair!;
  // Snares spring; vents count down and erupt.
  for (const t of traps(g)) {
    if (t.kind === 'vent' && (t.fuse ?? 1) > 1) {
      t.fuse = (t.fuse ?? 1) - 1;
      continue;
    }
    const who = trapTarget(g);
    if (t.kind === 'trap') {
      t.hp = 0;
      t.down = true;
    } else t.fuse = g.tuning.ventEvery;
    if (!who) continue;
    const before = g.score.horde;
    hordeHit(g, { ...t, damage: t.trapDmg ?? 0, taunted: false, slowed: false }, who, 0, {}, new Set(), frames, t.kind === 'trap' ? 'springs' : 'erupts', {
      sure: true,
    });
    const hitsWere = g.stats.horde.hits;
    g.stats.horde.traps = (g.stats.horde.traps ?? 0) + (g.score.horde - before);
    // hordeHit counted it as a hit; keep the hit count for the called plays.
    g.stats.horde.hits -= Math.min(g.stats.horde.hits, g.score.horde - before);
    if (g.score.horde > before) addSplit(frames, { traps: g.score.horde - before, hits: g.stats.horde.hits - hitsWere });
  }
  // The Kobold Trapper sets a snare every snareEvery turns.
  for (const tr of onField(g).filter((e) => e.kind === 'sharpshooter' && e.fuse !== undefined)) {
    if (tr.disabled) {
      frames.push({ game: clone(g), text: `${tr.name} is Disabled: no snare this turn.`, side: 'party', actor: tr.id, tag: disabledTag(tr, 'snare') });
      continue;
    }
    if ((tr.fuse ?? 1) > 1) {
      tr.fuse = (tr.fuse ?? 1) - 1;
      continue;
    }
    tr.fuse = g.tuning.snareEvery;
    const dmg = Math.round(g.tuning.snareDamage * tm(tr.tier ?? 'average'));
    g.enemies.push({
      ...goblin(`e${g.nextId++}`, g.tuning, quarterOf(g.possession), g.encounter),
      kind: 'trap',
      name: enemyInfo('trap', g.encounter).name,
      maxHp: g.tuning.snareHp,
      hp: g.tuning.snareHp,
      damage: 0,
      points: 1,
      arrived: true,
      summonedThisTurn: true,
      trapDmg: dmg,
    });
    frames.push({
      game: clone(g),
      text: `${tr.name} sets a snare: it springs next turn on the hero who finishes your play (${dmg}) unless a hit disarms it.`,
      side: 'horde',
      actor: tr.id,
      tag: { ev: 'snare-set', who: tr.name },
    });
  }
  gorgerTurn(g, frames);
  // Loose kobolds move to guard a chest short of guards, one per chest a turn: an open chest locks again.
  if (g.tuning.koboldRoam) {
    let moves = 0;
    for (const c of onField(g)
      .filter((e) => e.kind === 'chest')
      .sort((a, b) => guardsOf(g, a).length - guardsOf(g, b).length)) {
      if (moves >= g.tuning.koboldRoam) break;
      if (guardsOf(g, c).length >= g.tuning.chestGuards) continue;
      const loose = onField(g).find(
        (k) => k.kind === 'goblin' && !k.disabled && (!k.guardOf || !onField(g).some((x) => x.id === k.guardOf && x.kind === 'chest')),
      );
      if (!loose) break;
      const wasOpen = !chestLocked(g, c);
      loose.guardOf = c.id;
      moves += 1;
      frames.push({
        game: clone(g),
        text: `A loose kobold moves to guard a chest${wasOpen ? ': it’s locked again' : ''}.`,
        side: 'horde',
        actor: loose.id,
        target: c.id,
        tag: { ev: 'kobold-guard', relock: wasOpen },
      });
    }
  }
  // The Wyrmling: last turn's haul reaches the hoard, then it snatches more.
  for (const w of onField(g).filter((e) => e.kind === 'cutthroat')) {
    if (w.carrying) {
      lair.stolen += w.carrying;
      frames.push({
        game: clone(g),
        text: `${w.name} drops ${w.carrying} gold on the hoard: it’s gone.`,
        side: 'horde',
        actor: w.id,
        tag: { ev: 'hoard', who: w.name, gold: w.carrying },
      });
      w.carrying = 0;
    } else if (w.disabled) {
      if (lair.loot > 0)
        frames.push({ game: clone(g), text: `${w.name} is Disabled: it can’t steal this turn.`, side: 'party', actor: w.id, tag: disabledTag(w, 'steal') });
    } else if (lair.loot > 0) {
      const take = Math.min(lair.loot, g.tuning.stealGold);
      lair.loot -= take;
      w.carrying = take;
      frames.push({
        game: clone(g),
        text: `${w.name} snatches ${take} gold and runs for the hoard: hit it before the next enemy turn to get it back.`,
        side: 'horde',
        actor: w.id,
        tag: { ev: 'snatch', who: w.name, gold: take },
      });
    }
  }
  const d = dragon(g);
  if (!d) return;
  if (!lair.awake) {
    if (g.sanctuary > 0) {
      frames.push({
        game: clone(g),
        text: 'Sanctuary holds: the sleeping breath is held back this turn.',
        side: 'party',
        target: 'gate',
        tag: { ev: 'held', what: 'snore' },
      });
      return;
    }
    const pts = snorePoints(g);
    g.score.horde += pts;
    g.stats.horde.gate += pts;
    frames.push({
      game: clone(g),
      text: `The Dragon snores: its sleeping breath scorches the floor: +${pts} (noise ${lair.meter}/${lair.max}).`,
      side: 'horde',
      target: 'gate',
      pts,
      tag: { ev: 'snore', split: { gate: pts } },
    });
    return;
  }
  // Fire Breath: every hero takes it (Armor counts; Dodge doesn't avoid it). It scores breathPoints, and takedowns.
  const from = statSnap(g);
  const splash = breathDamage(g);
  const downs: Cls[] = [];
  const shielded: string[] = [];
  let pts = g.tuning.breathPoints;
  for (const h of activeHeroes(g)) {
    if (h.untargetable) continue;
    const dealt = Math.max(0, splash - h.armor);
    if (h.armor > 0) shielded.push(`the ${CLASS_INFO[h.cls].name} ${dealt}`);
    h.hp -= dealt;
    if (h.hp <= 0) {
      if (h.lastStand) h.hp = 1;
      else {
        h.hp = 0;
        h.benched = 3;
        pts += 4;
        g.stats.horde.takedowns += 4;
        downs.push(h.cls);
      }
    }
  }
  g.score.horde += pts;
  g.stats.horde.breath = (g.stats.horde.breath ?? 0) + pts - 4 * downs.length;
  // Armor's cut: one line when every hero has the same, a list otherwise.
  const hit = activeHeroes(g).filter((h) => !h.untargetable).length + downs.length;
  const through = new Set(shielded.map((x) => x.split(' ').pop()));
  const armorNote = !shielded.length
    ? ''
    : shielded.length === hit && through.size === 1
      ? [...through][0] === '0'
        ? ' (Armor stops it on every hero)'
        : ` (Armor: ${[...through][0]} gets through to every hero)`
      : ` (Armor: ${shielded.join(', ')})`;
  frames.push({
    game: clone(g),
    text: `${d.name} · Fire Breath: ${splash} to every hero${armorNote}${downs.length ? ` (${downs.map((c) => `the ${CLASS_INFO[c].name}`).join(' and ')} ${downs.length > 1 ? 'go' : 'goes'} down)` : ''}: +${pts}.`,
    side: 'horde',
    actor: d.id,
    pts,
    tag: { ev: 'breath', who: d.name, split: splitSince(g, from) },
  });
}

/** The gold kept at the final buzzer: all of it with a win (and the hoard if the dragon was slain), none with a loss. */
function settleLoot(g: Game) {
  if (!g.lair || g.lair.kept !== undefined) return;
  const won = g.lair.slain || g.score.party > g.score.horde;
  const back = onField(g).reduce((s, e) => s + (e.carrying ?? 0), 0);
  g.lair.kept = won ? g.lair.loot + back + (g.lair.slain ? g.tuning.hoardGold : 0) : 0;
  g.gold = g.lair.kept;
}

/** The Wolf Riders on the field and able to ride (not Disabled). */
export const riders = (g: Game) => onField(g).filter((e) => e.kind === 'wolf' && !e.disabled);
/** What the Wolf Riders do this enemy turn: torch the gate while it stands and the army holds, otherwise raid. */
export const wolfRaiding = (g: Game) => g.gate.breached || !!g.siege?.routed;

/**
 * The Wolf Riders' turn: while the gate stands (and the army hasn't routed) each torches it for wolfGate; once the
 * gate is down or the army routs, each raids the town for wolfRaid. Sanctuary holds them back.
 */
function wolfTurn(g: Game, frames: Frame[]) {
  const rs = riders(g);
  if (!rs.length) return;
  const n = rs.length;
  const who = n === 1 ? 'A Wolf Rider' : `${n} Wolf Riders`;
  if (g.sanctuary > 0) {
    frames.push({ game: clone(g), text: `Sanctuary holds: the Wolf Riders are held back this turn.`, side: 'party', tag: { ev: 'held', what: 'wolves' } });
    return;
  }
  if (!wolfRaiding(g)) {
    const before = g.stats.horde.gate;
    if (hitGate(g, n * g.tuning.wolfGate, frames, `🐺 ${who} ${n === 1 ? 'torches' : 'torch'} the gate for {d}`, 0, false, { by: 'wolves', riders: n }))
      addSplit(frames, { wolves: g.stats.horde.gate - before });
    g.stats.horde.wolves = (g.stats.horde.wolves ?? 0) + g.stats.horde.gate - before;
    return;
  }
  const pts = n * g.tuning.wolfRaid;
  if (!pts) return;
  g.score.horde += pts;
  g.stats.horde.pillage += pts;
  g.stats.horde.wolves = (g.stats.horde.wolves ?? 0) + pts;
  frames.push({
    game: clone(g),
    text: `🐺 ${who} ${n === 1 ? 'raids' : 'raid'} the town: +${pts}.`,
    side: 'horde',
    pts,
    tag: { ev: 'wolf-raid', riders: n, split: { pillage: pts, wolves: pts } },
  });
}

/** The Goblin Raid: whether the Chieftain Rallies this enemy turn (every other turn); on the others he Commands. */
export const siegeRally = (g: Game) => !!g.siege && (g.chieftainTurns + 1) % 2 === 0;

/** Damage to the gate: scores 1 per ramPer and +breachBonus if it falls (then the goblins pour in). Returns the points. */
function hitGate(
  g: Game,
  d: number,
  frames: Frame[],
  text: string,
  extra = 0,
  fuse = false,
  what: { by: 'ram' | 'charge' | 'earthquake' | 'wolves'; riders?: number } = { by: 'ram' },
): number {
  d = Math.min(d, g.gate.hp);
  if (d <= 0 || g.gate.breached) return 0;
  let pts = gatePoints(g, d) + extra;
  g.gate.dmg += d;
  g.gate.hp -= d;
  let t = text.replace('{d}', String(d));
  if (g.gate.hp <= 0) {
    g.gate.breached = true;
    t += `. The gate falls: +${g.tuning.breachBonus}, and the goblins pour into the city`;
    for (const e of onField(g)) e.onRam = false;
    // The siege is over: unexploded charges no longer matter.
    for (const c of charges(g)) {
      c.hp = 0;
      c.down = true;
    }
  }
  pts = Math.max(0, pts);
  g.score.horde += pts;
  g.stats.horde.gate += pts;
  if (fuse) g.stats.horde.fuses = (g.stats.horde.fuses ?? 0) + pts;
  frames.push({
    game: clone(g),
    text: `${t}${pts ? `: +${pts}` : ''}.`,
    side: 'horde',
    target: 'gate',
    pts: pts || undefined,
    tag: { ev: 'gate', ...what, dmg: d, gateFalls: g.gate.breached, split: pts ? { gate: pts } : {} },
  });
  return pts;
}

/**
 * The siege's enemy turn, while the gate stands: last turn's charges blow, the Sappers plant (each every
 * sapperReplant turns), the Shaman's Earthquake charges or strikes, and the ram hits. A routed army does none of it.
 */
function siegeTurn(g: Game, ramBoost: number, frames: Frame[]) {
  if (g.siege?.routed) return;
  for (const c of charges(g)) {
    if (g.gate.breached) break;
    c.hp = 0;
    c.down = true;
    hitGate(g, c.gateDmg ?? 0, frames, '💣 A charge blows at the gate: {d} damage', 0, true, { by: 'charge' });
  }
  for (const sp of onField(g).filter((e) => e.sapper)) {
    if (g.gate.breached) break;
    if (sp.disabled) {
      frames.push({ game: clone(g), text: `${sp.name} is Disabled: no charge this turn.`, side: 'party', actor: sp.id, tag: disabledTag(sp, 'charge') });
      continue;
    }
    if ((sp.fuse ?? 1) > 1) {
      sp.fuse = (sp.fuse ?? 1) - 1;
      continue;
    }
    sp.fuse = g.tuning.sapperReplant;
    const c: Enemy = {
      ...goblin(`e${g.nextId++}`, g.tuning, quarterOf(g.possession)),
      kind: 'charge',
      name: enemyInfo('charge').name,
      maxHp: g.tuning.chargeHp,
      hp: g.tuning.chargeHp,
      damage: 0,
      points: 1,
      arrived: true,
      summonedThisTurn: true,
      gateDmg: chargeDamage(g, sp),
    };
    g.enemies.push(c);
    frames.push({
      game: clone(g),
      text: `${sp.name} plants a charge at the gate: it blows next turn for ${c.gateDmg} damage unless a hit defuses it.`,
      side: 'horde',
      actor: sp.id,
      target: 'gate',
      tag: { ev: 'plant', who: sp.name },
    });
  }
  const shaman = onField(g).find((e) => e.kind === 'shaman' && e.fuse !== undefined);
  if (shaman && !g.gate.breached) {
    if (shaman.disabled)
      frames.push({
        game: clone(g),
        text: `${shaman.name} is Disabled: the Earthquake doesn’t charge.`,
        side: 'party',
        actor: shaman.id,
        tag: disabledTag(shaman, 'earthquake'),
      });
    else if ((shaman.fuse ?? 1) > 1) {
      shaman.fuse = (shaman.fuse ?? 1) - 1;
      frames.push({
        game: clone(g),
        text: `${shaman.name} charges an Earthquake: it strikes the gate next turn unless a hit breaks the spell.`,
        side: 'horde',
        actor: shaman.id,
        target: 'gate',
        tag: { ev: 'quake-charge', who: shaman.name },
      });
    } else {
      shaman.fuse = g.tuning.boltCharge;
      hitGate(g, boltDamage(g, shaman), frames, `🌋 ${shaman.name} · Earthquake strikes the gate for {d}`, 0, true, { by: 'earthquake' });
    }
  }
  if (g.gate.breached) return;
  const p = pushing(g);
  if (p.length > 0) {
    const d = ramHit(g, p.length, ramBoost);
    hitGate(g, d, frames, `The ram hits the gate for {d}${p.length < 4 ? ` (${p.length} of 4 crew pushing)` : ''}`, g.tuning.pushPoints);
  } else if (crew(g).length > 0)
    frames.push({ game: clone(g), text: 'The ram stalls: no crew pushing.', side: 'info', target: 'gate', tag: { ev: 'ram-stalls' } });
}

/** The Shambling Mass: the skeleton it will absorb this enemy turn, if any. */
export function massMeal(g: Game): { mass: Enemy; skeleton: Enemy } | null {
  if (g.encounter !== 'crypt') return null;
  const mass = onField(g).find((e) => e.absorbed !== undefined);
  if (!mass || mass.disabled) return null;
  const skeleton = onField(g)
    .filter((e) => e.kind === 'goblin')
    .sort((a, b) => a.hp - b.hp)[0];
  return skeleton ? { mass, skeleton } : null;
}

function massTurn(g: Game, frames: Frame[]) {
  const meal = massMeal(g);
  if (!meal) return;
  const { mass, skeleton } = meal;
  skeleton.hp = 0;
  skeleton.down = true;
  skeleton.onRam = false;
  mass.absorbed = (mass.absorbed ?? 0) + 1;
  mass.damage += g.tuning.massGrowth;
  frames.push({
    game: clone(g),
    text: `${mass.name} absorbs a skeleton: its hit grows to ${mass.damage} (${mass.absorbed} absorbed)${g.ritual.phase === 'ritual' ? `, and ${wardCount(g)} skeletons guard the Necromancer` : ''}.`,
    side: 'horde',
    actor: mass.id,
    tag: { ev: 'absorb', who: mass.name, hit: mass.damage },
  });
}

/** What the loose dead score this enemy turn: once the ritual is over, each standing skeleton (beyond the free ones), capped. */
/** The loose dead's rule in words, for the explainers. */
export const deadLooseRule = (t: Tuning) => `each skeleton standing beyond the first ${t.deadLooseFree} scores 1 a turn, up to ${t.deadLoose}`;

export const deadPoints = (g: Game) =>
  g.encounter === 'crypt' && g.tuning.deadLoose > 0 && g.ritual.phase !== 'ritual'
    ? Math.min(g.tuning.deadLoose, Math.max(0, wardCount(g) - g.tuning.deadLooseFree))
    : 0;

function deadTurn(g: Game, frames: Frame[]) {
  const pts = deadPoints(g);
  if (!pts) return;
  g.score.horde += pts;
  g.stats.horde.pillage += pts;
  frames.push({
    game: clone(g),
    text: `The dead are loose: ${wardCount(g)} skeletons claw at the heroes: +${pts}.`,
    side: 'horde',
    pts,
    tag: { ev: 'loose-dead', skeletons: wardCount(g), split: { pillage: pts } },
  });
}

function ritualTurn(g: Game, off: Set<Cls>, defense: Defense, frames: Frame[]) {
  void off;
  void defense;
  if (g.ritual.phase !== 'ritual') return;
  const pts = ritualPoints(g);
  g.ritual.scored += pts;
  g.score.horde += pts;
  g.stats.horde.gate += pts;
  frames.push({
    game: clone(g),
    text: `The ritual: the Necromancer chants${wight(g) ? `, Unholy Vigor +${g.tuning.vigor}` : ''}: +${pts}.`,
    side: 'horde',
    target: 'gate',
    pts: pts || undefined,
    tag: { ev: 'ritual', ...(wight(g) ? { vigor: g.tuning.vigor } : {}), split: pts ? { gate: pts } : {} },
  });
  const graves = onField(g).filter((e) => e.kind === 'grave');
  for (const grave of graves) {
    const sk = goblin(`e${g.nextId++}`, g.tuning, quarterOf(g.possession), 'crypt');
    sk.arrived = true;
    sk.onRam = true;
    sk.summonedThisTurn = true;
    g.enemies.push(sk);
    void grave;
  }
  if (graves.length)
    frames.push({
      game: clone(g),
      text: `The open grave${graves.length > 1 ? 's raise' : ' raises'} ${graves.length} skeleton${graves.length > 1 ? 's' : ''}.`,
      side: 'horde',
      target: 'gate',
      tag: { ev: 'graves', n: graves.length },
    });
}

function endPossession(g: Game, frames: Frame[]) {
  // The Crypt: wounded skeletons reknit to full at the end of every possession, so a skeleton has to fall in one.
  if (g.encounter === 'crypt' && g.tuning.reknit) {
    const hurt = g.enemies.filter((e) => e.kind === 'goblin' && e.arrived && e.hp > 0 && e.hp < e.maxHp);
    for (const e of hurt) e.hp = e.maxHp;
    if (hurt.length)
      frames.push({
        game: clone(g),
        text: `The skeletons reknit: ${hurt.length} wounded ${hurt.length === 1 ? 'one is' : 'are'} back to full.`,
        side: 'horde',
        tag: { ev: 'reknit', n: hurt.length },
      });
  }
  for (const e of g.enemies) {
    e.taunted = false;
    e.disabled = false;
    e.stripped = false;
    e.slowed = false;
    e.quickUsed = false;
    e.summonedThisTurn = false;
    if (e.intangible) e.solid = false;
  }
  // Restless Dead: bone piles rise at their halved HP.
  const rising = piles(g);
  for (const e of rising) {
    e.pile = false;
    e.down = false;
    e.hp = e.maxHp;
    e.onRam = e.kind === 'goblin';
  }
  // Champions come back (tuning) at the start of the possession they're due.
  for (const e of g.enemies)
    if (e.returnAt !== undefined && e.returnAt === g.possession + 1) {
      e.returnAt = undefined;
      e.down = false;
      if (e.kind === 'wraith') {
        // The Necromancer's Wraith: rises once he falls, and re-forms at half HP while the phylactery stands.
        const first = !e.arrived;
        e.arrived = true;
        if (!first) {
          e.maxHp = Math.max(4, Math.ceil(e.maxHp / 2));
          // A re-formed Wraith scores nothing: knocking it down buys time; breaking the phylactery ends it.
          e.points = 0;
        }
        e.hp = e.maxHp;
        frames.push({
          game: clone(g),
          text: first ? `The Necromancer rises as a Wraith (${e.hp} HP).` : `The Wraith re-forms with ${e.hp} HP.`,
          side: 'horde',
          actor: e.id,
          tag: { ev: 'wraith', hp: e.hp, first },
        });
        continue;
      }
      e.returned = true;
      e.hp = Math.ceil(e.maxHp / 2);
      frames.push({
        game: clone(g),
        text: `${e.name} checks back in with ${e.hp} HP.`,
        side: 'horde',
        actor: e.id,
        tag: { ev: 'returns', who: e.name, hp: e.hp },
      });
    }
  if (rising.length)
    frames.push({
      game: clone(g),
      text: `${rising.length} bone pile${rising.length > 1 ? 's reassemble' : ' reassembles'}.`,
      side: 'info',
      tag: { ev: 'piles-rise', n: rising.length },
    });
  if (g.sanctuary > 0) g.sanctuary -= 1;
  g.blockUsed = false;
  if (g.siege) g.siege.tolled = [];
  for (const c of CLASSES) {
    const h = g.heroes[c];
    h.armor = 0;
    h.exposed = false;
    h.untargetable = false;
    h.quick = false;
  }
  // The Shaman bounty runs out at the end of Q1.
  if (g.bounty === 'open' && g.possession === 2) {
    g.bounty = 'lost';
    g.log.push({ t: `The ${g.encounter === 'crypt' ? 'Wight' : 'Shaman'} bounty expires.`, side: 'info' });
  }
  g.possession += 1;
  // Benched heroes count down; they return at half HP.
  for (const c of CLASSES) {
    const h = g.heroes[c];
    if (h.benched > 0) {
      h.benched -= 1;
      if (h.benched === 0) h.hp = Math.ceil(h.maxHp / 2);
    }
  }
  let mercy = false;
  let slain = false;
  if (g.lair?.slain) {
    // Slaying the dragon wins: the game ends here, with the destroy-the-horde bonus or enough to win, whichever is more.
    const bonus = Math.max(destroyBonus(g), g.score.horde - g.score.party + 1);
    g.phase = 'final';
    g.clearBonus = bonus;
    g.score.party += bonus;
    g.stats.party.objectives += bonus;
    slain = true;
  } else if (boardClear(g)) {
    // The horde is destroyed: the heroes cleared the board and nothing more is coming. The game ends here, with a bonus.
    const bonus = destroyBonus(g);
    g.phase = 'final';
    g.mercy = true;
    g.clearBonus = bonus;
    g.score.party += bonus;
    g.stats.party.objectives += bonus;
    mercy = true;
  } else if (g.possession >= 12) g.phase = 'final';
  else if (g.possession === 6) g.phase = 'halftime';
  else {
    arrive(g);
    callHorde(g);
  }
  if (g.phase === 'final') settleLoot(g);
  frames.push({
    game: clone(g),
    text: slain
      ? `Dragonslayers: the lair is yours: +${g.clearBonus}. Final.`
      : mercy
        ? `The horde is destroyed: no one left and no one coming: +${g.clearBonus}. Final.`
        : g.phase === 'halftime'
          ? 'Halftime.'
          : g.phase === 'final'
            ? 'Final buzzer.'
            : `Possession ${g.possession + 1}.`,
    side: mercy || slain ? 'party' : 'info',
    pts: mercy || slain ? g.clearBonus : undefined,
    tag: {
      ev: 'end',
      phase: g.phase === 'party' ? 'possession' : g.phase,
      ...(slain ? { bonus: 'slain' as const } : mercy ? { bonus: 'destroyed' as const } : {}),
      ...(mercy || slain ? { split: { objectives: g.clearBonus ?? 0 } } : {}),
    },
  });
}

/**
 * Destroying the horde scores `clearBonus` for each possession left (at least one), given after possession `g.possession`
 * (already counted). It's worth more the earlier it comes.
 */
export const destroyBonus = (g: Game, after = g.possession) => g.tuning.clearBonus * Math.max(1, 12 - after);

/** How many enemies stand between the heroes and destroying the horde (standing, or still to come). */
export function enemiesLeft(g: Game): number {
  return g.enemies.filter((e) => {
    if (isObject(e)) return false;
    if (e.arrived && e.pile) return true;
    if (e.returnAt !== undefined) return true;
    if (e.hp <= 0) return false;
    if (e.arrived) return true;
    return e.kind !== 'wraith' && e.quarter <= 4;
  }).length;
}

/** The objects on the field (graves, the phylactery, the loot wagon): not enemies when destroying the horde. */
function isObject(e: Enemy) {
  return ['grave', 'phylactery', 'wagon', 'charge', 'chest', 'trap', 'vent'].includes(e.kind);
}
/**
 * Destroying the horde: no enemy standing, none due to arrive (a later wave, the Death Knight, a Wraith waiting to
 * re-form) and no bone pile waiting to rise. The Lich only comes from a standing Necromancer, so it doesn't count.
 */
export function boardClear(g: Game): boolean {
  // A bone pile rises next possession; a Wraith due to rise or re-form is at 0 HP while it waits; a later wave
  // still counts (the Lich comes only from a standing Necromancer).
  return enemiesLeft(g) === 0;
}

// ---------- Halftime ----------

export function halftimeAdjustment(g: Game, playbook: Play[]): Adjustment {
  const mild = g.difficulty === 'normal';
  if (g.score.horde > g.score.party)
    return {
      id: 'lead',
      name: 'Protect the lead',
      text: `Every Champion gains Armor +1${mild ? ' in the third quarter' : ''}.`,
    };
  if (g.siege && !g.gate.breached && g.gate.hp > g.gate.max / 2)
    return { id: 'allHands', name: 'All hands on the ram', text: `The second half's goblins push harder: the ram hits for +${mild ? 1 : 2}.` };
  // Otherwise they dig in. (Halftime adjustments are an open question: see the backlog.)
  void playbook;
  return { id: 'lead', name: 'Dig in', text: `Every Champion gains Armor +1${mild ? ' in the third quarter' : ''}.` };
}

export function startSecondHalf(g0: Game, adjustment: Adjustment): Game {
  const g = clone(g0);
  g.adjustment = adjustment;
  // The Crypt: the ritual completes at halftime. A Necromancer still standing becomes the Lich.
  if (g.encounter === 'crypt' && g.ritual.phase === 'ritual') {
    const necro = g.enemies.find((e) => e.necro && e.hp > 0);
    const lich = g.enemies.find((e) => e.kind === 'lich');
    if (necro && lich) {
      necro.hp = 0;
      necro.down = true;
      necro.arrived = false;
      lich.arrived = true;
      lich.quarter = 3;
      lich.points = g.tuning.lichPoints;
      lich.maxHp = Math.round(lich.maxHp * g.tuning.lichHp);
      lich.hp = lich.maxHp;
      lich.player = necro.player ?? lich.player;
      g.ritual.phase = 'lich';
      g.log.push({ t: 'The ritual completes: the Necromancer rises as the Lich.', side: 'horde' });
    }
  }
  // The Crypt: the open graves sink at halftime, so closing them only scores in the first half.
  if (g.encounter === 'crypt' && g.tuning.graveSink) {
    const open = g.enemies.filter((e) => e.kind === 'grave' && e.hp > 0).length;
    if (open)
      g.log.push({ t: `The ${open === 1 ? 'open grave sinks' : `${open} open graves sink`} into the earth: no more points for closing them.`, side: 'info' });
    g.enemies = g.enemies.filter((e) => e.kind !== 'grave');
  }
  if (adjustment.id === 'allHands') g.ramBonus = g.difficulty === 'normal' ? 1 : 2;
  g.lastPlayId = adjustment.id === 'scout' ? (adjustment.playId ?? null) : null;
  // Locker room.
  for (const c of CLASSES) {
    const h = g.heroes[c];
    if (h.out) continue;
    if (h.benched > 0 || h.hp <= 0) {
      h.benched = 0;
      h.hp = Math.ceil(h.maxHp / 2);
    } else h.hp = Math.min(h.maxHp, h.hp + Math.round(h.maxHp / 4));
  }
  g.phase = 'party';
  arrive(g);
  callHorde(g);
  return g;
}

// ---------- Advice ----------

export interface Projection {
  playId: string;
  targetId: string;
  points: number;
  /** What the horde's turn that follows would score, if its play lands. */
  horde: number;
  damage: number;
  kills: number;
  open: boolean;
  value: number;
}

/** Project a play on a target without the enemy turn. */

/** How a play scores for the bots (and the game's Suggest). `path` steers the Crypt's objective (see BotPath). */
/**
 * How the bots (and Suggest) score a play. `seeHorde`: play out the horde's turn that follows, as if its play lands
 * (no stop roll), so its hits, hero takedowns, Death Bolt and Wail and the destroy-the-horde bonus count (the ram, the
 * ritual and the loose dead stay with the multi-turn objective terms: one turn ahead, Call the Pack refills the ram
 * and clearing its crew looked worthless). The horde's points count at `hordeWeight` (half): a called play is stopped
 * 30–60% of the time, and at full weight the one-turn view outweighed long-term targets like the Goblin Shaman. `killCount`: minions count by
 * the kill (a flat value), not by the HP they had. `massCredit`: taking the Shambling Mass down before halftime costs
 * the skeletons it would have eaten. Scripts can turn each off with BOT='{"seeHorde":false}'.
 */
export const BOT = {
  seeHorde: true,
  killCount: true,
  massCredit: true,
  hordeWeight: 0.5,
  heistGold: 0.18,
  guardShare: 0.3,
  swallowCost: 8,
  /** The builder bot (buildCall): how many (play, target) pairs it keeps at each step of its search. */
  builderBeam: 12,
  /** The builder bot: what a touch costs, × possessions left ÷ the hero's touches left (a scarce hero costs more). */
  touchCost: 1,
};

export function project(g: Game, play: Play, targetId: string, path?: BotPath): Projection {
  const { game: partyGame } = runPossession(g, play, targetId, {}, { preview: true });
  let game = partyGame;
  if (BOT.seeHorde) {
    game = clone(partyGame);
    const inPlay = new Set(play.steps.map((s) => s.cls));
    enemyTurn(game, inPlay, autoDefense(partyGame, inPlay), [], false);
    endPossession(game, []);
  }
  const before = new Map(g.enemies.map((e) => [e.id, e.hp]));
  let damage = 0;
  let kills = 0;
  let minionKills = 0;
  let crewBroken = 0;
  for (const e of partyGame.enemies) {
    const b = before.get(e.id) ?? e.hp;
    if (BOT.killCount && e.kind === 'goblin') {
      if (b > 0 && e.hp <= 0) minionKills += 1;
    } else if (b > 0) damage += b - e.hp;
    if (b > 0 && e.hp <= 0) kills += 1;
  }
  const open = partyGame.stats.party.shots > g.stats.party.shots;
  if (!g.gate.breached) {
    const pushNow = pushing(g).length;
    const pushAfter = pushing(partyGame).length;
    crewBroken = (Math.min(pushNow, 4) - Math.min(pushAfter, 4)) / 4;
  }
  const points = game.score.party - g.score.party;
  // Breaking the horde's call counts: its finisher Disabled or down.
  const callFin = g.call?.actors[g.call.actors.length - 1];
  const fin = callFin ? partyGame.enemies.find((e) => e.id === callFin) : undefined;
  const broke = fin && (fin.hp <= 0 || fin.disabled) ? 1 : 0;
  // Points the horde scores during your possession (off a turnover) count against the play.
  // Seeing the horde's turn counts its hits, hero takedowns, Death Bolt and Wail; the objective (ram, ritual) and the
  // loose dead or pillage stay with the objective terms below, which look several turns ahead.
  const given =
    game.score.horde - g.score.horde - (BOT.seeHorde ? game.stats.horde.gate - g.stats.horde.gate + (game.stats.horde.pillage - g.stats.horde.pillage) : 0);
  // The objective. Goblin Raid: clearing the ram's crew. The Crypt: what the play does to the Ritual,
  // looking a few turns ahead: dead that stay down stop feeding it (a weapon kill only leaves a bone pile that
  // still feeds it and rises again), setbacks now, and closed graves that raise no more skeletons.
  let objective = crewBroken * 4;
  // The fuses are one turn ahead: a charge that would blow, or an Earthquake about to strike, counts in full.
  const fuseGiven = BOT.seeHorde ? (game.stats.horde.fuses ?? 0) - (g.stats.horde.fuses ?? 0) : 0;
  if (g.siege) objective += siegeValue(g, partyGame, path) - fuseGiven;
  if (g.lair) objective = lairValue(g, partyGame, path);
  if (g.encounter === 'crypt') {
    const game = partyGame;
    // The Crypt: the ritual's clock until halftime. Skeletons destroyed for good open the ward on the Necromancer,
    // closed graves stop raising more, and taking him down stops the clock; the phylactery matters after.
    const left = Math.max(0, 6 - g.possession);
    const openGraves = (x: Game) => onField(x).filter((e) => e.kind === 'grave').length;
    const standing = (x: Game) => onField(x).filter((e) => e.kind === 'goblin').length;
    objective = 0;
    if (path === 'lich') {
      // Preparing for the Lich: the guard and graves don't matter (skeletons are just their takedown points);
      // every point of damage on the phylactery counts toward the 6 its break is worth once the Lich is up.
      const ph = g.enemies.find((e) => e.kind === 'phylactery' && e.hp > 0);
      if (ph) {
        const after = game.enemies.find((e) => e.id === ph.id)?.hp ?? 0;
        objective += (ph.hp - Math.max(0, after)) * (6 / ph.maxHp);
        // When skeletons guard the phylactery after the ritual, every skeleton destroyed opens the way to it.
        if (g.tuning.phylWard > 0) objective += (standing(g) - standing(game)) * 0.6;
      }
      // When open graves feed the ritual, closing one saves its points for the rest of the first half; when the dead
      // get loose after the ritual, each open grave is another skeleton a turn waiting for halftime.
      if (g.ritual.phase === 'ritual') objective += (openGraves(g) - openGraves(game)) * left * (g.tuning.graveRitual + (g.tuning.deadLoose > 0 ? 0.6 : 0));
    } else if (path === 'takedown') {
      // The takedown race: the ritual and graves don't matter; the phylactery only once the Lich needs it gone.
      if (g.ritual.phase !== 'ritual' && phylactery(g) && !phylactery(game)) objective += 6;
    } else {
      if (g.ritual.phase === 'ritual') {
        const clock = g.tuning.ritualClock + g.tuning.vigor * 0.5;
        objective += (standing(g) - standing(game)) * 0.6 + (openGraves(g) - openGraves(game)) * left * (0.6 + g.tuning.graveRitual);
        // Shooting the moon only pays once the phylactery is gone: taking him with it standing leaves a Wraith.
        if (game.ritual.phase === 'broken') objective += path === 'moon' && phylactery(game) ? 0 : clock * left;
        if (path === 'moon') {
          const ph = g.enemies.find((e) => e.kind === 'phylactery' && e.hp > 0);
          if (ph) objective += (ph.hp - Math.max(0, game.enemies.find((e) => e.id === ph.id)?.hp ?? 0)) * (8 / ph.maxHp);
        }
      }
      if (phylactery(g) && !phylactery(game) && !(path === 'moon' && g.ritual.phase === 'ritual')) objective += g.ritual.phase === 'ritual' ? 2 : 6;
    }
    // The loose dead: each skeleton cleared (beyond the free ones, up to the cap) saves a point every turn once the
    // ritual is over; before then it's a skeleton that won't be there to score after halftime.
    if (g.tuning.deadLoose > 0) {
      const swarm = (x: Game) => Math.min(g.tuning.deadLoose, Math.max(0, standing(x) - g.tuning.deadLooseFree));
      const turns = g.ritual.phase === 'ritual' ? 6 * 0.4 : Math.max(1, 12 - g.possession) * 0.8;
      objective += (swarm(g) - swarm(game)) * turns;
    }
    // The Shambling Mass eats a standing skeleton every enemy turn until halftime: taking it down early gives that up.
    if (BOT.massCredit && g.ritual.phase === 'ritual') {
      const mass = g.enemies.find((e) => e.kind === 'ogre' && e.hp > 0 && e.arrived);
      if (mass && (game.enemies.find((e) => e.id === mass.id)?.hp ?? 0) <= 0) objective -= Math.min(left, standing(game)) * 0.6;
    }
  }
  // Defense: heroes left off the ball may stop the horde's play; worth the chance × what the play would score.
  const hitPts = g.difficulty === 'hard' && g.tuning.hardHitPoints ? g.tuning.hardHitPoints : g.tuning.hordeHitPoints;
  const callPlay = g.call ? hordePlays(g.encounter).find((p) => p.id === g.call!.playId) : undefined;
  const swings = callPlay ? callPlay.steps.filter((s, i) => (s.kind === 'hit' || s.kind === 'toss') && g.call!.actors[i]).length : 0;
  // Armor the play leaves on the called hero counts toward the stop (armorStop), so read it after the play.
  const defenseValue = stopChance(g.tuning.armorStop ? partyGame : g, new Set(play.steps.map((s) => s.cls)), g.call) * (swings * (hitPts + 1) + 1.5);
  // Seeing the horde's turn already counts a broken call (its points go missing), so only the takedown race adds to it.
  const brokeValue = BOT.seeHorde ? (path === 'takedown' ? 2 : 0) : path === 'takedown' ? 5 : 3;
  const value = points - given * (BOT.seeHorde ? BOT.hordeWeight : 1) + damage * 0.12 + minionKills * 1 + objective + broke * brokeValue + defenseValue;
  return { playId: play.id, targetId, points, horde: given, damage, kills, open, value };
}

/**
 * The Goblin Raid's multi-turn terms for the bots: Sappers and the Shaman taken out stop the charges and bolts to
 * come; the Chieftain's rout stops the ram and the waves (less the berserk Troll's Rampage if it stands); the paths
 * shift the weights ('behead' and 'troll' value progress on their target, 'street' ignores the siege).
 */
function siegeValue(g: Game, after: Game, path?: BotPath): number {
  const left = Math.max(1, 12 - g.possession);
  const standing = (x: Game, id: string) => (x.enemies.find((e) => e.id === id)?.hp ?? 0) > 0;
  const gatePer = (d: number) => d / g.tuning.ramPer;
  const hitPts = g.difficulty === 'hard' && g.tuning.hardHitPoints ? g.tuning.hardHitPoints : g.tuning.hordeHitPoints;
  let v = 0;
  if (siegeOn(g) && path !== 'street') {
    // A blast every (sapperReplant) turns for the turns the gate has left, a few at most.
    for (const sp of onField(g).filter((e) => e.sapper))
      if (!standing(after, sp.id)) v += gatePer(chargeDamage(g, sp)) * Math.min(3, left / g.tuning.sapperReplant) * 0.6;
    const sh = onField(g).find((e) => e.kind === 'shaman');
    if (sh && !standing(after, sh.id)) v += gatePer(boltDamage(g, sh)) * Math.min(3, left / g.tuning.boltCharge) * 0.6;
  }
  const chief = onField(g).find((e) => e.kind === 'chieftain');
  const tr = troll(g);
  if (chief && !standing(after, chief.id)) {
    // The rout: no more ram, Rally or waves; a standing Troll Rampages for the rest of the game.
    if (siegeOn(g) && path !== 'street') v += gatePer(ramHit(g, Math.min(4, pushing(g).length))) * Math.min(6, left) * 0.5;
    if (tr && standing(after, tr.id)) v -= (hitPts + 1.5) * Math.min(6, left) * 0.5;
  }
  if (tr && chief && !standing(after, tr.id) && standing(after, chief.id)) v += 3;
  // An out-of-reach Chieftain comes in when no one else can strike: each striker down is a step toward him
  // (worth most to the plans that want the rout).
  if (chief?.aloof) {
    const strikers = onField(g).filter((e) => e.kind === 'sharpshooter' || e.kind === 'hexer' || e.kind === 'brute');
    const down = strikers.filter((e) => !standing(after, e.id)).length;
    if (down) v += (down / strikers.length) * (path === 'behead' || path === 'troll' ? 8 : 0);
  }
  // A Wolf Rider down: the gate damage or the raids it would have made, a few turns ahead.
  for (const r of riders(g)) if (!standing(after, r.id)) v += (wolfRaiding(after) ? g.tuning.wolfRaid : gatePer(g.tuning.wolfGate)) * Math.min(4, left) * 0.6;
  const progress = (e: Enemy | undefined, w: number) => {
    if (!e) return 0;
    const hp = Math.max(0, after.enemies.find((x) => x.id === e.id)?.hp ?? 0);
    return ((e.hp - hp) * w) / e.maxHp;
  };
  if (path === 'behead') v += progress(chief, 6);
  if (path === 'troll') v += progress(tr, 6) + (tr ? 0 : progress(chief, 4));
  return v;
}

/**
 * The Dragon's Lair's multi-turn terms for the bots: noise costs the snore's rise for the turns left (and waking costs
 * Fire Breath, unless the plan is to slay); gold counts on the heist; the Priest's chant broken saves its noise; a
 * Wyrmling down saves the gold it carries; a vent blocked saves its eruptions; and on the slayer's path every point of
 * damage on the dragon is progress. The paths: 'heist' (quiet, gold), 'grab' (takedowns, noise matters less), 'slayer'.
 */
function lairValue(g: Game, after: Game, path?: BotPath): number {
  const lair = g.lair!;
  const la = after.lair!;
  const left = Math.max(1, 12 - g.possession);
  const hitPts = g.difficulty === 'hard' && g.tuning.hardHitPoints ? g.tuning.hardHitPoints : g.tuning.hordeHitPoints;
  const standing = (x: Game, id: string) => (x.enemies.find((e) => e.id === id)?.hp ?? 0) > 0;
  let v = 0;
  const d = dragon(g);
  const slayer = path === 'slayer';
  if (d && !lair.awake && !slayer) {
    // Each point of noise raises the snore by 1/snoreStep for the rest of the game; filling the meter wakes the dragon.
    const noise = la.meter - lair.meter;
    v -= (noise * left * (path === 'grab' ? 0.5 : 1)) / g.tuning.snoreStep;
    if ((la.meter >= la.max || la.ambushed) && !(lair.meter >= lair.max))
      v -= (g.tuning.breathPoints + 1.5 + (g.tuning.dragonCalls ? hitPts * 0.6 : 0) - snorePoints(g)) * left * (path === 'grab' ? 0.4 : 0.8);
    // The Priest's chant about to finish: breaking it saves its noise.
    const pr = onField(g).find((e) => e.kind === 'shaman' && e.fuse === 1);
    const prAfter = pr && after.enemies.find((e) => e.id === pr.id);
    if (pr && prAfter && (prAfter.hp <= 0 || prAfter.fuse !== 1)) v += (g.tuning.chantNoise * left * (path === 'grab' ? 0.5 : 1)) / g.tuning.snoreStep;
  }
  // Gold: worth most on the heist (it's the point), a little otherwise. The Wyrmling's haul counts as gold.
  const goldW = path === 'heist' ? BOT.heistGold : 0.04;
  const held = (x: Game) =>
    x.lair!.loot + onField(x).reduce((s2, e) => s2 + (e.carrying ?? 0), 0) * 0.3 + x.enemies.reduce((s2, e) => s2 + (e.hp <= 0 ? (e.carrying ?? 0) : 0), 0);
  v += (held(after) - held(g)) * goldW;
  // Progress toward a chest (one-turn lookahead can't see it otherwise): each of its guards down, and damage on an
  // unlocked chest, count toward what opening it is worth.
  for (const c of onField(g).filter((e) => e.kind === 'chest')) {
    const worth = c.points + g.tuning.chestGold * goldW;
    const ca = after.enemies.find((e) => e.id === c.id);
    if (!ca || ca.hp <= 0) continue;
    const down = guardsOf(g, c).filter((k) => !standing(after, k.id)).length;
    v += down * worth * BOT.guardShare;
    if (!chestLocked(g, c)) v += ((c.hp - ca.hp) / c.maxHp) * worth * 0.5;
  }
  // The Gorger: a hero swallowed costs the turns they're out; one cut out gets them back.
  const inside = (x: Game) => CLASSES.filter((c) => x.heroes[c].swallowed);
  v -= inside(after).filter((c) => !inside(g).includes(c)).length * BOT.swallowCost;
  v += inside(g).filter((c) => !after.heroes[c].swallowed && after.heroes[c].hp > 0).length * BOT.swallowCost;
  // A fire vent blocked: its eruptions for the rest of the game.
  for (const t of onField(g).filter((e) => e.kind === 'vent')) if (!standing(after, t.id)) v += (hitPts + 1) * Math.min(3, left / g.tuning.ventEvery) * 0.6;
  // The Trapper down: no more snares.
  for (const t of onField(g).filter((e) => e.kind === 'sharpshooter'))
    if (!standing(after, t.id)) v += (hitPts + 1) * Math.min(3, left / g.tuning.snareEvery) * 0.5;
  // The Priest down while the dragon is awake: no more healing.
  if (d && lair.awake && slayer) for (const p of onField(g).filter((e) => e.kind === 'shaman')) if (!standing(after, p.id)) v += 4;
  // The slayer's path: every point of damage on the dragon is progress toward the win.
  if (d && slayer) {
    const hp = Math.max(0, after.enemies.find((e) => e.id === d.id)?.hp ?? 0);
    v += ((d.hp - hp) * 30) / d.maxHp;
  }
  // Awake: Fire Breath every turn, so a quicker kill is worth something to any path once it's low.
  if (d && lair.awake && !slayer) {
    const hp = Math.max(0, after.enemies.find((e) => e.id === d.id)?.hp ?? 0);
    v += ((d.hp - hp) * 8) / d.maxHp;
  }
  return v;
}

export function bestCall(g: Game, playbook: Play[], path?: BotPath): Projection | null {
  let best: Projection | null = null;
  for (const p of playbook) {
    if (!playAvailable(g, p).ok) continue;
    for (const e of onField(g)) {
      const pr = project(g, p, e.id, path);
      if (!best || pr.value > best.value) best = pr;
    }
  }
  return best;
}

/**
 * The builder bot: designs the possession's play from the heroes' moves instead of picking from a book, as a player
 * building on the fly does. A beam search: every finisher (and every seed play, such as the library) on every target,
 * then one enabler at a time added at any place before the finisher, keeping the best `BOT.builderBeam` at each length.
 * Each step costs touches (`touchCost`), so it saves a scarce hero for later possessions.
 */
export function buildCall(g: Game, seeds: Play[] = [], path?: BotPath): (Projection & { play: Play }) | null {
  const left = Math.max(1, 12 - g.possession);
  const ready = (c: Cls) => {
    const h = g.heroes[c];
    return h.hp > 0 && h.benched <= 0 && !h.swallowed && h.touches > 0;
  };
  const touchCost = (p: Play) => p.steps.reduce((t, st) => t + (BOT.touchCost * left) / Math.max(1, g.heroes[st.cls].touches), 0);
  const usable = MOVES.filter((m) => ready(m.cls) && playAvailable(g, { id: 'x', name: 'x', steps: [{ cls: m.cls, move: m.id }], tags: [] }).ok);
  const finishers = usable.filter(isFinisher);
  const enablers = usable.filter((m) => m.kind === 'enabler');
  const make = (steps: PlayStep[]): Play => ({
    id: `built:${steps.map((st) => st.move).join('-')}`,
    name: steps.map((st) => MOVE[st.move].name).join(' → '),
    steps,
    tags: ['built'],
  });
  type Cand = { play: Play; target: string; score: number; pr: Projection };
  const seen = new Set<string>();
  let best: Cand | null = null;
  const evaluate = (play: Play, target: string): Cand | null => {
    const key = `${play.id}@${target}`;
    if (seen.has(key)) return null;
    seen.add(key);
    const pr = project(g, play, target, path);
    const c = { play, target, score: pr.value - touchCost(play), pr };
    if (!best || c.score > best.score) best = c;
    return c;
  };
  const top = (cs: (Cand | null)[]) =>
    cs
      .filter((c): c is Cand => !!c)
      .sort((a, b) => b.score - a.score)
      .slice(0, BOT.builderBeam);
  const field = onField(g);
  // Seeds (the library) on every target.
  for (const p of seeds) if (playAvailable(g, p).ok) for (const e of field) evaluate(p, e.id);
  // Lone finishers: keep each finisher's two best targets, so a finisher that only shines with help isn't lost.
  let beam: Cand[] = [];
  for (const m of finishers) {
    const play = make([{ cls: m.cls, move: m.id }]);
    beam.push(...top(field.map((e) => evaluate(play, e.id))).slice(0, 2));
  }
  for (let len = 2; len <= 4 && beam.length; len++) {
    const next: (Cand | null)[] = [];
    for (const c of beam) {
      const used = new Set(c.play.steps.map((st) => st.cls));
      for (const m of enablers) {
        if (used.has(m.cls)) continue;
        for (let at = 0; at < c.play.steps.length; at++) {
          const steps = [...c.play.steps];
          steps.splice(at, 0, { cls: m.cls, move: m.id });
          next.push(evaluate(make(steps), c.target));
        }
      }
    }
    beam = top(next);
  }
  if (!best) return null;
  const b: Cand = best;
  // The chosen play on its best target.
  let pick = b;
  for (const e of field) {
    const pr = project(g, b.play, e.id, path);
    if (pr.value > pick.pr.value) pick = { ...b, target: e.id, pr, score: pr.value - touchCost(b.play) };
  }
  return { ...pick.pr, playId: pick.play.id, targetId: pick.target, play: pick.play };
}

export function bestTargetFor(g: Game, play: Play): Projection | null {
  let best: Projection | null = null;
  for (const e of onField(g)) {
    const pr = project(g, play, e.id);
    if (!best || pr.value > best.value) best = pr;
  }
  return best;
}
