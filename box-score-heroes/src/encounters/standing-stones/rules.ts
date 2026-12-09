// The Standing Stones' rules: the Circle and the Sway, the chanters, the Guardian's box-out, the briar ward, Moonshot and
// the Horned King (docs/concept-standing-stones.md).
import { CLASS_INFO, type Cls } from '../../content';
import { activeHeroes, minion, onField, quarterOf, snapshot, splitSince, statSnap, type Enemy, type Frame, type Game } from '../../engine';
import type { Side, StonesState } from './state';

/** The stones (set for every Standing Stones game). */
export const stonesOf = (g: Game) => g.stones!;
/** The Thornfolk chanters in the ring. */
export const chanters = (g: Game) => onField(g).filter((e) => e.kind === 'minion');
export const circle = (g: Game) => g.enemies.find((e) => e.kind === 'circle');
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

/** The Circle's payout multiplier: double after the eclipse. */
const mult = (g: Game) => (g.stones?.eclipse ? g.tuning.stonesEclipseMult : 1);
/** What a claim scores now. */
export const claimPoints = (g: Game) => g.tuning.stonesClaimPoints * mult(g);
/** What holding the Circle scores at the end of `side`'s turn (Hard: the horde's is more). */
export const holdPoints = (g: Game, side: Side) =>
  g.tuning.stonesHoldPoints * mult(g) + (side === 'horde' && g.difficulty === 'hard' ? g.tuning.stonesHardHold : 0);
/** The Horned King's Rite: what it pushes the Sway each enemy turn (Hard: more). */
export const kingRite = (g: Game) => g.tuning.stonesKingRite + (g.difficulty === 'hard' ? g.tuning.stonesHardRite : 0);

/** The Guardian halves the party's Sway now (for a hit that doesn't Pierce). */
export const boxesOut = (g: Game) => !!g.tuning.stonesGuardianHalves && !!guardian(g);

/** Room in the ring: chanters step in only up to its cap. */
export const ringRoom = (g: Game) => Math.max(0, g.tuning.stonesRingCap - chanters(g).length);
/** How many chanters step into the ring on this enemy turn. */
export const stepIns = (g: Game) => (hostBroken(g) ? 0 : Math.min(ringRoom(g), g.tuning.stonesChantStep));

/** A chanter stepping into the ring: there at once. */
export function newChanter(g: Game): Enemy {
  return { ...minion(`e${g.nextId++}`, g.tuning, quarterOf(g.possession), g.encounter), arrived: true, onObjective: true, summonedThisTurn: true };
}

/** The ring of stones itself: a target that never goes down. Hits on it work the Sway. */
export function newCircle(id: string): Enemy {
  return {
    id,
    kind: 'circle',
    name: 'Stone circle',
    maxHp: 99,
    hp: 99,
    damage: 0,
    armor: 0,
    points: 0,
    boss: false,
    unkillable: true,
    onObjective: false,
    quarter: 1,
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

/** Your top scorer who can be aimed at (Moonshot); the lowest HP breaks a tie. */
export function topScorer(g: Game): Cls | undefined {
  const hs = activeHeroes(g).filter((h) => !h.untargetable);
  return [...hs].sort((a, b) => g.stats.heroes[b.cls].pts - g.stats.heroes[a.cls].pts || a.hp - b.hp)[0]?.cls;
}

/** Gore's target: the hero who last worked the Sway, if they can be aimed at. */
export function workerTarget(g: Game, heroes: { cls: Cls }[]): Cls | undefined {
  const c = g.stones?.worker;
  if (c && heroes.some((h) => h.cls === c)) return c;
  // Nobody has worked it (or they're down): the most hurt hero.
  return [...activeHeroes(g)].filter((h) => heroes.some((x) => x.cls === h.cls)).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]?.cls;
}

/** The Sway a challenger needs to claim. */
export const swayLeft = (s: StonesState, max: number) => Math.max(0, max - s.sway);

/**
 * One side works the Sway by `n`: the side that doesn't hold the Circle fills it (a claim at full), the holder drains
 * it. Returns what happened, for the caller's line: the Sway before and after, and whether it claimed.
 */
export function work(g: Game, side: Side, n: number): { from: number; to: number; drained: boolean; claims: boolean } {
  const s = stonesOf(g);
  const from = s.sway;
  if (n <= 0) return { from, to: from, drained: false, claims: false };
  if (s.holder === side) {
    // The holder drains at half (its hits on the Circle count at half already, in stonesAfterStep).
    if (side === 'horde') n = Math.ceil(n * g.tuning.stonesDrain);
    s.sway = Math.max(0, s.sway - n);
    return { from, to: s.sway, drained: true, claims: false };
  }
  s.sway = Math.min(g.tuning.stonesSwayMax, s.sway + n);
  if (side === 'horde') s.hordeFill += s.sway - from;
  return { from, to: s.sway, drained: false, claims: s.sway >= g.tuning.stonesSwayMax };
}

/** `side` claims the Circle: it scores at once, the Sway starts over, and the other side starts filling it. */
export function claim(g: Game, side: Side, frames: Frame[], by?: Cls) {
  const s = stonesOf(g);
  const from = statSnap(g);
  const pts = claimPoints(g);
  const snipe = side === 'party' && s.holder === null && s.hordeFill * 2 >= g.tuning.stonesSwayMax;
  if (snipe) s.snipes += 1;
  const took = s.holder !== null;
  s.holder = side;
  s.sway = 0;
  s.hordeFill = 0;
  s.claims[side] += 1;
  s.pts[side] += pts;
  s.log.push({ side, at: g.possession });
  if (side === 'party') {
    g.score.party += pts;
    g.stats.party.objectives += pts;
    if (by) g.stats.heroes[by].pts += pts;
  } else {
    g.score.horde += pts;
    g.stats.horde.objective += pts;
  }
  frames.push({
    game: snapshot(g),
    text:
      side === 'party'
        ? `🪨 ${took ? 'You take the Circle back' : 'You claim the Circle'}${snipe ? ' with the horde’s own chanting (a snipe)' : ''}: +${pts}. The horde fills the Sway now to take it back; your hits on the stones drain it.`
        : `🪨 The horde ${took ? 'takes the Circle back' : 'claims the Circle'}: +${pts}. Fill the Sway to take it back; the chanters drain it now.`,
    side,
    pts,
    actor: by,
    target: circle(g)?.id,
    tag: { ev: 'stones-claim', side, took, snipe, split: splitSince(g, from) },
  });
}

/** The holder scores for holding the Circle at the end of its own turn. */
export function holdScores(g: Game, side: Side, frames: Frame[]) {
  const s = stonesOf(g);
  if (s.holder !== side) return;
  const from = statSnap(g);
  const pts = holdPoints(g, side);
  s.held[side] += 1;
  s.pts[side] += pts;
  if (side === 'party') {
    g.score.party += pts;
    g.stats.party.objectives += pts;
  } else {
    g.score.horde += pts;
    g.stats.horde.objective += pts;
  }
  frames.push({
    game: snapshot(g),
    text: side === 'party' ? `🪨 You hold the Circle: +${pts}.` : `🪨 The horde holds the Circle: +${pts}.`,
    side,
    pts,
    target: circle(g)?.id,
    tag: { ev: 'stones-hold', side, split: splitSince(g, from) },
  });
}

/** The horde works the Sway (`what`: the chant, the Rite, the King's Rite) and may claim. */
export function hordeWorks(g: Game, n: number, frames: Frame[], what: 'chant' | 'rite' | 'king', actor?: Enemy) {
  const s = stonesOf(g);
  const r = work(g, 'horde', n);
  if (r.from === r.to) return;
  if (what === 'chant') s.chantFill += Math.abs(r.to - r.from);
  if (what === 'rite') s.riteFill += Math.abs(r.to - r.from);
  if (what === 'king') s.kingFill += Math.abs(r.to - r.from);
  const who =
    what === 'chant'
      ? `${chanters(g).length} chanter${chanters(g).length === 1 ? '' : 's'} chanting`
      : what === 'rite'
        ? `${actor?.name ?? 'The Druid'} · Rite`
        : `${actor?.name ?? 'The Horned King'}’s Rite`;
  frames.push({
    game: snapshot(g),
    text: r.drained
      ? `${who}: the Sway drains ${r.from} → ${r.to} (your progress toward taking the Circle back).`
      : `${who}: the Sway ${r.from} → ${r.to} of ${g.tuning.stonesSwayMax}.`,
    side: 'horde',
    actor: actor?.id,
    target: circle(g)?.id,
    tag: { ev: 'stones-sway', by: what, from: r.from, to: r.to, drained: r.drained },
  });
  if (r.claims) claim(g, 'horde', frames);
}
