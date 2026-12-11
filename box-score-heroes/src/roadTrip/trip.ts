import type { Difficulty } from '../engine';
import { LADDER, type LadderNode } from './ladder';
import { payFor, type Outcome } from './rewards';

// The Road Trip's save and its rules, as plain data and pure functions (no React, no season data: the screens pass in
// what a player's games are). A trip is a run through the ladder, one real Week at a time.

export const TRIP_VERSION = 1;
const KEY = 'box-score-heroes-roadtrip-v1';

/** A Headliner a Week ended without winning: it waits on the next Slate. */
export interface Owed {
  week: number;
  encounter: string;
  pressure: Difficulty;
}

export type NodeRef = { kind: 'headliner' } | { kind: 'owed'; index: number } | { kind: 'pickup' };

export interface Result {
  week: number;
  node: NodeRef['kind'];
  encounter: string;
  pressure: Difficulty;
  won: boolean;
  margin: number;
  stars: number;
  gold: number;
  pp: number;
  /** The (player, game) pairs it spent, as `playerId:gameId`. */
  games: string[];
}

export interface Trip {
  version: number;
  season: string;
  /** The season's week index behind each Week of the trip (Week 1 is the first). */
  weekIndexes: number[];
  /** The Week the trip is on, from 1. */
  week: number;
  /** The roster (the setup flow's shape) and the games picked for this play. */
  slots: Record<string, number>;
  reserves: number[];
  picks: Record<string, string>;
  /** (player, game) pairs spent this Week, as `playerId:gameId`. */
  used: string[];
  headlinerDone: boolean;
  owed: Owed[];
  results: Result[];
  gold: number;
  pp: number;
  stars: number;
  /** Every Week has been played out. */
  done: boolean;
}

export const gameKey = (playerId: number, gameId: string) => `${playerId}:${gameId}`;

export function startTrip(season: string, weekIndexes: number[]): Trip {
  return {
    version: TRIP_VERSION,
    season,
    weekIndexes: weekIndexes.slice(0, LADDER.length),
    week: 1,
    slots: {},
    reserves: [],
    picks: {},
    used: [],
    headlinerDone: false,
    owed: [],
    results: [],
    gold: 0,
    pp: 0,
    stars: 0,
    done: false,
  };
}

export const totalWeeks = (t: Trip) => t.weekIndexes.length;
export const headliner = (t: Trip): LadderNode => LADDER[t.week - 1];

/** What a node plays: its encounter, Pressure and whether it pays as a Headliner or a Pickup Game. */
export function nodeOf(t: Trip, ref: NodeRef): { encounter: string; pressure: Difficulty; rivalry: boolean } {
  if (ref.kind === 'owed') {
    const o = t.owed[ref.index];
    return { encounter: o.encounter, pressure: o.pressure, rivalry: false };
  }
  const h = headliner(t);
  return { encounter: h.encounter, pressure: h.pressure, rivalry: ref.kind === 'headliner' && !!h.rivalry };
}

/** Every rostered player, heroes then reserves. */
export const rostered = (t: Trip): number[] => [...Object.values(t.slots), ...t.reserves];

/** Games the roster still has this Week. `gamesOf` lists a player's games in the Week. */
export function gamesLeft(t: Trip, gamesOf: (playerId: number) => string[]): number {
  return rostered(t).reduce((n, id) => n + gamesOf(id).filter((g) => !t.used.includes(gameKey(id, g))).length, 0);
}

/** A Pickup Game opens once the Headliner is won and someone has a game left. */
export const canPickup = (t: Trip, gamesOf: (playerId: number) => string[]) => !t.done && t.headlinerDone && gamesLeft(t, gamesOf) > 0;

/** The Week can end once its Headliner is won, or when nobody has a game left (the Headliner then carries over). */
export const canAdvance = (t: Trip, gamesOf: (playerId: number) => string[]) => !t.done && (t.headlinerDone || gamesLeft(t, gamesOf) === 0);

/** Records one finished game: spends its games, pays out, and marks a won Headliner done. */
export function recordResult(t: Trip, ref: NodeRef, outcome: Outcome, games: string[]): Trip {
  const node = nodeOf(t, ref);
  const pay = payFor(outcome, { rivalry: node.rivalry, pickup: ref.kind === 'pickup' });
  const result: Result = {
    week: t.week,
    node: ref.kind,
    encounter: node.encounter,
    pressure: node.pressure,
    won: outcome.won,
    margin: outcome.margin,
    ...pay,
    games,
  };
  return {
    ...t,
    used: [...t.used, ...games.filter((g) => !t.used.includes(g))],
    picks: {},
    headlinerDone: t.headlinerDone || (ref.kind === 'headliner' && outcome.won),
    owed: ref.kind === 'owed' && outcome.won ? t.owed.filter((_, i) => i !== ref.index) : t.owed,
    results: [...t.results, result],
    gold: t.gold + pay.gold,
    pp: t.pp + pay.pp,
    stars: t.stars + pay.stars,
  };
}

/** Ends the Week: an unwon Headliner joins the owed ones, unspent games are lost, and the next Week opens (or the trip ends). */
export function nextWeek(t: Trip): Trip {
  const h = headliner(t);
  const owed = t.headlinerDone ? t.owed : [...t.owed, { week: t.week, encounter: h.encounter, pressure: h.pressure }];
  const done = t.week >= totalWeeks(t);
  return { ...t, week: done ? t.week : t.week + 1, used: [], picks: {}, headlinerDone: false, owed, done };
}

// ---------- Saving ----------

/** MIGRATIONS[n] takes a save of version n to n + 1. None yet. */
const MIGRATIONS: ((t: Trip) => Trip)[] = [];

export function migrate(t: Trip): Trip {
  let out = t;
  for (let v = t.version ?? 0; v < TRIP_VERSION; v++) out = MIGRATIONS[v]?.(out) ?? out;
  return { ...out, version: Math.max(TRIP_VERSION, t.version ?? 0) };
}

const isTrip = (v: unknown): v is Trip =>
  !!v && typeof v === 'object' && Array.isArray((v as Trip).weekIndexes) && Array.isArray((v as Trip).results) && typeof (v as Trip).week === 'number';

/** The saved trip, or none (nothing saved, or a save that isn't one). */
export function loadTrip(): Trip | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const v: unknown = JSON.parse(raw);
    if (!isTrip(v)) return null;
    const t = migrate(v);
    // A Week the ladder doesn't have (a shorter ladder than the save): start over.
    return t.week >= 1 && t.week <= LADDER.length ? t : null;
  } catch {
    return null;
  }
}

export function storeTrip(t: Trip | null) {
  try {
    if (t) localStorage.setItem(KEY, JSON.stringify(t));
    else localStorage.removeItem(KEY);
  } catch {
    // Storage can be unavailable; the trip still works for this visit.
  }
}
