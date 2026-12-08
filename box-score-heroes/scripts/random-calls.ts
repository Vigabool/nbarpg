/**
 * Random calls: what the bots never choose. A random tuning, and each possession a random call (a saved or suggested
 * play, a play built from random moves, an Iso, or a hold) on random targets with random picks, run the way the app
 * runs a play (one live step at a time). The random play (random-play.ts) and the rule checks (tests/rules.test.ts)
 * play with it. The dice are seeded, so the same seed makes the same calls.
 *
 * It imports only the game's rules, so random-play.ts --base can copy it into an older commit.
 */
import { MOVES, TEMPLATES, isFinisher, type Cls, type Play, type PlayStep } from '../src/content';
import {
  DEFAULT_TUNING,
  activeHeroes,
  autoDefense,
  beginLive,
  finishLive,
  holdPossession,
  isoPlay,
  liveStep,
  maxPicks,
  onField,
  playAvailable,
  type Frame,
  type Game,
  type Tuning,
} from '../src/engine';

// ---------- The dice ----------

/** mulberry32: a small seeded generator, so every run makes the same choices. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export type Rand = () => number;
export const pick = <T>(r: Rand, xs: T[]): T => xs[Math.floor(r() * xs.length)];
export function shuffle<T>(r: Rand, xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** About a quarter of the tuning's numbers moved by up to ±25% (whole numbers stay whole; 0s and 1s, often switches, stay). */
export function randomTuning(r: Rand): Tuning {
  const t: Record<string, unknown> = { ...DEFAULT_TUNING };
  for (const [k, v] of Object.entries(DEFAULT_TUNING)) {
    if (typeof v !== 'number' || r() >= 0.25) continue;
    const f = 0.75 + r() * 0.5;
    if (Number.isInteger(v)) t[k] = v >= 2 ? Math.max(1, Math.round(v * f)) : v;
    else t[k] = Math.round(v * f * 100) / 100;
  }
  return t as unknown as Tuning;
}

// ---------- A random call ----------

/** A random legal play for the heroes still on the floor: 2–4 heroes, enablers then a finisher. */
export function randomBuilt(r: Rand, g: Game): Play | null {
  const heroes = shuffle(
    r,
    activeHeroes(g).filter((h) => h.touches > 0),
  );
  if (!heroes.length) return null;
  const n = Math.min(heroes.length, 1 + Math.floor(r() * 4));
  const usable = (cls: Cls, fin: boolean) =>
    MOVES.filter((m) => {
      if (m.cls !== cls || isFinisher(m) !== fin) return false;
      const h = g.heroes[cls];
      if (m.kind === 'signature' && !h.dd) return false;
      if (m.kind === 'legendary' && !h.td) return false;
      return !((m.kind === 'signature' || m.kind === 'legendary') && h.usedSpecial.includes(m.id));
    });
  const steps: PlayStep[] = [];
  heroes.slice(0, n).forEach((h, i) => {
    const pool = usable(h.cls, i === n - 1);
    if (pool.length) steps.push({ cls: h.cls, move: pick(r, pool).id });
  });
  if (!steps.length || !isFinisher(MOVES.find((m) => m.id === steps[steps.length - 1].move)!)) return null;
  return { id: 'built', name: 'Your play', steps, tags: [] };
}

/** One possession: a random call, run the way the app runs a play (one live step at a time). */
export function randomCall(r: Rand, g: Game, book: Play[]): { game: Game; frames: Frame[]; play: Play | null; call: string } {
  const roll = r();
  let play: Play | null = null;
  if (roll < 0.35) play = pick(r, book.filter((p) => playAvailable(g, p).ok).concat([null as unknown as Play])) ?? null;
  else if (roll < 0.5) play = pick(r, TEMPLATES.filter((p) => playAvailable(g, p).ok).concat([null as unknown as Play])) ?? null;
  else if (roll < 0.9) play = randomBuilt(r, g);
  else if (roll < 0.97) {
    const isos = activeHeroes(g)
      .map((h) => isoPlay(h.cls))
      .filter((p) => playAvailable(g, p).ok);
    play = isos.length ? pick(r, isos) : null;
  }
  if (play && !playAvailable(g, play).ok) play = null;
  const field = onField(g);
  if (!play || !field.length) {
    const res = holdPossession(g, autoDefense(g, new Set()));
    return { ...res, play: null, call: 'held the ball' };
  }
  const primary = pick(r, field).id;
  let l = beginLive(g, play.id);
  play.steps.forEach((st, i) => {
    const fin = i === play!.steps.length - 1;
    const m = MOVES.find((x) => x.id === st.move)!;
    let picks: string[] | undefined;
    if (fin) {
      const k = maxPicks(m, l.ctx.carry);
      if (k > 1)
        picks = shuffle(
          r,
          onField(l.ctx.g).map((e) => e.id),
        ).slice(0, 1 + Math.floor(r() * k));
    }
    const target = r() < 0.8 ? primary : pick(r, onField(l.ctx.g).length ? onField(l.ctx.g) : field).id;
    l = liveStep(l, st, fin ? (picks?.[0] ?? target) : target, picks);
  });
  const res = finishLive(l, autoDefense(g, new Set(play.steps.map((s) => s.cls))));
  return { ...res, play, call: `${play.name} on ${primary}` };
}
