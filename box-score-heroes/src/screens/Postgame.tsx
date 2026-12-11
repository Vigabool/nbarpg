import { useState, type ReactNode } from 'react';
import { CLASS_INFO, CLASSES, minionWord, type Cls, type Play } from '../content';
import { type Adjustment, type Game } from '../engine';
import { encounterUI } from '../encounters/ui';
import { destroyedText } from '../encounters';
import { detailText, recapText, type LogEntry, type LogMeta } from '../log';
import { chainText, lastName } from './shared';
import { PLAYTEST } from '../save';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// Halftime and the final screen, with the box score and the game's log.

function BoxScore(props: { game: Game; names: Record<string, string> }) {
  const g = props.game;
  const ownRows = encounterUI(g.encounter)?.boxRows?.(g);
  const [tab, setTab] = useState<'team' | 'heroes' | 'plays'>('team');
  const plays = Object.entries(g.stats.plays);
  const nameOf = (id: string) => props.names[id] ?? (id.startsWith('iso-') ? `Iso: ${CLASS_INFO[id.slice(4) as Cls].name}` : id);
  return (
    <div className="panel">
      <div className="tabs" role="tablist">
        {(['team', 'heroes', 'plays'] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>
            {t === 'team' ? 'Team' : t === 'heroes' ? 'Heroes' : 'Plays'}
          </button>
        ))}
      </div>
      <div className="tablewrap">
        {tab === 'team' && (
          <table>
            <thead>
              <tr>
                <th>Points from</th>
                <th>Heroes</th>
                <th>Horde</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Shots / open hits</td>
                <td>{g.stats.party.shots}</td>
                <td>{g.stats.horde.hits}</td>
              </tr>
              <tr>
                <td>Takedowns</td>
                <td>{g.stats.party.takedowns}</td>
                <td>{g.stats.horde.takedowns}</td>
              </tr>
              <tr>
                <td>{encounterUI(g.encounter)?.objectivesLabel ?? 'Objectives'}</td>
                <td>{g.stats.party.objectives}</td>
                <td>{g.stats.horde.objective}</td>
              </tr>
              <tr>
                <td>Points off turnovers</td>
                <td>—</td>
                <td>{g.stats.horde.turnovers}</td>
              </tr>
              {(ownRows ?? []).map(([k, v]) => (
                <tr key={k}>
                  <td>{k}</td>
                  <td>—</td>
                  <td>{v}</td>
                </tr>
              ))}
              <tr>
                <th>Total</th>
                <th>{g.score.party}</th>
                <th>{g.score.horde}</th>
              </tr>
            </tbody>
          </table>
        )}
        {tab === 'heroes' && (
          <table>
            <thead>
              <tr>
                <th>Hero</th>
                <th>Pts</th>
                <th>Ast</th>
                <th>Stops</th>
                <th>Touches</th>
                <th>Dmg</th>
              </tr>
            </thead>
            <tbody>
              {CLASSES.map((c) => {
                const s = g.stats.heroes[c];
                const h = g.heroes[c];
                return (
                  <tr key={c}>
                    <td>
                      {CLASS_INFO[c].icon} {lastName(h.player)}
                    </td>
                    <td>{s.pts}</td>
                    <td>{s.ast}</td>
                    <td>{s.stops}</td>
                    <td>
                      {s.touches}/{h.touchesMax}
                    </td>
                    <td>{s.dmg}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        {tab === 'plays' && (
          <table>
            <thead>
              <tr>
                <th>Play</th>
                <th>Calls</th>
                <th>Pts</th>
                <th>Per call</th>
              </tr>
            </thead>
            <tbody>
              {plays.length ? (
                plays.map(([id, s]) => (
                  <tr key={id}>
                    <td>{nameOf(id)}</td>
                    <td>{s.calls}</td>
                    <td>{s.pts}</td>
                    <td>{(s.pts / Math.max(1, s.calls)).toFixed(1)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4}>No plays called yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export function Halftime(props: {
  game: Game;
  log: LogEntry[];
  live: boolean;
  adjustment: Adjustment;
  playbook: Play[];
  library: Play[];
  changesLeft: number;
  onSwap: (slot: number, id: string) => void;
  onEdit: (slot: number) => void;
  onStart: () => void;
}) {
  const g = props.game;
  const a = props.adjustment;
  const ownHalf = encounterUI(g.encounter)?.halftime?.(g);
  const inBook = new Set(props.playbook.map((p) => p.id));
  // Suggestions: plays that dodge the adjustment.
  const suggestions = props.library.filter((p) => {
    if (inBook.has(p.id)) return false;
    if (a.id === 'allHands' || a.id === 'lead') return p.tags.some((t) => t.includes('ram') || t.includes('swarm'));
    return true;
  });
  const weakest = (() => {
    if (a.id === 'scout') return props.playbook.findIndex((p) => p.id === a.playId);
    const pts = props.playbook.map((p) => g.stats.plays[p.id]?.pts ?? 0);
    return pts.indexOf(Math.min(...pts));
  })();
  const arrivals = g.enemies.filter((e) => e.quarter === 3 && e.kind !== 'minion' && !e.arrived);
  // Named Champions one by one; identical unnamed arrivals counted ("3 Wolf Riders").
  const arrivalNames: string[] = [];
  const unnamed = new Map<string, number>();
  for (const e of arrivals) {
    if (e.player) arrivalNames.push(`the ${e.name} (${e.player})`);
    else unnamed.set(e.name, (unnamed.get(e.name) ?? 0) + 1);
  }
  for (const [name, n] of unnamed) arrivalNames.push(n > 1 ? `${n} ${name}s` : `the ${name}`);
  return (
    <div className="wrap">
      <span className="eyebrow">Halftime</span>
      <LineScore game={g} log={props.log} />
      <h2>{g.score.party === g.score.horde ? 'All square at the half.' : g.score.party > g.score.horde ? 'Heroes lead.' : 'Horde leads.'}</h2>
      <BoxScore game={g} names={{ ...Object.fromEntries(props.library.map((p) => [p.id, p.name])), live: 'Live possessions' }} />
      <div className="panel adj">
        <span className="eyebrow" style={{ color: 'var(--horde)' }}>
          The horde adjusts
        </span>
        <h3>{a.name}</h3>
        <p>{a.text}</p>
      </div>
      {!props.live && (
        <>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <h2>Your adjustments</h2>
            <span className="small">{props.changesLeft} of 2 changes left</span>
          </div>
          {suggestions[0] && weakest >= 0 && props.changesLeft > 0 && (
            <div className="panel">
              <span className="eyebrow">Suggested</span>
              <p>
                Swap <strong>{props.playbook[weakest].name}</strong> for <strong>{suggestions[0].name}</strong>: {suggestions[0].blurb}
              </p>
              <button className="btn" onClick={() => props.onSwap(weakest, suggestions[0].id)}>
                Make this swap
              </button>
            </div>
          )}
          {props.playbook.map((p, i) => (
            <div className="panel" key={i}>
              <div className="slot">
                <div className="stack" style={{ gap: 3, minWidth: 0 }}>
                  <h3>{p.name}</h3>
                  <span className="small">{chainText(p)}</span>
                  <span className="small muted num">
                    {g.stats.plays[p.id]?.calls ?? 0} calls, {g.stats.plays[p.id]?.pts ?? 0} pts
                  </span>
                </div>
                <div className="stack">
                  <select
                    id={`swap-${i}`}
                    aria-label={`Swap ${p.name}`}
                    disabled={props.changesLeft <= 0}
                    value={p.id}
                    onChange={(e) => props.onSwap(i, e.target.value)}
                    style={{ maxWidth: 150, padding: 6, borderRadius: 6 }}
                  >
                    {props.library
                      .filter((x) => x.id === p.id || !inBook.has(x.id))
                      .map((x) => (
                        <option key={x.id} value={x.id}>
                          {x.name}
                        </option>
                      ))}
                  </select>
                  <button className="btn quiet" disabled={props.changesLeft <= 0} onClick={() => props.onEdit(i)}>
                    Edit
                  </button>
                </div>
              </div>
            </div>
          ))}
        </>
      )}
      <div className="panel">
        <span className="eyebrow">Locker room</span>
        <p className="small">Fallen heroes return at half HP; everyone else heals 25% of their max. Touches don’t reset.</p>
        <span className="eyebrow">Second half</span>
        <p className="small">
          {encounterUI(g.encounter)?.halftimeLead?.(g) ??
            `Q3 brings ${[...arrivalNames, `${g.enemies.filter((e) => e.kind === 'minion' && e.quarter === 3).length} more ${minionWord(g.encounter)}`].join(', ')}.`}
          {ownHalf}
        </p>
      </div>
      <button className="btn primary big" onClick={props.onStart}>
        {props.live ? 'Start the second half' : props.changesLeft === 2 ? 'Keep the game plan' : 'Start the second half'}
      </button>
    </div>
  );
}

/** The game's log as text: a header (encounter, difficulty, score, seconds per possession) and every possession so far. */
/** The log so far: the recap for people, or every beat for tuning, with a copy button. */
export function LogView(props: { log: LogEntry[]; meta: LogMeta }) {
  const [copied, setCopied] = useState('');
  const [view, setView] = useState<'recap' | 'detail'>('recap');
  const text = view === 'recap' ? recapText(props.log, props.meta) : detailText(props.log, props.meta);
  return (
    <div className="panel">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <span className="eyebrow">Play log</span>
        <button
          className="btn"
          onClick={() => {
            navigator.clipboard
              ?.writeText(text)
              .then(() => setCopied(view === 'recap' ? 'Recap copied' : 'Detail copied'))
              .catch(() => setCopied('Copy failed: select the text below'));
          }}
        >
          Copy {view === 'recap' ? 'recap' : 'detail'}
        </button>
      </div>
      <div className="tabs" role="tablist">
        {(['recap', 'detail'] as const).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={view === t}
            onClick={() => {
              setView(t);
              setCopied('');
            }}
          >
            {t === 'recap' ? 'Recap' : 'Every beat'}
          </button>
        ))}
      </div>
      <span className="small muted">
        {view === 'recap' ? '▶ your play · ◀ the horde’s turn. Share this one.' : 'Every beat of every possession: paste this one when you report a playtest.'}
      </span>
      {copied && <span className="small">{copied}</span>}
      <pre className="logbox">{props.log.length ? text : 'No possessions yet.'}</pre>
    </div>
  );
}

/** Points each side scored in each quarter (3 possessions), from the log's running score; the last quarter played takes the rest (a clear bonus). */
export function quarterScores(g: Game, log: LogEntry[]): { party: (number | null)[]; horde: (number | null)[] } {
  const cum = new Map<number, { party: number; horde: number }>();
  for (const e of log) if (!e.undone) cum.set(e.n, e.score);
  const out = { party: [] as (number | null)[], horde: [] as (number | null)[] };
  let prev = { party: 0, horde: 0 };
  for (let q = 0; q < 4; q++) {
    const start = q * 3;
    if (g.possession <= start) {
      out.party.push(null);
      out.horde.push(null);
      continue;
    }
    const lastQ = g.possession <= start + 3;
    const end = lastQ ? g.score : (cum.get(start + 3) ?? g.score);
    out.party.push(end.party - prev.party);
    out.horde.push(end.horde - prev.horde);
    prev = end;
  }
  return out;
}

/** The best of the night: whoever led in points, assists and stops (up to three heroes), the leading cell in each column shaded. */
function Leaders(props: { game: Game }) {
  const g = props.game;
  const cols = [
    ['PTS', 'pts'],
    ['AST', 'ast'],
    ['STOPS', 'stops'],
  ] as const;
  const val = (c: Cls, k: 'pts' | 'ast' | 'stops') => g.stats.heroes[c][k];
  const top = Object.fromEntries(cols.map(([, k]) => [k, Math.max(...CLASSES.map((c) => val(c, k)))])) as Record<'pts' | 'ast' | 'stops', number>;
  const leaders = (cols.map(([, k]) => CLASSES.find((c) => top[k] > 0 && val(c, k) === top[k])).filter(Boolean) as Cls[]).filter(
    (c, i, a) => a.indexOf(c) === i,
  );
  for (const c of [...CLASSES].sort((a, b) => val(b, 'pts') - val(a, 'pts'))) if (leaders.length < 3 && !leaders.includes(c)) leaders.push(c);
  leaders.sort((a, b) => val(b, 'pts') - val(a, 'pts'));
  return (
    <div className="panel">
      <table className="leaders">
        <thead>
          <tr>
            <th scope="col">Game leaders</th>
            {cols.map(([cap]) => (
              <th key={cap} scope="col">
                {cap}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {leaders.map((c) => (
            <tr key={c}>
              <th scope="row">
                <small>{CLASS_INFO[c].name}</small>
                {lastName(g.heroes[c].player)}
              </th>
              {cols.map(([cap, k]) => (
                <td key={cap} className={top[k] > 0 && val(c, k) === top[k] ? 'top' : ''}>
                  {val(c, k)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The final score as a broadcast line score: a row a side, a column a quarter, the total lit. */
function LineScore(props: { game: Game; log: LogEntry[] }) {
  const g = props.game;
  const q = quarterScores(g, props.log);
  const rows = [
    ['Heroes', q.party, g.score.party],
    ['Horde', q.horde, g.score.horde],
  ] as const;
  return (
    <table className="linescore" aria-label={`Final score: Heroes ${g.score.party}, Horde ${g.score.horde}`}>
      <thead>
        <tr>
          <th scope="col">Team</th>
          {['Q1', 'Q2', 'Q3', 'Q4', 'T'].map((c) => (
            <th key={c} scope="col">
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, qs, total]) => (
          <tr key={name} className={total === Math.max(g.score.party, g.score.horde) && g.score.party !== g.score.horde ? 'win' : ''}>
            <th scope="row">{name}</th>
            {qs.map((v, i) => (
              <td key={i}>{v ?? '–'}</td>
            ))}
            <td className="tot">{total}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function Final(props: {
  game: Game;
  log: LogEntry[];
  playbook: string[];
  names: Record<string, string>;
  onAgain: () => void;
  onTitle: () => void;
  /** The Practice game just ended: point to the real thing. */
  practice?: boolean;
  onBuild?: () => void;
  /** A Road Trip game: its result card replaces the play-again buttons. */
  tripCard?: ReactNode;
}) {
  const g = props.game;
  const won = g.score.party > g.score.horde;
  const avg = props.log.length ? props.log.reduce((s, x) => s + x.secs, 0) / props.log.length : 0;
  const OwnEnd = encounterUI(g.encounter)?.EndNotes;
  return (
    <div className="wrap">
      <span className="eyebrow">
        {g.mercy ? `Final · ${destroyedText(g.encounter).what} after ${g.possession} of 12` : (encounterUI(g.encounter)?.finalEyebrow?.(g) ?? 'Final')}
      </span>
      <LineScore game={g} log={props.log} />
      <h2>
        {g.score.party === g.score.horde
          ? 'A tie at the buzzer.'
          : (encounterUI(g.encounter)?.headline?.(g, won) ?? (won ? 'The heroes win.' : 'The horde wins.'))}
      </h2>
      {g.mercy && (
        <p>
          {cap(destroyedText(g.encounter).what)}: {destroyedText(g.encounter).why}. +{g.clearBonus ?? 0} ({g.tuning.clearBonus} for each possession left, at
          least one), and the game ends there.
        </p>
      )}
      {OwnEnd && <OwnEnd game={g} />}
      {props.tripCard}
      {!PLAYTEST && <p className="muted">{`Average ${avg.toFixed(1)} seconds per possession (target: about 20). `}</p>}
      {props.practice && props.onBuild && (
        <div className="panel firstgame">
          <span className="eyebrow">Practice done</span>
          <h2>Ready for a real week?</h2>
          <span className="small muted">
            Build a roster of five NBA players: their real games this week become your heroes’ nights. Then pick an encounter. The full Goblin Raid adds more
            Sappers, Wolf Riders at halftime and more; the Crypt and the Dragon’s Lair each have their own objective. Tap ? in a game whenever you need it.
          </span>
          <button className="btn primary big" onClick={props.onBuild}>
            Build your roster
          </button>
        </div>
      )}
      <Leaders game={g} />
      <BoxScore game={g} names={props.names} />
      <LogView log={props.log} meta={{ game: g, final: true, playbook: props.playbook, practice: props.practice }} />
      {!props.tripCard && (
        <>
          <button className={`btn big ${props.practice ? '' : 'primary'}`} onClick={props.onAgain}>
            {props.practice ? 'Practice again' : 'Play again'}
          </button>
          <button className="btn quiet" onClick={props.onTitle}>
            Back to the title
          </button>
        </>
      )}
    </div>
  );
}
