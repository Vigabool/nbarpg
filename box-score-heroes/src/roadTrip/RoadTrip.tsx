import { useState } from 'react';
import type { SeasonData } from '../../../src/data/types';
import { CLASS_INFO, encounterWords, isEncounter, type Cls } from '../content';
import { SETUP_CLASSES } from '../setup/buildWeek';
import { legOf } from './ladder';
import { canAdvance, canPickup, gameKey, gamesLeft, headliner, totalWeeks, type NodeRef, type Result, type Trip } from './trip';

const encName = (id: string) => (isEncounter(id) ? encounterWords(id).name : id);
const pressureText = (p: string) => (p === 'hard' ? 'Hard' : 'Normal');

/** The Road Trip's hub: this Week's Slate (Headliner, Pickup Games), the roster's games left, and the running totals. */
export function RoadTripScreen(props: {
  trip: Trip;
  full: SeasonData;
  /** A player's games in this Week. */
  gamesOf: (playerId: number) => string[];
  /** "Nov 3–9" for this Week. */
  range: string;
  onPlay: (ref: NodeRef) => void;
  onRoster: () => void;
  onNextWeek: () => void;
  onAbandon: () => void;
  onTitle: () => void;
}) {
  const { trip, full } = props;
  const [confirm, setConfirm] = useState(false);
  const h = headliner(trip);
  const leg = legOf(trip.week);
  const left = gamesLeft(trip, props.gamesOf);
  const pickup = canPickup(trip, props.gamesOf);
  const rosterReady = SETUP_CLASSES.every((c) => trip.slots[c] !== undefined);
  const advance = rosterReady && canAdvance(trip, props.gamesOf);
  const noGames = rosterReady && left === 0;
  const last = trip.week >= totalWeeks(trip);
  const name = (id: number) => full.players[id]?.name ?? `Player ${id}`;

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
        <span className="eyebrow">Road Trip · Classic {full.season.replace('-', '–')}</span>
        <h1>The Road Trip is over</h1>
        <p className="small muted">
          {totalWeeks(trip)} Weeks played: {trip.results.filter((r) => r.won).length} wins in {trip.results.length} games.
        </p>
        {totals}
        <ResultList results={trip.results} />
        <button className="btn big primary" onClick={props.onAbandon}>
          Start a new Road Trip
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
        Road Trip · Classic {full.season.replace('-', '–')} · {leg.name}
      </span>
      <h1>
        Week {trip.week} of {totalWeeks(trip)}
      </h1>
      <p className="small muted">{props.range}. Each real game can power a hero once this Week.</p>
      {totals}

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
        {noGames && !trip.headlinerDone && <p className="small err">No games left this Week. The Headliner carries over to next Week.</p>}
      </section>

      <section className="panel">
        <span className="row" style={{ justifyContent: 'space-between' }}>
          <span className="eyebrow">Your roster · {left} games left</span>
          <button className="btn small" onClick={props.onRoster}>
            {rosterReady ? 'Change roster' : 'Build roster'}
          </button>
        </span>
        {!rosterReady && <p className="small muted">Sign five players to play. Your roster stays with you for the whole trip.</p>}
        {SETUP_CLASSES.map((c) => {
          const id = trip.slots[c];
          if (id === undefined) return null;
          return (
            <PlayerRow
              key={c}
              label={`${CLASS_INFO[c as Cls].icon} ${CLASS_INFO[c as Cls].name}`}
              id={id}
              name={name(id)}
              trip={trip}
              gamesOf={props.gamesOf}
            />
          );
        })}
        {trip.reserves.map((id) => (
          <PlayerRow key={id} label="Reserve" id={id} name={name(id)} trip={trip} gamesOf={props.gamesOf} />
        ))}
      </section>

      {trip.results.length > 0 && <ResultList results={trip.results.slice(-5).reverse()} title="Recent games" />}

      <button className="btn big primary" disabled={!advance} onClick={props.onNextWeek}>
        {last
          ? 'Finish the Road Trip'
          : trip.headlinerDone || !rosterReady
            ? 'Next Week →'
            : left === 0
              ? 'End the Week (Headliner carries over) →'
              : 'Next Week →'}
      </button>
      {!advance && (
        <p className="small muted">{rosterReady ? 'Win the Headliner, or spend every game, to end the Week.' : 'Build your roster to play the Week.'}</p>
      )}
      <span className="row">
        <button className="btn quiet" onClick={props.onTitle}>
          Back to the title
        </button>
        {confirm ? (
          <button
            className="btn quiet err"
            onClick={() => {
              setConfirm(false);
              props.onAbandon();
            }}
          >
            Tap again: abandon this trip
          </button>
        ) : (
          <button className="btn quiet" onClick={() => setConfirm(true)}>
            Abandon trip
          </button>
        )}
      </span>
    </div>
  );
}

function PlayerRow(props: { label: string; id: number; name: string; trip: Trip; gamesOf: (id: number) => string[] }) {
  const games = props.gamesOf(props.id);
  const open = games.filter((g) => !props.trip.used.includes(gameKey(props.id, g))).length;
  return (
    <div className="li" style={{ gridTemplateColumns: '1fr auto' }}>
      <span>
        <span className="small muted">{props.label}</span> · {props.name}
      </span>
      <span className={`chip ${open > 0 ? 'open' : ''}`}>
        {open} of {games.length} game{games.length === 1 ? '' : 's'}
      </span>
    </div>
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
