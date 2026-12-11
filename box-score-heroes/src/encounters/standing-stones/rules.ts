// The Standing Stones' rules: five stones in a row and their Sway, the chanters, the Guardian's box-out, the briar ward,
// Moonshot and the Horned King (docs/concept-standing-stones.md).
import { CLASS_INFO, type Cls } from '../../content';
import { activeHeroes, minion, onField, quarterOf, snapshot, splitSince, statSnap, type Enemy, type Frame, type Game } from '../../engine';
import type { Side, StonesState } from './state';

/** The stones (set for every Standing Stones game). */
export const stonesOf = (g: Game) => g.stones!;
/** The Thornfolk chanters in the ring. */
export const chanters = (g: Game) => onField(g).filter((e) => e.kind === 'minion');
/** The stones: the enemy for each (0 = your end, 4 = the horde's). */
export const stoneEnemy = (g: Game, i: number) => g.enemies.find((e) => e.kind === 'circle' && e.stone === i);
/** The Stone Guardian (the rebounder), boxing out while it stands. */
export const guardian = (g: Game) => onField(g).find((e) => e.kind === 'ogre');
/** The Thorn Druid (the assists leader): the briar ward and the Rite. */
export const druid = (g: Game) => onField(g).find((e) => e.kind === 'shaman');
/** The Moon Archer (the second scorer, Q2): Moonshot. */
export const archer = (g: Game) => onField(g).find((e) => e.kind === 'sharpshooter');
/** The Horned King (the boss, halftime). */
export const king = (g: Game) => onField(g).find((e) => e.kind === 'hornedKing');
/** The Host breaks when the King falls: no more chanters step in. */
export const hostBroken = (g: Game) => g.stones?.kingDownAt !== undefined;

export const sideWord = (s: Side) => (s === 'party' ? 'you' : 'the horde');
export const heroWord = (c: Cls) => `the ${CLASS_INFO[c].name}`;

/** How many stones there are, and which is the Great Stone (the middle one). */
export const STONES = 5;
export const BIG = 2;
export const isBig = (i: number) => i === BIG;
/** The stones' names, your end first. */
export const STONE_NAMES = ['Hearth stone', 'Watch stone', 'Great Stone', 'Thorn stone', 'Antler stone'];

/** The Great Stone pays double after the eclipse. */
const mult = (g: Game, i: number) => (isBig(i) && g.stones?.eclipse ? g.tuning.stonesEclipseMult : 1);
/** The Sway a stone needs to be claimed. */
export const swayMax = (g: Game, i: number) => (isBig(i) ? g.tuning.stonesBigSway : g.tuning.stonesSmallSway);
/** What a claim of stone `i` scores now. */
export const claimPoints = (g: Game, i: number) => (isBig(i) ? g.tuning.stonesBigClaim : g.tuning.stonesSmallClaim) * mult(g, i);
/** What holding stone `i` scores at the end of `side`'s turn (Hard: the horde's is more). */
export const holdPoints = (g: Game, side: Side, i: number) =>
  (isBig(i) ? g.tuning.stonesBigHold : g.tuning.stonesSmallHold) * mult(g, i) + (side === 'horde' && g.difficulty === 'hard' ? g.tuning.stonesHardHold : 0);
/** The Horned King's Rite: what it pushes the Sway each enemy turn (Hard: more). */
export const kingRite = (g: Game) => g.tuning.stonesKingRite + (g.difficulty === 'hard' ? g.tuning.stonesHardRite : 0);

/** The stones `side` holds. */
export const heldBy = (s: StonesState, side: Side) => s.owner.flatMap((o, i) => (o === side ? [i] : []));
/** Your front: the first stone, from your end, you don't hold yet (STONES when you hold them all). You attack it. */
export function partyFront(s: StonesState): number {
  let i = 0;
  while (i < STONES && s.owner[i] === 'party') i++;
  return i;
}
/** The horde's front: the first stone, from its end, it doesn't hold yet (-1 when it holds them all). It attacks it. */
export function hordeFront(s: StonesState): number {
  let i = STONES - 1;
  while (i >= 0 && s.owner[i] === 'horde') i--;
  return i;
}
/** The stones you can hit (the only ones on the board): your front, which you attack, and the horde's front when you hold it, which you defend. */
export function liveStones(s: StonesState): number[] {
  const p = partyFront(s);
  const h = hordeFront(s);
  const out: number[] = [];
  if (p < STONES) out.push(p);
  if (h >= 0 && s.owner[h] === 'party') out.push(h);
  return out;
}
/** What your hits on stone `i` do: attack it (fill its Sway), or defend it (drain the horde's). */
export const defending = (s: StonesState, i: number) => s.owner[i] === 'party';

/** The stone's enemy shows on the board only while it's live. */
export function syncStones(g: Game) {
  const live = new Set(liveStones(stonesOf(g)));
  for (const e of g.enemies) if (e.kind === 'circle') e.arrived = live.has(e.stone ?? -1);
}

/** The Guardian halves your Sway on the Great Stone now (for a hit that doesn't Pierce). */
export const boxesOut = (g: Game, i: number) => isBig(i) && !!g.tuning.stonesGuardianHalves && !!guardian(g);

/** Room in the ring: chanters step in only up to its cap. */
export const ringRoom = (g: Game) => Math.max(0, g.tuning.stonesRingCap - chanters(g).length);
/** How many chanters step into the ring on this enemy turn. */
export const stepIns = (g: Game) => (hostBroken(g) ? 0 : Math.min(ringRoom(g), g.tuning.stonesChantStep));

/** A chanter stepping into the ring: there at once. */
export function newChanter(g: Game): Enemy {
  return { ...minion(`e${g.nextId++}`, g.tuning, quarterOf(g.possession), g.encounter), arrived: true, onObjective: true, summonedThisTurn: true };
}

/** One of the five stones: a target that never goes down. Hits on it work its Sway. Only the live ones are on the board (syncStones). */
export function newStone(id: string, i: number): Enemy {
  return {
    id,
    kind: 'circle',
    name: STONE_NAMES[i],
    stone: i,
    maxHp: 99,
    hp: 99,
    damage: 0,
    armor: 0,
    points: 0,
    boss: false,
    unkillable: true,
    onObjective: false,
    // Never arrives by itself: the stones come and go with the fronts.
    quarter: 99,
    arrived: i === 0,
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

/** Your top scorer who can be aimed at (Moonshot); the lowest HP breaks a tie. */
export function topScorer(g: Game): Cls | undefined {
  const hs = activeHeroes(g).filter((h) => !h.untargetable);
  return [...hs].sort((a, b) => g.stats.heroes[b.cls].pts - g.stats.heroes[a.cls].pts || a.hp - b.hp)[0]?.cls;
}

/** Gore's target: the hero who last worked the stones, if they can be aimed at. */
export function workerTarget(g: Game, heroes: { cls: Cls }[]): Cls | undefined {
  const c = g.stones?.worker;
  if (c && heroes.some((h) => h.cls === c)) return c;
  // Nobody has worked them (or they're down): the most hurt hero.
  return [...activeHeroes(g)].filter((h) => heroes.some((x) => x.cls === h.cls)).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]?.cls;
}

/**
 * One side works stone `i`'s Sway by `n`. The holder drains it (the challenger's progress); anyone else fills it, and a
 * stone nobody holds fills for both sides. Returns what happened, for the caller's line.
 */
export function work(g: Game, side: Side, i: number, n: number): { from: number; to: number; drained: boolean; claims: boolean } {
  const s = stonesOf(g);
  const from = s.sway[i];
  if (n <= 0) return { from, to: from, drained: false, claims: false };
  if (s.owner[i] === side) {
    s.sway[i] = Math.max(0, from - n);
    return { from, to: s.sway[i], drained: true, claims: false };
  }
  const max = swayMax(g, i);
  s.sway[i] = Math.min(max, from + n);
  if (side === 'horde') s.hordeFill[i] += s.sway[i] - from;
  return { from, to: s.sway[i], drained: false, claims: s.sway[i] >= max };
}

/** `side` claims stone `i`: it scores at once, the stone's Sway starts over, and the other side must fill it to take it back. */
export function claim(g: Game, side: Side, i: number, frames: Frame[], by?: Cls) {
  const s = stonesOf(g);
  const from = statSnap(g);
  const pts = claimPoints(g, i);
  const snipe = side === 'party' && s.owner[i] === null && s.hordeFill[i] * 2 >= swayMax(g, i);
  if (snipe) s.snipes += 1;
  const took = s.owner[i] !== null;
  s.owner[i] = side;
  s.sway[i] = 0;
  s.hordeFill[i] = 0;
  s.claims[side] += 1;
  s.pts[side] += pts;
  s.log.push({ side, at: g.possession, stone: i });
  if (side === 'party') {
    g.score.party += pts;
    g.stats.party.objectives += pts;
    if (by) g.stats.heroes[by].pts += pts;
  } else {
    g.score.horde += pts;
    g.stats.horde.objective += pts;
  }
  syncStones(g);
  const name = STONE_NAMES[i];
  frames.push({
    game: snapshot(g),
    text:
      side === 'party'
        ? `🪨 You ${took ? 'take back' : 'claim'} the ${name}${snipe ? ' with the horde’s own chanting (a snipe)' : ''}: +${pts}.`
        : `🪨 The horde ${took ? 'takes back' : 'claims'} the ${name}: +${pts}.`,
    side,
    pts,
    actor: by,
    target: side === 'party' ? stoneEnemy(g, i)?.id : undefined,
    tag: { ev: 'stones-claim', side, stone: i, took, snipe, split: splitSince(g, from) },
  });
}

/** Every stone `side` holds scores for holding it at the end of its own turn (one line for all of them). */
export function holdScores(g: Game, side: Side, frames: Frame[]) {
  const s = stonesOf(g);
  const mine = heldBy(s, side);
  // The Host's march: the horde also scores for the chanters in its ring (1 for every stonesMarch of them).
  const per = g.difficulty === 'hard' && g.tuning.stonesHardMarch > 0 ? g.tuning.stonesHardMarch : g.tuning.stonesMarch;
  const march = side === 'horde' && per > 0 ? Math.floor(chanters(g).length / per) : 0;
  if (!mine.length && !march) return;
  const from = statSnap(g);
  const held = mine.reduce((n, i) => n + holdPoints(g, side, i), 0);
  const pts = held + march;
  s.held[side] += mine.length;
  s.pts[side] += held;
  s.march += march;
  if (side === 'party') {
    g.score.party += pts;
    g.stats.party.objectives += pts;
  } else {
    g.score.horde += pts;
    g.stats.horde.objective += pts;
  }
  const names = mine.map((i) => STONE_NAMES[i]).join(', ');
  const text =
    side === 'party'
      ? `🪨 You hold ${names}: +${pts}.`
      : `${mine.length ? `🪨 The horde holds ${names}: +${held}.` : ''}${mine.length && march ? ' ' : ''}${march ? `🥁 The Host marches (${chanters(g).length} chanters): +${march}.` : ''}`;
  frames.push({
    game: snapshot(g),
    text,
    side,
    pts,
    tag: { ev: 'stones-hold', side, stones: mine, ...(march ? { march } : {}), split: splitSince(g, from) },
  });
}

/**
 * The horde works the stones (`what`: the chant, the Rite, the King's Rite): all of it fills its front stone and may claim
 * it. The chant also drains your attack on a stone the horde holds (`drain` of it, rounded up).
 */
export function hordeWorks(g: Game, n: number, frames: Frame[], what: 'chant' | 'rite' | 'king', actor?: Enemy) {
  const s = stonesOf(g);
  const f = hordeFront(s);
  const who =
    what === 'chant'
      ? `${chanters(g).length} chanter${chanters(g).length === 1 ? '' : 's'} chanting`
      : what === 'rite'
        ? `${actor?.name ?? 'The Druid'} · Rite`
        : `${actor?.name ?? 'The Horned King'}’s Rite`;
  if (f >= 0) {
    const r = work(g, 'horde', f, n);
    if (r.from !== r.to) {
      const d = r.to - r.from;
      if (what === 'chant') s.chantFill += d;
      if (what === 'rite') s.riteFill += d;
      if (what === 'king') s.kingFill += d;
      frames.push({
        game: snapshot(g),
        text: `${who}: the ${STONE_NAMES[f]}’s Sway ${r.from} → ${r.to} of ${swayMax(g, f)}.`,
        side: 'horde',
        actor: actor?.id,
        tag: { ev: 'stones-sway', by: what, stone: f, from: r.from, to: r.to, drained: false },
      });
      if (r.claims) claim(g, 'horde', f, frames);
    }
  }
  // The chant also holds back your attack on the stone the horde holds.
  const p = partyFront(s);
  if (what === 'chant' && p < STONES && s.owner[p] === 'horde' && s.sway[p] > 0) {
    const r = work(g, 'horde', p, Math.ceil(n * g.tuning.stonesDrain));
    if (r.from !== r.to)
      frames.push({
        game: snapshot(g),
        text: `${who}: your Sway on the ${STONE_NAMES[p]} drains ${r.from} → ${r.to}.`,
        side: 'horde',
        tag: { ev: 'stones-sway', by: 'chant', stone: p, from: r.from, to: r.to, drained: true },
      });
  }
}
