import { useState } from 'react';
import { formView } from '../../../src/data/form';
import type { SeasonData, StatLine, Week } from '../../../src/data/types';
import { CLASS_INFO, encounterWords, enemyInfo, isEncounter, short, type Cls, type EnemyKind } from '../content';
import { encounterUI } from '../encounters/ui';
import { SETUP_CLASSES } from '../setup/buildWeek';
import { SeasonPicker, seasonLabel, weekRange } from '../setup/Setup';
import { legOf } from './ladder';
import {
  canAdvance,
  canPickup,
  caughtUp,
  gameKey,
  gamesLeft,
  headliner,
  playersLeft,
  rosterLocked,
  TEAM,
  usualLineup,
  weekOver,
  type NodeRef,
  type Result,
  type SeasonWeeks,
  type Trip,
} from './trip';

const encName = (id: string) => (isEncounter(id) ? encounterWords(id).name : id);
const pressureText = (p: string) => (p === 'hard' ? 'Hard' : 'Normal');

const HORDE_FOES: EnemyKind[] = ['ogre', 'shaman', 'cutthroat', 'hexer', 'sharpshooter'];

/** What an encounter is about: its line, its boss, and its foes and rules folded away. */
function EncounterCard(props: { id: string }) {
  if (!isEncounter(props.id)) return null;
  const id = props.id;
  const pick = encounterUI(id)!.pick;
  return (
    <div className="stack" style={{ gap: 6 }}>
      <span className="small muted">{pick.blurb}</span>
      <span className="small">{pick.boss()}</span>
      <details className="more">
        <summary>Foes and rules</summary>
        <div className="stack" style={{ gap: 6 }}>
          <span className="small">
            {HORDE_FOES.map((k) => (
              <span key={k} className="foe">
                {enemyInfo(k, id).icon} {short(enemyInfo(k, id).name)}
              </span>
            ))}
          </span>
          <span className="small muted">{pick.rules()}</span>
        </div>
      </details>
    </div>
  );
}

const day = (iso: string, add: number) => {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + add);
  return d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
};

/** The Road Trip's hub: this Week's Slate (Headliner, Pickup Games), the roster's games left, and the running totals. */
export function RoadTripScreen(props: {
  trip: Trip;
  full: SeasonData;
  weeks: SeasonWeeks;
  /** The season's week behind this Week. */
  week: Week;
  /** A player's games in this Week. */
  gamesOf: (playerId: number) => string[];
  onPlay: (ref: NodeRef) => void;
  onRoster: () => void;
  onNextWeek: () => void;
  onSeason: (season: string) => void;
  /** Starts this season over from Week 1. */
  onRestart: () => void;
  onTitle: () => void;
}) {
  const { trip, full, weeks } = props;
  const [confirm, setConfirm] = useState(false);
  const h = headliner(trip);
  const left = gamesLeft(trip, props.gamesOf);
  const pickup = canPickup(trip, props.gamesOf);
  const over = weekOver(trip, props.gamesOf);
  const advance = canAdvance(trip, props.gamesOf, weeks);
  const waiting = caughtUp(trip, weeks);
  const noGames = left === 0;
  const short = playersLeft(trip, props.gamesOf) < TEAM;
  const locked = rosterLocked(trip);
  const lineup = usualLineup(trip);
  const form = formView(full, props.week.index);
  const last = weeks.over && trip.week >= weeks.count;
  const name = (id: number) => full.players[id]?.name ?? `Player ${id}`;
  const season = seasonLabel(full.season);

  const totals = (
    <span className="row small" aria-label="Totals">
      <span className="chip ball">★ {trip.stars} stars</span>
      <span className="chip">🪙 {trip.gold} gold</span>
      <span className="chip">✦ {trip.pp} PP</span>
    </span>
  );

  if (trip.done) {
    return (
      <div className="wrap setup">
        <span className="eyebrow">Road Trip · {season}</span>
        <h1>The Road Trip is over</h1>
        <p className="small muted">
          {weeks.count} Weeks played: {trip.results.filter((r) => r.won).length} wins in {trip.results.length} games.
        </p>
        {totals}
        <SeasonPicker season={trip.season} onSeason={props.onSeason} />
        <ResultList results={trip.results} />
        <button className="btn big primary" onClick={props.onRestart}>
          Play {season} again
        </button>
        <button className="btn quiet" onClick={props.onTitle}>
          Back to the title
        </button>
      </div>
    );
  }

  return (
    <div className="wrap setup">
      <span className="eyebrow">
        Road Trip · {season} · {legOf(trip.week).name}
      </span>
      <h1>
        Week {trip.week} of {weeks.count}
      </h1>
      <p className="small muted">{weekRange(props.week)}. Each real game can power a hero once this Week.</p>
      {totals}
      <SeasonPicker season={trip.season} onSeason={props.onSeason} />

      <section className="panel">
        <span className="eyebrow">This Week’s Slate</span>
        {trip.owed.map((o, i) => (
          <div key={`${o.week}-${i}`} className="li" style={{ gridTemplateColumns: '1fr auto' }}>
            <span>
              <strong>Owed Headliner · {encName(o.encounter)}</strong>
              <br />
              <span className="small muted">
                {pressureText(o.pressure)} · carried over from Week {o.week}
              </span>
            </span>
            <button className="btn" disabled={noGames} onClick={() => props.onPlay({ kind: 'owed', index: i })}>
              Play
            </button>
          </div>
        ))}
        <div className="li" style={{ gridTemplateColumns: '1fr auto' }}>
          <span>
            <strong>Headliner · {encName(h.encounter)}</strong> {h.rivalry && <span className="chip ball">Rivalry Game</span>}
            <br />
            <span className="small muted">
              Pressure: {pressureText(h.pressure)}
              {trip.headlinerDone ? ' · won ✓' : ''}
            </span>
          </span>
          <button className="btn primary" disabled={trip.headlinerDone || noGames} onClick={() => props.onPlay({ kind: 'headliner' })}>
            {trip.headlinerDone ? 'Done' : 'Play'}
          </button>
        </div>
        {!trip.headlinerDone && <EncounterCard key={h.encounter} id={h.encounter} />}
        <div className="li" style={{ gridTemplateColumns: '1fr auto' }}>
          <span>
            <strong>Pickup Games</strong>
            <br />
            <span className="small muted">
              {pickup
                ? `${encName(h.encounter)} again, ${pressureText(h.pressure)}, for half the rewards. Games left: ${left}.`
                : trip.headlinerDone
                  ? 'No games left to spend.'
                  : 'Open after you win the Headliner, if anyone has a game left.'}
            </span>
          </span>
          <button className="btn" disabled={!pickup} onClick={() => props.onPlay({ kind: 'pickup' })}>
            Play
          </button>
        </div>
        {short && !trip.headlinerDone && (
          <p className="small err">
            {noGames
              ? 'Your roster has no games left this Week.'
              : 'Fewer than five of your players have a game left this Week. You can still play, but some heroes would sit out.'}{' '}
            {waiting || last ? '' : 'You can end the Week now: the Headliner carries over, so you can still win it later.'}
          </p>
        )}
      </section>

      <section className="panel">
        <span className="row" style={{ justifyContent: 'space-between' }}>
          <span className="eyebrow">
            Your roster · {left} game{left === 1 ? '' : 's'} left
          </span>
          <button className="btn small" onClick={props.onRoster}>
            {locked ? 'Change heroes' : 'Change roster'}
          </button>
        </span>
        <span className="small muted">
          {locked
            ? 'This is your roster for the whole season. When a hero’s player has no game, a reserve covers for them.'
            : 'You keep this roster all season. You can still change it until your first game ends.'}
        </span>
        <table className="bs rt" aria-label="Your roster">
          <thead>
            <tr>
              <th scope="col" className="hero">
                Hero
              </th>
              <th scope="col">Games left</th>
              {AVG_COLS.map((c) => (
                <th key={c.cap} scope="col">
                  {c.cap}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {SETUP_CLASSES.map((c) => {
              const id = lineup.slots[c];
              if (id === undefined) return null;
              return (
                <PlayerRow
                  key={c}
                  label={`${CLASS_INFO[c as Cls].icon} ${CLASS_INFO[c as Cls].name}`}
                  id={id}
                  name={name(id)}
                  trip={trip}
                  gamesOf={props.gamesOf}
                  avg={form.players[id]?.avg}
                />
              );
            })}
            {lineup.reserves.map((id) => (
              <PlayerRow key={id} label="Reserve" id={id} name={name(id)} trip={trip} gamesOf={props.gamesOf} avg={form.players[id]?.avg} />
            ))}
          </tbody>
        </table>
        <span className="small muted">
          Stats are each player’s per-game averages over their last 15 games (the same numbers that rated them in the draft), rounded to whole numbers.
        </span>
      </section>

      {trip.results.length > 0 && <ResultList results={trip.results.slice(-5).reverse()} title="Recent games" />}

      {waiting && over ? (
        <section className="panel">
          <h3>You’re caught up with the season</h3>
          <span className="small muted">
            Week {trip.week + 1} opens once its games have been played, around {day(props.week.end, 8)}. Your roster and totals stay as they are. Until then,
            you can play another season: each one keeps its own Road Trip.
          </span>
        </section>
      ) : (
        <>
          <button className="btn big primary" disabled={!advance} onClick={props.onNextWeek}>
            {last ? 'Finish the Road Trip' : over && !trip.headlinerDone ? 'End the Week (Headliner carries over) →' : `On to Week ${trip.week + 1} →`}
          </button>
          {!advance && <p className="small muted">Win the Headliner to end the Week, or run out of players with games left.</p>}
        </>
      )}
      <span className="row">
        <button className="btn quiet" onClick={props.onTitle}>
          Back to the title
        </button>
        {confirm ? (
          <button className="btn quiet err" onClick={props.onRestart}>
            Tap again: lose this trip and draft a new roster
          </button>
        ) : (
          <button className="btn quiet" onClick={() => setConfirm(true)}>
            Start {season} over
          </button>
        )}
      </span>
    </div>
  );
}

const AVG_COLS: { cap: string; key: 'pts' | 'reb' | 'ast' | 'stl' | 'blk' | 'fg3m' }[] = [
  { cap: 'PTS', key: 'pts' },
  { cap: 'REB', key: 'reb' },
  { cap: 'AST', key: 'ast' },
  { cap: 'STL', key: 'stl' },
  { cap: 'BLK', key: 'blk' },
  { cap: '3PM', key: 'fg3m' },
];

function PlayerRow(props: { label: string; id: number; name: string; trip: Trip; gamesOf: (id: number) => string[]; avg?: StatLine }) {
  const games = props.gamesOf(props.id);
  const open = games.filter((g) => !props.trip.used.includes(gameKey(props.id, g))).length;
  return (
    <tr>
      <td className="hero">
        <span className="cls">{props.label}</span>
        <b>{props.name}</b>
      </td>
      <td>
        <span className={`num ${open > 0 ? 'ok' : 'muted'}`}>
          {open}/{games.length}
        </span>
      </td>
      {AVG_COLS.map((c) => (
        <td key={c.cap}>{props.avg ? Math.round(props.avg[c.key]) : '–'}</td>
      ))}
    </tr>
  );
}

function ResultList(props: { results: Result[]; title?: string }) {
  return (
    <section className="panel">
      <span className="eyebrow">{props.title ?? 'Results'}</span>
      {props.results.map((r, i) => (
        <div key={i} className="li" style={{ gridTemplateColumns: '1fr auto' }}>
          <span className="small">
            Week {r.week} · {encName(r.encounter)} · {pressureText(r.pressure)}
            {r.node === 'pickup' ? ' · Pickup' : r.node === 'owed' ? ' · Owed' : ''}
          </span>
          <span className="small num">
            {r.won ? 'W' : 'L'} {r.margin > 0 ? '+' : ''}
            {r.margin} · {'★'.repeat(r.stars) || '–'}
          </span>
        </div>
      ))}
    </section>
  );
}

/** The result card on the final screen of a Road Trip game. */
export function TripResultCard(props: { result: Result; onBack: () => void }) {
  const r = props.result;
  return (
    <div className="panel firstgame">
      <span className="eyebrow">
        Road Trip · Week {r.week} · {r.node === 'pickup' ? 'Pickup Game' : r.node === 'owed' ? 'Owed Headliner' : 'Headliner'}
      </span>
      <h2>{r.won ? `A win by ${r.margin}` : 'A loss. The run goes on.'}</h2>
      <span className="row small">
        <span className="chip ball">{'★'.repeat(r.stars) || 'No stars'}</span>
        <span className="chip">+{r.gold} gold</span>
        <span className="chip">+{r.pp} PP</span>
      </span>
      <span className="small muted">
        Stars: a win, a win by 10 or more, and no hero taken down.
        {!r.won && r.node !== 'pickup' ? ' You can retry with the games you have left.' : ''}
      </span>
      <button className="btn primary big" onClick={props.onBack}>
        Back to the Road Trip
      </button>
    </div>
  );
}
