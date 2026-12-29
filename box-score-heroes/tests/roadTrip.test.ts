// The Road Trip's rules: the ladder, rewards, games spent once per Week, carrying a Headliner over, and the save.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ENCOUNTERS } from '../src/content';
import { LADDER, LEGS, ladderAt, legOf } from '../src/roadTrip/ladder';
import { payFor, starsFor } from '../src/roadTrip/rewards';
import {
  TRIP_VERSION,
  adoptSetup,
  canAdvance,
  canPickup,
  coverWeek,
  caughtUp,
  fitToSeason,
  gameKey,
  gamesLeft,
  loadTrips,
  migrate,
  nextWeek,
  nodeOf,
  recordResult,
  rosterLocked,
  setLineup,
  type Trip,
  type TripSave,
  startTrip,
  storeTrips,
  usualLineup,
} from '../src/roadTrip/trip';

const full = { count: 25, over: true };
const live = { count: 9, over: false };
// Players 1 and 2 have two games each in every Week, 3 has one.
const gamesOf = (id: number) => (id === 3 ? ['b'] : ['a', 'b']);
const fresh = (): Trip => ({ ...startTrip('2025-26'), rosterSet: true, slots: { warrior: 1, cleric: 2 }, reserves: [3] });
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
  it('has a real encounter for all 25 Weeks, in Legs without gaps that each close on a Rivalry Game', () => {
    expect(LADDER).toHaveLength(25);
    for (const n of LADDER) expect(ENCOUNTERS as string[]).toContain(n.encounter);
    expect(LEGS[0].from).toBe(1);
    expect(LEGS[LEGS.length - 1].to).toBe(LADDER.length);
    for (let i = 1; i < LEGS.length; i++) expect(LEGS[i].from).toBe(LEGS[i - 1].to + 1);
    expect(LADDER.flatMap((n, i) => (n.rivalry ? [i + 1] : []))).toEqual(LEGS.map((l) => l.to));
    expect(legOf(4).name).toBe(LEGS[1].name);
  });
  it('plays the Finale again in a season longer than the ladder', () => {
    expect(ladderAt(25)).toBe(LADDER[24]);
    expect(ladderAt(26)).toBe(LADDER[20]);
    expect(ladderAt(31)).toBe(LADDER[20]);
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
  it('lets the Week end once five heroes can’t be fielded, since nobody new can be signed', () => {
    const t = { ...fresh(), slots: { warrior: 1, cleric: 2, rogue: 4, wizard: 5, ranger: 6 }, reserves: [] };
    expect(canAdvance(t, gamesOf, full)).toBe(false);
    const one = recordResult(t, { kind: 'headliner' }, loss, ['1:a']);
    expect(canAdvance(one, gamesOf, full)).toBe(false);
    const short = recordResult(one, { kind: 'headliner' }, loss, ['1:b']);
    expect(gamesLeft(short, gamesOf)).toBe(8);
    expect(canAdvance(short, gamesOf, full)).toBe(true);
    expect(nextWeek(short, full).owed).toHaveLength(1);
  });
  it('lets the Week end after a win, or when no games are left, and carries an unwon Headliner over', () => {
    const t = recordResult(fresh(), { kind: 'headliner' }, loss, ['1:a', '1:b', '2:a', '2:b', '3:b']);
    expect(canAdvance(t, gamesOf, full)).toBe(true);
    const n = nextWeek(t, full);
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
    const n = nextWeek(recordResult(fresh(), { kind: 'headliner' }, win, ['1:a']), full);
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
  it('finishes after a finished season’s last Week', () => {
    expect(nextWeek({ ...fresh(), week: 24 }, full)).toMatchObject({ week: 25, done: false });
    expect(nextWeek({ ...fresh(), week: 25 }, full)).toMatchObject({ week: 25, done: true });
  });
  it('waits on a live season’s newest Week until the next one is in', () => {
    const t = { ...fresh(), week: 9, headlinerDone: true };
    expect(caughtUp(t, live)).toBe(true);
    expect(canAdvance(t, gamesOf, live)).toBe(false);
    expect(nextWeek(t, live)).toBe(t);
    // Monday's data adds Week 10.
    const more = { count: 10, over: false };
    expect(canAdvance(t, gamesOf, more)).toBe(true);
    expect(nextWeek(t, more)).toMatchObject({ week: 10, done: false, owed: [] });
    // An earlier Week goes on as usual.
    expect(caughtUp({ ...t, week: 8 }, live)).toBe(false);
  });
  it('fits a save to the Weeks there are now', () => {
    expect(fitToSeason({ ...fresh(), week: 16, done: true }, full)).toMatchObject({ week: 17, done: false });
    expect(fitToSeason({ ...fresh(), week: 25, done: true }, full)).toMatchObject({ week: 25, done: true });
    expect(fitToSeason({ ...fresh(), week: 12, used: ['1:a'] }, live)).toMatchObject({ week: 9, used: [] });
    const t = { ...fresh(), week: 5 };
    expect(fitToSeason(t, live)).toBe(t);
  });
});

describe('one roster all season', () => {
  it('stays open until the first game is played, then is set for the season', () => {
    expect(rosterLocked(startTrip('2025-26'))).toBe(false);
    expect(rosterLocked(fresh())).toBe(false);
    expect(rosterLocked(recordResult(fresh(), { kind: 'headliner' }, loss, ['1:a']))).toBe(true);
    // A first Week nobody could play still starts the season.
    expect(rosterLocked({ ...fresh(), week: 2 })).toBe(true);
    // A save under way without a finished roster can finish it first.
    expect(rosterLocked({ ...fresh(), week: 4, rosterSet: false })).toBe(false);
  });
  it('brings the usual heroes back after a Week someone covered', () => {
    const usual = usualLineup(fresh());
    let t = coverWeek(fresh(), { slots: { warrior: 3, cleric: 2 }, reserves: [1] });
    expect(t.slots.warrior).toBe(3);
    expect(usualLineup(t)).toEqual(usual);
    // A second change in the same Week still remembers the first lineup.
    t = coverWeek(t, { slots: { warrior: 3, cleric: 1 }, reserves: [2] });
    expect(usualLineup(t)).toEqual(usual);
    const n = nextWeek(recordResult(t, { kind: 'headliner' }, win, ['3:b']), full);
    expect(n).toMatchObject({ ...usual, week: 2 });
    expect(n.usual).toBeUndefined();
    // Changing the usual heroes lasts.
    const s = nextWeek({ ...setLineup(t, { slots: { warrior: 2, cleric: 1 }, reserves: [3] }), headlinerDone: true }, full);
    expect(s.slots).toEqual({ warrior: 2, cleric: 1 });
  });
  it('keeps a trip from before this rule on the roster it has', () => {
    const old = { ...recordResult(fresh(), { kind: 'headliner' }, win, ['1:a']), week: 6 };
    expect(rosterLocked(old)).toBe(true);
    expect(nextWeek({ ...old, headlinerDone: true }, full)).toMatchObject({ week: 7, slots: old.slots, reserves: old.reserves });
  });
});

describe('the save', () => {
  const save = (...trips: Trip[]): TripSave => ({
    version: TRIP_VERSION,
    season: trips[0]?.season ?? '2026-27',
    trips: Object.fromEntries(trips.map((t) => [t.season, t])),
  });
  const played = recordResult(fresh(), { kind: 'headliner' }, win, ['1:a']);

  it('round-trips a trip for each season, and loads nothing from nothing or junk', () => {
    storage(null);
    expect(loadTrips()).toBeNull();
    const s = save(played, startTrip('2026-27'));
    storeTrips(s);
    expect(loadTrips()).toEqual(s);
    for (const junk of ['not json', '{"hello":1}', '[]', '3']) {
      storage(junk);
      expect(loadTrips()).toBeNull();
    }
    // One bad trip doesn't take the others with it.
    storage(JSON.stringify({ ...s, trips: { ...s.trips, '2026-27': { week: 'x' } } }));
    expect(loadTrips()?.trips).toEqual({ '2025-26': played });
  });

  it('1 → 2: the first Road Trip’s single trip keeps its Week, roster, results and totals', () => {
    const { rosterSet: _rosterSet, ...old } = { ...played, week: 4, slots: { warrior: 1, cleric: 2, wizard: 3, ranger: 4, rogue: 5 } };
    const m = migrate({ ...old, version: 1, weekIndexes: Array.from({ length: 16 }, (_, i) => i + 1) });
    expect(m).toEqual({ version: 2, season: '2025-26', trips: { '2025-26': { ...old, rosterSet: true } } });
  });

  const setup = { season: '2026-27', weekIndex: 8, slots: { warrior: 7, cleric: undefined }, reserves: [9] };
  it('takes over a roster from before the Road Trip kept one, at Week 1 with the roster open', () => {
    const s = adoptSetup(save(), setup);
    expect(s.season).toBe('2026-27');
    expect(s.trips['2026-27']).toEqual({ ...startTrip('2026-27'), slots: { warrior: 7 }, reserves: [9] });
    expect(adoptSetup(save(), { slots: {}, reserves: [] })).toEqual(save());
    expect(adoptSetup(save(), undefined)).toEqual(save());
  });
  it('leaves a trip under way alone, and on screen', () => {
    const s = adoptSetup(save(played), setup);
    expect(s.season).toBe('2025-26');
    expect(s.trips['2025-26']).toBe(played);
    expect(s.trips['2026-27'].slots).toEqual({ warrior: 7 });
    expect(adoptSetup(save(played), { ...setup, season: '2025-26' }).trips['2025-26']).toBe(played);
  });
});
