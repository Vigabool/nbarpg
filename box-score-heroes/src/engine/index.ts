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
  type Wave,
  type Game,
  type Frame,
} from './state';
export { ROLE_OF, enemyKindOf, ramDamageFromFg, opponentsFg, newGame, minionHp, minion, halftimeAdjustment, startSecondHalf } from './setup';
export { shortName, onField, activeHeroes, taunter, hasQuick, armorOf, isObject, countdown } from './queries';
export { playAvailable, validatePlay, passHelps } from './plays';
export { emptyCarry, maxPicks, describeCarry, type Carry } from './step';
export {
  huntStarOf,
  chooseCall,
  defenders,
  autoDefense,
  calledHero,
  armorStopBonus,
  stopChance,
  defenseRoll,
  hordeHit,
  sanctuaryHolds,
  recordStop,
} from './horde';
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
