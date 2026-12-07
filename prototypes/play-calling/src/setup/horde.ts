/**
 * The Champions a week brings: one for each role, mirrored from each hero's opponent, and the encounter's boss from the
 * best opposing performance. The roles, who each mirrors and their stats by tier are shared rules (src/rules/horde.json
 * and monsters.json, the same in every encounter); the boss and the roles' scale are the encounter's (its content's
 * `horde`). The minions and the objective come from the encounter's own rules in the game, not from here.
 *
 * It follows the legacy app's buildHorde (src/engine/horde.ts) for the Champions and the boss, so the weeks it builds
 * are the same.
 */
import type { BoxLine, SeasonData } from '../../../../src/data/types';
import { championTier, opponentOf, playerLine, type HeroGamePick } from '../../../../src/engine/horde';
import { computeRating } from '../../../../src/engine/rating';
import { rules, tierIndex, type ChampionKind, type HeroClass } from '../../../../src/rules';
import { DEFAULT_ENCOUNTER, encounterHorde, isEncounter, type EnemyKind, type Tier } from '../content';
import { enemyKindOf } from '../engine';

export interface HordeChampion {
  /** Its kind in the week's data: a shared role (warlock, hunter, ogre, assassin, shaman), or the boss's enemy kind. */
  kind: string;
  /** Its enemy kind in the game. */
  enemy: EnemyKind;
  tier: Tier;
  hp: number;
  damage: number;
  boss: boolean;
  /** The performance behind it; none for a stand-in (a role whose hero sits out). */
  source?: { playerId: number; gameId: string; team: string; line: BoxLine; mirrorOf?: HeroClass };
}

export interface WeekHorde {
  /** The role Champions, weakest first; a role whose hero sits out has an average stand-in. */
  champions: HordeChampion[];
  boss: HordeChampion;
}

export function weekHorde(picks: HeroGamePick[], data: SeasonData, encounter: string): WeekHorde {
  const spec = encounterHorde(isEncounter(encounter) ? encounter : DEFAULT_ENCOUNTER);
  if (picks.length === 0) throw new Error('No heroes are fighting this week');
  const scaled = (n: number, stat: 'hp' | 'damage') => Math.round(n * (spec.statScale?.[stat] ?? 1));
  const role = (kind: ChampionKind, tier: Tier, source?: HordeChampion['source']): HordeChampion => {
    const def = rules.monsters[kind];
    const ti = tierIndex(tier);
    return {
      kind,
      enemy: enemyKindOf(kind),
      tier,
      hp: scaled(def.hpByTier![ti], 'hp'),
      damage: scaled(def.damageByTier![ti], 'damage'),
      boss: false,
      ...(source ? { source } : {}),
    };
  };

  const used = new Set<string>();
  const key = (gameId: string, playerId: number) => `${gameId}:${playerId}`;
  const opposing = new Map<string, { gameId: string; team: string; lines: BoxLine[] }>();
  const champions: HordeChampion[] = [];
  const order = rules.horde.mirrors;
  const sortedPicks = [...picks].sort((a, b) => order.findIndex((m) => m.heroClass === a.heroClass) - order.findIndex((m) => m.heroClass === b.heroClass));
  for (const pick of sortedPicks) {
    const game = data.games[pick.gameId];
    const own = playerLine(data, pick.gameId, pick.playerId);
    if (!game || !own) throw new Error(`${data.players[pick.playerId]?.name ?? `Player ${pick.playerId}`} did not play in game ${pick.gameId}`);
    const team = opponentOf(own.team, game);
    const lines = game.lines.filter((l) => l.team === team);
    opposing.set(`${pick.gameId}:${team}`, { gameId: pick.gameId, team, lines });

    const mirror = order.find((m) => m.heroClass === pick.heroClass)!;
    const ranked = [...lines].sort((a, b) => b[mirror.rankBy] - a[mirror.rankBy] || b.min - a.min);
    // Take the rank-th player, moving down the list past anyone already mirrored.
    const candidates = ranked.slice(mirror.rank - 1).concat(ranked.slice(0, mirror.rank - 1));
    const line = candidates.find((l) => !used.has(key(pick.gameId, l.playerId)));
    if (!line) continue;
    used.add(key(pick.gameId, line.playerId));
    const tier = championTier(mirror.champion, line);
    champions.push(role(mirror.champion, tier, { playerId: line.playerId, gameId: pick.gameId, team: line.team, line, mirrorOf: pick.heroClass }));
  }
  // Every role fights every week: a role whose hero sits out comes in at average strength.
  for (const m of order) if (!champions.some((c) => c.kind === m.champion)) champions.push(role(m.champion, 'average'));

  // The boss: the single best opposing performance by a player who isn't already a Champion (anyone, if every
  // opposing player is), at the best tier it earns as any role Champion.
  const bestLine = (skipUsed: boolean) => {
    let top: { line: BoxLine; gameId: string; score: number } | undefined;
    for (const opp of opposing.values())
      for (const line of opp.lines) {
        if (skipUsed && used.has(key(opp.gameId, line.playerId))) continue;
        const score = computeRating(rules.horde.warlord.score, line);
        if (!top || score > top.score || (score === top.score && line.min > top.line.min)) top = { line, gameId: opp.gameId, score };
      }
    return top;
  };
  const best = (bestLine(true) ?? bestLine(false))!;
  const tier = order.map((m) => championTier(m.champion, best.line)).reduce((a, b) => (tierIndex(b) > tierIndex(a) ? b : a));
  const ti = tierIndex(tier);
  const boss: HordeChampion = {
    kind: spec.boss.kind,
    enemy: spec.boss.kind,
    tier,
    hp: spec.boss.hp[ti],
    damage: spec.boss.damage[ti],
    boss: true,
    source: { playerId: best.line.playerId, gameId: best.gameId, team: best.line.team, line: best.line },
  };
  // Weakest first (by tier, then HP, then damage): the game numbers its enemies in this order.
  const strength = (m: HordeChampion) => tierIndex(m.tier) * 1000 + m.hp * 10 + m.damage;
  return { champions: [...champions].sort((a, b) => strength(a) - strength(b)), boss };
}
