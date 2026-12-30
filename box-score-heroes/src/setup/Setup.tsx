/**
 * The Road Trip's setup flow: Build your roster, Assign your heroes, Pick games. The trip fixes the season's week and
 * the encounter (../roadTrip); these screens read the rest of what they need about it from TripContext.
 * The rules come from the shared code in src/ (salaries, season tiers, auto-draft, the horde each
 * game brings); what each choice means is shown in play-calling terms (game tier, touches,
 * defense, the Champions and goblins the horde gets).
 */
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { CURRENT_SEASON, SAMPLE_SEASON, SEASONS } from 'virtual:seasons';
import { decodeSeason, type CompactSeason } from '../../../src/data/format';
import { formView } from '../../../src/data/form';
import type { SeasonData, StatLine } from '../../../src/data/types';
import { DRAFT_MODES } from '../../../src/app/autoDraft';
import { eligiblePlayers } from '../../../src/engine/calibration';
import { computeRating, computeSalary, seasonTier } from '../../../src/engine/rating';
import { playerGamesInWeek } from '../../../src/engine/week';
import { playerLine } from '../../../src/engine/horde';
import { teamName } from '../../../src/data/teams';
import { rules, tierIndex, type HeroClass } from '../../../src/rules';
import { CLASS_INFO, DEFAULT_ENCOUNTER, MOVES, short, enemyInfo, isEncounter, type Cls, type Encounter } from '../content';
import { encounterUI } from '../encounters/ui';
import { weekHorde, type HordeChampion } from './horde';
import { Rich } from '../terms';
import { OFFENSE_STAT, offenseRows } from '../statLink';
import type { SeasonWeeks } from '../roadTrip/trip';
import { minionsFrom, mostTouches, openGames, smartPicks, smartWhy, type PickReason } from './picks';
import { ClassPower } from './ClassPower';
import { everyHeroPlays, seasonDraft, suggestHeroes } from './auto';
import { SETUP_CLASSES, defRating, defTierOf, heroFromGame, teamOf, touchesOf } from './buildWeek';

export { CURRENT_SEASON, SAMPLE_SEASON };
/** The seasons a roster can be built in, newest first: the live season, then replays. */
export const SEASON_INFO = SEASONS.map(({ raw: _raw, ...info }) => info);
const seasonCache = new Map<string, SeasonData>();
/** A bundled season's games, decoded on first use. */
export function seasonData(season: string): SeasonData {
  let data = seasonCache.get(season);
  if (!data) {
    const s = SEASONS.find((x) => x.season === season);
    if (!s) throw new Error(`Season ${season} isn't bundled`);
    data = decodeSeason(JSON.parse(s.raw) as CompactSeason);
    seasonCache.set(season, data);
  }
  return data;
}
/** A regular season's games: a live season with all of them has no week left to come. */
const SEASON_GAMES = 1230;
/** How many weeks of a season can be played now, and whether that is the whole season. */
export function seasonWeeks(season: string): SeasonWeeks {
  const data = seasonData(season);
  const live = SEASONS.find((s) => s.season === season)?.live;
  return { count: data.weeks.filter((w) => w.gameIds.length > 0).length, over: !live || Object.keys(data.games).length >= SEASON_GAMES };
}

/** What the setup screens need to know about the Road Trip they work for. */
export interface TripView {
  /** The (player, game) pairs already spent this Week (`playerId:gameId`): they can't be picked again. */
  spent: ReadonlySet<string>;
  week: number;
  /** A game on the Slate is being set up (otherwise the roster is only being edited). */
  node: boolean;
  /** There is a saved roster: the hub is behind these screens. */
  saved: boolean;
  /** The roster is set for the season: only the heroes and their games can change. */
  locked: boolean;
  /** The usual heroes, when someone covers for one of them this Week. */
  usual?: Partial<Record<string, number>>;
  onSeason: (season: string) => void;
}
export const TripContext = createContext<TripView>({ spent: new Set(), week: 1, node: false, saved: false, locked: false, onSeason: () => undefined });
/** A player's games still open: this week's, minus any the Road Trip has spent. */
function useOpenGames(full: SeasonData, week: Parameters<typeof playerGamesInWeek>[1]) {
  const { spent } = useContext(TripContext);
  return (id: number) => openGames(full, week, id, spent);
}

export type SetupStep = 'roster' | 'assign' | 'games';
/** The player's choices. The five hero slots are also the week's assignments; the rest of the roster are reserves. */
export interface SetupState {
  season: string;
  weekIndex: number;
  slots: Partial<Record<HeroClass, number>>;
  reserves: number[];
  encounter: string;
  gamePicks: Partial<Record<HeroClass, string>>;
}
const RESERVES = rules.salary.rosterSize - rules.salary.heroSlots;
const CAP = rules.salary.cap;
const tierLabel = (t: string) => t[0].toUpperCase() + t.slice(1);
const roster = (s: SetupState) => [...SETUP_CLASSES.map((c) => s.slots[c]).filter((x): x is number => x !== undefined), ...s.reserves];

function TierChip(props: { t: string; prefix?: string }) {
  return (
    <span className={`tier ${props.t}`}>
      {props.prefix ? `${props.prefix} ` : ''}
      {tierLabel(props.t)}
    </span>
  );
}
const statText = (l: StatLine) =>
  `${l.pts} PTS · ${l.reb} REB · ${l.ast} AST${l.stl ? ` · ${l.stl} STL` : ''}${l.blk ? ` · ${l.blk} BLK` : ''}${l.fg3m ? ` · ${l.fg3m} 3PM` : ''} · ${l.min} MIN`;
const shortDate = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
/** A game's result for a player's team, no team names: “W 118–104”. */
function resultText(data: SeasonData, gid: string, pid: number): string {
  const g = data.games[gid];
  const own = playerLine(data, gid, pid)!.team;
  const sum = (t: boolean) => g.lines.filter((x) => (x.team === own) === t).reduce((n, x) => n + x.pts, 0);
  const [a, b] = [sum(true), sum(false)];
  return `${a > b ? 'W' : 'L'} ${a}–${b}`;
}
/** Another game, as Smart pick's reason names it: “Tue, Dec 2 · L 99–107”. */
const awayText = (data: SeasonData, pid: number, gid: string) => `${shortDate(data.games[gid].date)} · ${resultText(data, gid, pid)}`;
/** "2026-27" → "2026–27". */
export const seasonLabel = (season: string) => season.replace('-', '–');
/** For a live season: how fresh its games are, and when the next week arrives. */
export function liveNote(season: string): string | null {
  const s = SEASON_INFO.find((x) => x.season === season);
  if (!s?.live || !s.throughDate) return null;
  return `Live season: real games through ${shortDate(s.throughDate)}. A new week arrives each Monday once it’s been played.`;
}
/** A week's dates: “Nov 3–Nov 9”. */
export const weekRange = (w: { start: string; end: string }) =>
  `${new Date(`${w.start}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}–${new Date(`${w.end}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;

/** The Road Trip's season: each one starts at its first week and keeps its own trip. */
export function SeasonPicker(props: { season: string; onSeason: (season: string) => void }) {
  if (SEASON_INFO.length < 2) return null;
  return (
    <label className="row small">
      <span className="eyebrow">Season</span>
      <select className="input" value={props.season} onChange={(e) => props.onSeason(e.target.value)} aria-label="Season">
        {SEASON_INFO.map((s) => (
          <option key={s.season} value={s.season}>
            {seasonLabel(s.season)}
            {s.live ? ' · live' : ' · full season'}
          </option>
        ))}
      </select>
    </label>
  );
}

function Footer(props: { back?: { label: string; onClick: () => void }; status: ReactNode; next: { label: string; onClick: () => void; disabled?: boolean } }) {
  return (
    <div className="sheet setupbar">
      <div className="sheet-inner">
        <span className="small muted setupstatus">{props.status}</span>
        <div className="row" style={{ flexWrap: 'nowrap' }}>
          {props.back && (
            <button className="btn" onClick={props.back.onClick}>
              ← {props.back.label}
            </button>
          )}
          <button className="btn primary setupnext" disabled={props.next.disabled} onClick={props.next.onClick}>
            {props.next.label} →
          </button>
        </div>
      </div>
    </div>
  );
}

const STEPS: [SetupStep, string][] = [
  ['roster', 'Roster'],
  ['assign', 'Heroes'],
  ['games', 'Games'],
];

/** Where the player is in setup. Sticks to the top; done steps can be tapped to go back. */
function Steps(props: { step: SetupStep; onGo: (s: SetupStep) => void }) {
  const { locked } = useContext(TripContext);
  // A roster kept for the season isn't a step of setting up a game.
  const steps = STEPS.filter(([s]) => !locked || s !== 'roster');
  const at = steps.findIndex(([s]) => s === props.step);
  return (
    <nav className="setupsteps" aria-label={`Step ${at + 1} of ${steps.length}`}>
      {steps.map(([s, label], i) => (
        <button
          key={s}
          className={i === at ? 'on' : i < at ? 'done' : ''}
          disabled={i >= at}
          aria-current={i === at ? 'step' : undefined}
          title={i < at ? `Back to ${label}` : undefined}
          onClick={() => props.onGo(s)}
        >
          {i < at ? '✓ ' : ''}
          {label}
        </button>
      ))}
    </nav>
  );
}

/** Every hero has a player with a game left to play this week: the Heroes screen has nothing to add. */
export function skipsAssign(state: SetupState, spent?: ReadonlySet<string>): boolean {
  // The same rule the simulators' rosters follow (autoSetup in ./auto).
  return everyHeroPlays(seasonData(state.season), state.weekIndex, state.slots, spent);
}

/** Fills in a Smart pick for every hero who plays but has no game picked, so Pick games opens ready. Picks already made stay. */
export function withSmartPicks(state: SetupState, spent?: ReadonlySet<string>): SetupState {
  const full = seasonData(state.season);
  const week = full.weeks.find((w) => w.index === state.weekIndex);
  if (!week) return state;
  const missing = SETUP_CLASSES.filter((c) => {
    const id = state.slots[c];
    if (id === undefined) return false;
    const games = openGames(full, week, id, spent);
    return games.length > 0 && !games.includes(state.gamePicks[c] ?? '');
  });
  if (!missing.length) return state;
  const smart = smartPicks(full, state.weekIndex, state.slots, undefined, state.encounter, spent);
  const gamePicks = { ...state.gamePicks };
  for (const c of missing) if (smart[c]) gamePicks[c] = smart[c];
  return { ...state, gamePicks };
}

// ---------- Build your roster ----------

// ---------- Hero classes (the start screen's class buttons) ----------

const MOVE_KIND: Record<string, string> = { enabler: 'Enabler', finisher: 'Finisher', signature: 'Signature', legendary: 'Legendary' };
/** Five hero buttons; tapping one shows what the class does and which box-score stats power it. */
function ClassGuide() {
  const [open, setOpen] = useState<Cls | null>(null);
  const c = open;
  const info = c ? CLASS_INFO[c] : null;
  return (
    <div className="stack" style={{ gap: 8 }}>
      <div className="classchips" role="group" aria-label="Hero classes">
        {SETUP_CLASSES.map((k) => (
          <button
            key={k}
            className={`classchip herobtn ${open === k ? 'elite' : 'good'}`}
            aria-pressed={open === k}
            onClick={() => setOpen(open === k ? null : (k as Cls))}
          >
            <span className="heroicon">{CLASS_INFO[k as Cls].icon}</span>
            {CLASS_INFO[k as Cls].name}
          </button>
        ))}
      </div>
      {c && info ? (
        <div className="panel">
          <h3>
            {info.icon} {info.name}{' '}
            <span className="small muted">
              · {info.role} · {info.hp} health points (HP)
            </span>
          </h3>
          <ClassPower key={c} cls={c} />
          <span className="eyebrow">Moves</span>
          {MOVES.filter((m) => m.cls === c).map((m) => (
            <span key={m.id} className="small">
              <strong>{m.name}</strong>{' '}
              <span className="muted">
                · {MOVE_KIND[m.kind]} · {m.action}
              </span>
            </span>
          ))}
          <span className="small muted">
            A Signature move needs a double-double: 10 or more in two of points, rebounds, assists, steals and blocks. A Legendary move needs a triple-double:
            10 or more in three of them.
          </span>
        </div>
      ) : (
        <span className="small muted">Tap a hero to see what powers them.</span>
      )}
    </div>
  );
}

type Sort = 'salary' | 'salary-asc' | 'name';
/** What the list is signing for: a hero slot, a reserve, or nothing (browsing). */
type Target = HeroClass | 'reserve';
const SHORT_TIER: Record<string, string> = { cold: 'Cold', average: 'Avg', good: 'Good', great: 'Great', elite: 'Elite' };

/** The next empty spot: the first empty hero slot, then reserves. */
function nextTarget(slots: SetupState['slots'], reserves: number[]): Target | null {
  const c = SETUP_CLASSES.find((k) => slots[k] === undefined);
  if (c) return c;
  return reserves.length < RESERVES ? 'reserve' : null;
}

export function RosterScreen(props: {
  state: SetupState;
  onChange: (s: SetupState) => void;
  onNext: () => void;
  onBack: () => void;
  onGo: (s: SetupStep) => void;
}) {
  const { state } = props;
  const trip = useContext(TripContext);
  const full = seasonData(state.season);
  const data = formView(full, state.weekIndex);
  const week = full.weeks.find((w) => w.index === state.weekIndex)!;
  const gamesIn = useOpenGames(full, week);
  const [query, setQuery] = useState('');
  const [team, setTeam] = useState('');
  const [sort, setSort] = useState<Sort>('salary');
  const [filters, setFilters] = useState(false);
  const [details, setDetails] = useState(false);
  /** The first screen's season picker, opened again from Details on a roster that already has players. */
  const [seasonScreen, setSeasonScreen] = useState(false);
  const [picking, setPicking] = useState<Target | null>(null);
  const [goodOnly, setGoodOnly] = useState(true);
  const [fitsCap, setFitsCap] = useState(true);
  const [signed, setSigned] = useState<string | null>(null);
  const [shown, setShown] = useState(40);
  /** Which draft the roster screen is showing once a roster exists: the style picker or the player list. Switching never touches the roster. */
  const [mode, setMode] = useState<'auto' | 'self'>('self');
  /** The first screen of an empty roster: choose how to draft. 'auto' shows the four styles; 'self' opens the builder. */
  const [start, setStart] = useState<'choose' | 'auto' | 'self'>('choose');
  const players = useMemo(
    () => eligiblePlayers(data).map((p) => ({ p, salary: computeSalary(p.avg), games: gamesIn(p.id).length })),
    [data, full, week, trip.spent],
  );
  const byId = useMemo(() => new Map(players.map((x) => [x.p.id, x])), [players]);
  const teams = useMemo(() => [...new Set(players.map((x) => x.p.team))].sort((a, b) => teamName(a).localeCompare(teamName(b))), [players]);
  const ros = roster(state);
  const salaryOf = (id: number | undefined) =>
    id === undefined ? 0 : (byId.get(id)?.salary.salary ?? (data.players[id] ? computeSalary(data.players[id].avg).salary : 0));
  const cost = ros.reduce((s, id) => s + salaryOf(id), 0);
  /** A finished season's games are all in, so a player's share of them shows how often they'd leave a gap. */
  const seasonGames = (gp: number | undefined) => (full.prior || gp === undefined ? '' : ` · ${gp} this season`);
  const pickClass = picking && picking !== 'reserve' ? picking : undefined;
  // Room for the next signing. Replacing a hero frees their salary only when reserves are full (otherwise they move there).
  const room = CAP - cost + (pickClass && state.slots[pickClass] !== undefined && state.reserves.length >= RESERVES ? salaryOf(state.slots[pickClass]) : 0);
  const q = query.trim().toLowerCase();
  const matches = players
    .filter((x) => !ros.includes(x.p.id))
    .filter((x) => !team || x.p.team === team)
    .filter((x) => !q || x.p.name.toLowerCase().includes(q) || teamName(x.p.team).toLowerCase().includes(q) || x.p.team.toLowerCase() === q)
    .filter((x) => !goodOnly || !pickClass || tierIndex(x.salary.classTiers[pickClass]) >= tierIndex('good'));
  const list = matches
    .filter((x) => !fitsCap || x.salary.salary <= room)
    .sort((a, b) => {
      // Best fit: tier, then the class rating itself, then games this week, then the cheaper player.
      if (pickClass) {
        const fit = rules.classes[pickClass as HeroClass].rating;
        return (
          tierIndex(b.salary.classTiers[pickClass]) - tierIndex(a.salary.classTiers[pickClass]) ||
          computeRating(fit, b.p.avg) - computeRating(fit, a.p.avg) ||
          b.games - a.games ||
          a.salary.salary - b.salary.salary
        );
      }
      if (picking === 'reserve' || sort === 'salary-asc') return a.salary.salary - b.salary.salary || a.p.name.localeCompare(b.p.name);
      if (sort === 'name') return a.p.name.localeCompare(b.p.name);
      return b.salary.salary - a.salary.salary || a.p.name.localeCompare(b.p.name);
    });
  const hiddenByCap = matches.length - list.length;

  const scrollToList = (smooth = true) => document.getElementById('player-list')?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
  /** The artifact frame may be sized to its content, with the viewer's page doing the scrolling. scrollIntoView moves every scroller above the page; window.scrollTo only the frame's own. */
  const scrollToTop = () => {
    document.getElementById('root')?.scrollIntoView({ behavior: 'auto', block: 'start' });
    window.scrollTo(0, 0);
  };
  /** Saves a roster change; while signing slot by slot, moves on to the next empty spot. */
  const commit = (slots: SetupState['slots'], reserves: number[]) => {
    props.onChange({ ...state, slots, reserves, gamePicks: {} });
    if (!picking) return;
    const next = nextTarget(slots, reserves);
    setPicking(next);
    setShown(40);
    // Back to the top of the page, where the salary cap table and the roster are.
    scrollToTop();
  };
  const toSlot = (c: HeroClass, id: number) => {
    setSigned(`${data.players[id]?.name} signed as ${CLASS_INFO[c as Cls].name}`);
    const displaced = state.slots[c];
    const reserves = state.reserves.filter((r) => r !== id);
    if (displaced !== undefined && reserves.length < RESERVES) reserves.push(displaced);
    const slots = Object.fromEntries(Object.entries(state.slots).filter(([, v]) => v !== id));
    commit({ ...slots, [c]: id }, reserves);
  };
  const toReserves = (id: number) => {
    if (state.reserves.length >= RESERVES) return;
    setSigned(`${data.players[id]?.name} signed as a reserve`);
    commit(state.slots, [...state.reserves, id]);
  };
  const remove = (id: number) => {
    // Emptying the roster one hero at a time must not bounce back to the first-screen style picker.
    setStart('self');
    props.onChange({
      ...state,
      slots: Object.fromEntries(Object.entries(state.slots).filter(([, v]) => v !== id)),
      reserves: state.reserves.filter((r) => r !== id),
      gamePicks: {},
    });
  };
  /** Releases every hero and reserve. The draft mode and the list's filters stay as they are. */
  const clearAll = () => {
    setPicking(null);
    setSigned(null);
    setStart('self');
    props.onChange({ ...state, slots: {}, reserves: [], gamePicks: {} });
  };
  const startPicking = (t: Target) => {
    // Signing happens on the player list, so a Find or Replace tap from the Auto-draft view switches to Self-draft.
    setMode('self');
    setPicking(t);
    setGoodOnly(true);
    setSigned(null);
    setShown(40);
    scrollToList();
  };
  const draft = (mode: (typeof DRAFT_MODES)[number]['id']) => {
    setMode('auto');
    setPicking(null);
    const d = seasonDraft(data, week, mode, CAP);
    if (d) props.onChange({ ...state, slots: d.slots, reserves: d.reserves, gamePicks: {} });
  };

  const empty = SETUP_CLASSES.filter((c) => state.slots[c] === undefined);
  const overCap = cost > CAP;
  const ready = empty.length === 0 && state.reserves.length >= RESERVES && !overCap;
  const status = overCap
    ? `${cost - CAP} gold over the cap`
    : ready
      ? `✓ Roster set · ${CAP - cost} gold left`
      : `Heroes ${SETUP_CLASSES.length - empty.length}/${SETUP_CLASSES.length} · Reserves ${state.reserves.length}/${RESERVES} · ${CAP - cost} gold left`;

  const next = trip.node ? (skipsAssign(state, trip.spent) ? 'Pick games' : 'Heroes') : trip.saved ? 'Save roster' : `Week ${trip.week}`;

  /** One line of the roster box score: the player's name, price and last-15 averages, or a Find button for an open spot. */
  const slotRow = (
    key: string,
    label: string,
    id: number | undefined,
    c: HeroClass | undefined,
    on: boolean,
    find: (() => void) | undefined,
    findText: string,
  ) => {
    if (id === undefined) {
      return (
        <tr key={key} className={on ? 'picking' : ''}>
          <td className="hero">
            <span className="cls">{label}</span>
          </td>
          <td colSpan={5} className="open">
            {find ? (
              <button className="btn small findbtn" onClick={find}>
                {findText}
              </button>
            ) : (
              <span className="small muted">Empty</span>
            )}
          </td>
        </tr>
      );
    }
    const x = byId.get(id);
    const p = data.players[id];
    return (
      <tr key={key} className={on ? 'picking' : ''}>
        <td className="hero">
          <span className="cls">{label}</span>
          <button className="slotwho" onClick={() => startPicking(c ?? 'reserve')} aria-label={`Replace ${p?.name}`}>
            <b>{p?.name ?? id}</b>
          </button>
        </td>
        <td>{p?.team}</td>
        <td>{x?.games ?? 0}</td>
        <td>{c && p ? <TierChip t={seasonTier(c, p.avg)} /> : '–'}</td>
        <td>{x?.salary.salary ?? '?'}</td>
        <td>
          <button className="btn quiet small" onClick={() => remove(id)} aria-label={`Release ${p?.name}`}>
            ✕
          </button>
        </td>
      </tr>
    );
  };

  if ((ros.length === 0 && start !== 'self') || seasonScreen) {
    return (
      <div className="wrap setup">
        <Steps step="roster" onGo={props.onGo} />
        <h1>Build your roster</h1>
        <p>Your team is made up of five heroes. Each plays a position based on a traditional RPG class.</p>
        <ClassGuide />
        <p>Each hero will be powered by the performance of a real player you choose using your salary cap.</p>
        <p>You’ll keep this roster for the whole season, so think beyond Week 1.</p>
        <p>You can auto-draft your team or choose for yourself.</p>
        {seasonScreen ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 8 }}>
            <span className="small muted">Each season keeps its own roster, so the players you signed stay put.</span>
            <button className="btn quiet small" onClick={() => setSeasonScreen(false)}>
              ‹ Back to my roster
            </button>
          </div>
        ) : (
          <>
            {start === 'choose' ? (
              <div className="draftgrid">
                <button className="draftpick" onClick={() => setStart('auto')}>
                  <strong>⚡ Auto-draft</strong>
                  <span className="small muted">Pick a style and all {rules.salary.rosterSize} spots fill for you. You can swap anyone afterwards.</span>
                </button>
                <button
                  className="draftpick"
                  onClick={() => {
                    setMode('self');
                    setStart('self');
                  }}
                >
                  <strong>✍️ Self-draft</strong>
                  <span className="small muted">Sign each hero and reserve yourself, with the best fits shown first.</span>
                </button>
              </div>
            ) : (
              <div className="panel">
                <h3>Choose a style</h3>
                <span className="small muted">
                  Every style also favors players with more <Rich>touches</Rich> and{' '}
                  {full.prior ? 'more games this week' : 'skips anyone who missed much of the season'}.
                </span>
                <div className="draftgrid">
                  {DRAFT_MODES.map((m) => (
                    <button key={m.id} className="draftpick" onClick={() => draft(m.id)}>
                      <strong>
                        {m.icon} {m.label}
                      </strong>
                      <span className="small muted">{m.blurb}</span>
                    </button>
                  ))}
                </div>
                <button className="btn quiet small" onClick={() => setStart('choose')}>
                  ‹ Back
                </button>
              </div>
            )}
          </>
        )}
        <SeasonPicker season={state.season} onSeason={trip.onSeason} />
        {liveNote(state.season) && <p className="small muted">{liveNote(state.season)}</p>}
        {!seasonScreen && (
          <Footer
            back={{ label: 'Title', onClick: props.onBack }}
            status={
              <span>
                Heroes 0/{SETUP_CLASSES.length} · Reserves 0/{RESERVES}
              </span>
            }
            next={{ label: `Week ${trip.week}`, onClick: props.onNext, disabled: true }}
          />
        )}
      </div>
    );
  }

  return (
    <div className="wrap setup">
      {(trip.node || !trip.saved) && <Steps step="roster" onGo={props.onGo} />}
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h1>Build your roster</h1>
      </div>
      <div className="opt-group" role="radiogroup" aria-label="Draft style">
        {(
          [
            ['auto', '⚡ Auto-draft'],
            ['self', '✍️ Self-draft'],
          ] as const
        ).map(([m, label]) => (
          <button
            key={m}
            className="opt"
            role="radio"
            aria-checked={mode === m}
            aria-pressed={mode === m}
            onClick={() => {
              setMode(m);
              setPicking(null);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="seasonrow">
        <span className="small muted">
          {seasonLabel(state.season)} · Week {trip.week} · {weekRange(week)}
        </span>
        <button className="btn small" aria-expanded={details} onClick={() => setDetails(!details)}>
          ⓘ Details {details ? '▴' : '▾'}
        </button>
      </div>
      <p className="small muted">
        <strong>Roster is kept all season</strong>
      </p>
      {details && (
        <div className="panel detailspanel">
          <p className="small muted">
            Sign one player for each hero and {RESERVES} reserves under the {CAP}-gold cap.
          </p>
          <p className="small muted">
            Every player has a season tier in each hero class. Tap <strong>Find</strong> on a hero to see the best fits first, then <strong>Sign</strong>. A
            player’s game this week sets their hero’s tier, touches and defense, and brings the player they faced into the horde. Reserves cover a hero whose
            player has no game.
          </p>
          {liveNote(state.season) && (
            <p className="small muted">
              {liveNote(state.season)} {SEASON_INFO.find((x) => x.season === state.season)?.weeks} weeks so far.
            </p>
          )}
          <p className="small muted">You can change your roster until your first game ends.</p>
          {!trip.saved && (
            <button className="btn quiet small" onClick={() => setSeasonScreen(true)}>
              Change season
            </button>
          )}
        </div>
      )}

      {/* An empty roster has nothing to show on the Auto-draft view: just the styles. */}
      {!(mode === 'auto' && ros.length === 0) && (
        <div className="panel">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span className="eyebrow">Salary cap</span>
            <span className="row" style={{ gap: 8, flexWrap: 'nowrap' }}>
              <span className={`small num ${overCap ? 'err' : ''}`}>
                {cost} / {CAP} gold
              </span>
              {ros.length > 0 && (
                <button className="btn quiet small" onClick={clearAll}>
                  Clear all
                </button>
              )}
            </span>
          </div>
          <span className="capbar" aria-hidden="true">
            <i className={overCap ? 'over' : ''} style={{ width: `${Math.min(100, (cost / CAP) * 100)}%` }} />
          </span>
          <table className="bs rt cap" aria-label="Your roster and salary cap">
            <thead>
              <tr>
                <th scope="col" className="hero">
                  Player
                </th>
                <th scope="col">Team</th>
                <th scope="col">Games</th>
                <th scope="col">Rating</th>
                <th scope="col">Gold</th>
                <th scope="col" aria-label="Release" />
              </tr>
            </thead>
            <tbody>
              {SETUP_CLASSES.map((c) => {
                const info = CLASS_INFO[c as Cls];
                return slotRow(`hero-${c}`, `${info.icon} ${info.name}`, state.slots[c], c, picking === c, () => startPicking(c), `Find a ${info.name} →`);
              })}
              {Array.from({ length: RESERVES }, (_, i) => state.reserves[i]).map((id, i) =>
                slotRow(
                  `reserve-${i}`,
                  'Reserve',
                  id,
                  undefined,
                  picking === 'reserve' && i === state.reserves.length,
                  i === state.reserves.length ? () => startPicking('reserve') : undefined,
                  'Find a reserve →',
                ),
              )}
            </tbody>
          </table>
          <span className="small muted">Games are this week’s. Rating is the player’s tier as that hero class.</span>
        </div>
      )}

      {mode === 'auto' ? (
        <div className="panel" id="player-list">
          <h3>Choose a style</h3>
          <span className="small muted">
            Your roster stays as it is until you pick a style, and then all {rules.salary.rosterSize} spots are filled again. Switch to Self-draft any time to
            swap anyone. Every style also favors players with more <Rich>touches</Rich> and{' '}
            {full.prior ? 'more games this week' : 'skips anyone who missed much of the season'}.
          </span>
          <div className="draftgrid">
            {DRAFT_MODES.map((m) => (
              <button key={m.id} className="draftpick" onClick={() => draft(m.id)}>
                <strong>
                  {m.icon} {m.label}
                </strong>
                <span className="small muted">{m.blurb}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="panel" id="player-list">
          {picking ? (
            <div className="pickingbar">
              <span className="stack" style={{ gap: 0, minWidth: 0 }}>
                {signed && <span className="small ok">✓ {signed}</span>}
                <span className="small">
                  <strong>Signing: {pickClass ? `${CLASS_INFO[pickClass as Cls].icon} ${CLASS_INFO[pickClass as Cls].name}` : 'a reserve'}</strong>
                  <span className="muted">
                    {pickClass
                      ? state.slots[pickClass] !== undefined
                        ? ` · replaces ${data.players[state.slots[pickClass]!]?.name}`
                        : ' · best fits first'
                      : ' · cheapest first'}
                  </span>
                </span>
              </span>
              <button className="btn quiet small" onClick={() => setPicking(null)}>
                Done
              </button>
            </div>
          ) : (
            <span className="eyebrow">Players</span>
          )}
          <div className="row" style={{ flexWrap: 'nowrap' }}>
            <input className="input" placeholder="Search players or teams" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search" />
            <button className="btn small" style={{ whiteSpace: 'nowrap' }} aria-expanded={filters} onClick={() => setFilters((v) => !v)}>
              Filters{team || (!picking && sort !== 'salary') ? ' •' : ''} ▾
            </button>
          </div>
          {filters && (
            <div className="row">
              {!picking && (
                <select className="input" value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort">
                  <option value="salary">Salary: high to low</option>
                  <option value="salary-asc">Salary: low to high</option>
                  <option value="name">Name</option>
                </select>
              )}
              <select className="input" value={team} onChange={(e) => setTeam(e.target.value)} aria-label="Team">
                <option value="">All teams</option>
                {teams.map((t) => (
                  <option key={t} value={t}>
                    {teamName(t)}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="row" style={{ gap: 6 }}>
            <button className="togglechip" aria-pressed={fitsCap} onClick={() => setFitsCap((v) => !v)}>
              {fitsCap ? '✓ ' : ''}Fits my cap ({Math.max(0, room)} gold)
            </button>
            {pickClass && (
              <button className="togglechip" aria-pressed={goodOnly} onClick={() => setGoodOnly((v) => !v)}>
                {goodOnly ? '✓ ' : ''}Good or better
              </button>
            )}
          </div>
          {!picking && (
            <p className="small muted">
              Tap a hero chip to put the player on that hero. Chips show their season tier in each class, from one part of the box score:{' '}
              {SETUP_CLASSES.map((c) => `${CLASS_INFO[c as Cls].icon} ${OFFENSE_STAT[c as Cls]}`).join(' · ')}.
            </p>
          )}
          {list.slice(0, shown).map(({ p, salary, games }) => (
            <div key={p.id} className="playerrow">
              <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
                <span className="stack" style={{ gap: 1, minWidth: 0 }}>
                  <strong className="ellip">{p.name}</strong>
                  <span className="small muted num">
                    {p.team} · {salary.salary} gold · {games} game{games === 1 ? '' : 's'} this week{seasonGames(p.gp)}
                  </span>
                </span>
                {!picking && (
                  <button className="btn small" disabled={state.reserves.length >= RESERVES} onClick={() => toReserves(p.id)}>
                    + Reserve
                  </button>
                )}
              </div>
              {picking ? (
                <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
                  {pickClass ? (
                    <TierChip t={salary.classTiers[pickClass]} prefix={CLASS_INFO[pickClass as Cls].icon} />
                  ) : (
                    <span className="row small muted" style={{ gap: 4 }}>
                      Best fit
                      {(() => {
                        const best = [...SETUP_CLASSES].sort((a, b) => tierIndex(salary.classTiers[b]) - tierIndex(salary.classTiers[a]))[0];
                        return <TierChip t={salary.classTiers[best]} prefix={CLASS_INFO[best as Cls].icon} />;
                      })()}
                    </span>
                  )}
                  <button className="btn primary small signbtn" onClick={() => (pickClass ? toSlot(pickClass, p.id) : toReserves(p.id))}>
                    {pickClass ? (state.slots[pickClass] !== undefined ? 'Swap in' : `Sign as ${CLASS_INFO[pickClass as Cls].name}`) : 'Sign as reserve'}
                  </button>
                </div>
              ) : (
                <div className="classchips">
                  {SETUP_CLASSES.map((c) => (
                    <button
                      key={c}
                      className={`classchip ${salary.classTiers[c]}`}
                      onClick={() => toSlot(c, p.id)}
                      aria-label={`Make ${p.name} the ${CLASS_INFO[c as Cls].name} (${tierLabel(salary.classTiers[c])})`}
                    >
                      {CLASS_INFO[c as Cls].icon} {SHORT_TIER[salary.classTiers[c]]}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
          {list.length > shown && (
            <button className="btn" onClick={() => setShown((n) => n + 40)}>
              Show more ({list.length - shown} left)
            </button>
          )}
          {list.length === 0 && (
            <p className="small muted">
              No players match.
              {hiddenByCap > 0 && ` ${hiddenByCap} more cost over your ${Math.max(0, room)} gold of room: turn off Fits my cap to see them.`}
            </p>
          )}
        </div>
      )}
      <Footer
        back={{ label: trip.saved ? 'Road Trip' : 'Title', onClick: props.onBack }}
        status={<span className={overCap ? 'err' : ready ? 'ok' : undefined}>{status}</span>}
        next={{ label: next, onClick: props.onNext, disabled: !ready }}
      />
    </div>
  );
}

// ---------- Assign your heroes ----------

export function AssignScreen(props: {
  state: SetupState;
  onChange: (s: SetupState) => void;
  onNext: () => void;
  onBack: () => void;
  onGo: (s: SetupStep) => void;
}) {
  const { state } = props;
  const full = seasonData(state.season);
  const data = formView(full, state.weekIndex);
  const week = full.weeks.find((w) => w.index === state.weekIndex)!;
  const { spent, node, locked, usual } = useContext(TripContext);
  const gamesIn = useOpenGames(full, week);
  const games = (id: number) => gamesIn(id).length;
  /** The usual heroes with nothing left to play this Week, whom a reserve covers. */
  const covered = node ? SETUP_CLASSES.map((c) => usual?.[c]).filter((id): id is number => id !== undefined && games(id) === 0) : [];
  const inPlay = new Set(Object.values(state.slots));
  const ros = roster(state);

  const assign = (c: HeroClass, id: number | undefined) => {
    const slots = { ...state.slots };
    let reserves = [...state.reserves];
    const prev = slots[c];
    const from = SETUP_CLASSES.find((k) => k !== c && slots[k] === id);
    if (id === undefined) {
      delete slots[c];
      if (prev !== undefined) reserves.push(prev);
    } else if (from) {
      // Swap two heroes' players.
      slots[from] = prev as number;
      if (prev === undefined) delete slots[from];
      slots[c] = id;
    } else {
      reserves = reserves.filter((r) => r !== id);
      if (prev !== undefined) reserves.push(prev);
      slots[c] = id;
    }
    const gamePicks = { ...state.gamePicks };
    for (const k of SETUP_CLASSES) if (slots[k] !== state.slots[k]) delete gamePicks[k];
    props.onChange({ ...state, slots, reserves, gamePicks });
  };
  const suggest = () => {
    const next = suggestHeroes(data, full, state.weekIndex, ros, undefined, spent);
    const placed = new Set(Object.values(next));
    props.onChange({ ...state, slots: next, reserves: ros.filter((id) => !placed.has(id)), gamePicks: {} });
  };
  const complete = SETUP_CLASSES.every((c) => state.slots[c] !== undefined);
  const playing = SETUP_CLASSES.filter((c) => state.slots[c] !== undefined && games(state.slots[c]!) > 0).length;

  return (
    <div className="wrap setup">
      {node && <Steps step="assign" onGo={props.onGo} />}
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h1>{node ? 'Assign your heroes' : 'Your usual heroes'}</h1>
        {node && (
          <button className="btn small" onClick={suggest}>
            Suggest
          </button>
        )}
      </div>
      <p className="small muted">
        Put one rostered player on each hero. Their season in that class is a guide; the game you pick next sets the hero’s tier, touches and defense.
        {node && ' A player with no game this week sits out the whole game.'}
      </p>
      {covered.some((id) => !inPlay.has(id)) && (
        <p className="small">
          <strong>Your reserves step in.</strong> No game left this Week:{' '}
          {covered
            .filter((id) => !inPlay.has(id))
            .map((id) => data.players[id]?.name)
            .join(', ')}
          .
        </p>
      )}
      <p className="small muted">
        {node
          ? 'Changes here last for this Week, then your usual heroes return.'
          : 'These are the heroes you start every Week with. When one has no game, a reserve covers.'}
      </p>
      {SETUP_CLASSES.map((c) => {
        const id = state.slots[c];
        const p = id !== undefined ? data.players[id] : undefined;
        const info = CLASS_INFO[c as Cls];
        return (
          <div key={c} className="panel assigncard">
            <span className="row" style={{ justifyContent: 'space-between' }}>
              <strong>
                {info.icon} {info.name}
              </strong>
              <span className="small muted">
                {info.role} · {info.hp} HP · off the ball: adds to the stop chance
              </span>
            </span>
            <select
              className="input"
              value={id ?? ''}
              onChange={(e) => assign(c, e.target.value ? Number(e.target.value) : undefined)}
              aria-label={`${info.name}'s player`}
            >
              <option value="">Choose a player…</option>
              {ros.map((pid) => {
                const pl = data.players[pid];
                const other = SETUP_CLASSES.find((k) => k !== c && state.slots[k] === pid);
                return (
                  <option key={pid} value={pid}>
                    {pl.name} — {tierLabel(seasonTier(c, pl.avg))} · {games(pid)} game{games(pid) === 1 ? '' : 's'}
                    {other ? ` (now ${CLASS_INFO[other as Cls].name})` : ''}
                  </option>
                );
              })}
            </select>
            {p && (
              <span className="row" style={{ gap: 6 }}>
                <TierChip t={seasonTier(c, p.avg)} prefix="Season" />
                <span className="chip">🏀 ~{touchesOf(p.avg)} touches</span>
                <TierChip t={defTierOf(defRating(p.avg))} prefix="Defense" />
                {games(p.id) > 0 ? (
                  <span className="chip open">
                    {games(p.id)} game{games(p.id) === 1 ? '' : 's'} this week
                  </span>
                ) : (
                  <span className="chip ball">{node ? 'No game: sits out' : 'No game left this week'}</span>
                )}
              </span>
            )}
          </div>
        );
      })}
      <div className="panel">
        <span className="eyebrow">Reserves</span>
        {state.reserves.length ? (
          <span className="row small">
            {state.reserves.map((id) => (
              <span key={id} className="chip">
                {data.players[id]?.name} · {games(id)} game{games(id) === 1 ? '' : 's'}
              </span>
            ))}
          </span>
        ) : (
          <span className="small muted">None: every rostered player is on a hero.</span>
        )}
      </div>
      <Footer
        back={{ label: locked || !node ? 'Road Trip' : 'Roster', onClick: props.onBack }}
        status={complete ? `${playing} of 5 heroes play this week` : 'Assign all five heroes'}
        next={{
          label: node ? 'Pick games' : 'Save heroes',
          disabled: !complete || (node && playing === 0),
          onClick: () => {
            if (node) props.onChange(withSmartPicks(state, spent));
            props.onNext();
          },
        }}
      />
    </div>
  );
}

// ---------- Pick games ----------

export function GamesScreen(props: {
  state: SetupState;
  onChange: (s: SetupState) => void;
  onNext: () => void;
  onBack: () => void;
  onGo: (s: SetupStep) => void;
}) {
  const { state } = props;
  const { spent, locked } = useContext(TripContext);
  const full = seasonData(state.season);
  const week = full.weeks.find((w) => w.index === state.weekIndex)!;
  const heroes = SETUP_CLASSES.filter((c) => state.slots[c] !== undefined);
  const gamesOf = (c: HeroClass) => openGames(full, week, state.slots[c]!, spent);
  /** This Week's games the Road Trip has already spent on this hero's player. */
  const usedOf = (c: HeroClass) => playerGamesInWeek(full, week, state.slots[c]!).filter((g) => spent.has(`${state.slots[c]}:${g}`));
  const playing = heroes.filter((c) => gamesOf(c).length > 0);
  const allPicked = playing.every((c) => state.gamePicks[c]);
  const pick = (c: HeroClass, gid: string) => props.onChange({ ...state, gamePicks: { ...state.gamePicks, [c]: gid } });
  const [open, setOpen] = useState<Partial<Record<HeroClass, boolean>>>({});
  const smartKey = `${state.weekIndex}|${state.encounter}|${JSON.stringify(state.slots)}`;
  // smartKey covers what Smart pick reads (the week, encounter and heroes).
  const smart = useMemo(() => smartPicks(full, state.weekIndex, state.slots, undefined, state.encounter, spent), [smartKey, full, spent]);
  const isSmart = playing.length > 0 && playing.every((c) => state.gamePicks[c] === smart[c]);
  const why = useMemo(() => smartWhy(full, state.weekIndex, state.slots, smart, state.encounter, undefined, spent), [smart, full, spent]);
  // The Champion a single game brings: its opponent, mirrored into the horde.
  const mirror = useMemo(() => {
    const cache = new Map<string, HordeChampion | undefined>();
    return (c: HeroClass, pid: number, gid: string) => {
      const k = `${c}:${pid}:${gid}`;
      if (!cache.has(k)) {
        const h = weekHorde([{ heroClass: c, playerId: pid, gameId: gid }], full, state.encounter);
        cache.set(
          k,
          [...h.champions, h.boss].find((m) => m.source?.mirrorOf === c),
        );
      }
      return cache.get(k);
    };
  }, [full, state.encounter]);
  const picks = playing.filter((c) => state.gamePicks[c]).map((c) => ({ heroClass: c, playerId: state.slots[c]!, gameId: state.gamePicks[c]! }));
  const enc = state.encounter as Encounter;
  // An encounter this game can't play yet reads as the Goblin Raid here.
  const def = isEncounter(enc) ? enc : DEFAULT_ENCOUNTER;
  const minions = `${enemyInfo('minion', def).name.toLowerCase()}s`;
  const minion = (pts: number, goblinsAt40: number) => minionsFrom(def, { pts, goblins: goblinsAt40 });
  const reasonText: Record<PickReason, string> = {
    touches: 'more touches',
    tier: 'a higher tier',
    defense: 'better defense',
    special: 'its special',
    champions: 'a weaker Champion',
    boss: 'a weaker boss',
    minions: `fewer ${minions}`,
  };
  const horde = picks.length ? weekHorde(picks, full, state.encounter) : null;
  const teams = picks.map((p) => teamOf(full, p.playerId, p.gameId));
  const goblins = teams.reduce((s, t) => s + minion(t.pts, t.goblins), 0);
  const fg = teams.length ? teams.reduce((s, t) => s + t.fgPct, 0) / teams.length : 0;

  return (
    <div className="wrap setup">
      <Steps step="games" onGo={props.onGo} />
      <h1>Pick games</h1>
      <p className="small muted">
        Each game sets a hero’s tier, <Rich>touches</Rich> and defense, and sends the player they faced into the horde.
      </p>
      <details className="more">
        <summary>How games work</summary>
        <p className="small muted">
          A double-double or triple-double unlocks a special. Every game also sends the player they faced into the horde as a Champion, and the opponent’s
          points become {minions}.
        </p>
      </details>
      <div className="row">
        <button
          className="btn small"
          disabled={isSmart}
          onClick={() => props.onChange({ ...state, gamePicks: { ...state.gamePicks, ...smart } })}
          title="Weighs each game's tier, touches, defense and special against the Champions, boss and goblins the games bring together"
        >
          🧠 Smart pick all
        </button>
        <button
          className="btn small quiet"
          onClick={() => props.onChange({ ...state, gamePicks: { ...state.gamePicks, ...mostTouches(full, state.weekIndex, state.slots, spent) } })}
        >
          Most touches for each
        </button>
      </div>
      {isSmart && <p className="small muted">🧠 Smart pick chose a game for each hero. Tap another game to change it.</p>}
      {heroes.map((c) => {
        const pid = state.slots[c]!;
        const info = CLASS_INFO[c as Cls];
        const gids = gamesOf(c);
        return (
          <section key={c} className="panel">
            <span className="row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
              <span className="ellip">
                <strong>
                  {info.icon} {info.name}
                </strong>{' '}
                <span className="small muted">· {full.players[pid]?.name}</span>
              </span>
              {gids.length > 0 && (
                <button
                  className="btn quiet small"
                  style={{ whiteSpace: 'nowrap' }}
                  aria-expanded={!!open[c]}
                  onClick={() => setOpen({ ...open, [c]: !open[c] })}
                >
                  {open[c] ? 'Less ▴' : 'More ▾'}
                </button>
              )}
            </span>
            {gids.length > 0 && <span className="small muted">Offense is rated on {OFFENSE_STAT[c as Cls]}.</span>}
            {gids.length === 0 && (
              <span className="small err">{`No game left this Week: the ${info.name} sits out the whole game. Swap in a reserve on Heroes.`}</span>
            )}
            {usedOf(c).map((gid) => (
              <span key={gid} className="gamecard used small muted" aria-disabled="true" style={{ opacity: 0.55 }}>
                ✓ Used this Week · {shortDate(full.games[gid].date)} · <span className="num">{resultText(full, gid, state.slots[c]!)}</span>
              </span>
            ))}
            {gids.map((gid) => {
              const h = heroFromGame(full, c, pid, gid);
              const m = mirror(c, pid, gid);
              const t = teamOf(full, pid, gid);
              const kind = m?.enemy;
              const selected = state.gamePicks[c] === gid;
              return (
                <button key={gid} className={`gamecard ${selected ? 'on' : ''}`} aria-pressed={selected} onClick={() => pick(c, gid)}>
                  <span className="row gamehead" style={{ gap: 8, flexWrap: 'nowrap' }}>
                    <span className="pickmark" aria-hidden="true">
                      {selected ? '✓' : ''}
                    </span>
                    <strong>{shortDate(h.date)}</strong>
                  </span>
                  <span className="gamegrid">
                    <span className="gbox num">
                      <i>Score</i>
                      <b>{resultText(full, gid, pid)}</b>
                    </span>
                    <span className="gbox num">
                      <i>Touches</i>
                      <b>{h.touches}</b>
                    </span>
                    <span className={`gbox rt-${h.tier}`}>
                      <i>Rating</i>
                      <b>{tierLabel(h.tier)}</b>
                    </span>
                    <span className="gbox">
                      <i>Defense</i>
                      <b>{tierLabel(h.defTier)}</b>
                    </span>
                    <span className="gbox enemy">
                      <i>Enemy</i>
                      <b>{m ? tierLabel(m.tier ?? 'average') : '–'}</b>
                    </span>
                    {h.tripleDouble || h.doubleDouble ? (
                      <span className="gbox special">
                        <i>★ Special</i>
                        <b>{h.tripleDouble ? 'Triple-double' : 'Double-double'}</b>
                      </span>
                    ) : (
                      <span className="gbox none">
                        <i>Special</i>
                        <b>None</b>
                      </span>
                    )}
                  </span>
                  {open[c] && (
                    <span className="gamemore">
                      <span className="small muted num">{statText(playerLine(full, gid, pid)!)}</span>
                      <span className="mrow">
                        {(() => {
                          const r = offenseRows(c as Cls, h.line);
                          return (
                            <>
                              {r.rows.map(([k, v]) => (
                                <span key={k}>
                                  <span>{k}</span>
                                  <b className="num">{v}</b>
                                </span>
                              ))}
                              <span>
                                <strong>Rating total</strong>
                                <b className="num">
                                  {r.total} → {tierLabel(h.tier)}
                                </b>
                              </span>
                            </>
                          );
                        })()}
                      </span>
                      {m && kind && (
                        <span className="mrow enemy">
                          <span>
                            <span>Enemy</span>
                            <b>
                              {enemyInfo(kind, enc).icon} {short(enemyInfo(kind, enc).name)} · {tierLabel(m.tier ?? 'average')} · {m.hp} HP
                            </b>
                          </span>
                          <span>
                            <span>Brings</span>
                            <b>
                              {minion(t.pts, t.goblins)} {minions}
                            </b>
                          </span>
                          <span>
                            <span>Player faced</span>
                            <b>{full.players[m.source!.playerId]?.name}</b>
                          </span>
                          <span>
                            <span>Their team scored</span>
                            <b className="num">{t.pts}</b>
                          </span>
                        </span>
                      )}
                    </span>
                  )}
                  {selected && smart[c] === gid && why[c] && (
                    <span className="small muted">
                      🧠 Picked over {awayText(full, pid, why[c]!.vs)} for {why[c]!.reasons.map((r) => reasonText[r]).join(' and ')}.
                    </span>
                  )}
                </button>
              );
            })}
          </section>
        );
      })}
      {horde && (
        <section className="panel" id="horde-summary" style={{ scrollMarginTop: 48 }}>
          <span className="eyebrow">The horde these games bring</span>
          <span className="row small">
            {[...horde.champions, horde.boss].map((m) => {
              const kind = m.enemy;
              return (
                <span key={m.kind} className={`chip ${m.boss ? 'ball' : ''}`}>
                  {enemyInfo(kind, enc).icon} {short(enemyInfo(kind, enc).name)} · {tierLabel(m.tier)}
                  {m.boss ? ' · boss' : ''}
                </span>
              );
            })}
          </span>
          <span className="small">{encounterUI(def)!.pick.horde(goblins, fg)}</span>
        </section>
      )}
      <Footer
        back={{ label: !locked && skipsAssign(state, spent) ? 'Roster' : 'Heroes', onClick: props.onBack }}
        status={
          allPicked && horde ? (
            <button className="linkish" onClick={() => document.getElementById('horde-summary')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
              {picks.length} ready{heroes.length > playing.length ? ` (${heroes.length - playing.length} out)` : ''} · Horde: {horde.champions.length} Champions
              + boss · {goblins} {minions}
            </button>
          ) : (
            'Pick a game for each hero'
          )
        }
        next={{ label: 'Game plan', onClick: props.onNext, disabled: !allPicked || picks.length === 0 }}
      />
    </div>
  );
}
