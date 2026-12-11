// The Road Trip's rules: the ladder, rewards, games spent once per Week, carrying a Headliner over, and the save.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ENCOUNTERS } from '../src/content';
import { LADDER, LEGS, legOf } from '../src/roadTrip/ladder';
import { payFor, starsFor } from '../src/roadTrip/rewards';
import {
  TRIP_VERSION,
  canAdvance,
  canPickup,
  gameKey,
  gamesLeft,
  loadTrip,
  migrate,
  nextWeek,
  nodeOf,
  recordResult,
  type Trip,
  startTrip,
  storeTrip,
} from '../src/roadTrip/trip';

const weeks = Array.from({ length: 25 }, (_, i) => i + 1);
// Players 1 and 2 have two games each in every Week, 3 has one.
const gamesOf = (id: number) => (id === 3 ? ['b'] : ['a', 'b']);
const fresh = (): Trip => ({ ...startTrip('2025-26', weeks), slots: { warrior: 1, cleric: 2 }, reserves: [3] });
const win = { won: true, margin: 12, clean: true };
const loss = { won: false, margin: -4, clean: false };

function storage(raw: string | null) {
  const box = { raw };
  vi.stubGlobal('localStorage', {
    getItem: () => box.raw,
    setItem: (_k: string, v: string) => (box.raw = v),
    removeItem: () => (box.raw = null),
  });
  return box;
}
afterEach(() => vi.unstubAllGlobals());

describe('the ladder', () => {
  it('has 16 Weeks of real encounters, one Rivalry Game closing each Leg but the Finale', () => {
    expect(LADDER).toHaveLength(16);
    for (const n of LADDER) expect(ENCOUNTERS as string[]).toContain(n.encounter);
    expect(LEGS[0].from).toBe(1);
    expect(LEGS[LEGS.length - 1].to).toBe(16);
    for (const l of LEGS.slice(0, 3)) expect(LADDER[l.to - 1].rivalry).toBe(true);
    expect(LADDER.filter((n) => n.rivalry)).toHaveLength(3);
    expect(legOf(4).name).toBe(LEGS[1].name);
  });
  it('starts a trip on at most 16 Weeks', () => {
    expect(startTrip('2025-26', weeks).weekIndexes).toHaveLength(16);
  });
});

describe('rewards', () => {
  it('pays up to three stars, and only a win earns them', () => {
    expect(starsFor(win)).toBe(3);
    expect(starsFor({ won: true, margin: 3, clean: false })).toBe(1);
    expect(starsFor({ won: true, margin: 10, clean: false })).toBe(2);
    expect(starsFor(loss)).toBe(0);
  });
  it('pays a loss gold only, a Rivalry win extra, and Pickup Games half rounded up', () => {
    expect(payFor(loss, { rivalry: false, pickup: false })).toEqual({ stars: 0, gold: 2, pp: 0 });
    expect(payFor(win, { rivalry: true, pickup: false })).toEqual({ stars: 3, gold: 12, pp: 5 });
    expect(payFor(win, { rivalry: false, pickup: true })).toEqual({ stars: 3, gold: 3, pp: 2 });
  });
});

describe('a Week', () => {
  it('spends each (player, game) once, whatever node used it', () => {
    let t = fresh();
    expect(gamesLeft(t, gamesOf)).toBe(5);
    t = recordResult(t, { kind: 'headliner' }, win, [gameKey(1, 'a'), gameKey(2, 'b')]);
    expect(gamesLeft(t, gamesOf)).toBe(3);
    // Spending the same pair again doesn't count twice.
    t = recordResult(t, { kind: 'pickup' }, win, [gameKey(1, 'a')]);
    expect(t.used).toEqual(['1:a', '2:b']);
    expect(t.picks).toEqual({});
  });
  it('opens Pickup Games only after the Headliner is won and while games are left', () => {
    let t = fresh();
    expect(canPickup(t, gamesOf)).toBe(false);
    t = recordResult(t, { kind: 'headliner' }, loss, ['1:a']);
    expect(t.headlinerDone).toBe(false);
    expect(canPickup(t, gamesOf)).toBe(false);
    t = recordResult(t, { kind: 'headliner' }, win, ['1:b']);
    expect(t.headlinerDone).toBe(true);
    expect(canPickup(t, gamesOf)).toBe(true);
    t = recordResult(t, { kind: 'pickup' }, win, ['2:a', '2:b', '3:b']);
    expect(canPickup(t, gamesOf)).toBe(false);
  });
  it('never ends the run on a loss, and pays it gold', () => {
    const t = recordResult(fresh(), { kind: 'headliner' }, loss, ['1:a']);
    expect(t.done).toBe(false);
    expect(t.gold).toBe(2);
    expect(t.stars).toBe(0);
    expect(t.results[0]).toMatchObject({ won: false, week: 1, node: 'headliner' });
  });
  it('lets the Week end after a win, or when no games are left, and carries an unwon Headliner over', () => {
    let t = fresh();
    expect(canAdvance(t, gamesOf)).toBe(false);
    t = recordResult(t, { kind: 'headliner' }, loss, ['1:a', '1:b', '2:a', '2:b', '3:b']);
    expect(canAdvance(t, gamesOf)).toBe(true);
    const n = nextWeek(t);
    expect(n.week).toBe(2);
    expect(n.used).toEqual([]);
    expect(n.owed).toEqual([{ week: 1, encounter: LADDER[0].encounter, pressure: LADDER[0].pressure }]);
    expect(nodeOf(n, { kind: 'owed', index: 0 }).encounter).toBe(LADDER[0].encounter);
    // Winning the owed Headliner clears it and pays as a Headliner.
    const w = recordResult(n, { kind: 'owed', index: 0 }, win, ['1:a']);
    expect(w.owed).toEqual([]);
    expect(w.headlinerDone).toBe(false);
    expect(w.gold).toBe(8);
  });
  it('carries nothing over after a won Headliner, and keeps the roster', () => {
    const n = nextWeek(recordResult(fresh(), { kind: 'headliner' }, win, ['1:a']));
    expect(n.owed).toEqual([]);
    expect(n.headlinerDone).toBe(false);
    expect(n.slots).toEqual({ warrior: 1, cleric: 2 });
    expect(n.gold).toBe(6);
  });
  it('pays the Rivalry bonus on the Leg’s last Headliner', () => {
    let t = { ...fresh(), week: 3 };
    t = recordResult(t, { kind: 'headliner' }, win, ['1:a']);
    expect(t.gold).toBe(12);
    expect(t.pp).toBe(5);
  });
  it('finishes after the last Week', () => {
    const t = { ...fresh(), week: 16 };
    const n = nextWeek(t);
    expect(n.done).toBe(true);
    expect(n.week).toBe(16);
  });
});

describe('the save', () => {
  it('round-trips, and loads nothing from nothing, junk or a Week the ladder lacks', () => {
    storage(null);
    expect(loadTrip()).toBeNull();
    const t = recordResult(fresh(), { kind: 'headliner' }, win, ['1:a']);
    storeTrip(t);
    expect(loadTrip()).toEqual(t);
    storage('not json');
    expect(loadTrip()).toBeNull();
    storage('{"hello":1}');
    expect(loadTrip()).toBeNull();
    storage(JSON.stringify({ ...t, week: 99 }));
    expect(loadTrip()).toBeNull();
  });
  it('stamps the version, and storing none clears it', () => {
    expect(migrate({ ...fresh(), version: 0 }).version).toBe(TRIP_VERSION);
    const box = storage('{}');
    storeTrip(null);
    expect(box.raw).toBeNull();
  });
});
