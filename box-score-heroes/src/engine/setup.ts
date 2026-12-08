/**
 * Setting up a game: the week's heroes and Champions become a Game, enemies arrive by quarter, and halftime starts the second half.
 */
import {
  CLASSES,
  CLASS_INFO,
  DEFAULT_ENCOUNTER,
  enemyInfo,
  isEncounter,
  tierIndex,
  type Cls,
  type Encounter,
  type EnemyKind,
  type Play,
  type Tier,
} from '../content';
import type { WeekData } from '../week';
import { encounterDef } from '../encounters';
import { DEFAULT_TUNING, type Tuning } from './tuning';
import { clone, quarterOf, type Adjustment, type Difficulty, type Enemy, type Game, type Hero, type Stats } from './state';
import { callHorde } from './horde';

/** Bench count for a hero who sits out the whole game. */
const OUT = 99;

/**
 * The week's role Champions by their shared role names (src/rules/horde.json's mirrors) as the game's enemy kinds. A
 * boss's kind in the week is already the game's (its encounter's `horde.boss.kind`).
 */
export const ROLE_OF: Record<string, EnemyKind> = {
  warlock: 'hexer',
  hunter: 'sharpshooter',
  ogre: 'ogre',
  assassin: 'cutthroat',
  shaman: 'shaman',
};
/** A week Champion's kind in the game. */
export const enemyKindOf = (kind: string): EnemyKind => ROLE_OF[kind] ?? (kind as EnemyKind);

export function ramDamageFromFg(pct: number): number {
  if (pct < 0.44) return 5;
  if (pct < 0.48) return 6;
  if (pct < 0.52) return 7;
  return 8;
}
/** The week's opponents' field-goal percentage. */
export const opponentsFg = (week: WeekData) => {
  const t = week.teams;
  // Weighted by goblins would hide low-scoring teams; a plain average of team FG% is easier to explain.
  return t.reduce((s, x) => s + x.fgPct, 0) / t.length;
};

/**
 * A new game of `week` (the fixed week, the sample week or one built in setup). `salt` makes this game's defense rolls its own (the app picks one at tip-off); the game keeps its seed,
 * so a timeout replays the same roll. The simulator leaves it out, so its numbers stay comparable run to run.
 */
export function newGame(week: WeekData, tuning: Tuning = DEFAULT_TUNING, difficulty: Difficulty = 'normal', salt = 0): Game {
  const enc: Encounter = week.encounter && isEncounter(week.encounter) ? week.encounter : DEFAULT_ENCOUNTER;
  const def = encounterDef(enc);
  const seed = ((week.week.index * 7919 + (def.seedSalt ?? 0) + (difficulty === 'hard' ? 31 : 0)) ^ salt) >>> 0;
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
  const champs = week.champions.map((c) => {
    const kind = enemyKindOf(c.kind);
    const elite = c.tier === 'elite';
    return {
      id: `e${id++}`,
      kind,
      name: enemyInfo(kind, enc).name,
      player: c.player,
      team: c.team,
      tier: c.tier as Tier,
      maxHp: Math.round(c.hp * mult * tuning.championHp),
      hp: Math.round(c.hp * mult * tuning.championHp),
      damage: Math.round(c.damage * mult * tuning.hordeDamage),
      armor: 0,
      points: c.boss ? tuning.bossPoints : tuning.championPoints + (elite ? 2 : 0),
      boss: c.boss,
      champ: true,
      onObjective: false,
      quarter: 0,
      arrived: false,
      taunted: false,
      exposed: 0,
      disabled: false,
      stripped: false,
      slowed: false,
      taunts: false,
      quick: false,
      quickUsed: false,
      summonedThisTurn: false,
      down: false,
    } as Enemy;
  });
  // The encounter's own Champions (the Dragon's Lair: the dragon's size, the Priest's chant, the Trapper's snares; the Crypt: the Wight, the Necromancer, the Shambling Mass).
  if (def.champion) champs.forEach((e, i) => def.champion!(e, week.champions[i], tuning, mult));
  // The encounter's extra Champions (the Goblin Raid's other Sappers).
  def.moreChampions?.(champs, tuning, () => `e${id++}`);
  // Quarter script: the encounter's openers are there from tip-off; it places the rest (its `quarters`).
  const tierStrength = (e: Enemy) => tierIndex(e.tier ?? 'cold') * 1000 + e.maxHp;
  for (const e of champs) if (def.openers?.includes(e.kind)) e.quarter = 1;
  const rest = champs.filter((e) => !e.quarter && !e.boss).sort((a, b) => tierStrength(a) - tierStrength(b));
  // The encounter's own quarter script (the Crypt's, the Dragon's Lair's, the Goblin Raid's); by default they all open.
  if (def.quarters) def.quarters(rest, tuning);
  else rest.forEach((e) => (e.quarter = e.quarter || 1));
  // The boss is there from tip-off, unless the encounter says otherwise (the Crypt's Lich only comes at halftime).
  for (const e of champs) if (e.boss) e.quarter = def.bossQuarter ?? 1;

  // Goblins: 1 per 40 opposing points, unless the encounter counts its own (the Crypt raises fewer, tougher dead).
  const goblins = def.minionCount?.(week.teams, tuning) ?? week.teams.reduce((s, t) => s + t.goblins, 0);
  const enemies: Enemy[] = [...champs];
  // They come in three waves, one count a quarter, unless the encounter has them all from tip-off (the Crypt's skeletons
  // stand guard; the Caravan Run's raiders, with more stepping in every turn).
  const waves = def.minionsAtTipOff ? [goblins] : defaultWaves(goblins);
  waves.forEach((n, q) => {
    for (let i = 0; i < n; i++) enemies.push(minion(`e${id++}`, tuning, q + 1, enc));
  });
  // The encounter's own pieces (the Dragon's Lair: chests, fire vents, the Gorger; the Crypt: the open graves and the phylactery).
  def.addEnemies?.({ enemies, champs, seed, tuning, enc, newId: () => `e${id++}` });

  const stats: Stats = {
    heroes: Object.fromEntries(CLASSES.map((c) => [c, { pts: 0, ast: 0, stops: 0, touches: 0, dmg: 0 }])) as Stats['heroes'],
    plays: {},
    party: { shots: 0, takedowns: 0, objectives: 0, stops: 0 },
    horde: { hits: 0, takedowns: 0, objective: 0, pillage: 0, turnovers: 0 },
  };
  const g: Game = {
    tuning,
    difficulty,
    possession: 0,
    phase: 'party',
    score: { party: 0, horde: 0 },
    heroes,
    enemies,
    call: null,
    lastPlayId: null,
    adjustment: null,
    timeouts: 2,
    nextId: id,
    last: { crewDowns: {}, clericHealed: 0 },
    stats,
    blocked: false,
    encounter: enc,
    oppFg: opponentsFg(week),
    seed,
    sanctuary: 0,
    ...def.initialState?.(tuning, week),
  };
  arrive(g);
  callHorde(g);
  return g;
}

/** The default minion waves: 30% at tip-off, 35% in Q2, the rest in Q3. */
export function defaultWaves(n: number): number[] {
  const q1 = Math.round(n * 0.3);
  const q2 = Math.round(n * 0.35);
  return [q1, q2, n - q1 - q2];
}

/** Each minion type's HP: goblins in the Goblin Raid, skeletons in the Crypt, kobolds in the Lair (its definition's minionHp). */
export const minionHp = (t: Tuning, enc: Encounter) => encounterDef(enc).minionHp?.(t) ?? t.minionHp;

/** A minion of the encounter (its cast's `minion`: a goblin, a skeleton, a kobold). */
export function minion(id: string, tuning: Tuning, quarter: number, enc: Encounter = DEFAULT_ENCOUNTER): Enemy {
  return {
    id,
    kind: 'minion',
    name: enemyInfo('minion', enc).name,
    ...encounterDef(enc).minionFields,
    maxHp: minionHp(tuning, enc),
    hp: minionHp(tuning, enc),
    damage: 3,
    armor: 0,
    points: encounterDef(enc).minionPoints?.(tuning) ?? 1,
    boss: false,
    onObjective: false,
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
    summonedThisTurn: false,
    down: false,
  };
}

/** The quarter's arrivals take the floor (the encounter may call one early, and minions may take up its objective). */
export function arrive(g: Game) {
  const q = quarterOf(g.possession);
  // The encounter's own call for an early arrival (the Goblin Raid's Bugbear Brute, when no hitter is left).
  encounterDef(g.encounter).beforeArrivals?.(g, q);
  const came: Enemy[] = [];
  for (const e of g.enemies)
    if (!e.arrived && e.quarter <= q && e.hp > 0) {
      e.arrived = true;
      came.push(e);
      encounterDef(g.encounter).onArrive?.(g, e);
      // A minion that arrives may take up the objective (the Goblin Raid's ram, the Crypt's guard).
      if (e.kind === 'minion' && encounterDef(g.encounter).minionOnObjective?.(g, e)) e.onObjective = true;
    }
  g.wave = null;
  if (came.length && g.possession > 0) {
    const gobs = came.filter((e) => e.kind === 'minion');
    g.wave = {
      quarter: q,
      goblins: gobs.length,
      onObjective: gobs.filter((e) => e.onObjective).length,
      others: came.filter((e) => e.kind !== 'minion').map((e) => (e.player ? `${e.name} (${e.player})` : e.name)),
    };
  }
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
  // The encounter's own adjustment (the Goblin Raid: all hands on the ram).
  const own = encounterDef(g.encounter).adjustment?.(g, mild);
  if (own) return own;
  // Otherwise they dig in. (Halftime adjustments are an open question: see the Action Items doc.)
  void playbook;
  return { id: 'lead', name: 'Dig in', text: `Every Champion gains Armor +1${mild ? ' in the third quarter' : ''}.` };
}

export function startSecondHalf(g0: Game, adjustment: Adjustment): Game {
  const g = clone(g0);
  g.adjustment = adjustment;
  // The encounter's own halftime (the Crypt: the ritual completes, the Lich rises, the graves sink; the Goblin Raid: all hands on the ram).
  encounterDef(g.encounter).atHalftime?.(g);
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
