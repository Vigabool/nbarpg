/**
 * The game's rules: a deterministic game of 12 party possessions, each followed by the horde's turn. Pure functions over
 * plain data; the UI replays the frames they return.
 */
export { DEFAULT_TUNING, type Tuning } from './tuning';
export {
  clone,
  snapshot,
  quietly,
  statSnap,
  splitSince,
  disabledTag,
  addSplit,
  tm,
  quarterOf,
  type Difficulty,
  type Hero,
  type Enemy,
  type HordeCall,
  type Adjustment,
  type Defense,
  type Stats,
  type LogLine,
  type Wave,
  type Game,
  type Frame,
} from './state';
export { ROLE_OF, enemyKindOf, ramDamageFromFg, opponentsFg, newGame, minionHp, minion, halftimeAdjustment, startSecondHalf } from './setup';
export { shortName, onField, activeHeroes, taunter, hasQuick, armorOf, isObject } from './queries';
export { playAvailable, validatePlay, passHelps } from './plays';
export { emptyCarry, maxPicks, describeCarry, type Carry } from './step';
export { huntStarOf, chooseCall, defenders, autoDefense, calledHero, armorStopBonus, stopChance, defenseRoll, hordeHit, sanctuaryHolds } from './horde';
export {
  runPossession,
  beginLive,
  liveStep,
  liveStepFast,
  previewLive,
  liveOptions,
  finishLive,
  isoPlay,
  holdPossession,
  destroyBonus,
  enemiesLeft,
  boardClear,
  type Live,
} from './possession';
export { BOT, project, bestCall, buildCall, bestTargetFor, type Projection, type BuildStyle } from './bot';
// The Dragon's Lair's rules, for the code that has always imported them from here.
export {
  breathDamage,
  chestLocked,
  dragon,
  furyNow,
  gorgerOf,
  gorgerSize,
  guardsOf,
  isDragonkin,
  lootHeld,
  noiseParts,
  snorePoints,
  traps,
  trapTarget,
  wakesNow,
} from '../encounters/dragon-lair/rules';
export { gorgerTarget } from '../encounters/dragon-lair/turn';
import {
  piles,
  wight,
  wardCount,
  warded,
  ritualPoints,
  phylWarded,
  phylactery,
  wightCast,
  isDead,
  skeletonsStand,
  graveForecast,
  massMeal,
  deadLooseRule,
  deadPoints,
} from '../encounters/crypt/rules';
export {
  piles,
  wight,
  wardCount,
  warded,
  ritualPoints,
  phylWarded,
  phylactery,
  wightCast,
  isDead,
  skeletonsStand,
  graveForecast,
  massMeal,
  deadLooseRule,
  deadPoints,
};
import {
  crew,
  pushing,
  ramHit,
  troll,
  charges,
  siegeOn,
  chargeDamage,
  boltDamage,
  gatePoints,
  freeGoblins,
  riders,
  wolfRaiding,
  siegeRally,
} from '../encounters/goblin-raid/rules';
export { crew, pushing, ramHit, troll, charges, siegeOn, chargeDamage, boltDamage, gatePoints, freeGoblins, riders, wolfRaiding, siegeRally };
import type { LairState } from '../encounters/dragon-lair/state';
import type { Gate, SiegeState } from '../encounters/goblin-raid/state';
import type { CryptState } from '../encounters/crypt/state';
export type { LairState, Gate, SiegeState, CryptState };
export type { TurnCtx } from '../encounters';
