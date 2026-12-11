/**
 * The game's state: heroes, enemies, the horde's call, stats and the frames a possession returns for the replay, with the
 * helpers that copy and measure it.
 */
import { TIER_MULT, type Cls, type Encounter, type EnemyKind, type Tier } from '../content';
import type { WeekLine } from '../week';
import type { DisabledWhat, PointSplit, Tag } from '../events';
import type { EncounterEnemy, EncounterGame } from '../encounters/state';
import type { Tuning } from './tuning';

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
  /** The Tavern Brawl: thrown out the door by the Bouncer (sits out your next possession). */
  outside?: boolean;
  /** Dodge (Spacing's pass): dodges the first horde hit this turn. */
  quick: boolean;
  lastStand: boolean;
}

/** An enemy on the floor. Each encounter adds its own fields (EncounterEnemy, encounters/state.ts). */
export interface Enemy extends EncounterEnemy {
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
  onObjective: boolean;
  quarter: number;
  arrived: boolean;
  taunted: boolean;
  exposed: number;
  disabled: boolean;
  /** Knocked off the ram by Strip the Ball for this enemy turn. */
  stripped: boolean;
  /** Loses Dodge, and its next hit deals half. */
  slowed: boolean;
  /** Defenses: Taunt and Dodge. */
  taunts: boolean;
  quick: boolean;
  quickUsed: boolean;
  summonedThisTurn: boolean;
  /** Taken down and already scored. */
  down: boolean;
  /** A bone pile (the Crypt's Restless Dead): crumbled by a weapon kill, it rises next possession with its (halved) max HP. */
  pile?: boolean;
  /**
   * A countdown in enemy turns (the Goblin Raid: a Sapper plants when it reaches 1, the Shaman's Earthquake strikes; the
   * Dragon's Lair: the Priest's chant, a vent's flare).
   */
  fuse?: number;
  /** Can't be assassinated (a boss, or the Standing Stones' Circle): Assassinate strikes it instead. */
  unkillable?: boolean;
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
  /** objective: the horde's points from its objective (the ram on the gate, the Crypt's Ritual, the Dragon's snore). */
  horde: {
    hits: number;
    takedowns: number;
    objective: number;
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

/** The quarter's scheduled arrivals, shown as a banner on the possession they land. */
export interface Wave {
  quarter: number;
  goblins: number;
  onObjective: number;
  others: string[];
}

/** The game. Each encounter keeps its own state in its own field (EncounterGame, encounters/state.ts). */
export interface Game extends EncounterGame {
  /** Arrivals that just landed this possession (Q2 and Q3 waves). */
  wave?: Wave | null;
  tuning: Tuning;
  difficulty: Difficulty;
  possession: number;
  phase: 'party' | 'halftime' | 'final';
  score: { party: number; horde: number };
  heroes: Record<Cls, Hero>;
  enemies: Enemy[];
  call: HordeCall | null;
  lastPlayId: string | null;
  adjustment: Adjustment | null;
  timeouts: number;
  nextId: number;
  last: { crewDowns: Partial<Record<Cls, number>>; clericHealed: number };
  stats: Stats;
  /** An Elite Protect has blocked a hit this enemy turn. */
  blocked: boolean;
  encounter: Encounter;
  /** The week's opponents' field-goal percentage (a plain average of their teams'): the Goblin Raid's ram hits harder against good shooters. */
  oppFg: number;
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

export const clone = <T>(x: T): T => structuredClone(x);

/** Inside `quietly`: nobody reads the frames, so they hold the live game rather than a copy (see `snapshot`). */
let quiet = 0;
/**
 * A frame's picture of the game: a copy, or the live game itself inside `quietly`. Copying the whole game at every beat
 * was three quarters of the bots' time (Dec 7, 2026), and the bots' look-ahead (`project`) and the simulators throw
 * the frames away. Use it only for a frame's `game`, never for a copy the rules go on to change.
 */
export const snapshot = (g: Game): Game => (quiet ? g : clone(g));
/** Runs `fn` without copying the game into frames: for the bots' look-ahead and simulators that never read the frames. */
export function quietly<T>(fn: () => T): T {
  quiet++;
  try {
    return fn();
  } finally {
    quiet--;
  }
}

/** The game's scoring stats as a point split (see PointSplit in events.ts). */
export function statSnap(g: Game): Required<PointSplit> {
  const p = g.stats.party;
  const h = g.stats.horde;
  return {
    shots: p.shots,
    takedowns: p.takedowns,
    objectives: p.objectives,
    hits: h.hits,
    heroTakedowns: h.takedowns,
    objective: h.objective,
    pillage: h.pillage,
    breath: h.breath ?? 0,
    traps: h.traps ?? 0,
    gorger: h.gorger ?? 0,
    turnovers: h.turnovers,
    wolves: h.wolves ?? 0,
  };
}
/** What the stats gained since `from`: the points a beat scored, by source. */
export function splitSince(g: Game, from: Required<PointSplit>): PointSplit {
  const now = statSnap(g);
  const out: PointSplit = {};
  for (const k of Object.keys(now) as (keyof PointSplit)[]) if (now[k] !== from[k]) out[k] = now[k] - from[k];
  return out;
}
/** The tag for an enemy that's Disabled and skips what it would do. */
export const disabledTag = (e: Enemy, what: DisabledWhat): Tag => ({ ev: 'disabled', who: e.name, what });
/** Adds a later change in the stats to the last frame's split (a hit the caller re-counts, the Wolf Riders' share). */
export function addSplit(frames: Frame[], extra: PointSplit) {
  const t = frames[frames.length - 1]?.tag;
  if (!t || !('split' in t)) return;
  const sp: PointSplit = { ...(t.split ?? {}) };
  for (const [k, v] of Object.entries(extra) as [keyof PointSplit, number][])
    if (v) {
      sp[k] = (sp[k] ?? 0) + v;
      // A source moved wholly to another (a snare's hit to its own row) leaves the split.
      if (!sp[k]) delete sp[k];
    }
  (t as { split?: PointSplit }).split = sp;
}
export const tm = (t: Tier) => TIER_MULT[t];
export const quarterOf = (possession: number) => Math.min(4, Math.floor(possession / 3) + 1);
