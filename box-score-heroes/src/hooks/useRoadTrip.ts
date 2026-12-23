import { useEffect, useMemo, useState } from 'react';
import { playerGamesInWeek } from '../../../src/engine/week';
import { CURRENT_SEASON, SEASON_INFO, seasonData, seasonWeeks, type SetupState } from '../setup/Setup';
import { ladderAt } from '../roadTrip/ladder';
import { adoptSetup, fitToSeason, hasCurrentSave, loadTrips, startTrip, storeTrips, TRIP_VERSION, type Trip, type TripSave } from '../roadTrip/trip';

// The Road Trip's saved trips, as state: one for each season, and the season on screen. Read once from storage, written
// back on every change. A live season's trip can go as far as the bundled data does, so each new week opens by itself.

const bundled = (season: string) => SEASON_INFO.some((s) => s.season === season);

/** The save, fitted to the bundled seasons: a season the page no longer has keeps its trip in storage but isn't shown. */
function initial(oldSetup: Partial<SetupState> | undefined): TripSave {
  let save = loadTrips() ?? { version: TRIP_VERSION, season: CURRENT_SEASON, trips: {} };
  if (!hasCurrentSave()) save = adoptSetup(save, oldSetup);
  const season = bundled(save.season) ? save.season : CURRENT_SEASON;
  const trips = Object.fromEntries(Object.entries(save.trips).map(([s, t]) => [s, bundled(s) ? fitToSeason(t, seasonWeeks(s)) : t]));
  return { ...save, season, trips };
}

export function useRoadTrip(oldSetup: Partial<SetupState> | undefined) {
  const [save, setSave] = useState<TripSave>(() => initial(oldSetup));
  useEffect(() => {
    storeTrips(save);
  }, [save]);

  const season = save.season;
  const trip = useMemo(() => save.trips[season] ?? startTrip(season), [save, season]);
  const full = seasonData(season);
  const weeks = seasonWeeks(season);
  const week = full.weeks.filter((w) => w.gameIds.length > 0)[trip.week - 1];

  /** Changes the trip on screen. */
  const update = (f: (t: Trip) => Trip) => setSave((s) => ({ ...s, trips: { ...s.trips, [s.season]: f(s.trips[s.season] ?? startTrip(s.season)) } }));

  /** The trip as the setup screens' state: its roster, its Week and the Week's Headliner. */
  const setup: SetupState = {
    season,
    weekIndex: week.index,
    slots: trip.slots,
    reserves: trip.reserves,
    encounter: ladderAt(trip.week).encounter,
    gamePicks: trip.picks,
  };
  const setSetup = (s: SetupState) => update((t) => ({ ...t, slots: s.slots as Trip['slots'], reserves: s.reserves, picks: s.gamePicks as Trip['picks'] }));

  return {
    trip,
    full,
    weeks,
    week,
    /** A player's games in this Week. */
    gamesOf: (id: number) => playerGamesInWeek(full, week, id),
    update,
    setup,
    setSetup,
    /** Shows another season's trip, from Week 1 if it hasn't been started. The one on screen is kept. */
    openSeason: (s: string) => setSave((x) => ({ ...x, season: s })),
    rosterSetIn: (s: string) => !!save.trips[s]?.rosterSet,
    /** Starts this season's trip over. */
    restart: () => update(() => startTrip(season)),
  };
}
