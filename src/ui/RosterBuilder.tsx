import { useEffect, useMemo, useRef, useState } from 'react';
import type { PlayerSummary, SeasonData, StatKey, StatLine } from '../data/types';
import { DRAFT_MODES, autoDraft } from '../app/autoDraft';
import { MOVES_PER_CHAPTER, currentWeek, rosterCost, rosterMoves, type SaveGame } from '../app/game';
import { eligiblePlayers } from '../engine/calibration';
import { computeSalary, gearDamage, seasonTier, type SalaryBreakdown } from '../engine/rating';
import { playerGamesInWeek } from '../engine/week';
import { CLASSES, rules, tierIndex, type HeroClass } from '../rules';
import { teamName } from '../data/teams';
import { capOf, raiseCap } from '../app/gold';
import { DifficultyPicker } from './DifficultyPicker';
import { Bar, CLASS_ICON, TIER_LABEL, TierChip, gamesCount, money } from './common';
import { SetupFooter } from './SetupSteps';

type Sort = 'salary' | 'salary-asc' | 'name';
/** What the list is signing for: a hero slot, a reserve, or nothing (browsing). */
type Target = HeroClass | 'reserve';
type Slots = Partial<Record<HeroClass, number>>;
const RESERVES = rules.salary.rosterSize - rules.salary.heroSlots;

interface StatChip {
  label: string;
  value: string;
  /** Feeds the selected class's energy. */
  hl: boolean;
}

const BASE_STATS: { key: StatKey; label: string }[] = [
  { key: 'pts', label: 'PTS' },
  { key: 'reb', label: 'REB' },
  { key: 'ast', label: 'AST' },
  { key: 'stl', label: 'STL' },
  { key: 'blk', label: 'BLK' },
];
const EXTRA_LABEL: Partial<Record<StatKey, string>> = { fg3m: '3PM', ftm: 'FTM', oreb: 'OREB', dreb: 'DREB', tov: 'TO' };

/**
 * Season averages for the roster list. With a class selected, the stats that
 * feed that class's energy are highlighted, and any it uses beyond the base
 * five (3PM, FTM, shooting %, turnovers) are added.
 */
function playerStats(avg: StatLine, c?: HeroClass): StatChip[] {
  const cls = c ? rules.classes[c] : undefined;
  const used = new Set(Object.keys(cls?.rating ?? {}) as StatKey[]);
  const chips: StatChip[] = BASE_STATS.map(({ key, label }) => ({
    label,
    value: avg[key].toFixed(1),
    hl: used.has(key) || (key === 'reb' && (used.has('oreb') || used.has('dreb'))),
  }));
  if (!cls) return chips;
  for (const key of used) {
    if (BASE_STATS.some((b) => b.key === key) || key === 'dreb') continue;
    chips.push({ label: EXTRA_LABEL[key] ?? key.toUpperCase(), value: avg[key].toFixed(1), hl: true });
  }
  for (const m of cls.modifiers) {
    if (m.type === 'percentage') {
      const pct = avg[m.attempts] > 0 ? (avg[m.made] / avg[m.attempts]) * 100 : 0;
      chips.push({ label: m.label, value: `${pct.toFixed(0)}%`, hl: true });
    } else if (m.type === 'perTurnover') {
      chips.push({ label: 'TO', value: avg.tov.toFixed(1), hl: true });
    }
  }
  return chips;
}

/** Splits a saved roster into class slots and reserves. */
function initialSlots(game: SaveGame, data: SeasonData): { slots: Slots; reserves: number[] } {
  const slots: Slots = {};
  for (const c of CLASSES) {
    const id = game.assignments[c];
    if (id !== undefined && game.roster.includes(id)) slots[c] = id;
  }
  const placed = new Set(Object.values(slots));
  const rest = game.roster.filter((id) => !placed.has(id));
  // Older saves have no assignments: fill empty classes with the best fit first.
  for (const c of CLASSES) {
    if (slots[c] !== undefined || rest.length <= RESERVES) continue;
    rest.sort((a, b) => tierIndex(seasonTier(c, data.players[b].avg)) - tierIndex(seasonTier(c, data.players[a].avg)));
    slots[c] = rest.shift();
  }
  return { slots, reserves: rest };
}

/** Games behind a player's ratings: in a live season, this season's plus any carried over from earlier seasons. */
function gpLabel(p: SeasonData['players'][number]): string {
  if (!p.form) return `${p.gp} GP`;
  return p.form.prior ? `${p.form.current} GP + ${p.form.prior} earlier` : `${p.form.current} GP`;
}

/** The next empty spot to fill: the first empty hero slot, then reserves. */
function nextTarget(slots: Slots, reserves: number[]): Target | null {
  const c = CLASSES.find((k) => slots[k] === undefined);
  if (c) return c;
  return reserves.length < RESERVES ? 'reserve' : null;
}

const className = (c: HeroClass) => rules.classes[c].name;

/** A player's best class fit, for the reserve list. */
function bestFit(salary: SalaryBreakdown): HeroClass {
  return [...CLASSES].sort((a, b) => tierIndex(salary.classTiers[b]) - tierIndex(salary.classTiers[a]))[0];
}

interface ListPlayer {
  p: PlayerSummary;
  salary: SalaryBreakdown;
  gamesThisWeek: number;
}

export function RosterBuilder({ data, game, onChange }: { data: SeasonData; game: SaveGame; onChange: (g: SaveGame) => void }) {
  const init = useMemo(() => initialSlots(game, data), [game, data]);
  const [slots, setSlots] = useState<Slots>(init.slots);
  const [reserves, setReserves] = useState<number[]>(init.reserves);
  const [query, setQuery] = useState('');
  const [team, setTeam] = useState('');
  const [draftMenu, setDraftMenu] = useState(false);
  // Close the auto-draft menu on a tap outside it.
  useEffect(() => {
    if (!draftMenu) return;
    const close = (ev: PointerEvent) => !(ev.target as Element).closest?.('.draft-menu-wrap') && setDraftMenu(false);
    window.addEventListener('pointerdown', close);
    return () => window.removeEventListener('pointerdown', close);
  }, [draftMenu]);
  const [sort, setSort] = useState<Sort>('salary');
  const [picking, setPicking] = useState<Target | null>(null);
  const [goodOnly, setGoodOnly] = useState(true);
  const [fitsCap, setFitsCap] = useState(true);
  const [filters, setFilters] = useState(false);
  const [sheet, setSheet] = useState<number | null>(null);
  /** "✓ X signed as Warrior", shown while the list moves on to the next slot. */
  const [signed, setSigned] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const week = currentWeek(game, data);
  const cap = capOf(game);
  const capRaise = rules.salary.gold.capRaise;
  const size = rules.salary.rosterSize;

  const players = useMemo<ListPlayer[]>(
    () =>
      eligiblePlayers(data).map((p) => ({
        p,
        salary: computeSalary(p.avg),
        gamesThisWeek: week ? playerGamesInWeek(data, week, p.id).length : 0,
      })),
    [data, week],
  );
  const byId = useMemo(() => new Map(players.map((x) => [x.p.id, x])), [players]);
  const teams = useMemo(() => [...new Set(players.map((x) => x.p.team))].sort((a, b) => teamName(a).localeCompare(teamName(b))), [players]);

  const roster = [...CLASSES.map((c) => slots[c]).filter((x): x is number => x !== undefined), ...reserves];
  const cost = rosterCost(roster, data);
  const moves = rosterMoves(game, roster);
  const isChapterMove = game.chapterRoster !== null;
  const pickClass = picking && picking !== 'reserve' ? picking : undefined;
  const salaryOf = (id: number | undefined) => (id === undefined ? 0 : (byId.get(id)?.salary.salary ?? 0));
  // Cap room for the next signing. Replacing a hero frees their salary only when reserves are full (otherwise they move there).
  const room = cap - cost + (pickClass && slots[pickClass] !== undefined && reserves.length >= RESERVES ? salaryOf(slots[pickClass]) : 0);
  const q = query.trim().toLowerCase();
  const matches = players
    .filter((x) => !roster.includes(x.p.id))
    .filter((x) => !team || x.p.team === team)
    .filter((x) => !q || x.p.name.toLowerCase().includes(q) || x.p.team.toLowerCase() === q || teamName(x.p.team).toLowerCase().includes(q))
    .filter((x) => !goodOnly || !pickClass || tierIndex(x.salary.classTiers[pickClass]) >= tierIndex('good'));
  const list = matches
    .filter((x) => !fitsCap || x.salary.salary <= room)
    .sort((a, b) => {
      if (pickClass)
        return (
          tierIndex(b.salary.classTiers[pickClass]) - tierIndex(a.salary.classTiers[pickClass]) ||
          a.salary.salary - b.salary.salary ||
          a.p.name.localeCompare(b.p.name)
        );
      if (picking === 'reserve' || sort === 'salary-asc') return a.salary.salary - b.salary.salary || a.p.name.localeCompare(b.p.name);
      if (sort === 'name') return a.p.name.localeCompare(b.p.name);
      return b.salary.salary - a.salary.salary || a.p.name.localeCompare(b.p.name);
    });
  const hiddenByCap = matches.length - list.length;

  /** Saves a signing, then (when signing slot by slot) moves on to the next empty spot. */
  const commit = (nextSlots: Slots, nextReserves: number[]) => {
    setSlots(nextSlots);
    setReserves(nextReserves);
    setSheet(null);
    if (!picking) return;
    const next = nextTarget(nextSlots, nextReserves);
    setPicking(next);
    if (next) listRef.current?.scrollIntoView({ block: 'start' });
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  /** Puts a player in a class slot; whoever held it moves to reserves if there's room. */
  const signClass = (c: HeroClass, id: number) => {
    setSigned(`${data.players[id]?.name} signed as ${className(c)}`);
    const displaced = slots[c];
    const nextReserves = reserves.filter((r) => r !== id);
    if (displaced !== undefined && nextReserves.length < RESERVES) nextReserves.push(displaced);
    commit({ ...Object.fromEntries(Object.entries(slots).filter(([, v]) => v !== id)), [c]: id }, nextReserves);
  };
  const signReserve = (id: number) => {
    if (reserves.length >= RESERVES) return;
    setSigned(`${data.players[id]?.name} signed as a reserve`);
    commit(slots, [...reserves, id]);
  };
  const remove = (id: number) => {
    setSlots(Object.fromEntries(Object.entries(slots).filter(([, v]) => v !== id)) as Slots);
    setReserves(reserves.filter((r) => r !== id));
  };
  const promote = (id: number) => {
    const empty = CLASSES.find((c) => slots[c] === undefined);
    if (!empty) return;
    setReserves(reserves.filter((r) => r !== id));
    setSlots({ ...slots, [empty]: id });
  };
  const startPicking = (t: Target) => {
    setPicking(t);
    setSigned(null);
    setGoodOnly(true);
    listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const runDraft = (mode: (typeof DRAFT_MODES)[number]['id']) => {
    setDraftMenu(false);
    const d = autoDraft(data, week, mode, undefined, undefined, cap);
    if (!d) return;
    setSlots(d.slots);
    setReserves(d.reserves);
    setPicking(null);
  };

  const emptyClasses = CLASSES.filter((c) => slots[c] === undefined);
  const filled = CLASSES.length - emptyClasses.length;
  const overCap = cost > cap;
  const tooManyMoves = isChapterMove && moves > MOVES_PER_CHAPTER;
  const ready = emptyClasses.length === 0 && reserves.length >= RESERVES && !overCap && !tooManyMoves;
  const status = overCap
    ? `⚠ ${money(cost - cap)} over the cap`
    : tooManyMoves
      ? `⚠ ${moves} moves made: only ${MOVES_PER_CHAPTER} allowed`
      : ready
        ? `✓ Roster ready · ${money(cap - cost)} left`
        : `Heroes ${filled}/${CLASSES.length} · Reserves ${reserves.length}/${RESERVES} · ${money(cap - cost)} left`;

  const sheetPlayer = sheet !== null ? byId.get(sheet) : undefined;

  return (
    <div className="stack">
      <div className="stack" style={{ gap: 4 }}>
        <div className="spread">
          <h1>{isChapterMove ? 'New chapter: roster moves' : 'Build your roster'}</h1>
          {!isChapterMove && roster.length > 0 && (
            <div className="draft-menu-wrap">
              <button
                className="btn small"
                aria-expanded={draftMenu}
                onClick={() => setDraftMenu((v) => !v)}
                title="Fill the roster automatically: starters for a style, cheap reserves"
              >
                Auto-draft ▾
              </button>
              {draftMenu && (
                <div className="draft-menu" role="menu">
                  {DRAFT_MODES.map((m) => (
                    <button key={m.id} role="menuitem" className="draft-mode" onClick={() => runDraft(m.id)}>
                      <strong>
                        {m.icon} {m.label}
                      </strong>
                      <span className="tiny muted">{m.blurb}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
        <p className="muted small" style={{ margin: 0 }}>
          {isChapterMove
            ? `Release and sign up to ${MOVES_PER_CHAPTER} players under the cap. Hero progress stays with the heroes.`
            : `Sign a player for each of your ${CLASSES.length} heroes, plus ${RESERVES} reserves, under the ${money(cap)} cap.`}
        </p>
        <details className="intro-more">
          <summary>How signing works ▾</summary>
          <p className="muted small" style={{ margin: 0 }}>
            Every player has a tier in each hero class (Cold, Average, Good, Great, Elite), from the stats that class runs on. A higher tier means more gear
            damage, and costs more. Tap <strong>Find</strong> on a hero to see the best fits first, then <strong>Sign</strong>. Reserves cover heroes whose
            player has no game; you can reshuffle heroes every week.
          </p>
        </details>
        {isChapterMove && (
          <div className="card flat">
            <DifficultyPicker value={game.difficulty} onChange={(difficulty) => onChange({ ...game, difficulty })} />
          </div>
        )}
      </div>

      {!isChapterMove && roster.length === 0 && (
        <div className="card stack">
          <div className="stack" style={{ gap: 2 }}>
            <h2 style={{ margin: 0 }}>⚡ Quick start: auto-draft</h2>
            <p className="small muted" style={{ margin: 0 }}>
              Pick a style and all {size} spots fill under the cap. You can swap anyone afterwards.
            </p>
          </div>
          <div className="draft-choice">
            {DRAFT_MODES.map((m) => (
              <button key={m.id} className="draft-mode" onClick={() => runDraft(m.id)}>
                <strong>
                  {m.icon} {m.label}
                </strong>
                <span className="tiny muted">{m.blurb}</span>
              </button>
            ))}
          </div>
          <p className="small muted" style={{ margin: 0 }}>
            Or build it yourself: tap <strong>Find</strong> on a hero below.
          </p>
        </div>
      )}

      <div className="card stack">
        <Bar
          kind="cap"
          value={cost}
          max={cap}
          label={
            <>
              <span>
                {roster.length}/{size} players{isChapterMove && ` · ${moves}/${MOVES_PER_CHAPTER} moves`}
              </span>
              <span className={overCap ? 'warn' : ''}>
                {cost} / {money(cap)} · {money(Math.max(0, cap - cost))} left
              </span>
            </>
          }
        />
        {(game.gold > 0 || game.capBonus > 0) && (
          <div className="spread tiny">
            <span className="muted">
              💰 {game.gold} gold{game.capBonus > 0 && ` · cap includes +${game.capBonus} bought with gold`}
            </span>
            <button
              className="btn ghost small"
              style={{ minHeight: 30 }}
              disabled={game.gold < capRaise.cost}
              onClick={() => onChange(raiseCap(game))}
              title="Permanent: the extra room stays for the rest of the run"
            >
              Raise cap +{capRaise.step} · {capRaise.cost} gold
            </button>
          </div>
        )}
        <div className="slot-list">
          {CLASSES.map((c) => {
            const id = slots[c];
            const p = id !== undefined ? data.players[id] : undefined;
            return (
              <div key={c} className={`slot-row${picking === c ? ' picking' : ''}`}>
                <span className="slot-label">
                  {CLASS_ICON[c]} {className(c)}
                </span>
                {p ? (
                  <button className="slot-who plain" onClick={() => startPicking(c)} aria-label={`Replace ${p.name} as ${className(c)}`}>
                    <span className="slot-name-line">
                      <span className="slot-name">{p.name}</span>
                      <TierChip tier={seasonTier(c, p.avg)} />
                    </span>
                    <span className="tiny muted num">
                      Gear {gearDamage(c, p.avg)} · {money(salaryOf(p.id))} · {gamesCount(byId.get(p.id)?.gamesThisWeek ?? 0)}
                    </span>
                  </button>
                ) : (
                  <button className="btn small slot-find" onClick={() => startPicking(c)}>
                    Find a {className(c).toLowerCase()} →
                  </button>
                )}
                {p ? (
                  <button className="btn ghost small icon-btn" onClick={() => remove(p.id)} aria-label={`Remove ${p.name}`}>
                    ✕
                  </button>
                ) : (
                  <span />
                )}
              </div>
            );
          })}
          {Array.from({ length: RESERVES }, (_, i) => {
            const id = reserves[i];
            const p = id !== undefined ? data.players[id] : undefined;
            return (
              <div key={`r${i}`} className={`slot-row${picking === 'reserve' && i === reserves.length ? ' picking' : ''}`}>
                <span className="slot-label">🪑 Reserve</span>
                {p ? (
                  <span className="slot-who">
                    <span className="slot-name">{p.name}</span>
                    <span className="row tiny muted num" style={{ gap: 4 }}>
                      {money(salaryOf(p.id))} · {gamesCount(byId.get(p.id)?.gamesThisWeek ?? 0)}
                      {emptyClasses.length > 0 && (
                        <button className="btn ghost small" style={{ minHeight: 26, padding: '0 6px' }} onClick={() => promote(p.id)}>
                          Make {className(emptyClasses[0])} ↑
                        </button>
                      )}
                    </span>
                  </span>
                ) : i === reserves.length ? (
                  <button className="btn small slot-find" onClick={() => startPicking('reserve')}>
                    Find a reserve →
                  </button>
                ) : (
                  <span className="tiny faint">Empty</span>
                )}
                {p ? (
                  <button className="btn ghost small icon-btn" onClick={() => remove(p.id)} aria-label={`Remove ${p.name}`}>
                    ✕
                  </button>
                ) : (
                  <span />
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="stack" ref={listRef} style={{ gap: 8, scrollMarginTop: 64 }}>
        {picking ? (
          <div className="picking-bar">
            <span className="small stack" style={{ gap: 0 }}>
              {signed && <span className="good tiny">✓ {signed}</span>}
              <span>
                <strong>Signing: {pickClass ? `${CLASS_ICON[pickClass]} ${className(pickClass)}` : '🪑 a reserve'}</strong>
                <span className="muted">
                  {pickClass
                    ? slots[pickClass] !== undefined
                      ? ' · replaces ' + data.players[slots[pickClass]!]?.name
                      : ' · best fits first'
                    : ' · cheapest first'}
                </span>
              </span>
            </span>
            <button className="btn ghost small" onClick={() => setPicking(null)}>
              Done
            </button>
          </div>
        ) : (
          <h2 style={{ margin: 0 }}>All players</h2>
        )}
        <div className="row" style={{ flexWrap: 'nowrap' }}>
          <input
            className="input"
            id="player-search"
            style={{ flex: '1 1 auto', minWidth: 0 }}
            placeholder="Search players or teams"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button className="btn small" style={{ whiteSpace: 'nowrap' }} aria-expanded={filters} onClick={() => setFilters((v) => !v)}>
            Filters{team || (!picking && sort !== 'salary') ? ' •' : ''} ▾
          </button>
        </div>
        {filters && (
          <div className="row">
            <select
              className="input"
              id="player-team"
              style={{ flex: '1 1 160px' }}
              value={team}
              onChange={(e) => setTeam(e.target.value)}
              aria-label="Filter by team"
            >
              <option value="">All teams</option>
              {teams.map((t) => (
                <option key={t} value={t}>
                  {teamName(t)} ({t})
                </option>
              ))}
            </select>
            {!picking && (
              <select
                className="input"
                id="player-sort"
                style={{ flex: '1 1 160px' }}
                value={sort}
                onChange={(e) => setSort(e.target.value as Sort)}
                aria-label="Sort"
              >
                <option value="salary">Salary: high to low</option>
                <option value="salary-asc">Salary: low to high</option>
                <option value="name">Name</option>
              </select>
            )}
          </div>
        )}
        <div className="row" style={{ gap: 6 }}>
          <button className="chip add-chip filter-chip" aria-pressed={fitsCap} onClick={() => setFitsCap((v) => !v)}>
            {fitsCap ? '✓ ' : ''}Fits my cap ({money(Math.max(0, room))})
          </button>
          {pickClass && (
            <button className="chip add-chip filter-chip" aria-pressed={goodOnly} onClick={() => setGoodOnly((v) => !v)}>
              {goodOnly ? '✓ ' : ''}Good or better
            </button>
          )}
        </div>

        <div className="stack" style={{ gap: 6 }}>
          {list.slice(0, 150).map((x) => (
            <PlayerRow
              key={x.p.id}
              x={x}
              target={picking}
              slots={slots}
              data={data}
              overCap={cost + x.salary.salary > cap}
              onSign={() => (pickClass ? signClass(pickClass, x.p.id) : signReserve(x.p.id))}
              onOpen={() => setSheet(x.p.id)}
            />
          ))}
          {list.length > 150 && <p className="muted small">Showing 150 of {list.length}. Search to narrow the list.</p>}
          {list.length === 0 && (
            <p className="muted small">
              No players match.{' '}
              {hiddenByCap > 0
                ? `${hiddenByCap} more cost over your ${money(Math.max(0, room))} of room: turn off Fits my cap to see them.`
                : `Rostered players and deep-bench players (under ${data.prior ? rules.salary.eligibility.formGames : rules.salary.eligibility.minGames} games or ${rules.salary.eligibility.minMinutesPerGame} minutes a game) aren't listed.`}
            </p>
          )}
        </div>
      </div>

      {sheetPlayer && (
        <PlayerSheet
          x={sheetPlayer}
          data={data}
          slots={slots}
          reservesFull={reserves.length >= RESERVES}
          overCap={cost + sheetPlayer.salary.salary > cap}
          onClass={(c) => signClass(c, sheetPlayer.p.id)}
          onReserve={() => signReserve(sheetPlayer.p.id)}
          onClose={() => setSheet(null)}
        />
      )}

      <SetupFooter status={<span className={overCap || tooManyMoves ? 'warn' : ready ? 'good' : undefined}>{status}</span>}>
        <button
          className="btn primary"
          disabled={!ready}
          onClick={() => {
            const changed = CLASSES.some((c) => slots[c] !== game.assignments[c]);
            onChange({
              ...game,
              roster,
              chapterRoster: null,
              assignments: slots,
              gamePicks: changed ? {} : game.gamePicks,
              phase: 'encounter',
            });
          }}
        >
          Next: Encounter →
        </button>
      </SetupFooter>
    </div>
  );
}

/** Five tiny tier chips, one per class, for browsing. */
function TierStrip({ salary, highlight }: { salary: SalaryBreakdown; highlight?: HeroClass }) {
  return (
    <div className="tiers">
      {CLASSES.map((c) => (
        <span key={c} className={`chip tier tier-${salary.classTiers[c]}${highlight === c ? ' hl' : ''}`} title={className(c)}>
          {CLASS_ICON[c]} {TIER_LABEL[salary.classTiers[c]]}
        </span>
      ))}
    </div>
  );
}

function PlayerRow({
  x,
  target,
  slots,
  data,
  overCap,
  onSign,
  onOpen,
}: {
  x: ListPlayer;
  target: Target | null;
  slots: Slots;
  data: SeasonData;
  overCap: boolean;
  onSign: () => void;
  onOpen: () => void;
}) {
  const { p, salary, gamesThisWeek } = x;
  const cls = target && target !== 'reserve' ? target : undefined;
  const body = (
    <>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontWeight: 650 }}>{p.name}</div>
        <div className="tiny muted num">
          {p.team} · {gpLabel(p)} · {gamesCount(gamesThisWeek)} this week
        </div>
        <div className="stat-line num">
          {playerStats(p.avg, cls).map((st) => (
            <span key={st.label} className={st.hl ? 'hl' : undefined}>
              <b>{st.value}</b> {st.label}
            </span>
          ))}
        </div>
      </div>
      <div
        className={`num salary${overCap ? ' warn' : ''}`}
        style={{ fontWeight: 700, textAlign: 'right' }}
        title={overCap ? 'Would put you over the cap' : undefined}
      >
        {money(salary.salary)}
      </div>
    </>
  );
  if (!target) {
    return (
      <button className="card flat player-row tappable" onClick={onOpen} aria-label={`${p.name}: sign`}>
        {body}
        <TierStrip salary={salary} />
      </button>
    );
  }
  const fit = cls ?? bestFit(salary);
  const replacing = cls && slots[cls] !== undefined ? data.players[slots[cls]!] : undefined;
  return (
    <div className="card flat player-row">
      {body}
      <div className="sign-btn">
        <span className="row" style={{ gap: 4 }}>
          {!cls && <span className="tiny muted">Best fit</span>}
          <TierChip tier={salary.classTiers[fit]} prefix={cls ? undefined : CLASS_ICON[fit]} />
          {cls && <span className="chip">Gear {gearDamage(cls, p.avg)}</span>}
        </span>
        <button className="btn small primary" onClick={onSign} title={replacing ? `Replaces ${replacing.name}` : undefined}>
          {cls ? (replacing ? `Swap in` : `Sign as ${className(cls)}`) : 'Sign as reserve'}
        </button>
      </div>
    </div>
  );
}

/** Tapping a player while browsing: their fit in each class, and where to sign them. */
function PlayerSheet({
  x,
  data,
  slots,
  reservesFull,
  overCap,
  onClass,
  onReserve,
  onClose,
}: {
  x: ListPlayer;
  data: SeasonData;
  slots: Slots;
  reservesFull: boolean;
  overCap: boolean;
  onClass: (c: HeroClass) => void;
  onReserve: () => void;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
  }, []);
  const { p, salary } = x;
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="sign-title" onClick={(e) => e.stopPropagation()}>
        <div className="spread" style={{ flexWrap: 'nowrap' }}>
          <div style={{ minWidth: 0 }}>
            <h2 id="sign-title" style={{ margin: 0 }}>
              {p.name}
            </h2>
            <div className="tiny muted num">
              {teamName(p.team)} · {gpLabel(p)} · <span className={`salary${overCap ? ' warn' : ''}`}>{money(salary.salary)}</span>
            </div>
          </div>
          <button ref={closeRef} className="btn ghost small" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        <div className="modal-body stack" style={{ gap: 6 }}>
          <div className="stat-line num">
            {playerStats(p.avg).map((st) => (
              <span key={st.label}>
                <b>{st.value}</b> {st.label}
              </span>
            ))}
          </div>
          {overCap && (
            <p className="small warn" style={{ margin: 0 }}>
              Signing this player would put you over the cap.
            </p>
          )}
          {CLASSES.map((c) => {
            const held = slots[c] !== undefined ? data.players[slots[c]!] : undefined;
            return (
              <button key={c} className="btn sheet-option" onClick={() => onClass(c)}>
                <span className="stack" style={{ gap: 2, minWidth: 0 }}>
                  <span className="row" style={{ gap: 6 }}>
                    <strong>
                      {CLASS_ICON[c]} {className(c)}
                    </strong>
                    <TierChip tier={salary.classTiers[c]} />
                    <span className="chip">Gear {gearDamage(c, p.avg)}</span>
                  </span>
                  <span className="tiny muted">{held ? `Replaces ${held.name}` : 'Empty slot'}</span>
                </span>
                <span className="small" style={{ color: 'var(--gold-2)' }}>
                  {held ? 'Swap in' : 'Sign'} ›
                </span>
              </button>
            );
          })}
          <button className="btn sheet-option" disabled={reservesFull} onClick={onReserve}>
            <span className="stack" style={{ gap: 2 }}>
              <strong>🪑 Reserve</strong>
              <span className="tiny muted">{reservesFull ? 'Reserves are full' : 'Covers any hero whose player has no game'}</span>
            </span>
            <span className="small" style={{ color: 'var(--gold-2)' }}>
              Sign ›
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
