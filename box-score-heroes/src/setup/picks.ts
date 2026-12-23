/**
 * Game picks (Smart pick) for the play-calling game. The main game's helpers score energy
 * and main-game threats (traits, Fumbles); these score what matters here: the hero's tier, touches,
 * defense tier and double-double/triple-double special, less the Champions and goblins the games bring.
 * Node-safe, so the simulator uses the same picks as the setup screens.
 */
import type { SeasonData } from '../../../src/data/types';
import { playerLine } from '../../../src/engine/horde';
import { computePool } from '../../../src/engine/rating';
import { playerGamesInWeek } from '../../../src/engine/week';
import { tierIndex as mainTierIndex, type HeroClass } from '../../../src/rules';
import { DEFAULT_ENCOUNTER, isEncounter, type EnemyKind } from '../content';
import { encounterDef } from '../encounters';
import { DEFAULT_TUNING } from '../engine';
import { weekHorde } from './horde';
import { SETUP_CLASSES, defRating, defTierOf, teamOf, touchesOf } from './buildWeek';

export interface PickWeights {
  /** Per touch. */
  touch: number;
  /** Per tier step (cold 0 … elite 4): each step is roughly +15% on the hero's moves. */
  tier: number;
  /** Per defense tier step, for the turns the hero defends. */
  defense: number;
  doubleDouble: number;
  tripleDouble: number;
  /** Per tier step of a Champion the games bring, by its role here. */
  threat: Partial<Record<EnemyKind, number>>;
  /** Per tier step of the boss. */
  boss: number;
  /** Per goblin. */
  minion: number;
}

/**
 * The shared weights; an encounter can override them (EncounterDef.pickWeights, read by `pickWeightsFor`).
 * First tuned with the expert bot (Nov): weighing the horde three times heavier than a first guess did best then.
 * Re-checked Dec 6, 2026 with the smart bot on 64 built rosters × 2 seeds, paired: doubling the horde terms cost
 * 2.3 a game, halving or dropping them, or doubling touches, changed little overall. The Goblin Raid now weighs tier
 * at 3 and the Dragon's Lair drops the horde terms; the Crypt keeps these.
 */
export const PICK_WEIGHTS: PickWeights = {
  touch: 1,
  tier: 1.5,
  defense: 0.75,
  doubleDouble: 1.5,
  tripleDouble: 3,
  threat: { shaman: 3.6, hexer: 1.8, ogre: 2.4, cutthroat: 2.4, sharpshooter: 2.4 },
  boss: 4.5,
  minion: 0.75,
};

type Picks = Partial<Record<HeroClass, string>>;
const tierStep = (t: string) => mainTierIndex(t as never);

/** A hero's value from one game, by part: tier, touches, defense and special. */
function heroParts(data: SeasonData, cls: HeroClass, playerId: number, gameId: string, w: PickWeights) {
  const l = playerLine(data, gameId, playerId)!;
  const pool = computePool(cls, l);
  return {
    touches: w.touch * touchesOf(l),
    tier: w.tier * tierStep(pool.tier),
    defense: w.defense * tierStep(defTierOf(defRating(l))),
    special: pool.tripleDouble ? w.tripleDouble : pool.doubleDouble ? w.doubleDouble : 0,
  };
}

/** A hero's value from one game: tier, touches, defense and special. */
export function heroValue(data: SeasonData, cls: HeroClass, playerId: number, gameId: string, w: PickWeights = PICK_WEIGHTS): number {
  const p = heroParts(data, cls, playerId, gameId, w);
  return p.touches + p.tier + p.defense + p.special;
}

/** The horde these picks bring, in Smart pick's terms: its Champions by role and tier, the boss's tier, the minions. */
function hordeParts(data: SeasonData, assignments: Partial<Record<HeroClass, number>>, picks: Picks, w: PickWeights, encounter: string) {
  const list = SETUP_CLASSES.filter((c) => picks[c] && assignments[c] !== undefined).map((c) => ({
    heroClass: c,
    playerId: assignments[c]!,
    gameId: picks[c]!,
  }));
  if (!list.length) return { champs: 0, boss: 0, minions: 0 };
  const h = weekHorde(list, data, encounter);
  return {
    champs: h.champions.reduce((s, m) => s + (w.threat[m.enemy] ?? 0.8) * tierStep(m.tier), 0),
    boss: w.boss * tierStep(h.boss.tier),
    minions: w.minion * list.reduce((s, p) => s + minionsFrom(encounter, teamOf(data, p.playerId, p.gameId)), 0),
  };
}

/** How much the horde these picks bring is worth to the horde: Champions by role and tier, the boss, goblins. */
export function hordeThreat(
  data: SeasonData,
  assignments: Partial<Record<HeroClass, number>>,
  picks: Picks,
  w: PickWeights = PICK_WEIGHTS,
  encounter: string = DEFAULT_ENCOUNTER,
): number {
  const p = hordeParts(data, assignments, picks, w, encounter);
  return p.champs + p.boss + p.minions;
}

/** The minions an opposing team brings in this encounter (its minionCount; the Goblin Raid's: 1 per 40 points, the team's goblins). */
export function minionsFrom(encounter: string, team: { pts: number; goblins: number }): number {
  return (isEncounter(encounter) ? encounterDef(encounter).minionCount?.([team], DEFAULT_TUNING) : undefined) ?? team.goblins;
}

const totalValue = (data: SeasonData, a: Partial<Record<HeroClass, number>>, picks: Picks, w: PickWeights, encounter: string) =>
  SETUP_CLASSES.reduce((s, c) => s + (picks[c] && a[c] !== undefined ? heroValue(data, c, a[c]!, picks[c]!, w) : 0), 0) -
  hordeThreat(data, a, picks, w, encounter);

/** Smart pick's weights for an encounter: the shared ones with the encounter's own over them. */
export function pickWeightsFor(encounter: string = DEFAULT_ENCOUNTER): PickWeights {
  const own = isEncounter(encounter) ? encounterDef(encounter).pickWeights : undefined;
  return { ...PICK_WEIGHTS, ...own };
}

/** A player's games in the week that the Road Trip hasn't spent yet (`spent` holds `playerId:gameId`; without it, all of them). */
export function openGames(data: SeasonData, week: Parameters<typeof playerGamesInWeek>[1], playerId: number, spent?: ReadonlySet<string>): string[] {
  const all = playerGamesInWeek(data, week, playerId);
  return spent?.size ? all.filter((g) => !spent.has(`${playerId}:${g}`)) : all;
}

/**
 * Smart pick: the best game for each hero, then two passes that also weigh the horde the games bring together.
 * `weights` defaults to the encounter's (`pickWeightsFor`).
 */
export function smartPicks(
  data: SeasonData,
  weekIndex: number,
  assignments: Partial<Record<HeroClass, number>>,
  weights?: PickWeights,
  encounter: string = DEFAULT_ENCOUNTER,
  spent?: ReadonlySet<string>,
): Picks {
  const w = weights ?? pickWeightsFor(encounter);
  const week = data.weeks.find((x) => x.index === weekIndex)!;
  const options = (c: HeroClass) => (assignments[c] === undefined ? [] : openGames(data, week, assignments[c]!, spent));
  const picks: Picks = {};
  for (const c of SETUP_CLASSES) {
    const best = options(c).sort((a, b) => heroValue(data, c, assignments[c]!, b, w) - heroValue(data, c, assignments[c]!, a, w))[0];
    if (best) picks[c] = best;
  }
  let best = totalValue(data, assignments, picks, w, encounter);
  for (let pass = 0; pass < 2; pass++) {
    for (const c of SETUP_CLASSES) {
      for (const gid of options(c)) {
        if (gid === picks[c]) continue;
        const trial = { ...picks, [c]: gid };
        const v = totalValue(data, assignments, trial, w, encounter);
        if (v > best) {
          best = v;
          Object.assign(picks, trial);
        }
      }
    }
  }
  return picks;
}

/** What tipped a Smart pick: the hero's own line, or a weaker horde (its Champions, the boss, the minions). */
export type PickReason = 'touches' | 'tier' | 'defense' | 'special' | 'champions' | 'boss' | 'minions';

/**
 * Why Smart pick chose each hero's game: against the hero's next-best game (the others' picks kept), the parts of
 * Smart pick's value that favor the pick, largest first (at most two). Heroes with one game, or no pick, are left out.
 */
export function smartWhy(
  data: SeasonData,
  weekIndex: number,
  assignments: Partial<Record<HeroClass, number>>,
  picks: Picks,
  encounter: string = DEFAULT_ENCOUNTER,
  weights?: PickWeights,
  spent?: ReadonlySet<string>,
): Partial<Record<HeroClass, { vs: string; reasons: PickReason[] }>> {
  const w = weights ?? pickWeightsFor(encounter);
  const week = data.weeks.find((x) => x.index === weekIndex)!;
  const out: Partial<Record<HeroClass, { vs: string; reasons: PickReason[] }>> = {};
  for (const c of SETUP_CLASSES) {
    const pid = assignments[c];
    const gid = picks[c];
    if (pid === undefined || !gid) continue;
    const others = openGames(data, week, pid, spent).filter((g) => g !== gid);
    if (!others.length) continue;
    const vs = others.map((g) => ({ g, v: totalValue(data, assignments, { ...picks, [c]: g }, w, encounter) })).sort((a, b) => b.v - a.v)[0].g;
    const [hp, ha] = [heroParts(data, c, pid, gid, w), heroParts(data, c, pid, vs, w)];
    const [op, oa] = [hordeParts(data, assignments, picks, w, encounter), hordeParts(data, assignments, { ...picks, [c]: vs }, w, encounter)];
    const gain: [PickReason, number][] = [
      ['touches', hp.touches - ha.touches],
      ['tier', hp.tier - ha.tier],
      ['defense', hp.defense - ha.defense],
      ['special', hp.special - ha.special],
      ['champions', oa.champs - op.champs],
      ['boss', oa.boss - op.boss],
      ['minions', oa.minions - op.minions],
    ];
    const reasons = gain
      .filter(([, d]) => d > 0.05)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([r]) => r);
    if (reasons.length) out[c] = { vs, reasons };
  }
  return out;
}

/** Each hero's game with the most touches (ties: the higher tier). */
export function mostTouches(data: SeasonData, weekIndex: number, assignments: Partial<Record<HeroClass, number>>, spent?: ReadonlySet<string>): Picks {
  const week = data.weeks.find((x) => x.index === weekIndex)!;
  const picks: Picks = {};
  for (const c of SETUP_CLASSES) {
    const pid = assignments[c];
    if (pid === undefined) continue;
    const key = (g: string) => {
      const l = playerLine(data, g, pid)!;
      return touchesOf(l) * 10 + tierStep(computePool(c, l).tier);
    };
    const best = openGames(data, week, pid, spent).sort((a, b) => key(b) - key(a))[0];
    if (best) picks[c] = best;
  }
  return picks;
}
