/**
 * The game's setup flow: Build your roster, Choose your encounter, Assign your heroes, Pick games.
 * The rules come from the shared code in src/ (salaries, season tiers, auto-draft, the horde each
 * game brings); what each choice means is shown in play-calling terms (game tier, touches,
 * defense, the Champions and goblins the horde gets).
 */
import { useMemo, useState, type ReactNode } from 'react';
import { CURRENT_SEASON, SAMPLE_SEASON, SEASONS } from 'virtual:seasons';
import { decodeSeason, type CompactSeason } from '../../../src/data/format';
import { formView } from '../../../src/data/form';
import type { SeasonData, StatLine } from '../../../src/data/types';
import { DRAFT_MODES } from '../../../src/app/autoDraft';
import { eligiblePlayers } from '../../../src/engine/calibration';
import { computeSalary, seasonTier } from '../../../src/engine/rating';
import { playerGamesInWeek } from '../../../src/engine/week';
import { playerLine } from '../../../src/engine/horde';
import { teamName } from '../../../src/data/teams';
import { rules, tierIndex, type HeroClass } from '../../../src/rules';
import classRules from '../../../src/rules/classes.json';
import {
  CLASS_INFO,
  DEFAULT_ENCOUNTER,
  MOVES,
  short,
  ENCOUNTERS,
  encounterWords,
  enemyInfo,
  isEncounter,
  type Cls,
  type Encounter,
  type EnemyKind,
} from '../content';
import { encounterUI } from '../encounters/ui';
import type { Difficulty } from '../engine';
import { weekHorde, type HordeChampion } from './horde';
import { Rich } from '../terms';
import { OFFENSE_STAT, offenseSum } from '../statLink';
import { minionsFrom, mostTouches, smartPicks, smartWhy, type PickReason } from './picks';
import { DRAFT_WEIGHTS, everyHeroPlays, gameDraft, suggestHeroes } from './auto';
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
/** Where a new run starts: a live season's newest finished week, a replay's first week. */
export function startWeek(season: string): number {
  const weeks = seasonData(season).weeks.filter((w) => w.gameIds.length > 0);
  const live = SEASONS.find((s) => s.season === season)?.live;
  return (live ? weeks[weeks.length - 1] : weeks[0])?.index ?? 1;
}

export type SetupStep = 'roster' | 'encounter' | 'assign' | 'games';
/** The player's choices. The five hero slots are also the week's assignments; the rest of the roster are reserves. */
export interface SetupState {
  season: string;
  weekIndex: number;
  slots: Partial<Record<HeroClass, number>>;
  reserves: number[];
  encounter: string;
  gamePicks: Partial<Record<HeroClass, string>>;
}
export const emptySetup = (season = CURRENT_SEASON, weekIndex = startWeek(season)): SetupState => ({
  season,
  weekIndex,
  slots: {},
  reserves: [],
  encounter: DEFAULT_ENCOUNTER,
  gamePicks: {},
});
/**
 * A saved setup, made current: saves from before seasons were added are 2025-26 runs, and a run
 * in a season the page no longer bundles (or a week it doesn't have) starts over in the newest season.
 */
export function restoreSetup(saved: Partial<SetupState> | undefined): SetupState {
  if (!saved || saved.weekIndex === undefined) return emptySetup();
  const season = saved.season ?? SAMPLE_SEASON;
  if (!SEASONS.some((s) => s.season === season)) return emptySetup();
  if (!seasonData(season).weeks.some((w) => w.index === saved.weekIndex && w.gameIds.length > 0)) return emptySetup();
  const encounter = saved.encounter && isEncounter(saved.encounter) ? saved.encounter : DEFAULT_ENCOUNTER;
  return { ...emptySetup(season, saved.weekIndex), ...saved, season, encounter };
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
const weekRange = (w: { start: string; end: string }) =>
  `${new Date(`${w.start}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}–${new Date(`${w.end}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;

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
  ['encounter', 'Encounter'],
  ['assign', 'Heroes'],
  ['games', 'Games'],
];

/** Where the player is in setup. Sticks to the top; done steps can be tapped to go back. */
function Steps(props: { step: SetupStep; onGo: (s: SetupStep) => void }) {
  const at = STEPS.findIndex(([s]) => s === props.step);
  return (
    <nav className="setupsteps" aria-label={`Step ${at + 1} of 4`}>
      {STEPS.map(([s, label], i) => (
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

/** Every hero has a player, and every one of them plays this week: the Heroes screen has nothing to add. */
export function skipsAssign(state: SetupState): boolean {
  // The same rule the simulators' rosters follow (autoSetup in ./auto).
  return everyHeroPlays(seasonData(state.season), state.weekIndex, state.slots);
}

/** Fills in a Smart pick for every hero who plays but has no game picked, so Pick games opens ready. Picks already made stay. */
export function withSmartPicks(state: SetupState): SetupState {
  const full = seasonData(state.season);
  const week = full.weeks.find((w) => w.index === state.weekIndex);
  if (!week) return state;
  const missing = SETUP_CLASSES.filter((c) => {
    const id = state.slots[c];
    if (id === undefined) return false;
    const games = playerGamesInWeek(full, week, id);
    return games.length > 0 && !games.includes(state.gamePicks[c] ?? '');
  });
  if (!missing.length) return state;
  const smart = smartPicks(full, state.weekIndex, state.slots, undefined, state.encounter);
  const gamePicks = { ...state.gamePicks };
  for (const c of missing) if (smart[c]) gamePicks[c] = smart[c];
  return { ...state, gamePicks };
}

// ---------- Build your roster ----------

// ---------- Hero classes (the start screen's class buttons) ----------

const MOVE_KIND: Record<string, string> = { enabler: 'Enabler', finisher: 'Finisher', signature: 'Signature', legendary: 'Legendary' };
const pct = (x: number) => `${Math.round(x * 100)}%`;

/** The box-score tweaks on a class's rating, in words (from the rules file, so the words follow the numbers). */
function modifierWords(c: Cls): string[] {
  const rules = classRules as Record<string, { modifiers: Record<string, string | number>[] }>;
  return rules[c].modifiers.map((m) =>
    m.type === 'percentage'
      ? `${m.label}: +${m.bonus} at ${pct(Number(m.bonusAtOrAbove))} or better, ${m.penalty} under ${pct(Number(m.penaltyBelow))} (needs ${m.minAttempts}+ attempts).`
      : `${m.label}: ${m.amount} for each one.`,
  );
}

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
              · {info.role} · {info.hp} HP
            </span>
          </h3>
          <span className="small">
            <strong>Powered by {OFFENSE_STAT[c]}.</strong> A player’s {(classRules as Record<string, { ratingLabel: string }>)[c].ratingLabel} in their game
            this week sets this hero’s Offense tier.
          </span>
          {modifierWords(c).map((t) => (
            <span key={t} className="small muted">
              {t}
            </span>
          ))}
          <span className="small muted">
            Every hero: <strong>touches</strong> come from how much the player had the ball (shots, free throws, assists, turnovers), and{' '}
            <strong>defense</strong> from steals, blocks and defensive rebounds.
          </span>
          <span className="eyebrow">Moves</span>
          {MOVES.filter((m) => m.cls === c).map((m) => (
            <span key={m.id} className="small">
              <strong>{m.name}</strong>{' '}
              <span className="muted">
                · {MOVE_KIND[m.kind]} · {m.action}
              </span>
            </span>
          ))}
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
  const full = seasonData(state.season);
  const data = formView(full, state.weekIndex);
  const week = full.weeks.find((w) => w.index === state.weekIndex)!;
  const [query, setQuery] = useState('');
  const [team, setTeam] = useState('');
  const [sort, setSort] = useState<Sort>('salary');
  const [filters, setFilters] = useState(false);
  const [picking, setPicking] = useState<Target | null>(null);
  const [goodOnly, setGoodOnly] = useState(true);
  const [fitsCap, setFitsCap] = useState(true);
  const [signed, setSigned] = useState<string | null>(null);
  const [shown, setShown] = useState(40);
  const [draftMenu, setDraftMenu] = useState(false);
  /** The first screen of an empty roster: choose how to draft. 'auto' shows the four styles; 'self' opens the builder. */
  const [start, setStart] = useState<'choose' | 'auto' | 'self'>('choose');
  const players = useMemo(
    () => eligiblePlayers(data).map((p) => ({ p, salary: computeSalary(p.avg), games: playerGamesInWeek(full, week, p.id).length })),
    [data, full, week],
  );
  const byId = useMemo(() => new Map(players.map((x) => [x.p.id, x])), [players]);
  const teams = useMemo(() => [...new Set(players.map((x) => x.p.team))].sort((a, b) => teamName(a).localeCompare(teamName(b))), [players]);
  const ros = roster(state);
  const salaryOf = (id: number | undefined) =>
    id === undefined ? 0 : (byId.get(id)?.salary.salary ?? (data.players[id] ? computeSalary(data.players[id].avg).salary : 0));
  const cost = ros.reduce((s, id) => s + salaryOf(id), 0);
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
      if (pickClass) return tierIndex(b.salary.classTiers[pickClass]) - tierIndex(a.salary.classTiers[pickClass]) || a.salary.salary - b.salary.salary;
      if (picking === 'reserve' || sort === 'salary-asc') return a.salary.salary - b.salary.salary || a.p.name.localeCompare(b.p.name);
      if (sort === 'name') return a.p.name.localeCompare(b.p.name);
      return b.salary.salary - a.salary.salary || a.p.name.localeCompare(b.p.name);
    });
  const hiddenByCap = matches.length - list.length;

  const scrollToList = (smooth = true) => document.getElementById('player-list')?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
  /** Saves a roster change; while signing slot by slot, moves on to the next empty spot. */
  const commit = (slots: SetupState['slots'], reserves: number[]) => {
    props.onChange({ ...state, slots, reserves, gamePicks: {} });
    if (!picking) return;
    const next = nextTarget(slots, reserves);
    setPicking(next);
    setShown(40);
    if (next) scrollToList(false);
    else window.scrollTo({ top: 0, behavior: 'smooth' });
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
  const remove = (id: number) =>
    props.onChange({
      ...state,
      slots: Object.fromEntries(Object.entries(state.slots).filter(([, v]) => v !== id)),
      reserves: state.reserves.filter((r) => r !== id),
      gamePicks: {},
    });
  const startPicking = (t: Target) => {
    setPicking(t);
    setGoodOnly(true);
    setSigned(null);
    setShown(40);
    scrollToList();
  };
  const draft = (mode: (typeof DRAFT_MODES)[number]['id']) => {
    setDraftMenu(false);
    setPicking(null);
    const d = gameDraft(data, week, mode, DRAFT_WEIGHTS, CAP);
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

  const who = (id: number, c?: HeroClass) => {
    const x = byId.get(id);
    const p = data.players[id];
    return (
      <span className="stack" style={{ gap: 2, minWidth: 0 }}>
        <span className="row" style={{ gap: 6, flexWrap: 'nowrap', minWidth: 0 }}>
          <strong className="ellip">{p?.name ?? id}</strong>
          {c && p && <TierChip t={seasonTier(c, p.avg)} />}
        </span>
        <span className="small muted">
          {p?.team} · {x?.salary.salary ?? '?'} gold · {x?.games ?? 0} game{x?.games === 1 ? '' : 's'}
        </span>
      </span>
    );
  };

  if (ros.length === 0 && start !== 'self') {
    const settings = (
      <>
        {SEASON_INFO.length > 1 && (
          <label className="row small">
            <span className="eyebrow">Season</span>
            <select
              className="input"
              value={state.season}
              onChange={(e) => props.onChange({ ...emptySetup(e.target.value), encounter: state.encounter })}
              aria-label="Season"
            >
              {SEASON_INFO.map((x) => (
                <option key={x.season} value={x.season}>
                  {seasonLabel(x.season)}
                  {x.live ? ' · live' : ' · replay'}
                </option>
              ))}
            </select>
          </label>
        )}
        {liveNote(state.season) && <p className="small muted">{liveNote(state.season)}</p>}
        <label className="row small">
          <span className="eyebrow">Week</span>
          <select
            className="input"
            value={state.weekIndex}
            onChange={(e) => props.onChange({ ...state, weekIndex: Number(e.target.value), gamePicks: {} })}
            aria-label="Week"
          >
            {full.weeks
              .filter((w) => w.gameIds.length > 0)
              .map((w) => (
                <option key={w.index} value={w.index}>
                  Week {w.index} · {weekRange(w)}
                </option>
              ))}
          </select>
        </label>
      </>
    );
    return (
      <div className="wrap setup">
        <Steps step="roster" onGo={props.onGo} />
        <h1>Build your roster</h1>
        <p>Your team is made up of five heroes. Each plays a position based on a traditional RPG class.</p>
        <ClassGuide />
        <p>Each hero will be powered by the performance of a real player you choose using your salary cap.</p>
        <p>You can choose to auto-draft players or choose for yourself.</p>
        {start === 'choose' ? (
          <div className="draftgrid">
            <button className="draftpick" onClick={() => setStart('auto')}>
              <strong>⚡ Auto-draft</strong>
              <span className="small muted">Pick a style and all {rules.salary.rosterSize} spots fill for you. You can swap anyone afterwards.</span>
            </button>
            <button className="draftpick" onClick={() => setStart('self')}>
              <strong>✍️ Self-draft</strong>
              <span className="small muted">Sign each hero and reserve yourself, with the best fits shown first.</span>
            </button>
          </div>
        ) : (
          <div className="panel">
            <h3>Choose a style</h3>
            <span className="small muted">
              Every style also favors players with more <Rich>touches</Rich> and more games this week. All four play about as well.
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
        {settings}
        <Footer
          back={{ label: 'Title', onClick: props.onBack }}
          status={
            <span>
              Heroes 0/{SETUP_CLASSES.length} · Reserves 0/{RESERVES}
            </span>
          }
          next={{ label: 'Encounter', onClick: props.onNext, disabled: true }}
        />
      </div>
    );
  }

  return (
    <div className="wrap setup">
      <Steps step="roster" onGo={props.onGo} />
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h1>Build your roster</h1>
        {ros.length > 0 && (
          <div className="draftwrap">
            <button className="btn small" aria-expanded={draftMenu} onClick={() => setDraftMenu((v) => !v)}>
              Auto-draft ▾
            </button>
            {draftMenu && (
              <div className="draftmenu" role="menu">
                {DRAFT_MODES.map((m) => (
                  <button key={m.id} role="menuitem" onClick={() => draft(m.id)}>
                    <strong>
                      {m.icon} {m.label}
                    </strong>
                    <span className="small muted">{m.blurb}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      <p className="small muted">
        Sign one player for each hero and {RESERVES} reserves under the {CAP}-gold cap.
      </p>
      <details className="more">
        <summary>How signing works</summary>
        <p className="small muted">
          Every player has a season tier in each hero class. Tap <strong>Find</strong> on a hero to see the best fits first, then <strong>Sign</strong>. A
          player’s game this week sets their hero’s tier, touches and defense, and brings the player they faced into the horde. Reserves cover a hero whose
          player has no game.
        </p>
      </details>
      {SEASON_INFO.length > 1 && (
        <label className="row small">
          <span className="eyebrow">Season</span>
          <select
            className="input"
            value={state.season}
            onChange={(e) => props.onChange({ ...emptySetup(e.target.value), encounter: state.encounter })}
            aria-label="Season"
          >
            {SEASON_INFO.map((s) => (
              <option key={s.season} value={s.season}>
                {seasonLabel(s.season)}
                {s.live ? ' · live' : ' · replay'}
              </option>
            ))}
          </select>
        </label>
      )}
      {liveNote(state.season) && <p className="small muted">{liveNote(state.season)}</p>}
      {ros.length > 0 && SEASON_INFO.length > 1 && <p className="small muted">Changing the season clears your roster.</p>}
      <label className="row small">
        <span className="eyebrow">Week</span>
        <select
          className="input"
          value={state.weekIndex}
          onChange={(e) => props.onChange({ ...state, weekIndex: Number(e.target.value), gamePicks: {} })}
          aria-label="Week"
        >
          {full.weeks
            .filter((w) => w.gameIds.length > 0)
            .map((w) => (
              <option key={w.index} value={w.index}>
                Week {w.index} · {weekRange(w)}
              </option>
            ))}
        </select>
      </label>

      <div className="panel">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <span className="eyebrow">Salary cap</span>
          <span className={`small num ${overCap ? 'err' : ''}`}>
            {cost} / {CAP} gold
          </span>
        </div>
        <span className="capbar" aria-hidden="true">
          <i className={overCap ? 'over' : ''} style={{ width: `${Math.min(100, (cost / CAP) * 100)}%` }} />
        </span>
        <span className="eyebrow">Heroes</span>
        {SETUP_CLASSES.map((c) => {
          const id = state.slots[c];
          const info = CLASS_INFO[c as Cls];
          return (
            <div key={c} className={`rosterslot ${picking === c ? 'picking' : ''}`}>
              <span className="rclass">
                {info.icon} {info.name}
              </span>
              {id !== undefined ? (
                <>
                  <button className="slotwho" onClick={() => startPicking(c)} aria-label={`Replace ${data.players[id]?.name} as ${info.name}`}>
                    {who(id, c)}
                  </button>
                  <button className="btn quiet small" onClick={() => remove(id)} aria-label={`Release ${data.players[id]?.name}`}>
                    ✕
                  </button>
                </>
              ) : (
                <button className="btn small findbtn" style={{ gridColumn: 'span 2' }} onClick={() => startPicking(c)}>
                  Find a {info.name} →
                </button>
              )}
            </div>
          );
        })}
        <span className="eyebrow">Reserves</span>
        {Array.from({ length: RESERVES }, (_, i) => state.reserves[i]).map((id, i) =>
          id !== undefined ? (
            <div key={id} className="rosterslot">
              <span className="rclass">Reserve</span>
              {who(id)}
              <button className="btn quiet small" onClick={() => remove(id)} aria-label={`Release ${data.players[id]?.name}`}>
                ✕
              </button>
            </div>
          ) : (
            <div key={`empty-${i}`} className={`rosterslot ${picking === 'reserve' && i === state.reserves.length ? 'picking' : ''}`}>
              <span className="rclass">Reserve</span>
              {i === state.reserves.length ? (
                <button className="btn small findbtn" style={{ gridColumn: 'span 2' }} onClick={() => startPicking('reserve')}>
                  Find a reserve →
                </button>
              ) : (
                <span className="small muted" style={{ gridColumn: 'span 2' }}>
                  Empty
                </span>
              )}
            </div>
          ),
        )}
      </div>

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
                  {p.team} · {salary.salary} gold · {games} game{games === 1 ? '' : 's'} this week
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
      <Footer
        back={{ label: 'Title', onClick: props.onBack }}
        status={<span className={overCap ? 'err' : ready ? 'ok' : undefined}>{status}</span>}
        next={{ label: 'Encounter', onClick: props.onNext, disabled: !ready }}
      />
    </div>
  );
}

// ---------- Choose your encounter ----------

const HORDE_FOES: EnemyKind[] = ['ogre', 'shaman', 'cutthroat', 'hexer', 'sharpshooter'];
/** The encounters the play-calling game can play so far (each one's card is its ui.tsx's `pick`). */
const PLAYABLE: string[] = ENCOUNTERS;

export function EncounterScreen(props: {
  state: SetupState;
  difficulty: Difficulty;
  onChange: (s: SetupState) => void;
  onNext: () => void;
  onBack: () => void;
  onGo: (s: SetupStep) => void;
}) {
  const { state } = props;
  const skip = skipsAssign(state);
  return (
    <div className="wrap setup">
      <Steps step="encounter" onGo={props.onGo} />
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h1>Choose your encounter</h1>
        <span className="tier">{props.difficulty === 'hard' ? 'Hard' : 'Normal'}</span>
      </div>
      <p className="small muted">Where the party plays this week. Your players’ opponents decide how strong each Champion is and how big the horde is.</p>
      {ENCOUNTERS.map((e) => {
        const id: string = e;
        const chosen = state.encounter === id;
        const pick = encounterUI(e)!.pick;
        return (
          <div
            key={id}
            role="radio"
            tabIndex={0}
            aria-checked={chosen}
            className={`panel enccard ${chosen ? 'on' : ''}`}
            onClick={() => props.onChange({ ...state, encounter: id })}
            onKeyDown={(ev) => (ev.key === 'Enter' || ev.key === ' ') && (ev.preventDefault(), props.onChange({ ...state, encounter: id }))}
          >
            <span className="row" style={{ justifyContent: 'space-between' }}>
              <h3>{encounterWords(e).name}</h3>
              {chosen && <span className="chip ball">Chosen</span>}
            </span>
            <span className="small muted">{pick.blurb}</span>
            <span className="small">{pick.boss()}</span>
            <details className="more" onClick={(ev) => ev.stopPropagation()}>
              <summary>Foes and rules</summary>
              <div className="stack" style={{ gap: 6 }}>
                <span className="small">
                  {HORDE_FOES.map((k) => (
                    <span key={k} className="foe">
                      {enemyInfo(k, e).icon} {short(enemyInfo(k, e).name)}
                    </span>
                  ))}
                </span>
                <span className="small muted">{pick.rules()}</span>
              </div>
            </details>
          </div>
        );
      })}
      <Footer
        back={{ label: 'Roster', onClick: props.onBack }}
        status={`${encounterWords(isEncounter(state.encounter) ? state.encounter : DEFAULT_ENCOUNTER).name}${skip ? ' · heroes set from your roster ✓' : ''}`}
        next={{
          label: skip ? 'Pick games' : 'Heroes',
          disabled: !PLAYABLE.includes(state.encounter),
          onClick: () => {
            if (!skip) return props.onNext();
            props.onChange(withSmartPicks(state));
            props.onGo('games');
          },
        }}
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
  const games = (id: number) => playerGamesInWeek(full, week, id).length;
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
    const next = suggestHeroes(data, full, state.weekIndex, ros);
    const placed = new Set(Object.values(next));
    props.onChange({ ...state, slots: next, reserves: ros.filter((id) => !placed.has(id)), gamePicks: {} });
  };
  const complete = SETUP_CLASSES.every((c) => state.slots[c] !== undefined);
  const playing = SETUP_CLASSES.filter((c) => state.slots[c] !== undefined && games(state.slots[c]!) > 0).length;

  return (
    <div className="wrap setup">
      <Steps step="assign" onGo={props.onGo} />
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h1>Assign your heroes</h1>
        <button className="btn small" onClick={suggest}>
          Suggest
        </button>
      </div>
      <p className="small muted">
        Put one rostered player on each hero. Their season in that class is a guide; the game you pick next sets the hero’s tier, touches and defense. A player
        with no game this week sits out the whole game.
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
                {games(p.id) > 0 ? <span className="chip open">{games(p.id)} games this week</span> : <span className="chip ball">No game: sits out</span>}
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
        back={{ label: 'Encounter', onClick: props.onBack }}
        status={complete ? `${playing} of 5 heroes play this week` : 'Assign all five heroes'}
        next={{
          label: 'Pick games',
          disabled: !complete || playing === 0,
          onClick: () => {
            props.onChange(withSmartPicks(state));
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
  const full = seasonData(state.season);
  const week = full.weeks.find((w) => w.index === state.weekIndex)!;
  const heroes = SETUP_CLASSES.filter((c) => state.slots[c] !== undefined);
  const gamesOf = (c: HeroClass) => playerGamesInWeek(full, week, state.slots[c]!);
  const playing = heroes.filter((c) => gamesOf(c).length > 0);
  const allPicked = playing.every((c) => state.gamePicks[c]);
  const pick = (c: HeroClass, gid: string) => props.onChange({ ...state, gamePicks: { ...state.gamePicks, [c]: gid } });
  const [open, setOpen] = useState<Partial<Record<HeroClass, boolean>>>({});
  const smartKey = `${state.weekIndex}|${state.encounter}|${JSON.stringify(state.slots)}`;
  // smartKey covers what Smart pick reads (the week, encounter and heroes).
  const smart = useMemo(() => smartPicks(full, state.weekIndex, state.slots, undefined, state.encounter), [smartKey, full]);
  const isSmart = playing.length > 0 && playing.every((c) => state.gamePicks[c] === smart[c]);
  const why = useMemo(() => smartWhy(full, state.weekIndex, state.slots, smart, state.encounter), [smart, full]);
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
          onClick={() => props.onChange({ ...state, gamePicks: { ...state.gamePicks, ...mostTouches(full, state.weekIndex, state.slots) } })}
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
                  {open[c] ? 'Less ▴' : 'Box scores ▾'}
                </button>
              )}
            </span>
            {gids.length > 0 && <span className="small muted">Offense is rated on {OFFENSE_STAT[c as Cls]}.</span>}
            {gids.length === 0 && <span className="small err">No game this week: the {info.name} sits out the whole game.</span>}
            {gids.map((gid) => {
              const h = heroFromGame(full, c, pid, gid);
              const m = mirror(c, pid, gid);
              const t = teamOf(full, pid, gid);
              const kind = m?.enemy;
              const selected = state.gamePicks[c] === gid;
              return (
                <button key={gid} className={`gamecard ${selected ? 'on' : ''}`} aria-pressed={selected} onClick={() => pick(c, gid)}>
                  <span className="row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
                    <span className="row" style={{ gap: 6, flexWrap: 'nowrap' }}>
                      <span className="pickmark" aria-hidden="true">
                        {selected ? '✓' : ''}
                      </span>
                      <strong className="small">
                        {shortDate(h.date)} ·{' '}
                        <span className="num" style={{ whiteSpace: 'nowrap' }}>
                          {resultText(full, gid, pid)}
                        </span>
                      </strong>
                    </span>
                    <span className="row" style={{ gap: 4, flexWrap: 'nowrap' }}>
                      <span className="small muted num">{offenseSum(c as Cls, h.line)}</span>
                      <TierChip t={h.tier} />
                    </span>
                  </span>
                  {open[c] && <span className="small muted num">{statText(playerLine(full, gid, pid)!)}</span>}
                  <span className="row" style={{ gap: 6 }}>
                    <span className="chip">🏀 {h.touches} touches</span>
                    <TierChip t={h.defTier} prefix="Defense" />
                    {h.tripleDouble ? (
                      <span className="chip special td">★★ TD special</span>
                    ) : h.doubleDouble ? (
                      <span className="chip special">★ DD special</span>
                    ) : null}
                  </span>
                  {m && kind && (
                    <span className="small brings">
                      Brings {enemyInfo(kind, enc).icon} <strong>{short(enemyInfo(kind, enc).name)}</strong> · {tierLabel(m.tier ?? 'average')} · {m.hp} HP ·{' '}
                      {minion(t.pts, t.goblins)} {minions}
                      {open[c] && (
                        <>
                          <br />
                          <span className="muted">
                            {full.players[m.source!.playerId]?.name} · their team scored {t.pts}
                          </span>
                        </>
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
        back={{ label: 'Heroes', onClick: props.onBack }}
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
