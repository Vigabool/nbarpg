import type { Difficulty } from '../engine';
import { ladderAt, type LadderNode } from './ladder';
import { payFor, type Outcome } from './rewards';

// The Road Trip's save and its rules, as plain data and pure functions (no React, no season data: the screens pass in
// what a player's games are, and how many Weeks the season has). A trip is a run through one season from its first Week,
// one real Week at a time, with one roster: drafted at Week 1 and kept to the end. Each season has its own trip.

export const TRIP_VERSION = 2;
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
  season: string;
  /** The Week the trip is on, from 1. */
  week: number;
  /** The roster (the setup flow's shape: this Week's heroes, and the rest) and the games picked for this play. */
  slots: Record<string, number>;
  reserves: number[];
  /** The usual heroes, while someone else covers for one of them this Week. They come back when the next Week opens. */
  usual?: Lineup;
  picks: Record<string, string>;
  /** The roster was finished and saved: the hub opens instead of the roster builder. */
  rosterSet: boolean;
  /** (player, game) pairs spent this Week, as `playerId:gameId`. */
  used: string[];
  headlinerDone: boolean;
  owed: Owed[];
  results: Result[];
  gold: number;
  pp: number;
  stars: number;
  /** Every Week of a finished season has been played out. */
  done: boolean;
}

/** The rostered players by job. */
export interface Lineup {
  slots: Record<string, number>;
  reserves: number[];
}

/** What is saved: a trip for each season started, and the season on screen. */
export interface TripSave {
  version: number;
  season: string;
  trips: Record<string, Trip>;
}

/** How far a season goes: its Weeks with games so far, and whether that is all of them. */
export interface SeasonWeeks {
  count: number;
  over: boolean;
}

export const gameKey = (playerId: number, gameId: string) => `${playerId}:${gameId}`;

export function startTrip(season: string): Trip {
  return {
    season,
    week: 1,
    slots: {},
    reserves: [],
    picks: {},
    rosterSet: false,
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

export const headliner = (t: Trip): LadderNode => ladderAt(t.week);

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

/** The heroes the player set, whoever is covering this Week. */
export const usualLineup = (t: Trip): Lineup => t.usual ?? { slots: t.slots, reserves: t.reserves };

/**
 * The roster is set for the season: the trip's first game has been played (or its first Week ended). Until then it can
 * still be redrafted. Anything that adds players later (roster spots, short contracts) goes on top of this roster.
 */
export const rosterLocked = (t: Trip): boolean => t.rosterSet && (t.results.length > 0 || t.week > 1);

/** Sets the usual lineup: a new roster, or the same players in other jobs. */
export const setLineup = (t: Trip, l: Lineup): Trip => ({ ...t, slots: l.slots, reserves: l.reserves, usual: undefined, picks: {} });

/** Changes who plays this Week only, remembering the usual heroes. */
export function coverWeek(t: Trip, l: Lineup): Trip {
  const usual = usualLineup(t);
  const same = (a: Lineup['slots'], b: Lineup['slots']) => Object.keys({ ...a, ...b }).every((c) => a[c] === b[c]);
  return { ...t, slots: l.slots, reserves: l.reserves, usual: same(l.slots, usual.slots) ? undefined : usual };
}

/** Games the roster still has this Week. `gamesOf` lists a player's games in the Week. */
export function gamesLeft(t: Trip, gamesOf: (playerId: number) => string[]): number {
  return rostered(t).reduce((n, id) => n + gamesOf(id).filter((g) => !t.used.includes(gameKey(id, g))).length, 0);
}

/** How many rostered players still have a game this Week. */
export const playersLeft = (t: Trip, gamesOf: (playerId: number) => string[]): number =>
  rostered(t).filter((id) => gamesOf(id).some((g) => !t.used.includes(gameKey(id, g)))).length;

/** The heroes a full team needs. */
export const TEAM = 5;

/** A Pickup Game opens once the Headliner is won and someone has a game left. */
export const canPickup = (t: Trip, gamesOf: (playerId: number) => string[]) => !t.done && t.headlinerDone && gamesLeft(t, gamesOf) > 0;

/**
 * The Week can end: its Headliner is won, or the roster can't field five heroes any more (the Headliner then carries
 * over). The roster is fixed, so waiting for every last game to be spent would mean playing short-handed to move on.
 */
export const weekOver = (t: Trip, gamesOf: (playerId: number) => string[]) => !t.done && (t.headlinerDone || playersLeft(t, gamesOf) < TEAM);

/** The trip is on a live season's newest Week: the next one hasn't been played yet. */
export const caughtUp = (t: Trip, s: SeasonWeeks) => !s.over && t.week >= s.count;

export const canAdvance = (t: Trip, gamesOf: (playerId: number) => string[], s: SeasonWeeks) => weekOver(t, gamesOf) && !caughtUp(t, s);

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

/**
 * Ends the Week: an unwon Headliner joins the owed ones, unspent games are lost, and the next Week opens. After a finished
 * season's last Week the trip ends; a live season's newest Week can't be ended until the next one is in.
 */
export function nextWeek(t: Trip, s: SeasonWeeks): Trip {
  if (t.done || caughtUp(t, s)) return t;
  const h = headliner(t);
  const owed = t.headlinerDone ? t.owed : [...t.owed, { week: t.week, encounter: h.encounter, pressure: h.pressure }];
  const done = t.week >= s.count;
  return { ...setLineup(t, usualLineup(t)), week: done ? t.week : t.week + 1, used: [], headlinerDone: false, owed, done };
}

/**
 * A saved trip fitted to the Weeks the season has now: one that had finished goes on when there are more (the first Road
 * Trip stopped at Week 16), and one past the last Week (a save from newer data) waits on that Week.
 */
export function fitToSeason(t: Trip, s: SeasonWeeks): Trip {
  if (t.done && t.week < s.count) return { ...t, week: t.week + 1, done: false };
  if (t.week > s.count) return { ...t, week: Math.max(1, s.count), used: [], picks: {} };
  return t;
}

// ---------- Saving ----------

const heroesSet = (slots: Record<string, number>) => Object.keys(slots).length >= 5;

/** Version 1 (Dec 11, 2026) saved one trip, on the first 16 Weeks of 2025-26, with the season's week index behind each. */
interface TripV1 extends Omit<Trip, 'rosterSet'> {
  version: 1;
  weekIndexes: number[];
}
function fromV1(v: TripV1): TripSave {
  const { version: _version, weekIndexes: _weekIndexes, ...t } = v;
  return { version: 2, season: t.season, trips: { [t.season]: { ...t, rosterSet: heroesSet(t.slots) } } };
}

const isTrip = (v: unknown): v is Trip => {
  const t = v as Trip | null;
  return (
    !!t &&
    typeof t === 'object' &&
    typeof t.season === 'string' &&
    typeof t.week === 'number' &&
    t.week >= 1 &&
    !!t.slots &&
    [t.results, t.used, t.owed, t.reserves].every(Array.isArray)
  );
};

/** A save brought up to TRIP_VERSION, without any trip that doesn't read as one; none if nothing is left. */
export function migrate(v: unknown): TripSave | null {
  if (!v || typeof v !== 'object') return null;
  const save = isTrip(v) ? fromV1(v as unknown as TripV1) : (v as TripSave);
  if (!save.trips || typeof save.trips !== 'object' || typeof save.season !== 'string') return null;
  const trips = Object.fromEntries(Object.entries(save.trips).filter(([, t]) => isTrip(t)));
  // A save from a newer build keeps its version.
  return { version: Math.max(TRIP_VERSION, save.version ?? 0), season: save.season, trips };
}

/** The roster a player had in the setup screens before the Road Trip kept one (`Saved.setup`). */
export interface OldSetup {
  season?: string;
  slots?: Partial<Record<string, number>>;
  reserves?: number[];
}

/**
 * Takes over the roster from before the Road Trip kept its own, once. It recorded no results, so its trip starts at
 * Week 1, on the roster screen with the players still signed. A trip already under way in that season is left alone.
 */
export function adoptSetup(save: TripSave, setup: OldSetup | undefined): TripSave {
  const slots = Object.fromEntries(Object.entries(setup?.slots ?? {}).filter((e): e is [string, number] => e[1] !== undefined));
  const reserves = setup?.reserves ?? [];
  if (!setup || (!Object.keys(slots).length && !reserves.length)) return save;
  // Saves from before seasons were added are 2025-26 rosters.
  const season = setup.season ?? '2025-26';
  if (save.trips[season]?.results.length) return save;
  const underWay = !!save.trips[save.season]?.results.length;
  return { ...save, season: underWay ? save.season : season, trips: { ...save.trips, [season]: { ...startTrip(season), slots, reserves } } };
}

/** The saved trips, or none (nothing saved, or a save that isn't one). */
export function loadTrips(): TripSave | null {
  try {
    return migrate(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
  } catch {
    return null;
  }
}

/** Whether this browser's save is already in the current shape, so an older roster has been taken over. */
export function hasCurrentSave(): boolean {
  try {
    return ((JSON.parse(localStorage.getItem(KEY) ?? 'null') as TripSave | null)?.version ?? 0) >= TRIP_VERSION;
  } catch {
    return false;
  }
}

export function storeTrips(s: TripSave) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // Storage can be unavailable; the trip still works for this visit.
  }
}
