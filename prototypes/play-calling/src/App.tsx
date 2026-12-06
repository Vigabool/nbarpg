import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  CLASS_INFO,
  CLASSES,
  DEFAULT_PLAYBOOK,
  suggestedPlaybook,
  ENEMY_INFO,
  hordePlays,
  enemyInfo,
  defenseText,
  type Encounter,
  MOVE,
  MOVES,
  TEMPLATES,
  TIER_MULT,
  isFinisher,
  tierIndex,
  type Cls,
  type Move,
  type Play,
  type PlayStep,
  type Tier,
  moveAction,
  moveEnabler,
  buffShort,
} from './content';
import {
  DEFAULT_TUNING,
  deadLooseRule,
  destroyBonus,
  enemiesLeft,
  minionHp,
  deadPoints,
  activeHeroes,
  autoDefense,
  stopChance,
  armorStopBonus,
  calledHero,
  beginLive,
  buildCall,
  describeCarry,
  finishLive,
  liveStep,
  liveStepFast,
  maxPicks,
  armorOf,
  blockUp,
  hasQuick,
  taunter,
  defenders,
  freeGoblins,
  halftimeAdjustment,
  holdPossession,
  newGame,
  onField,
  opponentsFg,
  passHelps,
  playAvailable,
  project,
  type Projection,
  pushing,
  ramHit,
  piles,
  ritualPoints,
  wardCount,
  wight,
  warded,
  phylactery,
  graveForecast,
  shamanCast,
  troll,
  siegeOn,
  charges,
  riders,
  wolfRaiding,
  huntStarOf,
  siegeRally,
  chargeDamage,
  boltDamage,
  gatePoints,
  warDrum,
  quarterOf,
  startSecondHalf,
  validatePlay,
  dragon,
  guardsOf,
  chestLocked,
  isDragonkin,
  snorePoints,
  noiseParts,
  gorgerOf,
  gorgerSize,
  breathDamage,
  furyNow,
  wakesNow,
  traps,
  trapTarget,
  type Adjustment,
  type Defense,
  type Difficulty,
  type Enemy,
  type Frame,
  type Game,
  type HordeCall,
  type Wave,
  type Carry,
  type Tuning,
} from './engine';
import { Rich, TermLayer } from './terms';
import { coach, tip } from './coachText';
import { Coach, HelpLayer, type CoachStep, type HelpRegion } from './coach';
import { nextFirst } from './firsts';
import { BoxView, PossessionSummary, Rows, moveRows } from './summary';
import { detailText, logEntry, recapText, takeBack, type LogEntry, type LogMeta } from './log';
import { FIXED_WEEK, getWeek, setWeek, type WeekLine } from './week';
import {
  AssignScreen,
  CURRENT_SEASON,
  EncounterScreen,
  GamesScreen,
  RosterScreen,
  SAMPLE_SEASON,
  liveNote,
  restoreSetup,
  seasonData,
  seasonLabel,
  type SetupState,
} from './setup/Setup';
import { buildWeek, sampleWeek } from './setup/buildWeek';
import { OFFENSE_STAT, defenseSum, offenseKeys, offenseSum, usageSum } from './statLink';

type Screen = 'intro' | 'roster' | 'encounter' | 'assign' | 'games' | 'plan' | 'game' | 'halftime' | 'final';
type Modal =
  | { kind: 'designer'; play?: Play; slot?: number }
  | { kind: 'library'; slot: number }
  | { kind: 'menu' }
  | { kind: 'guide'; focus?: string }
  | { kind: 'scout' }
  | { kind: 'enemy'; id: string }
  | { kind: 'hero'; cls: Cls }
  | { kind: 'recap' }
  | { kind: 'horde' }
  | { kind: 'calls' }
  | { kind: 'log' };

type Proj = { damage: number; kills: number; points: number };
const needsTarget = (m: { targets?: string }) => m.targets === 'primary' || m.targets === 'multi' || m.targets === 'double';
interface Replay {
  frames: Frame[];
  play: Play | null;
  before: Game;
  after: Game;
  possession: number;
}
type Beat = number | 'break';
/** The order beats are revealed: the party's frames, a pause, then the horde's turn. */
function beatsOf(frames: Frame[]): Beat[] {
  const party = frames.flatMap((f, i) => (f.phase === 'party' ? [i] : []));
  const horde = frames.flatMap((f, i) => (f.phase === 'horde' ? [i] : []));
  return horde.length ? [...party, 'break', ...horde] : party;
}
function currentFrame(frames: Frame[], beats: Beat[], beat: number): Frame | null {
  for (let i = Math.min(beat, beats.length) - 1; i >= 0; i--) {
    const b = beats[i];
    if (b !== 'break') return frames[b];
  }
  return null;
}

interface Saved {
  custom?: Play[];
  active?: string[];
  /** Each encounter's playbook as the player last set it on the plan screen; an encounter without one starts on its suggested plays. */
  books?: Record<string, string[]>;
  difficulty?: Difficulty;
  manual?: boolean;
  tuning?: Tuning;
  /** The Horde calls panel is collapsed to its total. */
  callsClosed?: boolean;
  /** The plan bar is tucked into a PLAN button in the corner. */
  planTucked?: boolean;
  /** Which defaults the saved tuning was made with; older tuning is dropped so new defaults apply. */
  tuningVersion?: number;
  /** The setup flow's choices: roster, encounter, heroes and games. */
  setup?: Partial<SetupState>;
  /** The encounter the sample week is played as. */
  sampleEncounter?: string;
  /** Games played to the final buzzer. Until the first, the title screen leads with the Practice game. */
  played?: number;
  /** The Practice game's tips are finished or skipped. */
  coachDone?: boolean;
  /** First-sight cards already shown and closed (`FIRSTS` ids). */
  seen?: string[];
  /** The player turned first-sight cards off. */
  seenOff?: boolean;
  /** The Simple board (true) or the full one (false), as the player set it in Menu; unset, it's Simple for the first games. */
  simple?: boolean;
  /** The possession summary on two detailed pages (Menu → Summary → Detailed); unset or false, the one-screen summary. */
  detailed?: boolean;
}
const KEY = 'play-calling-prototype-v1';
/** Bump when DEFAULT_TUNING changes, so players' saved tuning (which stores every value) picks up the new defaults. */
const TUNING_VERSION = 28;
/** The friends' site (the `playtest` build sets VITE_PLAYTEST=1): no Tuning panel, no possession timer, default tuning only. */
const PLAYTEST = import.meta.env.VITE_PLAYTEST === '1';
/** A new game's own dice: each game rolls its defense differently (a timeout still replays the same roll). */
const freshSalt = () => Math.floor(Math.random() * 0x100000000);
/**
 * The Practice game (Dec 5): the sample week's Goblin Raid on Normal with its later layers switched off, so a first game
 * teaches the core loop: one Sapper, no Wolf Riders, Bugbear Brute or Firebomber, no hunt, and the Chieftain in reach.
 * Smart bot, suggested book, 32 built rosters, Normal: +29.7 (31 of 32 won), against +4.9 for the full siege.
 */
/** New players get the Simple board for this many games (unless they choose in Menu). */
const SIMPLE_GAMES = 3;
const PRACTICE_TUNING: Partial<Tuning> = { sappers: 1, wolfRiders: 0, brute: 0, firebomber: 0, huntStar: 0 };
/**
 * The Practice game's dice are fixed, so the coach's walkthrough plays out the same every time (Dec 6). Measured on the
 * sample week: possession 1 (Split Crit Shot on the Sharpshooter and Hexer) has no stop and the horde hits the Wizard (2-4);
 * possession 2 (the suggested Spacing → Mark → Sanctuary) has no stop either and the Wizard goes down (7-10). Salts 3 and 12
 * give a stop on possession 1; re-check with a replay if the tuning or the sample week changes.
 */
const PRACTICE_SALT = 0;
function load(): Saved {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Saved;
  } catch {
    return {};
  }
}
function store(s: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // Storage can be unavailable; the prototype still works for this visit.
  }
}

type StatLine = WeekLine;
/** The 10+ stats behind a double-double or triple-double, e.g. "21 pts · 13 reb · 10 ast". */
const bigNight = (l: StatLine) =>
  (
    [
      ['pts', l.pts],
      ['reb', l.reb],
      ['ast', l.ast],
      ['stl', l.stl],
      ['blk', l.blk],
    ] as const
  )
    .filter(([, v]) => v >= 10)
    .map(([k, v]) => `${v} ${k}`)
    .join(' · ');
const isSpecial = (m: Move) => m.kind === 'signature' || m.kind === 'legendary';
/** A chip saying which big night unlocked this move. */
function SpecialChip(props: { m: Move }) {
  if (!isSpecial(props.m)) return null;
  const td = props.m.kind === 'legendary';
  return <span className={`chip special ${td ? 'td' : ''}`}>{td ? '★★ Triple-double special' : '★ Double-double special'}</span>;
}
/** What a hero does on the horde's turn when they don't touch the ball. */
function OffBallCard(props: { cls: Cls; defTier: Tier; line: StatLine; encounter: Encounter }) {
  const pct = Math.round(DEFAULT_TUNING.stopBase * TIER_MULT[props.defTier] * 100);
  return (
    <div className="sum-step offcard">
      <div className="sum-stephead">
        <span className="sum-who">
          <strong>Off the ball</strong>
        </span>
        <span className="sum-kind defense">Defense</span>
      </div>
      <Rows
        rows={[
          {
            name: 'Adds',
            boxes: [
              { v: `+${pct}%`, cap: 'Stop chance', c: 'pass' },
              { v: tierLabel(props.defTier), cap: 'Defense', c: 'pass' },
            ],
          },
        ]}
      />
      <span className="small num">
        From {props.line.stl} stl, {props.line.blk} blk, {props.line.dreb} dreb
      </span>
      <span className="small muted">
        <Rich>{`${defenseText(props.cls, props.encounter)} Up to ${Math.round(DEFAULT_TUNING.stopCap * 100)}% in all.`}</Rich>
      </span>
    </div>
  );
}

const chainText = (p: Play) => p.steps.map((s) => `${CLASS_INFO[s.cls].icon} ${MOVE[s.move].name}`).join(' → ');
/** A player's last name, skipping suffixes ("Michael Porter Jr." is "Porter"). */
const lastName = (n: string) => {
  const parts = n.split(' ');
  while (parts.length > 1 && /^(Jr\.?|Sr\.?|II|III|IV|V)$/.test(parts[parts.length - 1])) parts.pop();
  return parts[parts.length - 1];
};
const tierLabel = (t: Tier) => t[0].toUpperCase() + t.slice(1);
function playForm(p: Play): string {
  const tiers = p.steps.map((s) => getWeek().heroes.find((h) => h.cls === s.cls)!.tier as Tier);
  if (tiers.some((t) => t === 'cold')) return '❄️ a cold hero';
  if (tiers.every((t) => tierIndex(t) >= tierIndex('great'))) return '🔥 every hero Great or better';
  return '';
}

export function App() {
  const saved = useMemo(load, []);
  const [screen, setScreen] = useState<Screen>('intro');
  const [difficulty, setDifficulty] = useState<Difficulty>(saved.difficulty ?? 'normal');
  /** The possession being built: Start, Support, Support, Finish. */
  const [slots, setSlots] = useState<(BuildStep | null)[]>([null, null, null, null]);
  const [aimSlot, setAimSlot] = useState<number | null>(null);
  const [presetName, setPresetName] = useState<string | null>(null);
  /** Suggest is searching for a play. */
  const [suggesting, setSuggesting] = useState(false);
  /** The play in the builder is Suggest's, unchanged (it can say why), and its reason is open. */
  const [fromSuggest, setFromSuggest] = useState(false);
  const [whyOpen, setWhyOpen] = useState(false);
  /** The builder is open; each possession starts with it closed so the board is in full view. */
  const [planOpen, setPlanOpen] = useState(false);
  /** A note shown while aiming, such as Split asking for one more target. */
  const [aimPrompt, setAimPrompt] = useState<string | null>(null);
  /** The possession whose wave banner the player closed. */
  const [waveClosed, setWaveClosed] = useState(-1);
  const [tuning, setTuning] = useState<Tuning>({ ...DEFAULT_TUNING, ...(!PLAYTEST && saved.tuningVersion === TUNING_VERSION ? (saved.tuning ?? {}) : {}) });
  const [custom, setCustom] = useState<Play[]>((saved.custom ?? []).filter((p) => p.steps.every((s) => MOVE[s.move])));
  const library = useMemo(() => [...TEMPLATES, ...custom], [custom]);
  const [active, setActive] = useState<string[]>(() => {
    const a = (saved.active ?? DEFAULT_PLAYBOOK).filter((id) =>
      [...TEMPLATES, ...(saved.custom ?? []).filter((p) => p.steps.every((s) => MOVE[s.move]))].some((p) => p.id === id),
    );
    return a.length === 4 ? a : DEFAULT_PLAYBOOK;
  });
  const playbook = useMemo(() => active.map((id) => library.find((p) => p.id === id)!).filter(Boolean), [active, library]);
  const [books, setBooks] = useState<Record<string, string[]>>(saved.books ?? {});
  /** The book an encounter starts on: the player's own for it, if all four plays still exist, else its suggested plays. */
  const bookFor = (encounter: string) => {
    const b = (books[encounter] ?? []).filter((id) => library.some((p) => p.id === id));
    return b.length === 4 ? b : suggestedPlaybook(encounter);
  };
  const [game, setGame] = useState<Game>(() => newGame(tuning, difficulty, freshSalt()));
  const [history, setHistory] = useState<Game[]>([]);
  const [replay, setReplay] = useState<Replay | null>(null);
  const [lastReplay, setLastReplay] = useState<Replay | null>(null);
  const [callsClosed, setCallsClosed] = useState(saved.callsClosed ?? false);
  const [planTucked, setPlanTucked] = useState(saved.planTucked ?? false);
  const [sampleEncounter, setSampleEncounter] = useState<string>(saved.sampleEncounter ?? 'goblin-horde');
  const [setup, setSetup] = useState<SetupState>(() => restoreSetup(saved.setup));
  const frames = replay?.frames ?? null;
  const [modal, setModal] = useState<Modal | null>(null);
  const [adjustment, setAdjustment] = useState<Adjustment | null>(null);
  const [changesLeft, setChangesLeft] = useState(2);
  const [log, setLog] = useState<LogEntry[]>([]);
  const startedAt = useRef<number>(0);
  /** This game is the Practice game. */
  const [practice, setPractice] = useState(false);
  // A save from before this counter existed belongs to someone who has played (enough to start on the full board).
  const [played, setPlayed] = useState<number>(saved.played ?? (Object.keys(saved).length ? SIMPLE_GAMES : 0));
  const [coachDone, setCoachDone] = useState(saved.coachDone ?? false);
  /** The coach's tips the player has moved past with their button. */
  const [coachAck, setCoachAck] = useState<string[]>([]);
  /** The ? overlay is open. */
  const [helpOpen, setHelpOpen] = useState(false);
  /** First-sight cards the player has closed, and whether they turned them all off. */
  const [seen, setSeen] = useState<string[]>(saved.seen ?? []);
  const [seenOff, setSeenOff] = useState(saved.seenOff ?? false);
  /** The player's board choice; unset, the board is Simple for their first SIMPLE_GAMES games. */
  const [simpleSet, setSimpleSet] = useState<boolean | undefined>(saved.simple);
  const simple = simpleSet ?? played < SIMPLE_GAMES;
  /** The detailed possession summary, which a player opts into in Menu. The Practice game always shows the compact one. */
  const [detailed, setDetailed] = useState(saved.detailed ?? false);
  const compactSummary = practice || !detailed;
  /** On the Simple board Horde calls starts folded to one line; this opens it for the session. */
  const [simpleCallsOpen, setSimpleCallsOpen] = useState(false);

  useEffect(() => {
    store({
      custom,
      active,
      books,
      difficulty,
      tuning,
      tuningVersion: TUNING_VERSION,
      callsClosed,
      planTucked,
      setup,
      sampleEncounter,
      played,
      coachDone,
      seen,
      seenOff,
      simple: simpleSet,
      detailed,
    });
  }, [custom, active, books, difficulty, tuning, callsClosed, planTucked, setup, sampleEncounter, played, coachDone, seen, seenOff, simpleSet, detailed]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [screen]);
  useEffect(() => {
    startedAt.current = performance.now();
  }, [game.possession, screen]);

  const beats = useMemo(() => (replay ? beatsOf(replay.frames) : []), [replay]);
  // The board behind the summary shows the possession's end state.
  const curFrame = replay ? currentFrame(replay.frames, beats, beats.length) : null;
  const shown = replay ? (curFrame?.game ?? replay.before) : game;

  function finishPlayback() {
    if (!replay) return;
    const g = replay.after;
    setLastReplay(replay);
    setReplay(null);
    setGame(g);
    if (g.phase === 'halftime') {
      setAdjustment(halftimeAdjustment(g, playbook));
      setChangesLeft(2);
      setHistory([]);
      setScreen('halftime');
    } else if (g.phase === 'final') {
      setPlayed((n) => n + 1);
      if (practice) setCoachDone(true);
      setScreen('final');
    }
  }

  /** Starts a game of the week set up; `asPractice` makes it the Practice game (Normal, the simpler siege). */
  function startGame(asPractice = practice) {
    setPractice(asPractice);
    setCoachAck([]);
    setHelpOpen(false);
    // The coach points at the play bar, so it starts in view.
    if (asPractice) setPlanTucked(false);
    const g = asPractice ? newGame({ ...tuning, ...PRACTICE_TUNING }, 'normal', PRACTICE_SALT) : newGame(tuning, difficulty, freshSalt());
    setGame(g);
    // The Practice game always starts on the suggested book (the coach's first call is in it).
    setActive(asPractice ? suggestedPlaybook(g.encounter) : bookFor(g.encounter));
    setHistory([]);
    setLog([]);
    clearBuild();
    setPlanOpen(false);
    setAdjustment(null);
    setScreen('plan');
  }
  // ---- The possession builder ----
  const finisher = slots[3];
  const primaryId = finisher?.picks?.[0] ?? finisher?.target;
  const filled = slots.map((s, i) => (s ? { s, i } : null)).filter((x): x is { s: BuildStep; i: number } => !!x);
  const inPlay = useMemo(() => new Set<Cls>(slots.filter((s): s is BuildStep => !!s).map((s) => s.cls)), [slots]);
  const defense: Defense = useMemo(() => autoDefense(game, inPlay), [game, inPlay]);
  /** Play the built steps on a copy of the game (no frames) to project the shot. */
  const sim = useMemo(() => simulateBuild(game, slots, defense), [game, slots, defense]);
  // Who the horde's called play would actually hit if this play runs (a Taunt can pull it onto the Warrior).
  const aim = useMemo(() => {
    const call = sim.horde ? sim.horde.call : game.call;
    const actors = new Set((call?.actors ?? []).filter((a): a is string => !!a));
    const hit = heroHit((sim.horde?.lines ?? []).filter((x) => !!x.actor && actors.has(x.actor) && !/Death Bolt|· Wail/.test(x.t)));
    return hit ? (hit.toLowerCase() as Cls) : undefined;
  }, [game, sim]);
  const aimMove = aimSlot !== null && slots[aimSlot] ? MOVE[slots[aimSlot]!.move] : null;
  // The finisher can pick several targets unless the Barrier will still be up when it fires.
  const barrierOnFinisher = (ss: (BuildStep | null)[]) =>
    game.barrierUp && !ss.slice(0, 3).some((st) => st && (MOVE[st.move].damage ?? 0) > 0 && (MOVE[st.move].targets ?? 'none') !== 'none');
  const aimMax = aimSlot === 3 && aimMove && !barrierOnFinisher(slots) ? maxPicks(aimMove, sim.buffs) : 1;
  const aimTaunter = aimSlot === 3 && aimMove && (aimMove.damage ?? 0) > 0 && !sim.buffs.guided ? taunter(game) : undefined;
  // While aiming the finisher at one target, each enemy shows what the shot would do to it.
  const aimProjections = useMemo(() => {
    if (aimSlot !== 3 || !finisher || aimMax > 1) return new Map<string, Proj>();
    return new Map(
      onField(game).map((e) => {
        const r = simulateBuild(
          game,
          slots.map((s, i) => (i === 3 && s ? { ...s, target: e.id, picks: undefined } : s)),
        );
        return [e.id, r.shot];
      }),
    );
  }, [aimSlot, finisher, aimMax, game, slots]);
  const anyTouches = activeHeroes(game).some((h) => h.touches > 0);
  // Each saved play's best target and what it would score, for the play chips. Identical minions are projected once.
  const chipProj = useMemo(() => {
    const out = new Map<string, Projection>();
    if (game.phase !== 'party') return out;
    const seen = new Set<string>();
    const targets = onField(game).filter((e) => {
      if (e.kind !== 'goblin') return true;
      const k = `${e.hp}|${e.onRam}|${e.stripped}|${e.exposed > 0}|${e.slowed}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    for (const p of playbook) {
      if (!playAvailable(game, p).ok) continue;
      let best: Projection | null = null;
      for (const e of targets) {
        const pr = project(game, p, e.id);
        if (!best || pr.value > best.value) best = pr;
      }
      if (!best) continue;
      // What the scoreboard would show for it: your points (with any bonus) and the horde's turn, if its play lands.
      const ss = presetSlots(p, best.targetId);
      const inPlay = new Set(ss.filter((x): x is BuildStep => !!x).map((x) => x.cls));
      const r = simulateBuild(game, ss, autoDefense(game, inPlay));
      out.set(p.id, { ...best, points: r.shot.points, horde: r.horde?.points ?? 0 });
    }
    return out;
  }, [game, playbook]);
  // Aiming: bring the first enemy you can target into view (on a small phone the cards sit below the fold).
  useEffect(() => {
    if (aimSlot === null || screen !== 'game') return;
    const id = window.requestAnimationFrame(() => {
      const card = document.querySelector<HTMLElement>('.ecard:not([disabled])');
      if (!card) return;
      const r = card.getBoundingClientRect();
      const bar = document.querySelector<HTMLElement>('.sheet');
      const top = Math.max(...['.board', '.board-heroes'].map((q) => document.querySelector<HTMLElement>(q)?.getBoundingClientRect().bottom ?? 0));
      const bottom = bar ? bar.getBoundingClientRect().top : window.innerHeight;
      if (r.top < top || r.bottom > bottom) window.scrollBy({ top: r.top - top - 12, behavior: 'smooth' });
    });
    return () => {
      window.cancelAnimationFrame(id);
    };
  }, [aimSlot, screen]);
  /** A play chip: load the play, then aim it on the board. */
  const pickChip = (p: Play) => {
    loadPreset(p);
    setPlanOpen(true);
  };

  function clearBuild() {
    setFromSuggest(false);
    setWhyOpen(false);
    setSlots([null, null, null, null]);
    setAimSlot(null);
    setPresetName(null);
  }
  function setSlotStep(i: number, step: BuildStep | null) {
    setFromSuggest(false);
    setSlots((ss) => ss.map((x, j) => (j === i ? step : x)));
    setPresetName(null);
  }
  /** Fill the slots from a saved play: its last step finishes, the rest start and support. */
  function loadPreset(p: Play, targetId?: string) {
    setFromSuggest(false);
    setWhyOpen(false);
    setSlots(presetSlots(p, targetId));
    setAimSlot(targetId ? null : 3);
    setPresetName(p.name);
  }
  /** Suggest builds the best play it can find from the heroes' moves (the builder bot), seeded with the library. */
  function suggest() {
    if (suggesting) return;
    // The Practice game's first call is the coach's own: Split Crit Shot on the Sharpshooter and the Hexer.
    if (practice && !coachDone && game.possession === 0) {
      const p = playbook.find((x) => x.id === 'split-crit-shot');
      const ss = onField(game).find((e) => e.kind === 'sharpshooter');
      const hx = onField(game).find((e) => e.kind === 'hexer');
      if (p && ss && hx && playAvailable(game, p).ok) {
        loadPreset(p, ss.id);
        setSlots((sl) => sl.map((x, i) => (i === 3 && x ? { ...x, target: ss.id, picks: [ss.id, hx.id] } : x)));
        return;
      }
    }
    // Its second is Lockdown on the Sharpshooter and the charge: finish one hitter, defuse, and keep the hurt Wizard safe.
    if (practice && !coachDone && game.possession === 1) {
      const p = playbook.find((x) => x.id === 'lockdown');
      const ss = onField(game).find((e) => e.kind === 'sharpshooter');
      const ch = onField(game).find((e) => e.kind === 'charge');
      if (p && ss && ch && playAvailable(game, p).ok) {
        loadPreset(p, ss.id);
        setSlots((sl) => sl.map((x, i) => (i === 3 && x ? { ...x, target: ss.id, picks: [ss.id, ch.id] } : x)));
        return;
      }
    }
    setSuggesting(true);
    // Let the button show it's thinking before the search runs.
    setTimeout(() => {
      const b = buildCall(game, library);
      setSuggesting(false);
      if (!b) return;
      // A built play that matches a saved one goes by its name.
      const saved = library.find(
        (p) => p.steps.length === b.play.steps.length && p.steps.every((st, i) => st.cls === b.play.steps[i].cls && st.move === b.play.steps[i].move),
      );
      loadPreset(saved ?? b.play, b.targetId);
      setFromSuggest(true);
    }, 30);
  }
  function aimAt(id: string) {
    if (aimSlot === null) return;
    const cur = slots[aimSlot];
    if (!cur) return;
    if (aimSlot === 3 && aimMax > 1) {
      if (aimTaunter?.id === id) return; // A Taunting big stays picked.
      const ps = cur.picks ?? (aimTaunter ? [aimTaunter.id] : []);
      const nextPicks = ps.includes(id) ? ps.filter((x) => x !== id) : ps.length < aimMax ? [...ps, id] : ps;
      setSlotStep(3, { ...cur, picks: nextPicks, target: nextPicks[0] });
      return;
    }
    setSlotStep(aimSlot, { ...cur, target: id, picks: undefined });
    setAimSlot(null);
  }
  function runBuild() {
    if (!finisher) return;
    const s = (performance.now() - startedAt.current) / 1000;
    const steps = filled.map(({ s: st }) => ({ cls: st.cls, move: st.move }));
    // A built play with a saved play's steps counts as that play in the halftime stats.
    const saved = playbook.find((p) => p.steps.length === steps.length && p.steps.every((x, i) => x.cls === steps[i].cls && x.move === steps[i].move));
    let l = beginLive(game, saved?.id);
    for (const { s: st } of filled) {
      const isFin = st === finisher;
      l = liveStep(l, { cls: st.cls, move: st.move }, st.target ?? primaryId, isFin ? st.picks : undefined);
    }
    const res = finishLive(l, defense);
    const play: Play = { id: saved?.id ?? 'built', name: saved?.name ?? presetName ?? 'Your play', steps, tags: [] };
    const tname = game.enemies.find((e) => e.id === primaryId)?.name ?? '';
    begin(res.game, res.frames, play, `${play.steps.map((x) => MOVE[x.move].name).join(' → ')} on ${tname}`, s);
  }
  function hold() {
    const s = (performance.now() - startedAt.current) / 1000;
    const res = holdPossession(game, autoDefense(game, new Set()));
    begin(res.game, res.frames, null, 'held the ball', s);
  }

  function begin(g: Game, fr: Frame[], play: Play | null, call: string, s: number) {
    setHistory((h) => [...h, game]);
    setReplay({ frames: fr, play, before: game, after: g, possession: game.possession });
    clearBuild();
    setPlanOpen(false);
    setLog((l) => [...l, logEntry(game.possession + 1, call, s, fr, g)]);
  }
  function timeout() {
    if (!history.length || game.timeouts <= 0 || frames) return;
    const prev = structuredClone(history[history.length - 1]);
    prev.timeouts = game.timeouts - 1;
    setHistory((h) => h.slice(0, -1));
    setGame(prev);
    clearBuild();
    setPlanOpen(false);
    setLog((l) => takeBack(l));
  }

  function setSlot(slot: number, id: string) {
    const next = active.map((x, i) => (i === slot ? id : x));
    setActive(next);
    // A change on the plan screen becomes this encounter's book; a halftime swap lasts for this game only.
    if (screen === 'plan') setBooks((b) => ({ ...b, [game.encounter]: next }));
  }
  /** Back to the encounter's suggested plays, forgetting the player's own book for it. */
  function resetToSuggested() {
    setActive(suggestedPlaybook(game.encounter));
    setBooks((b) => Object.fromEntries(Object.entries(b).filter(([k]) => k !== game.encounter)));
  }
  function savePlay(p: Play, slot?: number) {
    setCustom((c) => (c.some((x) => x.id === p.id) ? c.map((x) => (x.id === p.id ? p : x)) : [...c, p]));
    if (slot !== undefined) setSlot(slot, p.id);
  }

  // ---- Teaching: the Practice game's coach and the ? overlay ----
  const coachStep: CoachStep | null = (() => {
    if (!practice || coachDone || helpOpen) return null;
    // Words come from coach-text.yaml: `tip(key, vars, button)`.
    const acked = (id: string) => coachAck.includes(id);
    // The card tour opens the Wizard's details: the one pop-up the coach talks over.
    if (modal) {
      if (modal.kind === 'hero' && modal.cls === 'warrior' && screen === 'game' && game.possession === 0 && acked('tour-hero') && !acked('tour-detail')) {
        const w = game.heroes.warrior;
        return {
          id: 'tour-detail',
          sel: '.modal',
          low: true,
          ...tip('tour-detail', { player: w.player, specials: coach(w.td ? 'tour-detail.td' : w.dd ? 'tour-detail.dd' : 'tour-detail.none') }, true),
        };
      }
      return null;
    }
    if (screen === 'plan') {
      // The overview: the heroes, the horde (its tab and scouting report), how a game goes, then the playbook.
      if (!acked('overview-heroes')) return { id: 'overview-heroes', sel: '.hero-grid', ...tip('overview-heroes', {}, true) };
      if (!acked('overview-horde-tab')) return { id: 'overview-horde-tab', sel: '#tab-horde', ...tip('overview-horde-tab') };
      if (!acked('overview-scout')) return { id: 'overview-scout', sel: '.scout', ...tip('overview-scout', {}, true) };
      if (!acked('overview-game')) return { id: 'overview-game', sel: '#tab-heroes', ...tip('overview-game') };
      return { id: 'plan', sel: '.tipoff', ...tip('plan') };
    }
    if (screen === 'halftime') return acked('half') ? null : { id: 'half', ...tip('half', {}, true) };
    if (screen !== 'game') return null;
    if (replay) {
      // The second possession's summary reads Lockdown's lines, says why it worked, then explains a stop.
      if (replay.possession === 1) {
        if (replay.play?.id === 'lockdown' && !(acked('off1-score') && acked('off1-why'))) {
          // Read the numbers off the replay: the Wizard's HP after Empower, and the Anchor's points.
          const after = (si: number) => [...replay.frames].reverse().find((f) => f.step === si)?.game;
          const wiz = after(1)?.heroes.wizard;
          const fin = replay.frames.filter((f) => f.step === 2 && f.side === 'party' && f.pts);
          const bucket = fin.find((f) => f.kind === 'step')?.pts ?? 0;
          const kos = fin.filter((f) => f.kind === 'ko');
          const koName = (f: (typeof kos)[number]) => {
            const e = replay.before.enemies.find((x) => x.id === f.target);
            return e?.kind === 'charge' ? 'the charge' : `the ${(e?.name ?? 'enemy').replace('Goblin ', '')}`;
          };
          const total = fin.reduce((t, f) => t + (f.pts ?? 0), 0);
          if (!acked('off1-score'))
            return {
              id: 'off1-score',
              sel: '.csum-you',
              ...tip(
                'off1-score',
                {
                  total,
                  hp: wiz?.hp,
                  bucket: bucket ? coach('off1-score.bucket', { points: bucket }) : '',
                  takedowns: kos.length ? coach('off1-score.takedowns', { list: kos.map((f) => `+${f.pts} for ${koName(f)}`).join(' and ') }) : '',
                },
                true,
              ),
            };
          return { id: 'off1-why', sel: '.csum-you', ...tip('off1-why', {}, true) };
        }
        if (!replay.after.fastBreak) return null;
        const dodged = replay.frames.some((f) => /Dodges it/.test(f.result ?? f.text));
        return {
          id: 'summary-stop',
          sel: '.csum-stop',
          allow: '.sum-next',
          ...tip('summary-stop', { how: coach(dodged ? 'summary-stop.dodged' : 'summary-stop.defense') }),
        };
      }
      if (replay.possession !== 0) return null;
      return !acked('summary-offense')
        ? { id: 'summary-offense', sel: '.csum-you', ...tip('summary-offense', {}, true) }
        : { id: 'summary-defense', sel: '.csum-them', allow: '.sum-next', ...tip('summary-defense') };
    }
    if (game.phase !== 'party' || !anyTouches) return null;
    const p = game.possession;
    // The third possession: the coach walks the player through building Spacing → Aimed Shot on the Sapper and the Shaman,
    // with the fast break's free Crit standing in for Empower.
    if (p === 2 && game.fastBreak) {
      const fin = slots[3];
      const spacing = slots.slice(0, 3).some((x) => x?.move === 'spacing');
      const picks = fin?.picks ?? (fin?.target ? [fin.target] : []);
      const kindOf = (id: string) => game.enemies.find((e) => e.id === id)?.kind;
      if (!planOpen && !sim.ready) return { id: 'build2', sel: '.plantile.build', ...tip('build2') };
      if (planOpen && aimSlot === null && !spacing) return { id: 'build-spacing', sel: '.qcard[data-move="spacing"]', ...tip('build-spacing') };
      if (planOpen && aimSlot === null && spacing && !fin)
        return {
          id: 'build-finisher',
          sel: '.pickfin, .qcard[data-move="aimed"]',
          allow: '.pickfin, .qtabs [role="tab"], .qcard[data-move="aimed"]',
          scrollTo: '.qcard[data-move="aimed"]',
          ...tip('build-finisher'),
        };
      if (aimSlot === 3 && fin?.move === 'aimed') {
        const want = ['cutthroat', 'shaman'];
        const cards = want.map((k) => `.ecard[data-kind="${k}"]`).join(', ');
        return want.every((k) => picks.some((id) => kindOf(id) === k))
          ? { id: 'build-aim', sel: '.aimdone', ...tip('build-aim-done') }
          : { id: 'build-aim', sel: cards, allow: cards, ...tip('build-aim') };
      }
      if (planOpen && aimSlot === null && sim.ready) {
        const inPlay = new Set(slots.filter((x): x is BuildStep => !!x).map((x) => x.cls));
        return {
          id: 'build-run',
          sel: '.runfoot',
          ...tip('build-run', {
            points: sim.shot.points,
            defenders: defenders(game, inPlay).length,
            stop: Math.round((sim.horde?.stop ?? stopChance(game, inPlay)) * 100),
          }),
        };
      }
    }
    if (aimSlot !== null) return { id: 'aim', sel: '.enemies', allow: '.enemies, .aimdone', ...tip('aim') };
    if (planOpen) return acked('builder') ? null : { id: 'builder', sel: '.sheet.builder', ...tip('builder', {}, true) };
    if (p === 0) {
      if (!sim.ready) {
        // The card tour: a hero card, the hero's details (a pop-up, above), an enemy card and the Chieftain.
        if (!acked('tour-hero')) return { id: 'tour-hero', sel: '.hcard[data-cls="wizard"]', ...tip('tour-hero', {}, true) };
        if (!acked('tour-detail')) return { id: 'tour-hero-tap', sel: '.hcard[data-cls="warrior"]', ...tip('tour-hero-tap') };
        if (!acked('tour-enemy')) return { id: 'tour-enemy', sel: '.ecard[data-kind="sharpshooter"]', ...tip('tour-enemy', {}, true) };
        if (!acked('tour-chief')) return { id: 'tour-chief', sel: '.ecard[data-kind="chieftain"]', ...tip('tour-chief', {}, true) };
        return { id: 'suggest0', sel: '.chipbtn.suggest', ...tip('suggest0') };
      }
      // The coach's first call is Split Crit Shot on the Sharpshooter and the Hexer (see suggest()): first the play, then Run.
      const firstCall = presetName === 'Split Crit Shot';
      if (firstCall && !acked('play0')) {
        const left = (kind: string) => {
          const e = onField(game).find((x) => x.kind === kind);
          const h = e && sim.hits.find((x) => x.id === e.id);
          return h ? (h.ko ? 'down' : `at ${h.after} HP`) : '';
        };
        return {
          id: 'play0',
          sel: '.playchip[data-play="split-crit-shot"]',
          ...tip('play0', { points: sim.shot.points, sharpshooter: left('sharpshooter'), hexer: left('hexer') }, true),
        };
      }
      return { id: 'run0', sel: '.plantile', ...(firstCall ? tip('run0') : tip('run-why', { why: playWhy(game, slots, sim) })) };
    }
    if (p === 1) {
      if (!acked('timeouts')) return { id: 'timeouts', sel: '.timeoutbtn', ...tip('timeouts', { timeouts: game.timeouts }, true) };
      if (!acked('calls')) return { id: 'calls', sel: '.call', ...tip('calls', {}, true) };
      if (!acked('calls-objective'))
        return {
          id: 'calls-objective',
          sel: ['ram', 'charges', 'plant', 'bolt', 'shaman'].map((k) => `.callrowwrap[data-call="${k}"]`).join(', '),
          ...tip('calls-objective', {}, true),
        };
      if (!acked('calls-attack')) {
        const call = sim.horde ? sim.horde.call : game.call;
        const striker = call && game.enemies.find((e) => e.id === [...call.actors].reverse().find((x) => !!x));
        const victim = aim ?? call?.target ?? undefined;
        return {
          id: 'calls-attack',
          sel: '.callrowwrap[data-call="call"]',
          ...tip('calls-attack', { striker: striker?.name.replace('Goblin ', ''), hero: victim ? CLASS_INFO[victim].name : undefined }, true),
        };
      }
      if (!acked('calls-stop')) return { id: 'calls-stop', sel: '.callrow.called .cbadge', ...tip('calls-stop', {}, true) };
      if (!sim.ready) return { id: 'suggest1', sel: '.chipbtn.suggest', ...tip('suggest1') };
      // The coach's second call is Lockdown on the Sharpshooter and the charge (see suggest()): the play, then Run.
      const lockdown = presetName === 'Lockdown';
      if (lockdown && !acked('play1')) return { id: 'play1', sel: '.playchip[data-play="lockdown"]', ...tip('play1', {}, true) };
      return { id: 'run1', sel: '.plantile', ...(lockdown ? tip('run1') : tip('run-why', { why: playWhy(game, slots, sim) })) };
    }
    if (p === 2)
      return sim.ready
        ? { id: 'run2', sel: '.plantile', allow: '.plantile, .planline', ...tip('run2') }
        : { id: 'chips', sel: '.planrow .presetrow', allow: '.planrow .presetrow, .plantile', ...tip('chips') };
    if (p === 3 && !acked('help')) return { id: 'help', sel: '.helpbtn', allow: '.helpbtn', ...tip('help', {}, true) };
    return null;
  })();
  // A first-sight card when nothing else is talking (the coach, the ? overlay, a summary); it can sit under a wave banner.
  const waveUp = !replay && game.phase === 'party' && !!game.wave && waveClosed !== game.possession;
  const firstCard = screen === 'game' && !replay && !coachStep && !helpOpen && !seenOff ? nextFirst(game, seen) : null;
  const helpRegions: HelpRegion[] = [
    {
      sel: '.board-inner',
      label: 'Score',
      frame: true,
      guide: 'Scoring',
      text: 'Heroes against the horde, four quarters of three possessions (12 in all; halftime after 6). The small +N under each side is what the play you’ve set scores, and what the horde’s turn after it would score.',
    },
    {
      sel: '.board-tools',
      label: 'Timeouts · Log · Menu',
      frame: true,
      guide: 'Timeouts',
      text: 'A timeout takes back your last possession (two a game). Log is the play-by-play. Menu has How it works, the board and summary settings, difficulty and starting over.',
    },
    {
      sel: '.board-heroes',
      label: 'Your heroes',
      frame: true,
      guide: 'Touches',
      text: 'Each hero’s HP and 🏀 touches left: every play a hero is in uses one, and out of touches they can’t play. Ball = in your play, D = on defense, 🎯 = the horde’s target. Tap a hero for their moves.',
    },
    {
      sel: '.objectives',
      label: game.lair ? 'The heist' : game.encounter === 'crypt' ? 'The ritual' : 'The gate',
      guide: GUIDE_ENCOUNTERS.find(([id]) => id === game.encounter)?.[1],
      text: game.lair
        ? 'The Dragon sleeps on its hoard. Noise fills its sleep meter, and the fuller it is, the more its sleeping breath scores. Tap the meter for what makes noise. Open chests for points and gold; wake it and its Fire Breath hits every hero.'
        : game.encounter === 'crypt'
          ? 'The Necromancer’s ritual scores for the horde every turn until halftime, and your defense can’t stop it. Take him down to break it: his skeletons ward him while 3 or more stand.'
          : 'The horde’s objective: battering the gate scores every turn, and your defense can’t stop it. Your offense can: knock goblins off the ram, kill the Sapper or hit its charge, and hit the Shaman when it’s about to strike.',
    },
    {
      sel: '.call',
      label: 'Horde calls',
      guide: 'Defense',
      text: 'What the horde will do on its turn, and what each part scores. Its called play (a Champion’s strike) can be stopped: heroes not in your play defend, and the % is their chance. Tap a row for details.',
    },
    {
      sel: '.enemies',
      label: 'The horde',
      guide: 'Defenses',
      text: 'Each card: HP, the points (pts) for taking it down, and its statuses. Your finisher scores 2 for damaging a Champion, plus each takedown. Tap a card for details.',
    },
    {
      sel: '.panel.goblins',
      label: game.encounter === 'crypt' ? 'Skeletons' : 'Minions',
      guide: 'Takedowns',
      text: 'Small enemies, stacked by HP. Hitting them makes no bucket, but each takedown scores, and some of them feed the horde’s objective.',
    },
    {
      sel: '.planbar',
      label: 'Your play',
      frame: true,
      guide: 'A possession',
      text: '✨ Coach’s Call: the coach builds a good play from your heroes’ moves, and you can use it every possession. Your saved plays show what they’d score on their best target: + for you, then + for them (the horde’s turn after). Build makes your own. Then Run.',
    },
  ];

  return (
    <>
      <TermLayer />
      {screen === 'intro' && (
        <Intro
          difficulty={difficulty}
          setDifficulty={setDifficulty}
          onBuild={() => setScreen('roster')}
          sampleEncounter={sampleEncounter}
          setSampleEncounter={setSampleEncounter}
          onSample={() => {
            setWeek(sampleWeek(seasonData(SAMPLE_SEASON), sampleEncounter));
            startGame(false);
          }}
          firstTime={played === 0}
          onPractice={() => {
            setWeek(sampleWeek(seasonData(SAMPLE_SEASON), 'goblin-horde'));
            setCoachDone(false);
            startGame(true);
          }}
          onGuide={() => setModal({ kind: 'guide' })}
        />
      )}
      {screen === 'roster' && (
        <RosterScreen state={setup} onChange={setSetup} onGo={setScreen} onBack={() => setScreen('intro')} onNext={() => setScreen('encounter')} />
      )}
      {screen === 'encounter' && (
        <EncounterScreen
          state={setup}
          difficulty={difficulty}
          onChange={setSetup}
          onGo={setScreen}
          onBack={() => setScreen('roster')}
          onNext={() => setScreen('assign')}
        />
      )}
      {screen === 'assign' && (
        <AssignScreen state={setup} onChange={setSetup} onGo={setScreen} onBack={() => setScreen('encounter')} onNext={() => setScreen('games')} />
      )}
      {screen === 'games' && (
        <GamesScreen
          state={setup}
          onChange={setSetup}
          onGo={setScreen}
          onBack={() => setScreen('assign')}
          onNext={() => {
            setWeek(buildWeek(seasonData(setup.season), setup.weekIndex, setup.slots, setup.gamePicks, setup.encounter));
            startGame(false);
          }}
        />
      )}
      {screen === 'plan' && (
        <PlanScreen
          game={game}
          live={false}
          practice={practice}
          playbook={playbook}
          suggested={suggestedPlaybook(game.encounter).join() === active.join()}
          onSuggest={resetToSuggested}
          onChange={(slot) => setModal({ kind: 'library', slot })}
          onEdit={(slot) => setModal({ kind: 'designer', play: playbook[slot], slot })}
          onTipOff={() => setScreen('game')}
          onMenu={() => setModal({ kind: 'menu' })}
          onTab={(t) => {
            // The overview's tab steps move on when the player taps the tab they point at.
            if (coachStep?.id === 'overview-horde-tab' && t === 'horde') setCoachAck((a) => [...a, 'overview-horde-tab']);
            if (coachStep?.id === 'overview-game' && t === 'heroes') setCoachAck((a) => [...a, 'overview-game']);
          }}
        />
      )}
      {screen === 'game' && (
        <>
          <Scoreboard
            game={shown}
            onTimeout={timeout}
            canTimeout={!!history.length && game.timeouts > 0 && !frames}
            onMenu={() => setModal({ kind: 'menu' })}
            onHelp={() => {
              setHelpOpen((o) => !o);
              // The coach's possession-4 tip points at ?: tapping it counts as Got it.
              if (practice && game.possession >= 3) setCoachAck((a) => [...a, 'help']);
            }}
            onLast={lastReplay && !frames ? () => setModal({ kind: 'recap' }) : undefined}
            onLog={!frames ? () => setModal({ kind: 'log' }) : undefined}
            next={!replay && game.phase === 'party' ? { party: sim.shot.points, horde: sim.horde?.points ?? 0 } : undefined}
            heroes={
              <HeroRow
                game={shown}
                inPlay={replay ? new Set() : inPlay}
                defense={replay ? null : defense}
                frame={curFrame}
                aim={replay ? undefined : aim}
                onTap={(cls) => setModal({ kind: 'hero', cls })}
              />
            }
          />
          <div className="wrap">
            {waveUp && <WaveBanner wave={game.wave!} crypt={game.encounter === 'crypt'} lair={!!game.lair} onClose={() => setWaveClosed(game.possession)} />}
            {firstCard && (
              <div className="firstcard" role="status">
                <strong>{firstCard.title}</strong>
                <span className="small">
                  <Rich>{firstCard.text(game)}</Rich>
                </span>
                <div className="row" style={{ gap: 8, justifyContent: 'space-between' }}>
                  <button className="linkish small" onClick={() => setSeenOff(true)}>
                    No more of these
                  </button>
                  <button className="btn small" onClick={() => setSeen((x) => [...x, firstCard.id])}>
                    Got it
                  </button>
                </div>
              </div>
            )}
            <Objectives game={shown} />
            <CallBanner
              key={game.possession}
              game={shown}
              horde={!replay && game.phase === 'party' ? sim.horde : undefined}
              // The Practice game's second call (the coach's "Read the horde" tips, then Suggest and Run) keeps every row in view.
              closed={(practice && !coachDone && game.possession === 1) || coachStep?.id.startsWith('calls') ? false : simple ? !simpleCallsOpen : callsClosed}
              onToggle={() => (simple ? setSimpleCallsOpen((o) => !o) : setCallsClosed((c) => !c))}
              onRules={() => setModal({ kind: 'horde' })}
            />
            <Board
              game={shown}
              simple={simple}
              projections={aimProjections}
              picking={aimSlot !== null && !frames}
              barrierHidden={aimSlot !== null && barrierBrokenBefore(slots, aimSlot)}
              target={aimSlot !== null ? (slots[aimSlot]?.target ?? null) : null}
              picks={aimSlot === 3 && aimMax > 1 ? (finisher?.picks ?? (aimTaunter ? [aimTaunter.id] : [])) : undefined}
              pickRoom={aimSlot === 3 && aimMax > 1 ? (finisher?.picks?.length ?? (aimTaunter ? 1 : 0)) < aimMax : false}
              frame={curFrame}
              onPick={(id) => (aimSlot !== null && !frames ? aimAt(id) : setModal({ kind: 'enemy', id }))}
              ram={!replay && game.phase === 'party' ? ramProjection(sim.horde) : undefined}
              call={!replay && game.phase === 'party' && sim.horde ? sim.horde.call : undefined}
            />
            <div className="spacer" style={{ height: replay || planOpen ? '62vh' : planTucked ? '96px' : '150px' }} />
          </div>
          {replay ? (
            <SummarySheet replay={replay} onDone={finishPlayback} compact={compactSummary} />
          ) : game.phase === 'party' && !planOpen && planTucked ? (
            <button className="planfab" onClick={() => setPlanTucked(false)} aria-label="Show the plan bar">
              PLAN
              {sim.ready && <span className="planfab-pts num">+{sim.shot.points}</span>}
            </button>
          ) : game.phase === 'party' && !planOpen ? (
            <div className="sheet planbar">
              <div className="sheet-inner">
                <button className="planbar-tuck" onClick={() => setPlanTucked(true)} aria-label="Tuck the plan bar into a corner button">
                  ▾
                </button>
                <FastBreakLine game={game} />
                {whyOpen && fromSuggest && sim.ready && (
                  <div className="whypop" role="status">
                    <span className="small">
                      <Rich>{simple ? playWhyShort(game, slots, sim) : playWhy(game, slots, sim)}</Rich>
                    </span>
                    <button className="x" onClick={() => setWhyOpen(false)} aria-label="Close why">
                      ✕
                    </button>
                  </div>
                )}
                {filled.length > 0 && (
                  <div className="planline-row">
                    <button className="small planline" onClick={() => setPlanOpen(true)} aria-label="Open the play in the builder">
                      <span className="planline-text">
                        {`${filled.map(({ s: st }) => MOVE[st.move].name).join(' → ')}${finisher ? (primaryId ? ` · ${game.enemies.find((e) => e.id === primaryId)?.name.replace('Goblin ', '')}` : '') : ' · no finisher yet'}`}
                      </span>
                      <span className="planline-edit">Edit ✎</span>
                    </button>
                    {fromSuggest && sim.ready && (
                      <button className="small whybtn" aria-expanded={whyOpen} onClick={() => setWhyOpen((o) => !o)}>
                        Why?
                      </button>
                    )}
                  </div>
                )}
                {!anyTouches ? (
                  <button className="btn primary big" onClick={hold}>
                    Hold the ball
                  </button>
                ) : (
                  <div className="planrow">
                    <div className="presetrow" aria-label="Coach’s Call or a saved play">
                      <button
                        className="chipbtn suggest playchip"
                        onClick={suggest}
                        disabled={suggesting}
                        aria-label="Coach’s Call: the coach builds the best play from your heroes’ moves"
                      >
                        <span className="pc-name">{suggesting ? '✨ Thinking…' : '✨ Coach’s Call'}</span>
                        {simple && !suggesting && <span className="pc-sub small">the coach picks</span>}
                      </button>
                      {playbook.map((p) => (
                        <PlayChip key={p.id} game={game} play={p} proj={chipProj.get(p.id)} on={presetName === p.name} onPick={() => pickChip(p)} />
                      ))}
                    </div>
                    {sim.ready ? (
                      <button className="btn primary plantile" onClick={runBuild} aria-label={`Run the play: +${sim.shot.points} for you`}>
                        Run ▸<span className="num plantile-sub">+{sim.shot.points}</span>
                      </button>
                    ) : (
                      <button className="btn plantile build" onClick={() => setPlanOpen(true)} aria-label="Open the possession builder">
                        Build<span className="plantile-sub">a play</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : game.phase === 'party' ? (
            <BuilderSheet
              game={game}
              onCollapse={() => setPlanOpen(false)}
              onEnemy={(id) => setModal({ kind: 'enemy', id })}
              onCalls={() => setModal({ kind: 'calls' })}
              slots={slots}
              sim={sim}
              presetName={presetName}
              playbook={playbook}
              aimSlot={aimSlot}
              aimMax={aimMax}
              aimPrompt={aimPrompt}
              defense={defense}
              anyTouches={anyTouches}
              onChoose={(i, step) => {
                setSlotStep(i, step);
                setAimPrompt(null);
                // A finisher that needs a target goes straight to aiming.
                if (i === 3 && needsTarget(MOVE[step.move]) && !slots[3]?.target) setAimSlot(3);
                // A helper passing Split gives an aimed finisher one more target: ask for it.
                const fin = slots[3];
                if (i < 3 && MOVE[step.move].enabler?.kind === 'split' && fin && needsTarget(MOVE[fin.move])) {
                  const next = slots.map((x, j) => (j === i ? step : x));
                  if (!barrierOnFinisher(next)) {
                    const have = fin.picks ?? (fin.target ? [fin.target] : []);
                    setSlots((ss) => ss.map((x, j) => (j === i ? step : j === 3 ? { ...fin, picks: have, target: have[0] } : x)));
                    setAimPrompt(`${MOVE[step.move].name} adds Split: pick one more target for ${MOVE[fin.move].name}.`);
                    setAimSlot(3);
                  }
                }
              }}
              onRemove={(i) => {
                // Enablers run in the order they were added: removing one closes the gap.
                if (i === 3) setSlotStep(3, null);
                else {
                  setSlots((ss) => {
                    const en = ss.slice(0, 3).filter((x, j) => x && j !== i);
                    return [en[0] ?? null, en[1] ?? null, en[2] ?? null, ss[3]];
                  });
                  setPresetName(null);
                  setFromSuggest(false);
                }
              }}
              onAim={(i) => setAimSlot(i)}
              onAimDone={() => {
                setAimSlot(null);
                setAimPrompt(null);
              }}
              onPreset={pickChip}
              chipProj={chipProj}
              onSuggest={suggest}
              suggesting={suggesting}
              onClearAll={clearBuild}
              onRun={runBuild}
              onHold={hold}
            />
          ) : null}
        </>
      )}
      {screen === 'halftime' && adjustment && (
        <Halftime
          game={game}
          live={false}
          adjustment={adjustment}
          playbook={playbook}
          library={library}
          changesLeft={changesLeft}
          onSwap={(slot, id) => {
            if (changesLeft <= 0 || playbook[slot].id === id) return;
            setSlot(slot, id);
            setChangesLeft((c) => c - 1);
          }}
          onEdit={(slot) => changesLeft > 0 && setModal({ kind: 'designer', play: playbook[slot], slot })}
          onStart={() => {
            setGame(startSecondHalf(game, adjustment));
            setScreen('game');
          }}
        />
      )}
      {screen === 'final' && (
        <Final
          game={game}
          log={log}
          playbook={playbook.map((p) => p.name)}
          names={{ ...Object.fromEntries(library.map((p) => [p.id, p.name])), built: 'Built plays' }}
          onAgain={() => startGame()}
          practice={practice}
          onBuild={() => setScreen('roster')}
          onTitle={() => setScreen('intro')}
        />
      )}

      {modal?.kind === 'designer' && (
        <Designer
          tuning={tuning}
          difficulty={difficulty}
          initial={modal.play}
          onClose={() => setModal(null)}
          onSave={(p) => {
            const slot = modal.slot;
            savePlay(p, slot);
            if (screen === 'halftime' && slot !== undefined) setChangesLeft((c) => c - 1);
            setModal(null);
          }}
        />
      )}
      {modal?.kind === 'library' && (
        <Library
          library={library}
          active={active}
          slot={modal.slot}
          onPick={(id) => {
            setSlot(modal.slot, id);
            setModal(null);
          }}
          onNew={() => setModal({ kind: 'designer', slot: modal.slot })}
          onEdit={(p) => setModal({ kind: 'designer', play: p, slot: modal.slot })}
          onDelete={(id) => setCustom((c) => c.filter((p) => p.id !== id))}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.kind === 'menu' && (
        <Menu
          difficulty={difficulty}
          setDifficulty={setDifficulty}
          tuning={tuning}
          onLog={() => setModal({ kind: 'log' })}
          onApplyTuning={(t) => {
            setTuning(t);
            setModal(null);
            const g = newGame(t, difficulty, freshSalt());
            setGame(g);
            setHistory([]);
            setLog([]);
            setScreen('plan');
          }}
          onRestart={() => {
            setModal(null);
            startGame();
          }}
          onGuide={() => setModal({ kind: 'guide' })}
          detailed={detailed}
          setDetailed={setDetailed}
          simple={simple}
          setSimple={(on) => {
            setSimpleSet(on);
            setSimpleCallsOpen(false);
          }}
          onTipsAgain={
            seen.length || seenOff
              ? () => {
                  setSeen([]);
                  setSeenOff(false);
                  setModal(null);
                }
              : undefined
          }
          onTitle={() => {
            setModal(null);
            setScreen('intro');
          }}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.kind === 'guide' && <Guide onClose={() => setModal(null)} encounter={screen === 'intro' ? undefined : game.encounter} focus={modal.focus} />}
      {modal?.kind === 'scout' && (
        <ModalShell title="Scouting report" onClose={() => setModal(null)}>
          <ScoutingReport game={game} practice={practice} />
        </ModalShell>
      )}
      {modal?.kind === 'calls' && (
        <ModalShell title="Horde calls" onClose={() => setModal(null)}>
          <CallBanner game={game} horde={sim.horde} closed={false} onToggle={() => undefined} onRules={() => setModal({ kind: 'horde' })} />
        </ModalShell>
      )}
      {modal?.kind === 'horde' && (
        <ModalShell title="How the horde scores" onClose={() => setModal(null)}>
          <div className="list">
            {(
              [
                [
                  `+${game.difficulty === 'hard' && tuning.hardHitPoints ? tuning.hardHitPoints : tuning.hordeHitPoints} for a hit on a hero`,
                  `When the horde’s finisher damages a hero${tuning.hardHitPoints && tuning.hardHitPoints !== tuning.hordeHitPoints ? ` (${tuning.hordeHitPoints} on Normal, ${tuning.hardHitPoints} on Hard)` : ''}. A stopped hit (Armor at least as big as the hit, a Dodge or a Steal) scores nothing.`,
                ],
                ['+4 for a takedown', 'When the horde takes a hero down.'],
                [
                  '+2 on a turnover',
                  game.encounter === 'crypt'
                    ? 'When your finisher is evaded or passes through the Wraith, the horde scores on the fast break.'
                    : game.lair
                      ? 'When your finisher is evaded (the Wyrmling has Dodge) or hits a guarded chest, the horde scores on the fast break.'
                      : 'When your finisher is evaded (the Sharpshooter has Dodge), the horde scores on the fast break.',
                ],
                ...((game.lair
                  ? [
                      [
                        `+${tuning.snoreBase} to +${tuning.snoreBase + Math.floor(tuning.sleepMax / tuning.snoreStep)} a turn from the sleeping breath`,
                        `While the Dragon sleeps it scorches the floor every turn: ${tuning.snoreBase}, +1 for every ${tuning.snoreStep} noise on the sleep meter. Stay quiet to keep it low.`,
                      ],
                      [
                        `+${tuning.breathPoints} a turn from Fire Breath, once it wakes`,
                        `Awake, the Dragon breathes fire on every hero every turn (Armor counts; Dodge doesn’t avoid it), +4 for each hero it takes down. It wakes when the meter fills or when you hit it.`,
                      ],
                      [
                        'Snares and fire vents',
                        `They spring on the hero who finished your play: a hit, and it can take one down. Disarm them with a real hit. Dodge can’t avoid them.`,
                      ],
                      ['The Mimic', 'One chest is a Mimic: it bites the hero who opens it, then joins the horde’s plays.'],
                    ]
                  : game.encounter === 'crypt'
                    ? [
                        [
                          `+${tuning.ritualClock} a turn from the ritual (${tuning.ritualClock + tuning.hardClock} on Hard), until halftime`,
                          `The Necromancer chants each enemy turn (${tuning.vigor} more while the Wight stands). Take him down before halftime to break it; he can’t be hit while ${tuning.wardMin} or more skeletons stand.`,
                        ],
                        [
                          `+1 to +${tuning.deadLoose} a turn from the loose dead, after the ritual`,
                          `Once the ritual is over (at halftime, or when you break it), the skeletons still standing attack: ${deadLooseRule(tuning)}.`,
                        ],
                        [
                          'The Lich after halftime',
                          `If the Necromancer still stands at halftime he becomes the Lich: a Death Bolt every turn (1.25× its hit, ignoring Armor) and worth ${tuning.lichPoints} to take down.`,
                        ],
                      ]
                    : [
                        [
                          `+1 for every ${tuning.ramPer} gate damage`,
                          `Three things hit the gate, and your defense stops none of them: the ram every turn (each goblin pushing adds a quarter of its hit), a Sapper’s charge the turn after it’s planted, and the Shaman’s Earthquake every ${tuning.boltCharge} turns. Kill a Sapper or defuse its charge; hit the Shaman for 6 or more when it’s about to strike.`,
                        ],
                        [
                          `+${tuning.breachBonus} when the gate falls`,
                          'Then the goblins pour into the town. The game goes on: the fight moves into the streets.',
                        ],
                        [
                          `+1 per goblin, pillaging${tuning.pillageCap ? ` (at most ${tuning.pillageCap} a turn)` : ''}`,
                          'After the gate falls, every goblin on the field scores 1 each turn.',
                        ],
                        [
                          'The Troll’s toll',
                          'Every finisher that damages the Chieftain or the Troll is hit back once by the Troll: a hit on a hero, and it can take one down.',
                        ],
                        [
                          'The berserk Troll',
                          'If the Chieftain falls while the Troll stands, the army routs (the siege stops) but the Troll Rampages every turn, ignoring Armor, until it falls.',
                        ],
                        ...(tuning.wolfRiders
                          ? [
                              [
                                `Wolf Riders: +1 per ${tuning.ramPer} gate damage, then +${tuning.wolfRaid} each a turn`,
                                `${tuning.wolfRiders} Wolf Riders ride in at halftime, even after a rout. Each torches the gate for ${tuning.wolfGate} a turn; once the gate falls or the army routs, each raids the town for ${tuning.wolfRaid} a turn until it falls.`,
                              ],
                            ]
                          : []),
                      ]) as [string, string][]),
              ] as [string, string][]
            ).map(([k, v]) => (
              <div className="li" key={k} style={{ gridTemplateColumns: '1fr' }}>
                <strong>{k}</strong>
                <span className="small">
                  <Rich>{v}</Rich>
                </span>
              </div>
            ))}
          </div>
          <p className="small muted">
            <Rich>
              {`Heroes who aren’t in your play defend. Each one off the ball adds about 12% (more with a better defensive night, up to ${Math.round(tuning.stopCap * 100)}%) to the chance of stopping the horde’s play: a steal or a block. A stop scores them nothing and gives your next finisher Crit. The objective and the bosses’ own attacks can’t be stopped.`}
            </Rich>
          </p>
        </ModalShell>
      )}
      {modal?.kind === 'log' && (
        <ModalShell title={`Play log · ${game.score.party}–${game.score.horde}`} onClose={() => setModal(null)}>
          <LogView log={log} meta={{ game, final: game.phase === 'final', playbook: playbook.map((p) => p.name), practice }} />
        </ModalShell>
      )}
      {modal?.kind === 'recap' && lastReplay && (
        <ModalShell title={`Possession ${lastReplay.possession + 1}`} onClose={() => setModal(null)}>
          <PossessionSummary replay={lastReplay} compact={compactSummary} />
        </ModalShell>
      )}
      {modal?.kind === 'enemy' && <EnemyDetail game={shown} id={modal.id} onClose={() => setModal(null)} />}
      {modal?.kind === 'hero' && <HeroDetail game={shown} cls={modal.cls} onClose={() => setModal(null)} />}
      {coachStep && (
        <Coach
          step={coachStep}
          onOk={() => {
            setCoachAck((a) => [...a, coachStep.id]);
            // The card tour's hero details close with the tip.
            if (coachStep.id === 'tour-detail') setModal(null);
          }}
          onSkip={() => setCoachDone(true)}
        />
      )}
      {helpOpen && screen === 'game' && !modal && (
        <HelpLayer
          regions={helpRegions}
          onClose={() => setHelpOpen(false)}
          onGuide={(focus) => {
            setHelpOpen(false);
            setModal({ kind: 'guide', focus });
          }}
          links={[
            {
              label: '🔎 Scouting report',
              run: () => {
                setHelpOpen(false);
                setModal({ kind: 'scout' });
              },
            },
            ...(lastReplay
              ? [
                  {
                    label: '↺ Last possession',
                    run: () => {
                      setHelpOpen(false);
                      setModal({ kind: 'recap' });
                    },
                  },
                ]
              : []),
          ]}
          footer={simple ? <span className="small muted">You’re on the Simple board: Menu → Board → Full shows every detail.</span> : undefined}
        />
      )}
    </>
  );
}

// ---------- Title ----------

function Intro(props: {
  difficulty: Difficulty;
  setDifficulty: (d: Difficulty) => void;
  onBuild: () => void;
  onSample: () => void;
  sampleEncounter: string;
  setSampleEncounter: (e: string) => void;
  onGuide: () => void;
  /** No game played yet: lead with the Practice game. */
  firstTime: boolean;
  onPractice: () => void;
}) {
  const practicePanel = props.firstTime ? (
    <section className="panel mode firstgame">
      <span className="mode-tag">New here? Start here</span>
      <h2>Play your first game</h2>
      <p className="small muted">
        A small practice game, a goblin skirmish on Normal, with the coach’s tips for the first few possessions. Five heroes are ready to go: no setup.
      </p>
      <button className="btn big primary" onClick={props.onPractice}>
        Play your first game
      </button>
    </section>
  ) : (
    <div className="practice-row">
      <span className="small muted">Want a refresher? A goblin skirmish with the coach’s tips.</span>
      <button className="btn" onClick={props.onPractice}>
        Practice with tips
      </button>
    </div>
  );
  const sample = SAMPLE_ENCOUNTERS.find((e) => e.id === props.sampleEncounter) ?? SAMPLE_ENCOUNTERS[0];
  return (
    <div className="wrap intro">
      <header className="title-hero">
        <svg className="title-court" viewBox="0 0 400 260" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
          <circle cx="200" cy="0" r="70" />
          <circle cx="200" cy="0" r="22" />
          <path d="M120 260 V170 H280 V260" />
          <path d="M150 170 A50 50 0 0 1 250 170" />
          <path d="M40 260 V215 A165 165 0 0 1 360 215 V260" />
        </svg>
        <span className="title-kicker">A Fantasy Basketball RPG</span>
        <h1>
          Box Score <span>Heroes</span>
        </h1>
        <p className="title-pitch">Real NBA box scores power your heroes. Draw up the plays, read the horde, and win the game.</p>
        <div className="title-board" aria-hidden="true">
          <span className="tb-side party">Heroes</span>
          <span className="tb-clock">Q1 · 12 possessions</span>
          <span className="tb-side horde">Horde</span>
        </div>
      </header>

      <ol className="title-steps">
        <li>
          <span className="ts-icon" aria-hidden="true">
            📊
          </span>
          <span>
            <strong>Real games, real power.</strong> Each hero is an NBA player, as strong as their box scores from this week’s games.
          </span>
        </li>
        <li>
          <span className="ts-icon" aria-hidden="true">
            📋
          </span>
          <span>
            <strong>Call the play.</strong> Chain your heroes’ moves into set plays, each passing a bonus to the next, then pick a target and run it.
          </span>
        </li>
        <li>
          <span className="ts-icon" aria-hidden="true">
            🏆
          </span>
          <span>
            <strong>Outscore the horde.</strong> Four quarters against goblins, the undead or a dragon. Read the horde’s call and answer it.
          </span>
        </li>
      </ol>

      {props.firstTime && practicePanel}

      <div className="difficulty-row">
        <span className="eyebrow">Difficulty</span>
        <div className="opt-group">
          {(['normal', 'hard'] as Difficulty[]).map((d) => (
            <button key={d} className="opt" aria-pressed={props.difficulty === d} onClick={() => props.setDifficulty(d)}>
              {d === 'normal' ? 'Normal' : 'Hard'}
            </button>
          ))}
        </div>
        <details className="more">
          <summary>What Hard changes</summary>
          <span className="small muted">
            A Champion’s hit on a hero scores 3 instead of 2, the Crypt’s ritual scores 1 more a turn, and the horde’s halftime adjustment lasts the whole
            second half (on Normal, only the third quarter).
          </span>
        </details>
      </div>

      <section className="panel mode mode-full">
        <span className="mode-tag">The full game</span>
        <h2>Build your team</h2>
        <p className="small">
          Sign your heroes from the {seasonLabel(CURRENT_SEASON)} season, choose where they play, pick this week’s games, and face the horde those games bring.
        </p>
        {liveNote(CURRENT_SEASON) && <p className="small muted">{liveNote(CURRENT_SEASON)}</p>}
        <button className={`btn big ${props.firstTime ? '' : 'primary'}`} onClick={props.onBuild}>
          Build your roster
        </button>
      </section>

      <section className="panel mode mode-quick">
        <span className="mode-tag">Quick game</span>
        <h2>Play the sample week</h2>
        <p className="small muted">
          No setup: {FIXED_WEEK.heroes.map((h) => lastName(h.player)).join(', ')} and their {seasonLabel(SAMPLE_SEASON)} games are ready. Pick where they play.
        </p>
        <div className="enc-tiles" role="radiogroup" aria-label="Sample week encounter">
          {SAMPLE_ENCOUNTERS.map((e) => (
            <button key={e.id} className="enc-tile" role="radio" aria-checked={props.sampleEncounter === e.id} onClick={() => props.setSampleEncounter(e.id)}>
              <span className="et-icon" aria-hidden="true">
                {e.icon}
              </span>
              <strong>{e.name}</strong>
              <span className="et-line">{e.line}</span>
            </button>
          ))}
        </div>
        <button className="btn big" onClick={props.onSample}>
          Play {sample.name}
        </button>
      </section>

      {!props.firstTime && practicePanel}
      <button className="btn quiet" onClick={props.onGuide}>
        How it works
      </button>
    </div>
  );
}

/** The sample week's encounters, as the title screen shows them. */
const SAMPLE_ENCOUNTERS = [
  { id: 'goblin-horde', icon: '👺', name: 'Goblin Raid', line: 'Hold the town gate' },
  { id: 'crypt', icon: '💀', name: 'The Crypt', line: 'Stop the ritual' },
  { id: 'dragon-lair', icon: '🐉', name: 'Dragon’s Lair', line: 'Rob a sleeping dragon' },
] as const;

// ---------- The possession builder ----------

/** One slot of the builder: a hero, their move, and (for aimed moves) a target or the finisher's picks. */
interface BuildStep {
  cls: Cls;
  move: string;
  target?: string;
  picks?: string[];
}
interface Sim {
  /** The buffs the helpers have built up for the finisher. */
  buffs: Carry;
  /** What the play does: damage, takedowns and points. */
  shot: Proj;
  bucket: boolean;
  notes: { t: string; ok: boolean }[];
  ready: boolean;
  /** Every enemy the whole play damages: HP before and after. */
  hits: { id: string; name: string; before: number; after: number; max: number; ko: boolean }[];
  /** The Barrier soaks the play's first damaging move. */
  barrierBroken: boolean;
  /** The horde's turn that would follow this play (with the current defenders). */
  horde?: {
    points: number;
    lines: HordeLine[];
    /** What the ram would score if the Rogue weren't Stripping the Ball (only when the Rogue defends). */
    /** The chance the heroes off the ball stop the horde's play, and who they are. */
    stop: number;
    defenders: Cls[];
    /** What Armor on the hero the play is aimed at adds to the stop (after this play), and that hero. */
    armorStop: number;
    guard: Cls | null;
    /**
     * The play the horde would actually run: its called play, or the one it switches to when this play takes out
     * one of the called play's actors (null when no one is left to run one).
     */
    call: HordeCall | null;
  };
}
/** Whether a move earlier than slot i breaks the Barrier, so slot i can aim past it. */
const barrierBrokenBefore = (slots: (BuildStep | null)[], i: number) =>
  slots.slice(0, i).some((st) => st && (MOVE[st.move].damage ?? 0) > 0 && (MOVE[st.move].targets ?? 'none') !== 'none');

/** Play the built slots on a copy of the game, without frames, to show what the shot will do. */
/** The coach's reason for a play: what sets up whom, what it scores, and who stays back on defense. */
/** Why? on the Simple board: one sentence, the finisher, what it scores and takes down, and the defense left back. */
function playWhyShort(g: Game, slots: (BuildStep | null)[], sim: Sim): string {
  const fin = slots[3];
  if (!fin) return '';
  const target = g.enemies.find((e) => e.id === (fin.picks?.[0] ?? fin.target));
  const count = new Map<string, number>();
  for (const h of sim.hits) if (h.ko) count.set(h.name.replace(/^Goblin /, ''), (count.get(h.name.replace(/^Goblin /, '')) ?? 0) + 1);
  const downs = [...count].map(([n, k]) => (k > 1 ? `${k} ${n}s` : `the ${n}`));
  const back = sim.horde ? `, with ${sim.horde.defenders.length} back on defense (${Math.round(sim.horde.stop * 100)}% to stop)` : '';
  return `${MOVE[fin.move].name}${target ? ` on the ${target.name.replace(/^Goblin /, '')}` : ''}: +${sim.shot.points}${downs.length ? `, taking down ${downs.join(' and ')}` : ''}${back}.`;
}

function playWhy(g: Game, slots: (BuildStep | null)[], sim: Sim): string {
  const fin = slots[3];
  if (!fin) return '';
  const hero = (c: Cls) => CLASS_INFO[c].name;
  const short = (n: string) => n.replace(/^Goblin /, '');
  const helpers = slots.slice(0, 3).flatMap((st) => {
    if (!st) return [];
    const m = MOVE[st.move];
    const b = buffShort(m, g.encounter);
    return [`the ${hero(st.cls)}’s ${m.name}${b ? ` (${b})` : ''}`];
  });
  const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
  const target = g.enemies.find((e) => e.id === (fin.picks?.[0] ?? fin.target));
  const shot = `the ${hero(fin.cls)}’s ${MOVE[fin.move].name}${target ? ` on the ${short(target.name)}` : ''}`;
  const head = helpers.length ? `${list(helpers)} set${helpers.length === 1 ? 's' : ''} up ${shot}` : `An Iso: ${shot}`;
  const downs = new Map<string, number>();
  for (const h of sim.hits) if (h.ko) downs.set(short(h.name), (downs.get(short(h.name)) ?? 0) + 1);
  const downText = list([...downs].map(([n, k]) => (k > 1 ? `${k} ${n}s` : `the ${n}`)));
  const def = sim.horde
    ? ` ${sim.horde.defenders.length} ${sim.horde.defenders.length === 1 ? 'hero stays' : 'heroes stay'} back: ${Math.round(sim.horde.stop * 100)}% to stop the horde’s play.`
    : '';
  const sentence = `${head}: +${sim.shot.points}${downText ? `, taking down ${downText}` : ''}.${def}`;
  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}

/** A saved play laid into the builder's slots: its last step finishes, the rest start and support. */
function presetSlots(p: Play, targetId?: string): (BuildStep | null)[] {
  const next: (BuildStep | null)[] = [null, null, null, null];
  p.steps.slice(0, -1).forEach((st, k) => (next[k] = { cls: st.cls, move: st.move }));
  const last = p.steps[p.steps.length - 1];
  next[3] = { cls: last.cls, move: last.move, target: targetId };
  return next;
}

function simulateBuild(g: Game, slots: (BuildStep | null)[], defense?: Defense): Sim {
  const fin = slots[3];
  const primary = fin?.picks?.[0] ?? fin?.target;
  const finMove = fin ? MOVE[fin.move] : null;
  const ready = !!fin && (!needsTarget(finMove!) || !!primary);
  let l = beginLive(g);
  // An enabler evaded by Dodge (the Sharpshooter) lands nothing on it: no damage and no status. Warn only when that enemy
  // is the one the move was aimed at. A move that reaches several enemies (Spacing) using up a Dodge on the way is the
  // point of it: say so (✓) when the finisher goes on to hit that enemy, and say nothing otherwise.
  const evaded: string[] = [];
  const quickUsed: string[] = [];
  for (const st of slots.slice(0, 3))
    if (st) {
      const aimedId = st.target ?? primary;
      l = liveStepFast(l, { cls: st.cls, move: st.move }, aimedId);
      const who = l.ctx.frames.map((f) => /the (\w+) evades/.exec(f.result ?? f.text)?.[1]).find(Boolean);
      const m = MOVE[st.move];
      const aimed = l.ctx.g.enemies.find((e) => e.id === aimedId);
      const atAimed = !!who && m.targets !== 'all' && !!aimed && aimed.name.split(' ').includes(who);
      const finIds = fin?.picks?.length ? fin.picks : primary ? [primary] : [];
      const forFinisher = !!who && l.ctx.g.enemies.some((e) => finIds.includes(e.id) && e.name.split(' ').includes(who));
      if (who && !atAimed && forFinisher) quickUsed.push(`${m.name} uses up the ${who}’s Dodge, so the next hit on it lands.`);
      if (who && atAimed) {
        const status = ({ taunt: 'Taunt', expose: 'Exposed', mark: 'Mark', strip: 'Disable', slow: 'Slow' } as Record<string, string>)[m.effect ?? ''];
        evaded.push(
          `${m.name} misses: the ${who} has Dodge (the first hit on it each possession misses)${status ? `, so no ${status}` : ''}. Hit it first with another move, Slow it, or use a Sure pass.`,
        );
      }
    }
  const buffs = l.ctx.carry;
  const before = new Map(l.ctx.g.enemies.map((e) => [e.id, e.hp]));
  const shotsBefore = l.ctx.g.stats.party.shots;
  if (fin && ready) l = liveStepFast(l, { cls: fin.cls, move: fin.move }, primary, fin.picks);
  let damage = 0;
  let kills = 0;
  for (const e of l.ctx.g.enemies) {
    const b0 = g.enemies.find((x) => x.id === e.id)?.hp ?? 0;
    if (b0 > 0) damage += b0 - Math.max(0, e.hp);
    if (b0 > 0 && e.hp <= 0) kills += 1;
  }
  void before;
  const hits = g.enemies
    .filter((e) => e.arrived && e.hp > 0)
    .map((e) => {
      const after = Math.max(0, l.ctx.g.enemies.find((x) => x.id === e.id)?.hp ?? e.hp);
      return { id: e.id, name: e.name.replace('Goblin ', ''), before: e.hp, after, max: e.maxHp, ko: after <= 0 };
    })
    .filter((x) => x.after < x.before);
  const barrierBroken = g.barrierUp && !l.ctx.g.barrierUp;
  const points = l.ctx.g.score.party - g.score.party;
  const bucket = l.ctx.g.stats.party.shots > shotsBefore;

  // Notes on the defenses in the way, and what handles them.
  const notes: { t: string; ok: boolean }[] = [];
  for (const t of evaded) notes.push({ t, ok: false });
  for (const t of quickUsed) notes.push({ t, ok: true });
  const order = slots.map((s, i) => (s ? { s, i, m: MOVE[s.move] } : null)).filter((x): x is { s: BuildStep; i: number; m: Move } => !!x);
  const deals = (m: Move) => (m.damage ?? 0) > 0 && (m.targets ?? 'none') !== 'none';
  let afterBarrier = order;
  if (g.barrierUp) {
    const first = order.find((x) => deals(x.m));
    order
      .filter((x) => (!first || x.i < first.i) && (x.m.targets ?? 'none') !== 'none' && !deals(x.m))
      .forEach((x) => notes.push({ t: `${x.m.name} is stopped by the Barrier: put a damaging move before it.`, ok: false }));
    if (!first) notes.push({ t: 'The Barrier is up: a damaging move has to break it first.', ok: false });
    else if (first.i === 3) notes.push({ t: `The Barrier will absorb your finisher (no bucket). Put a damaging move in Start.`, ok: false });
    else notes.push({ t: `${first.m.name} breaks the Barrier.`, ok: true });
    afterBarrier = first ? order.filter((x) => x.i > first.i) : [];
  }
  if (blockUp(g)) {
    const first = afterBarrier.find((x) => deals(x.m));
    if (first && first.i === 3) {
      if (first.m.sure || buffs.sure) notes.push({ t: 'Sure: the finisher gets through the Block.', ok: true });
      else notes.push({ t: `The Block will cancel your finisher’s first hit. Add a cheap hit before it, or a Sure pass.`, ok: false });
    } else if (first) notes.push({ t: `${first.m.name} takes the Block.`, ok: true });
  }
  const t = taunter(g);
  if (t && fin && buffs.guided && (finMove?.damage ?? 0) > 0)
    notes.push({ t: `Guided: your finisher goes past the ${t.name.replace('Goblin ', '')}’s Taunt.`, ok: true });
  else if (t && fin && finMove?.targets === 'primary' && primary && primary !== t.id && (finMove.damage ?? 0) > 0)
    notes.push({ t: `The ${t.name.replace('Goblin ', '')} Taunts: your finisher will hit it instead.`, ok: false });
  if (fin && ready && !bucket) {
    const target = g.enemies.find((e) => e.id === primary);
    notes.push({
      t:
        target?.kind === 'goblin'
          ? `No bucket: ${g.encounter === 'crypt' ? 'skeletons' : g.lair ? 'kobolds' : 'goblins'} only score their takedowns.`
          : target?.kind === 'wagon'
            ? 'No bucket: the Loot wagon is treasure, not a Champion. Breaking it scores 3 and 5 gold.'
            : target?.kind === 'grave'
              ? 'No bucket for a grave: consecrating it scores 3.'
              : target?.kind === 'charge'
                ? 'No bucket for a charge: defusing it scores 1 and saves the gate.'
                : target?.kind === 'chest'
                  ? `No bucket: a chest is treasure. Opening it scores ${g.tuning.chestPoints} and ${g.tuning.chestGold} gold.`
                  : target?.kind === 'trap' || target?.kind === 'vent'
                    ? `No bucket for a trap: disarming it scores 1.`
                    : 'No bucket: the finisher doesn’t get damage through.',
      ok: false,
    });
  }
  // The Crypt: Blessed finishers, and (only with the Restless Dead setting on) which kills leave bone piles.
  if (g.encounter === 'crypt') {
    if (fin && buffs.guided) notes.push({ t: 'Blessed (Guide): the finisher’s damage is holy.', ok: true });
    const crumbled = piles(l.ctx.g).length - piles(g).length;
    const destroyed = l.ctx.g.enemies.filter((e) => e.undead !== undefined && e.down && !e.pile && !g.enemies.find((x) => x.id === e.id)?.down).length;
    if (destroyed > 0 && g.tuning.restless === 1) notes.push({ t: `Destroys ${destroyed} of the dead for good.`, ok: true });
    const wounded = l.ctx.g.enemies.filter((e) => e.kind === 'goblin' && e.arrived && e.hp > 0 && e.hp < e.maxHp).length;
    if (g.tuning.reknit && wounded > 0)
      notes.push({
        t: `${wounded} skeleton${wounded > 1 ? 's' : ''} wounded but standing: ${wounded > 1 ? 'they reknit' : 'it reknits'} to full at the end of the turn.`,
        ok: false,
      });
    if (crumbled > 0)
      notes.push({
        t: `${crumbled} weapon kill${crumbled > 1 ? 's leave bone piles' : ' leaves a bone pile'}: ${crumbled > 1 ? 'they rise' : 'it rises'} next possession. Fire or a Blessed finisher (Guide passed to it) ends them.`,
        ok: false,
      });
  }
  // The Dragon's Lair: noise, chests, the chant, the Wyrmling's haul, traps and the dragon.
  if (g.lair) {
    const la = l.ctx.g.lair!;
    const gone = (e: Enemy) => (l.ctx.g.enemies.find((x) => x.id === e.id)?.hp ?? 0) <= 0;
    const target = g.enemies.find((e) => e.id === primary);
    if (target && chestLocked(g, target))
      notes.push({
        t: `The chest is locked: take down its ${guardsOf(g, target).length} kobold guard${guardsOf(g, target).length > 1 ? 's' : ''} first.`,
        ok: false,
      });
    if (la.slain) notes.push({ t: 'Slays the Dragon: the heroes win, with the hoard.', ok: true });
    else if (la.ambushed && !g.lair.awake)
      notes.push({
        t: `Ambush: the sleeping Dragon takes ×${g.tuning.ambushMult} damage, and it wakes after your play. Fire Breath hits every hero every turn from then on${furyNow(l.ctx.g) ? ` (+${furyNow(l.ctx.g)} for the gold you hold)` : ''}.`,
        ok: false,
      });
    else if (!g.lair.awake && la.meter > g.lair.meter)
      notes.push({
        t: `Noise +${la.meter - g.lair.meter}${la.noiseTurn && Object.keys(la.noiseTurn).length ? ` (${noiseParts(la.noiseTurn).join(', ')})` : ''}: the sleep meter goes to ${la.meter}/${la.max}${la.meter >= la.max ? ': the Dragon wakes' : ''}.`,
        ok: la.meter < la.max,
      });
    const gold = la.loot - g.lair.loot;
    if (la.opened > g.lair.opened)
      notes.push({
        t: `Opens ${la.opened - g.lair.opened > 1 ? 'two chests' : 'a chest'}: +${g.tuning.chestGold * (la.opened - g.lair.opened)} gold (kept only if you win).`,
        ok: true,
      });
    const hurt = (e: Enemy) => (l.ctx.g.enemies.find((x) => x.id === e.id)?.carrying ?? 0) === 0;
    for (const w of onField(g).filter((e) => e.carrying && hurt(e))) notes.push({ t: `Hits the Wyrmling: its ${w.carrying} gold comes back.`, ok: true });
    void gold;
    const gw = gorgerOf(g);
    const gw2 = gw && l.ctx.g.enemies.find((x) => x.id === gw.id);
    if (gw && gw2) {
      if (gw.rearAt && !gw2.rearAt && gw2.hp > 0) notes.push({ t: `Breaks the Gorger’s lunge: the ${CLASS_INFO[gw.rearAt].name} isn’t swallowed.`, ok: true });
      if (gw.inside && !l.ctx.g.heroes[gw.inside].swallowed)
        notes.push({ t: `Cuts the ${CLASS_INFO[gw.inside].name} out of the Gorger (+${g.tuning.cutPoints}).`, ok: true });
      else if (gw.inside && (gw2.cut ?? 0) > (gw.cut ?? 0))
        notes.push({ t: `${gw2.cut} of ${g.tuning.cutOut} to cut the ${CLASS_INFO[gw.inside].name} out of the Gorger.`, ok: true });
    }
    const pr = onField(g).find((e) => e.kind === 'shaman' && e.fuse === 1);
    const pr2 = pr && l.ctx.g.enemies.find((x) => x.id === pr.id);
    if (pr && pr2 && pr2.hp > 0 && pr2.fuse !== 1) notes.push({ t: 'Breaks the Scale Priest’s chant.', ok: true });
    const snared = traps(g).filter((e) => e.kind === 'trap' && gone(e)).length;
    if (snared) notes.push({ t: `Disarms ${snared > 1 ? `${snared} snares` : 'the snare'} before ${snared > 1 ? 'they spring' : 'it springs'}.`, ok: true });
    const vents = traps(g).filter((e) => e.kind === 'vent' && gone(e)).length;
    if (vents) notes.push({ t: `Blocks ${vents > 1 ? `${vents} fire vents` : 'a fire vent'} for good.`, ok: true });
  }
  if (l.ctx.g.stats.horde.turnovers > g.stats.horde.turnovers)
    notes.push({ t: `Turnover: your finisher is stopped, and the horde scores ${g.tuning.turnoverPoints} on the fast break.`, ok: false });
  // The Goblin Raid: what the play does to the siege, and the Troll's toll.
  if (g.siege) {
    const gone = (e: Enemy) => (l.ctx.g.enemies.find((x) => x.id === e.id)?.hp ?? 0) <= 0;
    const defused = charges(g).filter(gone).length;
    if (defused) notes.push({ t: `Defuses ${defused > 1 ? `${defused} charges` : 'the charge'} before it blows.`, ok: true });
    const sh = onField(g).find((e) => e.kind === 'shaman');
    const sh2 = sh && l.ctx.g.enemies.find((x) => x.id === sh.id);
    if (sh && sh2 && sh2.hp > 0 && sh.fuse === 1 && sh2.fuse !== 1) notes.push({ t: 'Breaks the Shaman’s Earthquake.', ok: true });
    const sappers = onField(g).filter((e) => e.sapper && gone(e)).length;
    if (sappers && !l.ctx.g.siege?.routed) notes.push({ t: `Stops ${sappers > 1 ? `${sappers} Sappers’` : 'a Sapper’s'} charges for good.`, ok: true });
    if (l.ctx.g.siege?.routed && !g.siege.routed) {
      notes.push({
        t: g.gate.breached
          ? 'Takes down the Chieftain: the army routs. The Sappers and the Shaman flee and no more waves come; the goblins in the town keep pillaging.'
          : 'Takes down the Chieftain: the army routs. The goblins, the Sappers and the Shaman flee, and no more waves come.',
        ok: true,
      });
      if (troll(l.ctx.g)) notes.push({ t: 'The Troll goes berserk: it Rampages every turn on the hero who felled him.', ok: false });
    }
    for (const f of l.ctx.frames.slice(-12))
      if (/· toll:|Disabled: no toll/.test(f.text) && f.game.possession === g.possession && !notes.some((n) => n.t.endsWith(f.text)))
        notes.push({ t: /Disabled/.test(f.text) ? f.text : `The Troll’s toll: ${f.text.replace(/^Troll · toll: /, '')}`, ok: /Disabled|dodges/.test(f.text) });
  }
  // Play out the horde's turn that would follow.
  let horde: Sim['horde'];
  let bonus = 0;
  if (defense) {
    const res = finishLive(l, defense, { preview: true });
    if (res.game.mercy && res.game.clearBonus) {
      bonus = res.game.clearBonus;
      notes.push({ t: `Destroys the horde: no one left and no one coming, +${bonus}, and the game ends.`, ok: true });
    } else if (res.game.lair?.slain && res.game.clearBonus) {
      bonus = res.game.clearBonus;
      notes.push({ t: `Dragonslayers: +${bonus}, and the game ends with your win.`, ok: true });
    }
    const lines = res.frames
      .filter((f) => (f.phase === 'horde' || /^Turnover| · toll:/.test(f.text)) && !/^Possession|^Halftime|^Final/.test(f.text))
      .map((f) => ({ t: f.text, pts: f.side === 'horde' ? f.pts : undefined, side: f.side, actor: f.actor, target: f.target, game: f.game }));
    const inPlay = new Set(l.steps.map((s2) => s2.cls));
    const switched = res.frames.find((f) => f.call)?.call;
    const callGone = !!g.call && g.call.actors.some((a) => a !== null && !l.ctx.g.enemies.some((e) => e.id === a && e.hp > 0 && e.arrived));
    const call = switched ?? (callGone ? null : g.call);
    // Read the stop after the play: Armor it leaves on the horde's target counts toward it.
    const stop = call ? stopChance(l.ctx.g, inPlay, call) : 0;
    horde = {
      points: res.game.score.horde - g.score.horde,
      lines,
      stop,
      defenders: defenders(g, inPlay),
      armorStop: call ? Math.min(stop, armorStopBonus(l.ctx.g, call)) : 0,
      guard: call ? (calledHero(l.ctx.g, call)?.cls ?? null) : null,
      call,
    };
  }
  return { buffs, shot: { damage, kills, points: points + bonus }, bucket, notes, ready, hits, barrierBroken, horde };
}

/** A stop on the horde's last turn: the next finisher gets Crit (Sure too if the play already gives it Crit). */
function FastBreakLine(props: { game: Game }) {
  if (!props.game.fastBreak || props.game.phase !== 'party') return null;
  return (
    <span className="fastbreak small" role="status">
      <Rich>🏃 Fast break: your stop gives this possession’s finisher Crit.</Rich>
    </span>
  );
}

/** A saved play as a chip: its name, then what it scores on its best target and what the horde's turn would score. */
function PlayChip(props: { game: Game; play: Play; proj?: Projection; on: boolean; onPick: () => void }) {
  const { game: g, play: p, proj } = props;
  const avail = playAvailable(g, p).ok;
  const target = proj ? g.enemies.find((e) => e.id === proj.targetId) : undefined;
  return (
    <button
      className={`chipbtn playchip ${props.on ? 'on' : ''}`}
      data-play={p.id}
      disabled={!avail}
      onClick={props.onPick}
      aria-label={proj ? `${p.name}: up to +${proj.points} for you (on the ${target?.name ?? 'best target'}), horde +${proj.horde}` : p.name}
      title={proj && target ? `Best target: the ${target.name}` : undefined}
    >
      <span className="pc-name">{p.name}</span>
      {proj ? (
        <span className="pc-proj num">
          <b>+{proj.points}</b>
          <small>you</small> <span className="pc-horde">+{proj.horde}</span>
          <small>them</small>
        </span>
      ) : (
        !avail && <span className="pc-proj">no touches</span>
      )}
    </button>
  );
}

function BuilderSheet(props: {
  game: Game;
  slots: (BuildStep | null)[];
  sim: Sim;
  presetName: string | null;
  playbook: Play[];
  aimSlot: number | null;
  aimMax: number;
  aimPrompt: string | null;
  defense: Defense;
  anyTouches: boolean;
  onChoose: (i: number, step: BuildStep) => void;
  onRemove: (i: number) => void;
  onAim: (i: number) => void;
  onAimDone: () => void;
  onPreset: (p: Play) => void;
  chipProj: Map<string, Projection>;
  onSuggest: () => void;
  /** Suggest is searching for a play. */
  suggesting?: boolean;
  onClearAll: () => void;
  onRun: () => void;
  onHold: () => void;
  onCollapse: () => void;
  onEnemy: (id: string) => void;
  onCalls: () => void;
}) {
  const g = props.game;
  const { slots, sim } = props;
  /** The builder's two steps: tap enablers to add or remove them, then pick the finisher. */
  const [stage, setStage] = useState<'enablers' | 'finisher'>('enablers');
  // Once a finisher is chosen (and aimed), the builder goes back to the Enablers tab.
  const finKey = slots[3] ? `${slots[3].cls}:${slots[3].move}` : '';
  const aiming = props.aimSlot !== null;
  useEffect(() => {
    if (finKey && !aiming) setStage('enablers');
  }, [finKey, aiming]);
  /** The hero the horde's called play hits, if it lands (from the same projection as Horde calls). */
  const hitName = heroHit(sim.horde?.lines ?? []);
  const targetedHero = CLASSES.find((c) => CLASS_INFO[c].name === hitName);
  /** Saved plays and Suggest sit behind a Plays button, closed by default. */
  const [playsOpen, setPlaysOpen] = useState(false);
  const fin = slots[3];
  const primary = fin?.picks?.[0] ?? fin?.target;
  const name = (id?: string) => (id ? (g.enemies.find((e) => e.id === id)?.name.replace('Goblin ', '') ?? '') : '');
  const targetText = (st: BuildStep, i: number) => {
    const m = MOVE[st.move];
    // With the Barrier still up when this step fires, whatever it aims at, the Barrier takes it.
    if (g.barrierUp && (m.targets ?? 'none') !== 'none' && !barrierBrokenBefore(slots, i))
      return (m.damage ?? 0) > 0 ? '→ ✨ Barrier (breaks it)' : '→ ✨ Barrier (stopped)';
    if (!needsTarget(m)) return m.targets === 'all' ? 'every enemy' : '';
    if (i === 3) return st.picks?.length ? `→ ${st.picks.map(name).join(', ')}` : st.target ? `→ ${name(st.target)}` : 'pick a target';
    return st.target ? `→ ${name(st.target)}` : '→ finisher’s target';
  };
  const off = defenders(g, new Set(slots.filter((s): s is BuildStep => !!s).map((s) => s.cls)));

  // Aiming: the board is the picker, so the sheet shrinks to a bar.
  if (props.aimSlot !== null) {
    const st = slots[props.aimSlot];
    const m = st ? MOVE[st.move] : null;
    const multi = props.aimSlot === 3 && props.aimMax > 1;
    const n = st?.picks?.length ?? 0;
    return (
      <div className="sheet builder compact">
        <div className="sheet-inner">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span>
              🎯 <strong>{m?.name}</strong>: {multi ? `tap up to ${props.aimMax} targets (${n} picked)` : 'tap a target on the board'}
            </span>
            <button className="btn primary aimdone" disabled={multi && n === 0} onClick={props.onAimDone}>
              {multi ? 'Done' : 'Cancel'}
            </button>
          </div>
          {props.aimPrompt && <span className="small ok">✂️ {props.aimPrompt}</span>}
        </div>
      </div>
    );
  }

  // The builder: saved plays, the four slots, the shot, defense and Run.
  return (
    <div className="sheet builder">
      <div className="sheet-inner">
        <div className="row buildbar" style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
          <span className="eyebrow">
            Possession
            <br />
            builder
          </span>
          <span className="row buildbtns">
            {props.anyTouches && (
              <button className={`btn small ${playsOpen ? 'on' : 'quiet'}`} aria-expanded={playsOpen} onClick={() => setPlaysOpen((o) => !o)}>
                Plays {playsOpen ? '▴' : '▾'}
              </button>
            )}
            {props.anyTouches && (
              <button className="btn quiet small" onClick={props.onClearAll}>
                Clear
              </button>
            )}
            <button className="btn quiet small" onClick={props.onCollapse} aria-label="Close the possession builder">
              ✕ Close
            </button>
          </span>
        </div>
        <CallLine game={g} horde={sim.horde} onOpen={props.onCalls} />
        <HordeStrip game={g} target={primary} picks={fin?.picks} onEnemy={props.onEnemy} />
        {playsOpen && (
          <div className="presetrow" aria-label="Saved plays">
            <button className="chipbtn suggest" onClick={props.onSuggest} disabled={props.suggesting}>
              {props.suggesting ? '✨ Thinking…' : '✨ Coach’s Call'}
            </button>
            {props.playbook.map((p) => (
              <PlayChip key={p.id} game={g} play={p} proj={props.chipProj.get(p.id)} on={props.presetName === p.name} onPick={() => props.onPreset(p)} />
            ))}
          </div>
        )}
        <FastBreakLine game={g} />
        <PlayStrip slots={slots} targetText={targetText} onRemove={props.onRemove} onAim={props.onAim} onFinisher={() => setStage('finisher')} />
        <div className="tabs qtabs" role="tablist">
          <button role="tab" aria-selected={stage === 'enablers'} onClick={() => setStage('enablers')}>
            1 · Enablers
          </button>
          <button role="tab" aria-selected={stage === 'finisher'} onClick={() => setStage('finisher')}>
            2 · Finisher
          </button>
        </div>
        <MovePicker
          heroes={gameHeroes(g, targetedHero)}
          slots={slots}
          stage={stage}
          onChoose={props.onChoose}
          onRemove={props.onRemove}
          onNext={() => setStage('finisher')}
        />
        <div className="shotpanel">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span>
              🏁 <strong>{fin ? MOVE[fin.move].name : 'No finisher yet'}</strong>
              {fin && primary ? ` → ${fin.picks?.length ? fin.picks.map(name).join(', ') : name(primary)}` : ''}
            </span>
            {sim.ready && (
              <span className={`num ${sim.bucket ? 'ok' : 'err'}`}>
                {sim.shot.damage} dmg{sim.shot.kills ? ` · ${sim.shot.kills} KO` : ''} · <strong>+{sim.shot.points}</strong>
              </span>
            )}
          </div>
          <div className="chips">
            {g.fastBreak && fin && (
              <span className="chip fastbreak-chip">
                <Rich>{sim.buffs.crit ? '🏃 Fast break: Sure' : '🏃 Fast break: Crit (+50%)'}</Rich>
              </span>
            )}
            {describeCarry(sim.buffs).map((b) => (
              <span key={b} className="chip ball">
                <Rich>{b}</Rich>
              </span>
            ))}
            {!describeCarry(sim.buffs).length && !(g.fastBreak && fin) && (
              <span className="small muted">
                <Rich>Helpers add buffs to the finisher: Crit, Pierce, Sure, Split, Guided, Armor.</Rich>
              </span>
            )}
          </div>
          {sim.notes.map((n) => (
            <span key={n.t} className={`small ${n.ok ? 'ok' : 'warn'}`}>
              {n.ok ? '✓' : '⚠'} <Rich>{n.t}</Rich>
            </span>
          ))}
          {(sim.hits.length > 0 || sim.barrierBroken) && (
            <div className="dmglist" aria-label="Damage by target">
              <span className="eyebrow">Damage by target</span>
              {sim.barrierBroken && (
                <span className="dmgrow">
                  <span>✨ Barrier</span>
                  <span className="ok">broken</span>
                </span>
              )}
              {sim.hits.map((h) => (
                <span key={h.id} className="dmgrow">
                  <span>{h.name}</span>
                  <span className="bar horde dmgbar" aria-hidden="true">
                    <i style={{ width: `${(h.after / h.max) * 100}%` }} />
                  </span>
                  <span className="num">
                    −{h.before - h.after} · {h.ko ? <strong className="ok">KO</strong> : `${h.after} left`}
                  </span>
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="row defline">
          <span className="small">
            <strong>Defense:</strong>{' '}
            {off.length
              ? `${off.map((c) => CLASS_INFO[c].icon).join(' ')} ${off.length} off the ball · ${Math.round((sim.horde?.stop ?? stopChance(g, new Set(slots.filter((s): s is BuildStep => !!s).map((s) => s.cls)))) * 100)}% to stop their play${sim.horde?.armorStop ? ` (🛡 +${Math.round(sim.horde.armorStop * 100)}%)` : ''}`
              : sim.horde?.armorStop
                ? `nobody off the ball · 🛡 Armor: ${Math.round(sim.horde.stop * 100)}% to stop their play`
                : 'nobody off the ball'}
          </span>
        </div>
        {!props.anyTouches && <span className="small muted">No touches left: hold the ball.</span>}
        {/* Run stays in thumb reach, beside what the play scores and what the horde answers with. */}
        <div className="buildfoot">
          {props.anyTouches ? (
            <>
              <span className="buildfoot-proj">
                {sim.ready ? (
                  <>
                    <span className="num">
                      <strong className="party">+{sim.shot.points}</strong> you · <strong className="horde">+{sim.horde?.points ?? 0}</strong> horde
                    </span>
                    <span className="small muted">
                      {Math.round((sim.horde?.stop ?? stopChance(g, new Set(slots.filter((x): x is BuildStep => !!x).map((x) => x.cls)))) * 100)}% to stop their
                      play
                    </span>
                  </>
                ) : (
                  <span className="small muted">{fin ? 'Pick the finisher’s target' : 'Pick a finisher to run the play'}</span>
                )}
              </span>
              <button className="btn primary runfoot" disabled={!sim.ready} onClick={props.onRun}>
                Run ▸
              </button>
            </>
          ) : (
            <button className="btn primary big" onClick={props.onHold}>
              Hold the ball
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** The horde's called play in one line: who hits which hero, what it scores if it lands, and your stop chance. Tap for every call. */
function CallLine(props: { game: Game; horde?: Sim['horde']; onOpen: () => void }) {
  const rows = callRows(props.game, props.horde);
  const call = rows.find((r) => r.key === 'call');
  // The hero it hits first (that's what you're deciding about), then who hits them.
  const g = props.game;
  const hitName = heroHit(props.horde?.lines ?? []);
  const hcall = props.horde ? props.horde.call : g.call;
  const hero = CLASSES.find((c) => CLASS_INFO[c].name === hitName) ?? hcall?.target ?? undefined;
  const lastActor = [...(hcall?.actors ?? [])].reverse().find((a): a is string => !!a);
  const striker = g.enemies.find((e) => e.id === lastActor)?.name.replace('Goblin ', '') ?? '';
  return (
    <button className="callline" onClick={props.onOpen} aria-label="Horde calls: open every call">
      <span className="cl-main">
        {call ? (
          <>
            ⚔ {hero ? `${CLASS_INFO[hero].icon} ${CLASS_INFO[hero].name}` : 'Your heroes'} <span className="muted">← {striker || hcall?.name}</span>
          </>
        ) : (
          <span className="muted">No called play</span>
        )}
      </span>
      {call?.badge && <span className="cbadge">{call.badge}</span>}
      {call?.value && <span className={`cv num ${/^\+0$/.test(call.value) ? 'zero' : ''}`}>{call.value}</span>}
      <span className="cl-total num">Horde +{props.horde?.points ?? 0}</span>
      <span className="chev" aria-hidden="true">
        ▸
      </span>
    </button>
  );
}

/** Every enemy on the floor as a mini card: its name over its HP (your target outlined). Identical minions share a card. Tap for details. */
function HordeStrip(props: { game: Game; target?: string; picks?: string[]; onEnemy: (id: string) => void }) {
  const g = props.game;
  const groups: Enemy[][] = [];
  for (const e of onField(g)) {
    const same =
      e.kind === 'goblin' ? groups.find((x) => x[0].kind === 'goblin' && x[0].name === e.name && x[0].hp === e.hp && x[0].maxHp === e.maxHp) : undefined;
    if (same) same.push(e);
    else groups.push([e]);
  }
  const aimed = (id: string) => props.target === id || !!props.picks?.includes(id);
  return (
    <div className="hstrip" aria-label="The horde">
      {groups.map((grp) => {
        const e = grp[0];
        return (
          <button key={e.id} className={`hmini ${grp.some((x) => aimed(x.id)) ? 'aimed' : ''}`} onClick={() => props.onEnemy(e.id)}>
            <span className="hm-name">
              {e.name.replace('Goblin ', '')}
              {grp.length > 1 ? ` ×${grp.length}` : ''}
            </span>
            <span className="hm-hp num">
              {e.hp}/{e.maxHp}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** A move in a few words for its card: "3 dmg · Slow", "8 to 3", "9 · Pierce". */
function moveBrief(m: Move): string {
  const out: string[] = [];
  if (m.damage) {
    const d = m.hits ? `${m.hits}×${m.damage}` : `${m.damage}`;
    out.push(m.targets === 'all' ? `${d} to all` : m.targets === 'multi' && !m.hits ? `${d} to ${m.count ?? 2}` : `${d} dmg`);
  }
  const a = m.amount ?? 0;
  const fx: Partial<Record<string, string>> = {
    taunt: 'Taunt',
    expose: 'Expose',
    mark: 'Mark',
    markAll: 'Mark',
    strip: 'Disable',
    slow: 'Slow',
    partyArmor: `Armor +${a} all`,
    healAlly: `Heal ${a}`,
    healParty: `Heal ${a} all`,
    tauntAll: 'Taunt all',
    lastStand: 'Can’t fall',
    shadow: 'Hidden',
    revive: 'Revive',
    assassinate: 'Takedown',
    sanctuary: 'Sanctuary',
  };
  if (m.effect && fx[m.effect]) out.push(fx[m.effect]!);
  if (m.pierce) out.push('Pierce');
  if (m.sure) out.push('Sure');
  if (m.doubleVsShaken) out.push('×2.5 vs Taunt');
  return out.join(' · ');
}

/** Why a hero can't touch the ball this possession, if they can't. */
function heroOut(g: Game, c: Cls): string {
  const h = g.heroes[c];
  if (h.out) return 'out';
  if (h.benched > 0 || h.hp <= 0) return 'on the bench';
  if (h.touches <= 0) return 'no touches';
  return '';
}

/** The play so far, in run order: tap a move to take it out, 🎯 to aim it somewhere else. */
function PlayStrip(props: {
  slots: (BuildStep | null)[];
  /** In a game: where each move aims, and a 🎯 to re-aim it. The designer has neither. */
  targetText?: (st: BuildStep, i: number) => string;
  onRemove: (i: number) => void;
  onAim?: (i: number) => void;
  onFinisher: () => void;
}) {
  const fin = props.slots[3];
  const chip = (st: BuildStep, i: number, label: string) => {
    const m = MOVE[st.move];
    return (
      <span key={i} className={`qchip ${i === 3 ? 'fin' : ''}`}>
        <button className="qchip-main" onClick={() => props.onRemove(i)} aria-label={`Take ${m.name} out of the play`}>
          <span className="qchip-n">{label}</span>
          <span>
            {CLASS_INFO[st.cls].icon} <strong>{m.name}</strong>
            {props.targetText && <span className="qchip-t">{props.targetText(st, i)}</span>}
          </span>
          <span className="qchip-x">✕</span>
        </button>
        {props.onAim && needsTarget(m) && (
          <button className="qchip-aim" onClick={() => props.onAim!(i)} aria-label={`Aim ${m.name}`}>
            🎯
          </button>
        )}
      </span>
    );
  };
  return (
    <div className="qstrip" aria-label="The play">
      {props.slots.slice(0, 3).map((st, i) => (st ? chip(st, i, `${i + 1}`) : null))}
      {fin ? (
        chip(fin, 3, '🏁')
      ) : (
        <button className="qchip empty" onClick={props.onFinisher}>
          🏁 Finisher
        </button>
      )}
    </div>
  );
}

/** Every available move as a card, one column per hero: tap to add, tap again to take it out. */
/** What the picker needs to know about the heroes: in a game, their touches and specials; in the designer, the week's lines. */
interface PickerHeroes {
  encounter?: string;
  /** Why a hero can't play ('' if they can; 'out' = not this week, left unlisted). */
  out: (c: Cls) => string;
  /** A special the hero has unlocked this week. */
  unlocked: (c: Cls, m: Move) => boolean;
  /** A special already used this game. */
  spent: (c: Cls, m: Move) => boolean;
  /** In a game: each hero's HP, and the hero the horde's call hits. */
  hp?: (c: Cls) => { hp: number; max: number };
  /** In a game: touches left this game. */
  touches?: (c: Cls) => { left: number; max: number };
  targeted?: Cls;
}
const gameHeroes = (g: Game, targeted?: Cls): PickerHeroes => ({
  encounter: g.encounter,
  hp: (c) => ({ hp: g.heroes[c].hp, max: g.heroes[c].maxHp }),
  touches: (c) => ({ left: g.heroes[c].touches, max: g.heroes[c].touchesMax }),
  targeted,
  out: (c) => heroOut(g, c),
  unlocked: (c, m) => (m.kind !== 'signature' || g.heroes[c].dd) && (m.kind !== 'legendary' || g.heroes[c].td),
  spent: (c, m) => g.heroes[c].usedSpecial.includes(m.id),
});

function MovePicker(props: {
  heroes: PickerHeroes;
  slots: (BuildStep | null)[];
  stage: 'enablers' | 'finisher';
  onChoose: (i: number, step: BuildStep) => void;
  onRemove: (i: number) => void;
  onNext: () => void;
}) {
  const hs = props.heroes;
  const fin = props.slots[3];
  const helpers = props.slots.slice(0, 3);
  const usedAt = new Map<Cls, number>();
  helpers.forEach((st, i) => st && usedAt.set(st.cls, i));
  const firstEmpty = helpers.findIndex((x) => !x);
  const sidelined = CLASSES.filter((c) => hs.out(c) && hs.out(c) !== 'out');
  const enablers = props.stage === 'enablers';
  // Enablers: no column for the finisher's hero, and a hero already in the play shows only the move they make.
  // Finishers: no column for a hero already passing.
  const cols = CLASSES.filter((c) => !hs.out(c) && (enablers ? c !== fin?.cls : !usedAt.has(c)));
  const movesOf = (c: Cls): Move[] => {
    if (enablers) {
      const at = usedAt.get(c);
      return at !== undefined ? [MOVE[helpers[at]!.move]] : MOVES.filter((m) => m.cls === c && !isFinisher(m));
    }
    return MOVES.filter((m) => m.cls === c && isFinisher(m) && hs.unlocked(c, m));
  };
  const tap = (c: Cls, m: Move) => {
    if (enablers) {
      const at = usedAt.get(c);
      if (at !== undefined) props.onRemove(at);
      else if (firstEmpty >= 0) props.onChoose(firstEmpty, { cls: c, move: m.id });
      return;
    }
    if (fin && fin.cls === c && fin.move === m.id) props.onRemove(3);
    // A new finisher keeps the target already chosen (and its picks, if it aims the same way).
    else props.onChoose(3, { cls: c, move: m.id, target: fin?.target, picks: fin && MOVE[fin.move].targets === m.targets ? fin.picks : undefined });
  };
  return (
    <div className="stack" style={{ gap: 6 }}>
      {cols.length ? (
        <div className="qgrid">
          {cols.map((c) => (
            <div key={c} className="qrow">
              <span className={`qhead ${hs.targeted === c ? 'targeted' : ''}`}>
                <span className="qicon">{CLASS_INFO[c].icon}</span>
                {CLASS_INFO[c].name}
                {hs.hp && (
                  <span className={`qhp num ${hs.hp(c).hp <= hs.hp(c).max * 0.35 ? 'low' : ''}`}>
                    {hs.hp(c).hp}/{hs.hp(c).max}
                    {hs.targeted === c ? ' ⚔' : ''}
                  </span>
                )}
                {hs.touches && (
                  <span className={`qtouch num ${hs.touches(c).left <= 2 ? 'low' : ''}`} aria-label={`${hs.touches(c).left} touches left`}>
                    🏀 {hs.touches(c).left}/{hs.touches(c).max}
                  </span>
                )}
              </span>
              <div className="qcards">
                {movesOf(c).map((m) => {
                  const on = enablers ? usedAt.has(c) : fin?.cls === c && fin.move === m.id;
                  const spent = hs.spent(c, m);
                  const blocked = enablers && !on && firstEmpty < 0;
                  return (
                    <button
                      key={m.id}
                      className={`qcard ${on ? 'on' : ''} ${isSpecial(m) ? 'special' : ''}`}
                      data-move={m.id}
                      aria-pressed={on}
                      disabled={spent || blocked}
                      onClick={() => tap(c, m)}
                    >
                      <strong className={m.name.split(' ').some((w) => w.length > 9) ? 'long' : ''}>{m.name}</strong>
                      {enablers && buffShort(m, hs.encounter) && (
                        <span className="qpass">
                          {buffShort(m, hs.encounter)
                            .split(' + ')
                            .map((k) => (k === 'Armor' && m.enabler?.kind === 'armor' ? `+Armor ${m.enabler.amount}` : `+${k}`))
                            .join(' ')}
                        </span>
                      )}
                      {isSpecial(m) && <span className="qspecial">{m.kind === 'legendary' ? '★★ TD' : '★ DD'}</span>}
                      <span className="qbrief">{spent ? 'used this game' : moveBrief(m)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <span className="small muted">{enablers ? 'No one else can pass: pick the finisher.' : 'Every hero is passing: take one out to free a finisher.'}</span>
      )}
      {sidelined.length > 0 && <span className="small muted">Can’t play: {sidelined.map((c) => `${CLASS_INFO[c].name} (${hs.out(c)})`).join(', ')}</span>}
      {enablers && !fin && (
        <button className="btn small pickfin" onClick={props.onNext}>
          Pick the finisher ▸
        </button>
      )}
    </div>
  );
}

// ---------- Pre-game ----------

function PlanScreen(props: {
  game: Game;
  live: boolean;
  /** The Practice game: a simpler Goblin Raid. */
  practice?: boolean;
  playbook: Play[];
  /** The playbook is the encounter's suggested one. */
  suggested: boolean;
  onSuggest: () => void;
  onChange: (slot: number) => void;
  onEdit: (slot: number) => void;
  onTipOff: () => void;
  onMenu: () => void;
  /** Told when the player switches tabs (the Practice coach's overview waits for it). */
  onTab?: (t: 'heroes' | 'horde') => void;
}) {
  const g = props.game;
  const [open, setOpen] = useState<string | null>(null);
  const toggle = (id: string) => setOpen((o) => (o === id ? null : id));
  const [tab, setTab] = useState<'heroes' | 'horde'>('heroes');
  const pickTab = (t: 'heroes' | 'horde') => {
    setTab(t);
    props.onTab?.(t);
    setOpen(null);
    window.scrollTo(0, 0);
  };
  const counts: Partial<Record<Cls, number>> = {};
  for (const p of props.playbook) for (const s of p.steps) counts[s.cls] = (counts[s.cls] ?? 0) + 1;
  const warnings = (Object.entries(counts) as [Cls, number][])
    .map(([c, n]) => {
      const h = g.heroes[c];
      const plays = props.playbook.filter((p) => p.steps.some((s) => s.cls === c)).length;
      return plays >= 3 || n > h.touchesMax / 2 ? `${CLASS_INFO[c].name} is in ${plays} of ${props.playbook.length} plays with ${h.touchesMax} touches.` : null;
    })
    .filter(Boolean) as string[];
  // Champions and the boss: everything with a player behind it (not the goblins, the wagon, graves or the Phylactery).
  const champs = g.enemies
    .filter((e) => !['goblin', 'wagon', 'grave', 'phylactery', 'chest', 'vent', 'trap'].includes(e.kind))
    .sort((a, b) => a.quarter - b.quarter);
  const crypt = g.encounter === 'crypt';
  const lairOn = g.encounter === 'dragon-lair';
  const goblins = g.enemies.filter((e) => e.kind === 'goblin');
  const openChamp = champs.find((e) => e.id === open);
  const openHero = CLASSES.find((c) => `hero-${c}` === open);
  const openPlay = hordePlays(g.encounter).find((p) => `hp-${p.id}` === open);

  return (
    <>
      <div className="tabbar">
        <div className="tabbar-inner">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span className="eyebrow">
              {props.practice
                ? 'Practice · Goblin Skirmish'
                : `Game plan · ${g.encounter === 'crypt' ? 'The Crypt' : lairOn ? 'The Dragon’s Lair' : 'Goblin Raid'}`}
            </span>
            <button className="btn quiet small" onClick={props.onMenu}>
              Menu
            </button>
          </div>
          <div className="bigtabs" role="tablist" aria-label="Game plan">
            {(['heroes', 'horde'] as const).map((t) => (
              <button key={t} role="tab" id={`tab-${t}`} aria-selected={tab === t} aria-controls="plan-panel" onClick={() => pickTab(t)}>
                {t === 'heroes' ? 'Heroes' : 'Horde'}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="wrap" id="plan-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        <p className="small muted">Tap anything for details.</p>
        {tab === 'heroes' && (
          <button className="scoutlink" onClick={() => pickTab('horde')}>
            <span>🔎</span>
            <span>
              <strong>Scouting report</strong>
              <span className="small muted"> · how this horde scores, and how to stop it</span>
            </span>
            <span aria-hidden>▸</span>
          </button>
        )}
        {tab === 'horde' && (
          <>
            <ScoutingReport game={g} practice={props.practice} />
            <section className="stack">
              <span className="eyebrow">The horde</span>
              <div className="mini-grid">
                {champs.map((e) => (
                  <button key={e.id} className={`mini ${open === e.id ? 'on' : ''}`} aria-expanded={open === e.id} onClick={() => toggle(e.id)}>
                    <span className="mini-top">
                      <span>{enemyInfo(e.kind, g.encounter).icon}</span>
                      {e.tier && <span className={`tier ${e.tier}`}>{tierLabel(e.tier)}</span>}
                    </span>
                    <strong>{e.name.replace('Goblin ', '')}</strong>
                    <span className="small muted">
                      {e.player ? `${lastName(e.player)} · ` : ''}
                      {e.quarter > 4 ? 'Halftime' : `Q${e.quarter}`}
                    </span>
                  </button>
                ))}
                <button className={`mini ${open === 'goblins' ? 'on' : ''}`} aria-expanded={open === 'goblins'} onClick={() => toggle('goblins')}>
                  <span className="mini-top">
                    <span>{enemyInfo('goblin', g.encounter).icon}</span>
                    <span className="tier">×{goblins.length}</span>
                  </span>
                  <strong>{crypt ? 'Skeletons' : lairOn ? 'Kobolds' : 'Goblins'}</strong>
                  <span className="small muted">{crypt ? 'guard the Necromancer' : lairOn ? 'guard the chests' : 'crew the ram'}</span>
                </button>
              </div>
              {openChamp && (
                <div className="panel detail">
                  <strong>
                    {openChamp.name}
                    {openChamp.boss ? ' · boss' : ''}
                  </strong>
                  <span className="small muted">
                    {openChamp.player ? `${openChamp.player} (${openChamp.team}) · mirrors your ${enemyInfo(openChamp.kind, g.encounter).mirrors} · ` : ''}
                    arrives in Q{openChamp.quarter}
                  </span>
                  <span className="small num">
                    {openChamp.maxHp} HP · hits for {openChamp.damage} · worth {openChamp.points} pts
                  </span>
                  <span className="small">
                    <Rich>{enemyInfo(openChamp.kind, g.encounter).job}</Rich>
                  </span>
                </div>
              )}
              {open === 'goblins' && (
                <div className="panel detail">
                  <strong>
                    {goblins.length} {crypt ? 'skeletons' : lairOn ? 'kobolds' : 'goblins'}
                  </strong>
                  <span className="small muted">
                    1 per {crypt ? g.tuning.skeletonPer : 40} opposing points{crypt ? ', plus one a quarter from each open grave' : ''} (
                    {getWeek()
                      .teams.map((t) => `${t.team} ${t.pts}`)
                      .join(', ')}
                    ). Q1 {goblins.filter((x) => x.quarter === 1).length}, Q2 {goblins.filter((x) => x.quarter === 2).length}, Q3{' '}
                    {goblins.filter((x) => x.quarter === 3).length}.
                  </span>
                  <span className="small num">{minionHp(g.tuning, g.encounter)} HP · worth 1 pt</span>
                  <span className="small">
                    <Rich>{enemyInfo('goblin', g.encounter).job}</Rich>
                  </span>
                </div>
              )}
            </section>

            {/* Practice: the objectives and the horde's playbook fold away, so a first game starts on the scouting report and the cards. */}
            <MaybeFold on={!!props.practice} label="More on this horde: objectives and their playbook">
              {lairOn ? (
                <LairPlan game={g} open={open} toggle={toggle} />
              ) : crypt ? (
                <section className="stack">
                  <span className="eyebrow">Objectives</span>
                  <div className="mini-grid">
                    <button className={`mini ${open === 'ritual' ? 'on' : ''}`} aria-expanded={open === 'ritual'} onClick={() => toggle('ritual')}>
                      <span>🕯</span>
                      <strong>Stop the ritual</strong>
                      <span className="small muted">
                        {g.ritual.phase === 'ritual'
                          ? `theirs · +${ritualPoints(g)} a turn to halftime`
                          : g.ritual.phase === 'broken'
                            ? 'broken'
                            : 'the Lich has risen'}
                      </span>
                    </button>
                    <button className={`mini ${open === 'bounty' ? 'on' : ''}`} aria-expanded={open === 'bounty'} onClick={() => toggle('bounty')}>
                      <span>🎯</span>
                      <strong>Wight bounty</strong>
                      <span className="small muted">+{g.tuning.bountyPoints} by end of Q1</span>
                    </button>
                    <button className={`mini ${open === 'graves' ? 'on' : ''}`} aria-expanded={open === 'graves'} onClick={() => toggle('graves')}>
                      <span>🪦</span>
                      <strong>Consecrate the graves</strong>
                      <span className="small muted">
                        {g.tuning.graves} graves · +3 each{g.tuning.graveSink ? ' before halftime' : ''}
                      </span>
                    </button>
                    <button className={`mini ${open === 'phylactery' ? 'on' : ''}`} aria-expanded={open === 'phylactery'} onClick={() => toggle('phylactery')}>
                      <span>⚱️</span>
                      <strong>Break the phylactery</strong>
                      <span className="small muted">{phylactery(g) ? `${phylactery(g)!.hp} HP · +${g.tuning.phylacteryPoints}` : 'broken'}</span>
                    </button>
                  </div>
                  {open === 'ritual' && (
                    <div className="panel detail small">
                      <span>
                        <Rich>
                          {`The Necromancer is turning himself into a Lich. Until halftime the ritual scores ${g.tuning.ritualClock + (g.difficulty === 'hard' ? g.tuning.hardClock : 0)} each enemy turn (${g.tuning.vigor} more while the Wight stands). He never attacks, and he can’t be hit while ${g.tuning.wardMin} or more skeletons stand (fire clears them fastest). Take him down before halftime and the ritual breaks: +${g.tuning.necroBounty}, but his soul flees into the phylactery and he rises as a Wraith. Still standing at halftime, he becomes the Lich: a Death Bolt every turn, worth ${g.tuning.lichPoints}.`}
                        </Rich>
                      </span>
                    </div>
                  )}
                  {open === 'bounty' && (
                    <div className="panel detail small">
                      Take down the Wight before the end of the first quarter for +{g.tuning.bountyPoints} on top of its takedown. It also stops Unholy Vigor.
                    </div>
                  )}
                  {open === 'graves' && (
                    <div className="panel detail small">
                      <span>
                        <Rich>
                          {`${g.tuning.graves} open graves each raise a skeleton every enemy turn while the ritual lasts. Only holy damage (a Cleric hit, or a Blessed finisher) consecrates one, closing it for good: +3 each.${g.tuning.graveSink ? ' At halftime the open graves sink, and closing them scores nothing after that.' : ''} Hitting one without holy damage is a turnover.`}
                        </Rich>
                      </span>
                    </div>
                  )}
                  {open === 'phylactery' && (
                    <div className="panel detail small">
                      <span>
                        <Rich>
                          {`It holds the Necromancer’s soul. Only holy damage touches it (${g.tuning.phylacteryHp} HP, +${g.tuning.phylacteryPoints} when it breaks). While it stands the Lich and the Death Knight take half damage, and the Wraith re-forms ${g.tuning.wraithReform === 1 ? 'the possession' : `${g.tuning.wraithReform} possessions`} after each takedown, worth nothing.`}
                        </Rich>
                      </span>
                    </div>
                  )}
                </section>
              ) : (
                <section className="stack">
                  <span className="eyebrow">Objectives</span>
                  <div className="mini-grid">
                    <button className={`mini ${open === 'gate' ? 'on' : ''}`} aria-expanded={open === 'gate'} onClick={() => toggle('gate')}>
                      <span>🚪</span>
                      <strong>Storm the Gate</strong>
                      <span className="small muted">theirs · {g.gate.max} HP</span>
                    </button>
                    <button className={`mini ${open === 'fuses' ? 'on' : ''}`} aria-expanded={open === 'fuses'} onClick={() => toggle('fuses')}>
                      <span>💣</span>
                      <strong>Sappers and the Earthquake</strong>
                      <span className="small muted">stop them with offense</span>
                    </button>
                    <button className={`mini ${open === 'chief' ? 'on' : ''}`} aria-expanded={open === 'chief'} onClick={() => toggle('chief')}>
                      <span>👑</span>
                      <strong>The Chieftain</strong>
                      <span className="small muted">his fall routs the army</span>
                    </button>
                  </div>
                  {open === 'gate' && (
                    <div className="panel detail small">
                      <span>
                        <Rich>
                          {`The goblins attack the ${g.gate.max}-HP gate three ways: the ram, the Sappers’ charges and the Shaman’s Earthquake${g.tuning.wolfRiders ? `, and from halftime ${g.tuning.wolfRiders} Wolf Riders torch it too (${g.tuning.wolfGate} each a turn)` : ''}. The horde scores 1 per ${g.tuning.ramPer} gate damage and +${g.tuning.breachBonus} when it falls; after that, every goblin on the field pillages for 1 a turn. Each goblin pushing the ram adds a quarter of its hit: with 4 pushing it hits for ${g.ramBase} each enemy turn, +1 per extra goblin (the ram holds ${g.tuning.ramCap} crew; the opponents shot ${(opponentsFg() * 100).toFixed(1)}% this week).`}
                        </Rich>
                      </span>
                    </div>
                  )}
                  {open === 'fuses' && (
                    <div className="panel detail small">
                      <span>
                        <Rich>
                          {`Your defense can’t stop the siege: your offense can. A Sapper plants a charge the turn after it arrives, and another every ${g.tuning.sapperReplant} turns: kill it and the charges stop, or hit the charge before it blows next turn (a real hit defuses it, +1; a splash won’t). The Shaman charges an Earthquake for a turn, then strikes the gate: a hit of 6 or more while it’s about to strike (🌋 1) breaks the spell; a splash won’t. ${g.tuning.sappers} Sappers come, one a quarter.`}
                        </Rich>
                      </span>
                    </div>
                  )}
                  {open === 'chief' && (
                    <div className="panel detail small">
                      <span>
                        <Rich>
                          {`${g.tuning.firebomber ? `A Goblin Firebomber arrives with the Brute: its Firepot hits every hero for ${g.tuning.fbSplash} before the horde’s strike. ` : ''}The Goblin Chieftain holds the army together from behind the lines${g.tuning.chiefAloof ? ', out of reach: he comes into reach only when the horde has no one else to strike, and calls him as its finisher (Horde calls shows it a possession ahead)' : ''}. ${g.tuning.brute ? 'A Bugbear Brute arrives in Q2 to shield the horde with Taunt and Armor. ' : ''}Every other turn he Rallies ${g.tuning.rallyGoblins === 1 ? 'another goblin' : `${g.tuning.rallyGoblins} goblins`} to the ram; on the others he Commands the horde’s play (+3), and when no other Champion can strike he strikes himself. The Troll guards him: every finisher that damages the Chieftain or the Troll is hit back once (the toll), and Dodge can’t avoid it. Take him down (+${g.tuning.bossPoints}) and the army routs: the goblins, the Sappers and the Shaman flee (inside a fallen gate the goblins keep pillaging) and no more waves come${g.tuning.wolfRiders ? ' (except the Wolf Riders, who answer to no one and still ride in at halftime)' : ''}, but a standing Troll goes berserk: it can’t be Taunted or Disabled, and it Rampages every turn, going after the hero who felled him. Take the Troll down first and there’s no toll and no berserker.`}
                        </Rich>
                      </span>
                    </div>
                  )}
                </section>
              )}
              <section className="stack">
                <span className="eyebrow">Their playbook</span>
                <div className="stack" style={{ gap: 4 }}>
                  {hordePlays(g.encounter).map((p, i) => (
                    <button
                      key={p.id}
                      className={`linerow ${open === `hp-${p.id}` ? 'on' : ''}`}
                      aria-expanded={open === `hp-${p.id}`}
                      onClick={() => toggle(`hp-${p.id}`)}
                    >
                      <span className="num muted">{i + 1}</span>
                      <strong>{p.name}</strong>
                      <span className="small muted">{p.short}</span>
                    </button>
                  ))}
                </div>
                {openPlay && (
                  <div className="panel detail small">
                    Called {openPlay.when === 'otherwise' ? 'when nothing else fits' : `when ${openPlay.when}`}:{' '}
                    {openPlay.steps.map((s) => s.actors.map((a) => enemyInfo(a, g.encounter).name.replace('Goblin ', '')).join(' or ')).join(' → ')}. Only their
                    call shows during the game; if your play breaks it, they switch to the next play that fits, in this order. Horde calls shows the switch as
                    you build the play.
                  </div>
                )}
              </section>
            </MaybeFold>
          </>
        )}
        {tab === 'heroes' && (
          <>
            <section className="stack">
              <span className="eyebrow">Your week</span>
              <div className="hero-grid">
                {CLASSES.map((c) => {
                  const h = g.heroes[c];
                  return (
                    <button
                      key={c}
                      className={`mini ${open === `hero-${c}` ? 'on' : ''}`}
                      aria-expanded={open === `hero-${c}`}
                      onClick={() => toggle(`hero-${c}`)}
                    >
                      <span>{CLASS_INFO[c].icon}</span>
                      <strong>{CLASS_INFO[c].name}</strong>
                      <span className="small muted">{lastName(h.player)}</span>
                      <span className="small muted">{h.touchesMax} touches</span>
                    </button>
                  );
                })}
              </div>
              {openHero &&
                (() => {
                  const h = g.heroes[openHero];
                  const l = h.line;
                  return (
                    <div className="panel detail">
                      <strong>
                        {CLASS_INFO[openHero].name} · {h.player}
                      </strong>
                      <span className="small muted num">
                        vs {h.opp}: {l.pts} pts, {l.reb} reb, {l.ast} ast, {l.stl} stl, {l.blk} blk, {l.fg3m} 3PM, {l.tov} tov, {l.min} min
                      </span>
                      <span className="row">
                        <span className={`tier ${h.tier}`}>Offense {tierLabel(h.tier)}</span>
                        <span className={`tier ${h.defTier}`}>Defense {tierLabel(h.defTier)}</span>
                      </span>
                      <span className="small">
                        {h.touchesMax} touches · +{Math.round(g.tuning.stopBase * TIER_MULT[h.defTier as Tier] * 100)}% to stop their play off the ball
                        {h.td ? ' · triple-double: signature and legendary finishers' : h.dd ? ' · double-double: signature finisher' : ''}
                      </span>
                      <span className="chips">
                        {MOVES.filter((m) => m.cls === openHero && (m.kind !== 'signature' || h.dd) && (m.kind !== 'legendary' || h.td)).map((m) => (
                          <span key={m.id} className={`chip ${isSpecial(m) ? `special ${m.kind === 'legendary' ? 'td' : ''}` : isFinisher(m) ? 'ball' : ''}`}>
                            {m.name}
                            {m.kind === 'signature' ? ' ★ DD' : m.kind === 'legendary' ? ' ★★ TD' : ''}
                          </span>
                        ))}
                      </span>
                    </div>
                  );
                })()}
            </section>

            {props.live ? (
              <div className="panel small">
                <strong>Live offense</strong>
                <span>
                  You build each possession during the game: pick a hero, pick a move, pick a target, then pass to the next hero. Up to 4 actions; the last must
                  be a finisher. Tap a hero above to see their moves.
                </span>
              </div>
            ) : (
              <>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <h2>Your playbook</h2>
                  <button className="btn" onClick={props.onSuggest}>
                    Suggest plays
                  </button>
                </div>
                <p className="small muted">
                  {props.suggested
                    ? 'Suggested for this encounter. Change a play and this encounter keeps your book next time.'
                    : 'Your book for this encounter. Suggest plays goes back to the suggested four.'}
                </p>
                {props.playbook.map((p, i) => (
                  <PlaySlot
                    key={i}
                    play={p}
                    open={open === `slot-${i}`}
                    onToggle={() => toggle(`slot-${i}`)}
                    onChange={() => props.onChange(i)}
                    onEdit={() => props.onEdit(i)}
                  />
                ))}
                {warnings.map((w) => (
                  <p className="warn" key={w}>
                    ⚠ {w}
                  </p>
                ))}
              </>
            )}
          </>
        )}
        <button className="btn primary big tipoff" onClick={props.onTipOff}>
          Tip off
        </button>
      </div>
    </>
  );
}

/** The Dragon's Lair's objectives on the game plan's Horde tab. */
/** The plan screen's scouting report: three lines on the encounter (Dec 5, teaching phase 2). Keep it in step with the rules. */
function scouting(g: Game, practice?: boolean): [string, string][] {
  const t = g.tuning;
  if (g.lair)
    return [
      [
        'How they score',
        `The sleeping Dragon’s breath scores every turn, more as its sleep meter fills; awake, its Fire Breath hits every hero every turn. Its guardians run a called play too: ${g.difficulty === 'hard' && t.hardHitPoints ? t.hardHitPoints : t.hordeHitPoints} for a hit on a hero, 4 for a takedown.`,
      ],
      [
        'How you stop it',
        'Defense (heroes not in your play, and Armor on the hero it’s aimed at) can stop the guardians’ called play. Stay quiet: chests, takedowns, area moves and the Scale Priest’s chant all make noise. Clear a chest’s kobold guards, then open it for points and gold (kept only if you win). Slay the Dragon and you win on the spot.',
      ],
      [
        'Watch for',
        'One chest is a Mimic. Hitting the sleeping Dragon wakes it (an ambush). The Wyrmling steals gold, and snares and fire vents hit your last finisher. At halftime the Gorger rises.',
      ],
    ];
  if (g.encounter === 'crypt')
    return [
      [
        'How they score',
        'The Necromancer’s ritual scores every turn until halftime, and defense can’t stop it. His Champions run a called play too. Once the ritual is over, skeletons beyond the first 3 score each turn.',
      ],
      [
        'How you stop it',
        `Take the Necromancer down before halftime to break the ritual. While ${t.wardMin} or more skeletons stand they ward him: clear them with area moves (Fireball, or Spacing → Flurry). Close the graves with holy damage before they sink at halftime.`,
      ],
      [
        'Watch for',
        'Wounded skeletons heal at the end of each possession: finish them in one. He rises as a Wraith while his phylactery stands, and if he’s still up at halftime he becomes the Lich.',
      ],
    ];
  return [
    [
      'How they score',
      `${practice ? 'The ram, a Sapper’s charge' : 'The ram, the Sappers’ charges'} and the Shaman’s Earthquake batter the gate: 1 point for every ${t.ramPer} damage, +${t.breachBonus} if it falls, then the goblins pillage. Their Champions run a called play too: ${g.difficulty === 'hard' && t.hardHitPoints ? t.hardHitPoints : t.hordeHitPoints} for a hit on a hero, 4 for a takedown.`,
    ],
    [
      'How you stop it',
      'Defense (heroes not in your play, and Armor on the hero it’s aimed at) can stop the called play, but only your offense stops the siege: knock goblins off the ram, take down the Sapper or hit its charge, and hit the Shaman when it’s about to strike. Take the Chieftain down and the army routs.',
    ],
    [
      'Watch for',
      practice
        ? 'The Sharpshooter has Dodge: the first hit on it each possession misses, so lead with Spacing. The Chieftain is out of reach until the horde calls him as its finisher; a card says what to do when he steps in.'
        : 'The Chieftain stays out of reach until the horde calls him: clear the Hexer, the Sharpshooter and the Q2 Bugbear Brute first. The Troll hits back every finisher on the Chieftain or itself. Wolf Riders ride in at halftime, and in the second half the horde hunts your top scorer.',
    ],
  ];
}
/** Its children, folded under a summary line when `on` (the Practice game's plan screen); otherwise as they are. */
function MaybeFold(props: { on: boolean; label: string; children: ReactNode }) {
  if (!props.on) return <>{props.children}</>;
  return (
    <details className="panel guide-enc fold">
      <summary>
        <strong>{props.label}</strong>
      </summary>
      <div className="stack">{props.children}</div>
    </details>
  );
}

function ScoutingReport(props: { game: Game; practice?: boolean }) {
  return (
    <section className="panel scout" aria-label="Scouting report">
      <span className="eyebrow">🔎 Scouting report</span>
      {scouting(props.game, props.practice).map(([k, v]) => (
        <div key={k} className="scout-row">
          <strong>{k}</strong>
          <span className="small">
            <Rich>{v}</Rich>
          </span>
        </div>
      ))}
    </section>
  );
}

function LairPlan(props: { game: Game; open: string | null; toggle: (id: string) => void }) {
  const g = props.game;
  const t = g.tuning;
  const d = g.enemies.find((e) => e.kind === 'dragon');
  const item = (id: string, icon: string, title: string, sub: string) => (
    <button className={`mini ${props.open === id ? 'on' : ''}`} aria-expanded={props.open === id} onClick={() => props.toggle(id)}>
      <span>{icon}</span>
      <strong>{title}</strong>
      <span className="small muted">{sub}</span>
    </button>
  );
  const text: Record<string, string> = {
    noise: `The Dragon sleeps on its hoard. Every loud thing you do fills its sleep meter (${t.sleepMax}): opening a chest ${t.noiseChest}, a kobold taken down ${t.noiseKobold}, a guardian ${t.noiseChampion}, an area move (Spacing, Chain Lightning, Volley, Meteor) ${t.noiseArea}, and the Scale Priest’s chant ${t.chantNoise}. While it sleeps its breath scorches the floor every turn: ${t.snoreBase}, +1 for every ${t.snoreStep} noise. When the meter fills, it wakes.`,
    chests: `${t.chests} treasure chests: two at tip-off, one in Q2 and one in Q3. Each is locked until its kobold guards are down. Breaking one open scores ${t.chestPoints} and ${t.chestGold} gold, and it’s loud. One of them is a Mimic: it bites the hero who opens it and fights with the horde. The getaway: you keep your gold only if you win (or slay the Dragon). Lose and it’s all gone. The Wyrmling steals from you, too.`,
    traps: `Fire vents are built into the lair: each erupts every ${t.ventEvery} turns on the hero who finished your play. From Q2 the Kobold Trapper sets a snare every ${t.snareEvery} turns that springs the turn after, on the same hero. Dodge can’t avoid them and your defense can’t stop them; a real hit disarms a snare or blocks a vent for good (+1).`,
    gorger: `It rises at halftime (+${t.gorgerNoise} noise), fed on the first half’s bodies: ${t.gorgerHp} HP, +${t.gorgerPerMeal} per meal (each takedown before halftime: a kobold is one meal, any other foe two), at most ${t.gorgerCap}. Each enemy turn it rears at the biggest meal (the hero with the most HP, or a Taunter) and swallows them the next. A single hit of ${t.gorgerBreak}+ on it, or a Disable, breaks the lunge. Inside, a hero sits out your plays and is digested every turn (+${t.digestPoints} for the horde); any damage to the Gorger, splash too, cuts them out at ${t.cutOut} (+${t.cutPoints}). Take it down for +${t.gorgerPoints}. Every takedown in the first half makes it bigger.`,
    dragon: `${d ? `${d.maxHp} HP. ` : ''}It never has to be fought: you can win while it sleeps. A hit while it sleeps is an ambush (×${t.ambushMult} damage), and it wakes after your play. Awake, it breathes fire on every hero every turn (about a third of its hit, less Armor, +1 for every ${t.furyPer} gold you hold, counted live), strikes in the horde’s plays, and the Scale Priest’s chant heals it. Dragonkin (the Dragon, the Magma Drake and the Wyrmling) take half from fire. Slay it (+${t.dragonPoints}) and the heroes win on the spot, with the ${t.hoardGold}-gold hoard.`,
  };
  return (
    <section className="stack">
      <span className="eyebrow">Objectives</span>
      <div className="mini-grid">
        {item('noise', '💤', 'Keep it asleep', g.lair ? `noise ${g.lair.meter}/${g.lair.max}` : '')}
        {item('chests', '🧰', 'Rob the chests', `${t.chestGold} gold each · one bites`)}
        {item('traps', '🪤', 'Traps', 'vents and snares')}
        {item(
          'gorger',
          '🪱',
          'The Gorger',
          quarterOf(g.possession) >= 3 ? 'rose at halftime' : `rises at halftime · ${gorgerSize(t, g.lair?.meals ?? 0)} HP so far`,
        )}
        {item('dragon', '🐉', 'Slay the Dragon', 'win on the spot')}
      </div>
      {props.open && text[props.open] && (
        <div className="panel detail small">
          <span>
            <Rich>{text[props.open]}</Rich>
          </span>
        </div>
      )}
    </section>
  );
}

function PlaySlot(props: { play: Play; open: boolean; onToggle: () => void; onChange: () => void; onEdit: () => void }) {
  const p = props.play;
  const form = playForm(p);
  const [step, setStep] = useState<number | null>(null);
  useEffect(() => {
    if (!props.open) setStep(null);
  }, [props.open]);
  const s = step !== null ? p.steps[step] : null;
  const m = s ? MOVE[s.move] : null;
  const next = step !== null && step < p.steps.length - 1 ? p.steps[step + 1] : null;
  const nextMove = next ? MOVE[next.move] : undefined;
  const hero = s ? getWeek().heroes.find((h) => h.cls === s.cls)! : null;
  return (
    <div className="panel slotcard">
      <button className="slothead" aria-expanded={props.open} onClick={props.onToggle}>
        <h3>{p.name}</h3>
        <span className="small muted">{p.steps.map((x) => CLASS_INFO[x.cls].icon).join(' → ')}</span>
        {form && <span className="chip ball">{form.split(' ')[0]}</span>}
      </button>
      {props.open && (
        <div className="stack">
          <div className="steprow" style={{ gridTemplateColumns: `repeat(${p.steps.length}, minmax(0, 1fr))` }}>
            {p.steps.map((x, i) => {
              const mv = MOVE[x.move];
              return (
                <button
                  key={i}
                  className={`stepcard ${step === i ? 'on' : ''} ${isFinisher(mv) ? 'fin' : ''}`}
                  aria-expanded={step === i}
                  onClick={() => setStep(step === i ? null : i)}
                >
                  <span className="sc-top">
                    <span>{CLASS_INFO[x.cls].icon}</span>
                    <span className="sc-n num">{i + 1}</span>
                  </span>
                  <strong>{mv.name}</strong>
                  <span className="small muted">{isFinisher(mv) ? 'Finisher' : CLASS_INFO[x.cls].name}</span>
                </button>
              );
            })}
          </div>
          {s && m && hero ? (
            <div className="panel detail small">
              <strong>
                Step {step! + 1} · {CLASS_INFO[s.cls].name} ({lastName(hero.player)}) · {m.name}
              </strong>
              <span>
                <b>Action:</b> <Rich>{moveAction(m, getWeek().encounter)}</Rich>.
              </span>
              {isFinisher(m) ? (
                <span>
                  <b>Finisher:</b> ends the play. Scores 2 if it damages a Champion or the boss after their defenses, plus takedown points.
                </span>
              ) : (
                <span>
                  <b>Pass to the {CLASS_INFO[next!.cls].name}:</b> <Rich>{moveEnabler(m, getWeek().encounter)}</Rich>.{' '}
                  {passHelps(m, nextMove) ? <span className="ok">✓ boosts {nextMove?.name}</span> : <span className="err">– wasted on {nextMove?.name}</span>}
                </span>
              )}
              {m.note && (
                <span className="muted">
                  <Rich>{m.note}</Rich>
                </span>
              )}
              <span className="muted">
                {lastName(hero.player)} is {hero.tier === 'average' ? 'Average' : tierLabel(hero.tier as Tier)} this week, so numbers are ×
                {TIER_MULT[hero.tier as Tier]}.
              </span>
            </div>
          ) : (
            <span className="small muted">Tap a move for details.</span>
          )}
          <div className="chips">
            {p.tags.map((t) => (
              <span className="chip" key={t}>
                {t}
              </span>
            ))}
            {form && <span className="chip ball">{form}</span>}
          </div>
          {p.blurb && <span className="small muted">{p.blurb}</span>}
          <div className="row">
            <button className="btn" onClick={props.onChange}>
              Change
            </button>
            <button className="btn quiet" onClick={props.onEdit}>
              Edit
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- Game screen ----------

function Scoreboard(props: {
  game: Game;
  onTimeout: () => void;
  canTimeout: boolean;
  onMenu: () => void;
  /** Opens the ? overlay that labels the screen. */
  onHelp?: () => void;
  onLast?: () => void;
  onLog?: () => void;
  /** What each side scores if the play you're building runs. */ next?: { party: number; horde: number };
  /** The heroes' strip, under the buttons, and kept in view under the score as the page scrolls. */
  heroes?: ReactNode;
}) {
  const g = props.game;
  const q = quarterOf(Math.min(11, g.possession));
  const inQ = Math.min(11, g.possession) % 3;
  // The heroes' strip sticks just under the score, so it needs the score's height.
  const board = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = board.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      document.documentElement.style.setProperty('--board-h', `${el.offsetHeight}px`);
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
    };
  }, []);
  return (
    <>
      <div className="board" ref={board}>
        <div className="board-inner">
          <div className="side">
            <span className="pts">{g.score.party}</span>
            <span className="sidelabel">
              <span className="team">Heroes</span>
              {props.next && (
                <span className="next num" aria-label={`Your play scores ${props.next.party}`}>
                  +{props.next.party} <small>next</small>
                </span>
              )}
            </span>
          </div>
          <div className="clock" aria-label={`Quarter ${q}, possession ${inQ + 1} of 3 in the quarter, ${Math.min(12, g.possession + 1)} of 12 in the game`}>
            <span className="q">Q{q}</span>
            <span className="clock-sub">
              <span className="pips">
                {[0, 1, 2].map((i) => (
                  <span key={i} className={`pip ${i <= inQ ? 'on' : ''}`} />
                ))}
              </span>
              <span className="poss num">{Math.min(12, g.possession + 1)} of 12</span>
            </span>
          </div>
          <div className="side right">
            <span className="sidelabel">
              <span className="team">Horde</span>
              {props.next && (
                <span className="next num" aria-label={`The horde scores ${props.next.horde} on its turn`}>
                  +{props.next.horde} <small>next</small>
                </span>
              )}
            </span>
            <span className="pts">{g.score.horde}</span>
          </div>
        </div>
      </div>
      <div className="board-toolbar">
        <div className="board-tools">
          <button className="timeoutbtn" onClick={props.onTimeout} disabled={!props.canTimeout} title="Take back the last possession">
            Timeouts: {g.timeouts}
          </button>
          <span className="row" style={{ gap: 6 }}>
            {props.onLog && <button onClick={props.onLog}>Log</button>}
            {props.onLast && <button onClick={props.onLast}>Recap</button>}
            {props.onHelp && (
              <button className="helpbtn" onClick={props.onHelp} aria-label="Help: what’s on the screen">
                ?
              </button>
            )}
            <button onClick={props.onMenu}>Menu</button>
          </span>
        </div>
      </div>
      {props.heroes && <div className="board-heroes">{props.heroes}</div>}
    </>
  );
}

/** Advertised once the horde is down to its last couple of enemies: clear them all for the bonus. */
function DestroyLine(props: { game: Game }) {
  const g = props.game;
  const left = enemiesLeft(g);
  if (g.phase !== 'party' || left < 1 || left > 2) return null;
  return (
    <span className="destroy">
      <Rich>{`💥 Destroy the horde: ${left} ${left === 1 ? 'enemy' : 'enemies'} left, +${destroyBonus(g, g.possession + 1)} this possession`}</Rich>
    </span>
  );
}

/** The Goblin Raid at a glance: what threatens the gate next turn, and the Chieftain and his Troll. */
function SiegeLine(props: { game: Game }) {
  const g = props.game;
  const chief = onField(g).find((e) => e.kind === 'chieftain');
  const tr = troll(g);
  const out: string[] = [];
  if (siegeOn(g)) {
    const live = charges(g);
    if (live.length) out.push(`💣 ${live.length === 1 ? 'A charge blows' : `${live.length} charges blow`} next turn`);
    const planting = onField(g).filter((e) => e.sapper && (e.fuse ?? 1) <= 1).length;
    if (planting) out.push(`🧨 ${planting === 1 ? 'A Sapper plants' : `${planting} Sappers plant`} this turn`);
    const sh = onField(g).find((e) => e.kind === 'shaman' && e.fuse !== undefined);
    if (sh) out.push(sh.fuse === 1 ? '🌋 Earthquake next turn' : '🌋 Shaman charging');
  }
  const coming = g.enemies.filter((e) => e.kind === 'wolf' && !e.arrived && e.hp > 0).length;
  if (coming) out.push(`🐺 ${coming} Wolf Riders at halftime`);
  if (g.siege?.routed) out.push(tr?.berserk ? '🏳 Routed · 🧌 the Troll is berserk' : '🏳 The army routed ✓');
  else if (chief) out.push(`👑 Chieftain ${chief.aloof ? 'out of reach' : `${chief.hp} HP`}${tr ? ' · 🧌 Troll guards him' : ' · unguarded'}`);
  return (
    <>
      {out.map((t) => (
        <span key={t}>
          <Rich>{t}</Rich>
        </span>
      ))}
    </>
  );
}

/** The Dragon's Lair at a glance: the sleep meter (or the waking dragon), the gold, and the chests. */
function LairObjectives(props: { game: Game }) {
  const g = props.game;
  const lair = g.lair!;
  const d = dragon(g);
  const chests = onField(g).filter((e) => e.kind === 'chest');
  const locked = chests.filter((e) => chestLocked(g, e)).length;
  const carried = onField(g).reduce((s2, e) => s2 + (e.carrying ?? 0), 0);
  const [why, setWhy] = useState(false);
  return (
    <div className="panel objectives">
      <button className="gate gatebtn" onClick={() => setWhy(true)} aria-label="What wakes the Dragon">
        <span title="The noise so far: the Dragon wakes when it fills">{lair.awake ? '🐉 Awake' : '💤 Sleep'}</span>
        <div
          className="bar noise"
          role="meter"
          aria-valuenow={lair.meter}
          aria-valuemin={0}
          aria-valuemax={lair.max}
          aria-label="Noise: the Dragon wakes when it fills"
        >
          <i style={{ width: `${(lair.meter / lair.max) * 100}%` }} />
        </div>
        <span className="num small">{lair.slain ? 'slain ✓' : lair.awake ? `Fire Breath ${breathDamage(g)}` : `noise ${lair.meter}/${lair.max}`} ⓘ</span>
      </button>
      {why && <WakeExplainer game={g} onClose={() => setWhy(false)} />}
      <div className="objline">
        <span>
          <Rich>{`💰 Gold ${lair.loot}${carried ? ` (+${carried} the Wyrmling is running off with)` : ''}: kept only if you win`}</Rich>
        </span>
        <span>
          🧰 Chests: {lair.opened} opened{chests.length ? `, ${chests.length} on the floor${locked ? ` (${locked} guarded)` : ''}` : ''}
        </span>
        {d && !lair.awake && (
          <span>
            <Rich>{`🐉 Snore +${snorePoints(g)} a turn${wakesNow(g) ? ' · wakes this turn!' : ''}`}</Rich>
          </span>
        )}
        {gorgerOf(g) && (
          <span>
            <Rich>
              {gorgerOf(g)!.inside
                ? `🪱 The Gorger is digesting the ${CLASS_INFO[gorgerOf(g)!.inside!].name}: ${gorgerOf(g)!.cut ?? 0}/${g.tuning.cutOut} to cut them out`
                : gorgerOf(g)!.rearAt
                  ? `🪱 The Gorger rears at the ${CLASS_INFO[gorgerOf(g)!.rearAt!].name}: a hit of ${g.tuning.gorgerBreak}+ breaks it`
                  : '🪱 The Gorger is hungry'}
            </Rich>
          </span>
        )}
      </div>
    </div>
  );
}

/** What wakes the Dragon: the noise rules, this game's noise by source, and what waking costs. */
function WakeExplainer(props: { game: Game; onClose: () => void }) {
  const g = props.game;
  const t = g.tuning;
  const lair = g.lair!;
  const by = Object.entries(lair.noiseBy ?? {}).sort((a, b) => b[1] - a[1]);
  const rules: [string, string][] = [
    ['Opening a chest', `+${t.noiseChest}`],
    ['A guardian taken down (a Champion, the Mimic)', `+${t.noiseChampion}`],
    ['A kobold taken down', `+${t.noiseKobold}`],
    ['An area move that deals damage (Spacing, Chain Lightning, Meteor, Volley)', `+${t.noiseArea}`],
    ['The Scale Priest’s chant, when it finishes', `+${t.chantNoise}`],
    ['A hit on the sleeping Dragon (an ambush)', 'wakes it at once'],
    ['Single-target hits, heals, buffs, splash on one target', 'quiet'],
  ];
  return (
    <ModalShell title="What wakes the Dragon" onClose={props.onClose}>
      <p className="small">
        <Rich>{`The Dragon sleeps until the sleep meter reaches ${lair.max}. ${lair.awake ? `It woke at possession ${(lair.wokeAt ?? 0) + 1}${lair.wokeBy === 'ambush' ? ', from an ambush' : ', from the noise'}.` : `It’s at ${lair.meter} now.`}`}</Rich>
      </p>
      <div className="list">
        {rules.map(([k, v]) => (
          <div className="li" key={k}>
            <span className="small">{k}</span>
            <strong className="small num">{v}</strong>
          </div>
        ))}
      </div>
      <span className="eyebrow">This game’s noise</span>
      {by.length ? (
        <div className="list">
          {by.map(([k, v]) => (
            <div className="li" key={k}>
              <span className="small">
                {k === 'kobold' ? 'Kobolds' : k === 'guardian' ? 'Guardians' : k === 'chest' ? 'Chests' : k === 'chant' ? 'The chant' : k}
              </span>
              <strong className="small num">+{v}</strong>
            </div>
          ))}
        </div>
      ) : (
        <p className="small muted">Not a sound yet.</p>
      )}
      <p className="small muted">
        <Rich>{`While it sleeps, its sleeping breath scores ${t.snoreBase}${g.difficulty === 'hard' && t.hardSnore ? ` (+${t.hardSnore} on Hard)` : ''} a turn, +1 for every ${t.snoreStep} noise. Awake, its Fire Breath hits every hero every turn, it strikes in the horde’s plays, and the chant heals it instead.`}</Rich>
      </p>
    </ModalShell>
  );
}

function Objectives(props: { game: Game }) {
  const g = props.game;
  if (g.lair) return <LairObjectives game={g} />;
  if (g.encounter === 'crypt') {
    const graves = g.enemies.filter((e) => e.kind === 'grave');
    const open = graves.filter((e) => e.hp > 0).length;
    return (
      <div className="panel objectives">
        <div className="gate">
          <span title="The Necromancer's ritual to become the Lich">🕯 Ritual</span>
          <div
            className="bar ritual"
            role="meter"
            aria-valuenow={Math.min(g.possession, 6)}
            aria-valuemin={0}
            aria-valuemax={6}
            aria-label="Ritual: possessions to halftime"
          >
            <i style={{ width: `${g.ritual.phase === 'ritual' ? (Math.min(g.possession, 6) / 6) * 100 : 100}%` }} />
          </div>
          <span className="num small">
            {g.ritual.phase === 'ritual' ? `${Math.max(0, 6 - g.possession)} to halftime` : g.ritual.phase === 'broken' ? 'broken ✓' : 'the Lich'}
          </span>
        </div>
        <div className="objline">
          <span>
            🎯 Wight bounty:{' '}
            {g.bounty === 'open' ? (g.possession <= 2 ? `open until Q1 ends (+${g.tuning.bountyPoints})` : 'open') : g.bounty === 'won' ? 'won ✓' : 'expired'}
          </span>
          <span>🪦 Graves: {open ? `${open} open` : 'all consecrated ✓'}</span>
          {g.ritual.phase === 'ritual' && (
            <span>
              <Rich>{`🛡 Necromancer ${warded(g) ? `warded (${wardCount(g)} skeletons)` : 'open: no ward'}`}</Rich>
            </span>
          )}
          {phylactery(g) ? <span>⚱️ Phylactery {phylactery(g)!.hp} HP</span> : <span>⚱️ Phylactery broken ✓</span>}
          <DestroyLine game={g} />
        </div>
      </div>
    );
  }
  return (
    <div className="panel objectives">
      <div className="gate">
        <span title="The city gate">🚪 Gate</span>
        <div className={`bar gate`} role="meter" aria-valuenow={g.gate.hp} aria-valuemin={0} aria-valuemax={g.gate.max} aria-label="Gate HP">
          <i style={{ width: `${(g.gate.hp / g.gate.max) * 100}%` }} />
        </div>
        <span className="num small">{g.gate.breached ? 'Broken: pillage!' : `${g.gate.hp}/${g.gate.max}`}</span>
      </div>
      <div className="objline">
        <SiegeLine game={g} />
        <DestroyLine game={g} />
      </div>
    </div>
  );
}

/** One line of the horde's projected turn. */
interface HordeLine {
  t: string;
  pts?: number;
  side: string;
  actor?: string;
  target?: string;
  game: Game;
}
interface CallRow {
  key: string;
  label: ReactNode;
  /** Points, or a word for actions that don't score (BARRIER, PACK). */
  value?: string;
  /** A tag beside the value: the chance your defense stops this. */
  badge?: string;
  /** An action that doesn't score (a buff, a summon): shown in the effect color, not the horde's points color. */
  effect?: boolean;
  detail: string[];
}

/** What a horde helper's step adds to the attack that follows. */
const HORDE_BUFF: Partial<Record<string, string>> = {
  hex: 'Hex +3',
  firepot: 'Firepot',
  enervate: 'Enervate +2',
  command: 'Command +3',
  warDrum: 'War Drum +2',
  callPack: 'Pack +3',
};

/** The called play as helpers (with their buff) passing to the attacker, who hits a hero: "Hexer [Hex +3] → Cutthroat ⚔ Wizard". */
/** The hero a projected horde line hits ("… to the Warrior", or a Dodge), so rows follow Taunts and new lowest-HP heroes. */
function heroHit(lines: HordeLine[]): string | undefined {
  for (const x of [...lines].reverse()) {
    const m = /(?:to|on) the (Warrior|Cleric|Rogue|Wizard|Ranger)\b|the (Warrior|Cleric|Rogue|Wizard|Ranger) Dodges/.exec(x.t);
    if (m) return m[1] ?? m[2];
  }
  return undefined;
}

function CallChain(props: { game: Game; call: HordeCall | null; target?: string }) {
  const g = props.game;
  const call = props.call;
  const play = call && hordePlays(g.encounter).find((x) => x.id === call.playId);
  if (!call || !play) return null;
  const name = (id: string) => g.enemies.find((e) => e.id === id)?.name.replace('Goblin ', '') ?? '';
  // The Goblin Raid's Chieftain Rallies instead of Commanding on alternate turns: no Command in the chain then.
  const steps = play.steps
    .map((st, i) => ({ st, id: call.actors[i] }))
    .filter((x): x is { st: (typeof play.steps)[number]; id: string } => !!x.id)
    .filter((x) => !(x.st.kind === 'command' && siegeRally(g) && g.enemies.find((e) => e.id === x.id)?.kind === 'chieftain'));
  const last = steps[steps.length - 1];
  const helpers = steps.slice(0, -1);
  return (
    <span className="chain">
      {helpers.map(({ st, id }) => (
        <span key={id} className="chelper">
          {name(id)} <span className="cbuff">{st.kind === 'command' && g.encounter === 'crypt' ? 'Dark Command +3' : (HORDE_BUFF[st.kind] ?? 'buff')}</span>
          <span className="carrow" aria-hidden="true">
            {' '}
            →{' '}
          </span>
        </span>
      ))}
      {last && (
        <span className="cattack">
          {name(last.id)}
          {last.st.kind === 'toss' ? ' tosses a goblin' : ''} <span aria-label="attacks">⚔</span>{' '}
          {props.target ?? (call.target ? CLASS_INFO[call.target].name : 'a hero')}
        </span>
      )}
    </span>
  );
}

/**
 * The Goblin Raid's rows: charges blowing, Sappers planting, the Shaman's Earthquake, and the berserk Troll's
 * Rampage. With a projection they read the projected turn; without one, the board as it stands.
 */
function siegeRows(
  g: Game,
  horde: Sim['horde'] | undefined,
  ls: { blastLines: HordeLine[]; plantLines: HordeLine[]; boltLines: HordeLine[] },
  take: (f: (x: HordeLine) => boolean) => HordeLine[],
): CallRow[] {
  const rows: CallRow[] = [];
  const pts = (xs: HordeLine[]) => xs.reduce((s, x) => s + (x.pts ?? 0), 0);
  const live = charges(g);
  if (ls.blastLines.length || (!horde && live.length && siegeOn(g)))
    rows.push({
      key: 'charges',
      label: `💣 ${live.length > 1 ? `${live.length} charges` : 'Charge'} → Gate`,
      value: `+${horde ? pts(ls.blastLines) : live.reduce((s, c) => s + gatePoints(g, c.gateDmg ?? 0), 0)}`,
      detail: [
        ...ls.blastLines.map((x) => x.t),
        `A planted charge blows on the enemy turn. Take its ${g.tuning.chargeHp} HP down first to defuse it (+1): a real hit or a split will; a splash like Spacing’s won’t.`,
      ],
    });
  else if (horde && live.length && siegeOn(g))
    rows.push({ key: 'charges', label: '💣 Charge → defused', value: '+0', detail: ['Your play defuses every charge before it blows.'] });
  const sappers = onField(g).filter((e) => e.sapper);
  const planting = horde ? ls.plantLines : [];
  const due = sappers.filter((e) => (e.fuse ?? 1) <= 1);
  if (siegeOn(g) && (planting.length || (!horde && due.length)))
    rows.push({
      key: 'plant',
      label: `🧨 ${due.length > 1 ? `${due.length} Sappers` : 'Sapper'} → plants`,
      value: planting.some((x) => /plants a charge/.test(x.t)) || !horde ? 'CHARGE' : '—',
      effect: true,
      detail: [
        ...planting.map((x) => x.t),
        `A charge blows on the next enemy turn for ${due[0] ? chargeDamage(g, due[0]) : g.tuning.chargeGate} gate damage. Kill the Sapper to stop its charges for good, or defuse the charge next possession. It plants again ${g.tuning.sapperReplant} turns later.`,
      ],
    });
  const sh = onField(g).find((e) => e.kind === 'shaman' && e.fuse !== undefined);
  if (sh && siegeOn(g)) {
    const strike = horde ? ls.boltLines.find((x) => /Earthquake strikes/.test(x.t)) : sh.fuse === 1 ? ({} as HordeLine) : undefined;
    rows.push({
      key: 'bolt',
      label: `🌋 Shaman → ${strike ? 'Earthquake → Gate' : 'charging'}`,
      value: strike ? `+${horde ? pts(ls.boltLines) : gatePoints(g, boltDamage(g, sh))}` : sh.disabled ? '—' : 'CHARGING',
      effect: !strike,
      detail: [
        ...(horde ? ls.boltLines.map((x) => x.t) : []),
        strike
          ? `The Earthquake strikes the gate this turn for ${boltDamage(g, sh)}. A hit of 6 or more on the Shaman now breaks the spell (a splash won’t), and it starts charging again.`
          : 'The Shaman spends this turn charging. Next turn it’s about to strike (🌋 1): that’s when a hit of 6 or more breaks the spell.',
      ],
    });
  }
  const toll = take((x) => / · toll:/.test(x.t));
  if (toll.length)
    rows.unshift({
      key: 'toll',
      label: `🧌 Troll → toll${heroHit(toll) ? ` ⚔ ${heroHit(toll)}` : ''}`,
      value: `+${pts(toll)}`,
      detail: [
        ...toll.map((x) => x.t),
        'Your finisher damages the Chieftain (or the Troll), so the Troll hits it back once this possession. Dodge can’t avoid it. Disable the Troll to skip the toll, or Taunt it to send the hit to the Warrior.',
      ],
    });
  const rampage = take((x) => /Rampage/.test(x.t));
  const berserk = onField(g).find((e) => e.berserk);
  if (rampage.length || (!horde && berserk))
    rows.push({
      key: 'rampage',
      label: `🧌 Troll → Rampage${heroHit(rampage) ? ` ⚔ ${heroHit(rampage)}` : ''}`,
      value: horde ? `+${pts(rampage)}` : '⚔',
      detail: [
        ...rampage.map((x) => x.t),
        'With the Chieftain gone, the Troll goes berserk: it can’t be Taunted or Disabled, and every enemy turn it Rampages on the hero who felled him (then whoever hit it last), ignoring Armor. Your defense can’t stop it and Dodge can’t avoid it. Take it down to end it.',
      ],
    });
  return rows;
}

/**
 * The Dragon's Lair's rows: the chant, the dragon waking, the snore or Fire Breath, snares and vents, the Trapper,
 * and the Wyrmling. With a projection they read the projected turn; without one, the board as it stands.
 */
function lairRows(g: Game, horde: Sim['horde'] | undefined, take: (f: (x: HordeLine) => boolean) => HordeLine[]): CallRow[] {
  const rows: CallRow[] = [];
  const lair = g.lair!;
  const pts = (xs: HordeLine[]) => xs.reduce((s2, x) => s2 + (x.pts ?? 0), 0);
  const noise = take((x) => /^Noise \+\d+/.test(x.t));
  const chant = take((x) => /chant/.test(x.t));
  const woke = take((x) => /wakes the Dragon|^The Dragon joins/.test(x.t));
  const roam = take((x) => /moves to guard a chest/.test(x.t));
  const gorge = take((x) => /^The Gorger|isn’t digested/.test(x.t));
  const snore = take((x) => /snores|sleeping breath is held back/.test(x.t));
  const breath = take((x) => /Fire Breath:/.test(x.t));
  const springs = take((x) => / · (springs|erupts):/.test(x.t));
  const sets = take((x) => /sets a snare|no snare this turn/.test(x.t));
  const wyrm = take((x) => /snatches|on the hoard: it’s gone|can’t steal/.test(x.t));
  const d = dragon(g);
  if (noise.length && d && !lair.awake) {
    const m = noise[0].t.match(/^Noise \+(\d+)/);
    rows.push({
      key: 'noise',
      label: '🔔 Your play’s noise',
      value: `+${m?.[1] ?? '?'} NOISE`,
      effect: true,
      detail: [...noise.map((x) => x.t), 'Tap the sleep meter in the objectives for what makes noise and this game’s tally.'],
    });
  }
  const pr = onField(g).find((e) => e.kind === 'shaman' && e.fuse !== undefined);
  if (pr && d && (chant.length || !horde)) {
    const done = horde ? chant.some((x) => /’s chant (stirs|heals) the Dragon/.test(x.t)) : pr.fuse === 1;
    rows.push({
      key: 'chant',
      label: `🛐 Priest → ${done ? (lair.awake ? 'heals the Dragon' : 'chant stirs the Dragon') : pr.disabled ? 'Disabled' : 'begins a chant'}`,
      value: done ? (lair.awake ? 'HEAL' : `+${g.tuning.chantNoise} NOISE`) : '—',
      effect: true,
      detail: [
        ...chant.map((x) => x.t),
        lair.awake
          ? `Awake, the Dragon is healed by the chant: ${g.tuning.chantHeal} (more with a better Priest) every ${g.tuning.chantCharge} turns. Any damage on the Priest while it’s about to finish breaks the chant.`
          : `The Scale Priest chants to wake the Dragon: a turn to begin, then the chant adds ${g.tuning.chantNoise} to the sleep meter. Any damage on the Priest while it’s about to finish breaks the chant, and it starts over. A splash counts, but it’s loud.`,
      ],
    });
  }
  if (woke.length || (!horde && wakesNow(g)))
    rows.push({
      key: 'wake',
      label: '🐉 The Dragon wakes',
      value: '!',
      effect: true,
      detail: [
        ...woke.map((x) => x.t),
        `It breathes fire from this turn on: ${breathDamage(g) || '?'} to every hero each turn, less each hero’s Armor (Dodge doesn’t avoid it), plus 1 for every ${g.tuning.furyPer} gold you hold (counted every turn, so robbing chests after it wakes costs you). It also strikes in the horde’s plays. Slay it to win, or outlast it.`,
      ],
    });
  if (d && !lair.awake && !woke.length && (snore.length || !horde))
    rows.push({
      key: 'snore',
      label: '💤 Sleeping breath',
      value: `+${horde ? pts(snore) : snorePoints(g)}`,
      detail: [
        ...snore.map((x) => x.t),
        `The Dragon’s sleeping breath scorches the floor every turn: ${g.tuning.snoreBase}, +1 for every ${g.tuning.snoreStep} noise on the meter (${lair.meter}/${lair.max} now). Your defense can’t stop it; staying quiet keeps it low. Sanctuary holds it back.`,
      ],
    });
  if (breath.length || (!horde && d && lair.awake))
    rows.push({
      key: 'breath',
      label: '🐉 Fire Breath → every hero',
      value: horde ? `+${pts(breath)}` : `+${g.tuning.breathPoints}`,
      detail: [
        ...breath.map((x) => x.t),
        `Every enemy turn: ${breathDamage(g)} to every hero (Armor counts; Dodge doesn’t avoid it). It scores ${g.tuning.breathPoints}, and 4 for each hero it takes down. Your defense can’t stop it. Slay the Dragon to end it.`,
      ],
    });
  const live = traps(g);
  const due = live.filter((e) => e.kind === 'trap' || (e.fuse ?? 1) <= 1);
  if (springs.length || (!horde && due.length)) {
    const who = trapTarget(g);
    rows.push({
      key: 'traps',
      label: `🪤 ${due.length > 1 ? `${due.length} traps` : due[0]?.kind === 'vent' ? 'Fire vent' : 'Snare'} → ${heroHit(springs) ?? (who ? CLASS_INFO[who].name : 'a hero')}`,
      value: horde
        ? `+${pts(springs)}`
        : `+${due.length * (g.difficulty === 'hard' && g.tuning.hardHitPoints ? g.tuning.hardHitPoints : g.tuning.hordeHitPoints)}`,
      detail: [
        ...springs.map((x) => x.t),
        'Snares and fire vents spring on the hero who finishes your play (the one with the least HP if no one did). Dodge can’t avoid them, and your defense can’t stop them. A real hit disarms a snare or blocks a vent for good (+1); a splash won’t.',
      ],
    });
  } else if (horde && due.length)
    rows.push({ key: 'traps', label: '🪤 Traps → disarmed', value: '+0', detail: ['Your play disarms every trap due to spring.'] });
  const trapper = onField(g).find((e) => e.kind === 'sharpshooter' && e.fuse !== undefined);
  if (sets.length || (!horde && trapper && (trapper.fuse ?? 1) <= 1))
    rows.push({
      key: 'snare',
      label: '🪤 Trapper → sets a snare',
      value: sets.some((x) => /sets a snare/.test(x.t)) || !horde ? 'SNARE' : '—',
      effect: true,
      detail: [
        ...sets.map((x) => x.t),
        `A snare springs on the next enemy turn. Disarm it with a real hit, or take down the Trapper to stop the snares for good. It sets another every ${g.tuning.snareEvery} turns.`,
      ],
    });
  const w = onField(g).find((e) => e.kind === 'cutthroat');
  const gw = gorgerOf(g);
  if (gw && (gorge.length || !horde)) {
    const t = gorge.map((x) => x.t).join(' ');
    const inside = gw.inside ? CLASS_INFO[gw.inside].name : '';
    const label = /swallows the (\w+)/.exec(t)
      ? `🪱 Gorger → swallows the ${/swallows the (\w+)/.exec(t)![1]}`
      : /digests the (\w+)/.exec(t)
        ? `🪱 Gorger → digests the ${/digests the (\w+)/.exec(t)![1]}`
        : /rears at the (\w+)/.exec(t)
          ? `🪱 Gorger → rears at the ${/rears at the (\w+)/.exec(t)![1]}`
          : /Disabled/.test(t)
            ? '🪱 Gorger → Disabled'
            : /isn’t digested/.test(t)
              ? '🪱 Gorger → held by Sanctuary'
              : inside
                ? `🪱 Gorger → digests the ${inside}`
                : gw.rearAt
                  ? `🪱 Gorger → swallows the ${CLASS_INFO[gw.rearAt].name}`
                  : '🪱 Gorger → rears';
    rows.push({
      key: 'gorger',
      label,
      value: /swallows/.test(label) ? 'SWALLOW' : pts(gorge) ? `+${pts(gorge)}` : '—',
      effect: !pts(gorge),
      detail: [
        ...gorge.map((x) => x.t),
        `The Gorger rears at the biggest meal (the hero with the most HP; the Warrior if it’s Taunted) and swallows them on the next enemy turn, unless a single hit of ${g.tuning.gorgerBreak} or more lands on it, or it’s Disabled. A swallowed hero is out of the game and digested every turn for ${gw.damage} (+${g.tuning.digestPoints}; Armor doesn’t help). ${g.tuning.cutOut} damage on the Gorger from anything, splash included, cuts them out (+${g.tuning.cutPoints}). Digested to 0, they go down and the Gorger grows. Sanctuary holds back digestion; Slowed halves it.`,
      ],
    });
  }
  if (roam.length)
    rows.push({
      key: 'roam',
      label: `🦎 Kobolds → ${roam.length > 1 ? `${roam.length} chests` : 'a chest'}`,
      value: roam.some((x) => /locked again/.test(x.t)) ? '🔒 RELOCK' : '🔒',
      effect: true,
      detail: [
        ...roam.map((x) => x.t),
        `One loose kobold moves to guard a chest short of guards each enemy turn (up to ${g.tuning.chestGuards} a chest). A chest you’d unlocked locks again until they’re down.`,
      ],
    });
  if (wyrm.length || (!horde && w && (w.carrying || lair.loot > 0)))
    rows.push({
      key: 'wyrm',
      label: `🦖 Wyrmling → ${w?.carrying ? 'the hoard' : 'your gold'}`,
      value: w?.carrying ? `−${w.carrying} 💰` : `−${Math.min(lair.loot, g.tuning.stealGold)} 💰`,
      effect: true,
      detail: [
        ...wyrm.map((x) => x.t),
        w?.carrying
          ? `The Wyrmling is running off with ${w.carrying} gold: hit it this possession (any damage) and it drops the gold; otherwise it’s gone on the next enemy turn.`
          : `Shiny Thief: the Wyrmling snatches up to ${g.tuning.stealGold} of your gold and runs for the hoard. Hit it before the next enemy turn and it drops the gold. Dodge: the first hit on it each possession misses.`,
      ],
    });
  return rows;
}

/** The horde's turn as a short list of actions, from the projection of the play you're building. */
function callRows(g: Game, horde: Sim['horde'] | undefined): CallRow[] {
  const rows: CallRow[] = [];
  const lines = horde?.lines ?? [];
  const used = new Set<HordeLine>();
  const take = (f: (x: HordeLine) => boolean) => {
    const out = lines.filter((x) => !used.has(x) && f(x));
    out.forEach((x) => used.add(x));
    return out;
  };
  const pts = (ls: HordeLine[]) => ls.reduce((s, x) => s + (x.pts ?? 0), 0);
  const val = (ls: HordeLine[]) => (horde ? `+${pts(ls)}` : undefined);
  const name = (id?: string) => g.enemies.find((e) => e.id === id)?.name.replace('Goblin ', '') ?? 'The horde';
  // The play the horde would run: the called one, or the one it switches to if this play takes out a caller.
  const call = horde ? horde.call : g.call;
  const switched = !!horde && !!call && !!g.call && call.actors.join() !== g.call.actors.join();
  // The called play's actors this play takes out (so the switch can say why).
  const gone = (g.call?.actors ?? []).filter((id): id is string => !!id && !(call?.actors ?? []).includes(id)).map(name);
  const pound = call?.playId === 'pound';
  const crypt = g.encounter === 'crypt';

  // The Goblin Raid's fuses: last turn's charges, the Sappers planting, the Shaman's Earthquake.
  const blastLines = take((x) => /A charge blows/.test(x.t));
  const plantLines = take((x) => /plants a charge|no charge this turn/.test(x.t));
  const boltLines = take((x) => /Earthquake (strikes|doesn’t charge)|charges an Earthquake/.test(x.t));
  // The Dragon's Lair: its own lines, taken before the ram's (the snore is a gate line).
  const lairRowsList = g.lair ? lairRows(g, horde, take) : [];
  // The Wolf Riders: they torch the gate (a gate line) or raid, so they're taken before the ram's lines.
  const wolfLines = take((x) => /Wolf Riders?/.test(x.t));
  // The ram (or, once the gate is down, the pillage).
  const ramLines = take((x) => x.target === 'gate' || /pillage/i.test(x.t));
  const ramRow: CallRow = {
    key: 'ram',
    label: crypt ? '🕯 Ritual' : g.gate.breached ? '🔥 Pillage' : g.siege?.routed ? '🪵 Ram (abandoned)' : '🪵 Ram → Gate',
    value: val(ramLines),
    detail: [],
  };
  if (ramLines.some((x) => /Sanctuary holds/.test(x.t))) ramRow.detail.push('Sanctuary holds: the horde’s objective is frozen this turn.');
  else if (crypt) {
    if (g.ritual.phase !== 'ritual')
      ramRow.detail.push(g.ritual.phase === 'broken' ? 'The ritual is broken: it scores nothing more.' : 'The ritual is done: the Lich has risen.');
    else {
      const scored = pts(ramLines.filter((x) => /The ritual/.test(x.t)));
      ramRow.detail.push(
        `The ritual scores ${horde ? scored : ritualPoints(g)} this turn (${g.tuning.ritualClock}${g.difficulty === 'hard' && g.tuning.hardClock ? `, ${g.tuning.hardClock} more on Hard` : ''}${wight(g) ? `, and ${g.tuning.vigor} more for the Wight's Unholy Vigor` : ''}), every turn until halftime.`,
      );
      ramRow.detail.push(
        warded(g)
          ? `The Necromancer is warded: ${wardCount(g)} skeletons stand (he opens below ${g.tuning.wardMin}). Fire clears several at once; the Shambling Mass eats one a turn.`
          : `The Necromancer is open: fewer than ${g.tuning.wardMin} skeletons guard him. Take him down to break the ritual (+${g.tuning.necroBounty}).`,
      );
      ramRow.detail.push(
        `${Math.max(0, 6 - g.possession)} possession${6 - g.possession === 1 ? '' : 's'} to halftime, when a standing Necromancer becomes the Lich.`,
      );
    }
  } else if (g.gate.breached) ramRow.detail.push('The gate is down: every goblin on the field pillages for 1 a turn.', ...ramLines.map((x) => x.t));
  else if (g.siege?.routed) ramRow.detail.push('The army has routed: nobody pushes the ram any more.');
  else if (!horde) ramRow.detail.push('Each goblin pushing the ram adds a quarter of its hit on the gate.');
  else {
    const hitLine = ramLines.find((x) => /hits the gate/.test(x.t));
    const scored = pts(ramLines);
    if (!hitLine) ramRow.detail.push('No goblins are pushing: the ram stalls this turn.');
    else {
      const n = pushing(hitLine.game).length;
      const d = Number(/for (\d+)/.exec(hitLine.t)?.[1] ?? 0);
      ramRow.detail.push(
        `With ${n === 1 ? 'one goblin' : `${['', '', 'two', 'three', 'four', 'five', 'six'][n] ?? n} goblins`} pushing, the ram deals ${d} damage to the gate and scores ${scored} point${scored === 1 ? '' : 's'}.`,
      );
      if (warDrum(g)) ramRow.detail.push('The Shaman’s War Drum adds 2 to the full hit while it stands.');
      ramRow.detail.push('Knock goblins off the ram to slow it: each one pushing adds a quarter of its hit. Your defense can’t stop the siege.');
      if (/gate falls/.test(hitLine.t)) ramRow.detail.push(`The gate falls: +${g.tuning.breachBonus}, and the goblins start pillaging.`);
    }
  }

  // The called play.
  let callRow: CallRow | null = null;
  if (g.call) {
    const actors = new Set((call?.actors ?? []).filter((a): a is string => !!a));
    const ls = take(
      (x) => !!x.actor && actors.has(x.actor) && !/calls the pack|Rally|Rampage|absorbs a skeleton|Death Bolt|· Wail|can’t reach the heroes/.test(x.t),
    );
    const stop = horde?.stop ?? 0;
    const who = horde?.defenders ?? [];
    callRow = {
      key: 'call',
      label: call ? <CallChain game={g} call={call} target={heroHit(ls)} /> : <span className="muted">No one left to run {g.call.name}</span>,
      value: val(ls),
      badge: horde && stop > 0 ? `${Math.round(stop * 100)}% stop` : undefined,
      detail: [
        ...(call?.playId === 'pound' && huntStarOf(g) === call.target
          ? [
              `Second half: the horde hunts your top scorer, the ${CLASS_INFO[call.target!].name} (${g.stats.heroes[call.target!].pts} points). A hit on them scores +${g.tuning.huntBonus} more. Spread your scoring around to move the hunt.`,
            ]
          : []),
        ...(g.siege && call && g.enemies.find((e) => e.id === [...call.actors].reverse().find((x) => !!x))?.kind === 'chieftain'
          ? ['No other Champion can strike, so the Chieftain comes in himself: he’s in reach from now on.']
          : []),
        ...(switched && call ? [`Your play takes out the ${gone.join(' and ') || 'horde’s caller'}, so the horde switches: ${call.name} (${call.text}).`] : []),
        ...(horde
          ? ls.length
            ? ls.map((x) => (x.pts ? `If it lands: ${x.t}` : `Setup: ${x.t}`))
            : [
                call
                  ? 'Its players are out of the play: nothing happens.'
                  : `Your play takes out the players in ${g.call.name}, and no one is left to run a play: nothing happens.${g.enemies.some((e) => e.aloof && e.hp > 0) ? ' The Chieftain won’t strike from out of reach: next turn the horde calls him as its finisher, and he comes into reach.' : ''}`,
              ]
          : [`${g.call.name}: ${g.call.text}.`]),
        ...(horde
          ? [
              who.length
                ? `Your ${who.length === 1 ? 'one defender' : `${who.length} defenders`} off the ball (${who.map((c) => CLASS_INFO[c].name).join(', ')}) ${who.length === 1 ? 'has' : 'have'} a ${Math.round(stop * 100)}% chance to stop it: a steal or a block. A stop scores the horde nothing and gives your next finisher Crit (a fast break).`
                : horde.armorStop
                  ? `Everyone is in your play, but Armor gives a ${Math.round(stop * 100)}% chance to stop it.`
                  : 'Everyone is in your play: nobody is back on defense to stop it.',
              ...(horde.armorStop && horde.guard
                ? [
                    `Armor on the ${CLASS_INFO[horde.guard].name}, the hero it’s aimed at, adds ${Math.round(horde.armorStop * 100)}% (${Math.round(g.tuning.armorStop! * 100)}% a point).`,
                  ]
                : []),
              `Each hero off the ball adds to the chance (more with a better defensive night)${g.tuning.armorStop ? ', and so does Armor on the hero the play is aimed at' : ''}, up to ` +
                Math.round(g.tuning.stopCap * 100) +
                '%. Shorter plays leave more heroes back.',
            ]
          : []),
      ],
    };
  }
  // The Crypt's Ritual row goes once the ritual is over (unless Sanctuary has something to say about it).
  const ritualDone = (crypt && g.ritual.phase !== 'ritual' && !ramLines.length) || !!g.lair;
  const objective = ritualDone ? [] : [ramRow];
  rows.push(...(pound || !callRow ? [...objective, ...(callRow ? [callRow] : [])] : [callRow, ...objective]));
  if (g.siege) rows.push(...siegeRows(g, horde, { blastLines, plantLines, boltLines }, take));
  rows.push(...lairRowsList);
  if (g.siege) {
    const rs = riders(g);
    const raid = wolfRaiding(g);
    if (rs.length || wolfLines.length) {
      const n = rs.length;
      const value = horde ? pts(wolfLines) : raid ? n * g.tuning.wolfRaid : gatePoints(g, n * g.tuning.wolfGate);
      rows.push({
        key: 'wolves',
        label: `🐺 ${n === 1 ? 'Wolf Rider' : `${n} Wolf Riders`} → ${raid ? 'raid' : 'Gate'}`,
        value: `+${value}`,
        detail: [
          ...wolfLines.map((x) => x.t),
          raid
            ? `Each Wolf Rider standing raids the town for ${g.tuning.wolfRaid} a turn. They don’t flee at the rout: take them down to stop it.`
            : `Each Wolf Rider standing torches the gate for ${g.tuning.wolfGate} a turn (the horde scores 1 per ${g.tuning.ramPer} gate damage). Once the gate falls or the army routs, they raid the town for ${g.tuning.wolfRaid} each instead.`,
          'Dodge: the first hit on each one every possession misses. A splash (Spacing) spends it, so the finisher after it lands. Your defense can’t stop them.',
        ],
      });
    } else if (siegeOn(g) || g.siege) {
      const coming = g.enemies.filter((e) => e.kind === 'wolf' && !e.arrived && e.hp > 0).length;
      if (coming)
        rows.push({
          key: 'wolves',
          label: `🐺 ${coming} Wolf Riders → at halftime`,
          value: '—',
          effect: true,
          detail: [
            `${coming} Wolf Riders ride in at halftime, whatever happens to the Chieftain: they answer to no one, so the rout doesn’t send them home. While the gate stands each torches it for ${g.tuning.wolfGate} a turn; once it falls or the army routs, each raids the town for ${g.tuning.wolfRaid}. Dodge.`,
          ],
        });
    }
  }

  // The Shaman's cast and the Chieftain's call.
  const shaman = onField(g).find((e) => e.barrier);
  if (shaman) {
    const ls = take((x) => x.actor === shaman.id && /raises the Barrier|calls the pack/.test(x.t));
    const cast = horde ? (ls.some((x) => /Barrier/.test(x.t)) ? 'barrier' : ls.length ? 'pack' : null) : shamanCast(g);
    if (cast)
      rows.push({
        key: 'shaman',
        label: `${name(shaman.id)} →`,
        value: cast === 'barrier' ? 'BARRIER' : 'PACK',
        effect: true,
        detail: [
          cast === 'barrier'
            ? 'The Barrier stands in front of the horde for your next possession: the first damaging move breaks it. If your play leaves fewer than 4 goblins on the ram, the Shaman Calls the Pack instead.'
            : 'Fewer than 4 goblins are on the ram, so the Shaman calls more.',
          'Disable the Shaman or take it down to stop it.',
        ],
      });
    else if (shaman.disabled) rows.push({ key: 'shaman', label: `${name(shaman.id)} is Disabled`, value: '—', detail: ['No cast and no War Drum this turn.'] });
  }
  const chief = take((x) => /calls the pack|· Rally/.test(x.t));
  if (chief.length)
    rows.push({
      key: 'chief',
      label: `${name(chief[0].actor)} →`,
      value: /Rally/.test(chief[0].t) ? `RALLY +${g.tuning.rallyGoblins}` : 'PACK',
      effect: true,
      detail: [
        ...chief.map((x) => x.t),
        ...(/Rally/.test(chief[0].t) ? ['Every other turn the Chieftain Rallies goblins to the ram; on the others he Commands the horde’s play (+3).'] : []),
      ],
    });
  else if (!crypt && !horde && onField(g).some((e) => e.kind === 'chieftain') && siegeRally(g))
    rows.push({
      key: 'chief',
      label: 'Chieftain →',
      value: `RALLY +${g.tuning.rallyGoblins}`,
      effect: true,
      detail: ['Every other turn the Chieftain Rallies goblins to the ram; on the others he Commands the horde’s play (+3).'],
    });

  // The Crypt: the Wight's cast and the Lich's Death Bolt.
  const w = onField(g).find((e) => e.wight);
  if (w) {
    const ls = take((x) => x.actor === w.id && /Raise Dead/.test(x.t));
    const cast = horde ? (ls.length ? 'raise' : null) : piles(g).length ? 'raise' : null;
    if (w.disabled) rows.push({ key: 'wight', label: `${w.name} is Disabled`, value: '—', detail: ['No cast and no Unholy Vigor this turn.'] });
    else if (cast)
      rows.push({
        key: 'wight',
        label: `${w.name} →`,
        value: 'RAISE DEAD',
        effect: true,
        detail: [
          'Raise Dead: every bone pile rises now, at the HP it had before it crumbled.',
          'Disable the Wight or take it down to stop it; it also adds 1 to the ritual each turn.',
        ],
      });
  }
  // The Shambling Mass absorbs a skeleton: its hit grows and the Necromancer's guard thins.
  const meal = take((x) => /absorbs a skeleton/.test(x.t));
  const mass = onField(g).find((e) => e.absorbed !== undefined);
  if (mass && (meal.length || !horde))
    rows.push({
      key: 'mass',
      label: `${mass.name} → absorbs`,
      value: `+${g.tuning.massGrowth} damage`,
      effect: true,
      detail: [
        ...(horde ? meal.map((x) => x.t) : []),
        `Every enemy turn it absorbs a standing skeleton: its hit grows by ${g.tuning.massGrowth}, and the Necromancer has one guard fewer.`,
        'Disable it and it doesn’t feed that turn. Left alone, it grows into the hit that takes heroes down.',
      ],
    });
  else if (mass?.disabled) rows.push({ key: 'mass', label: `${mass.name} is Disabled`, value: '—', detail: ['It doesn’t absorb a skeleton this turn.'] });
  // The open graves' next skeletons.
  const gf = graveForecast(g);
  if (gf && gf.graves > 0)
    rows.push({
      key: 'graves',
      label: '🪦 Graves',
      value: `+${gf.graves} 💀`,
      effect: true,
      detail: [
        `Each open grave raises a skeleton every enemy turn while the ritual lasts: ${gf.graves} more guarding the Necromancer this turn.`,
        'Consecrate a grave with holy damage (a finisher Guide passed to, or a Cleric hit) to close it for good: +3. The open graves sink at halftime.',
      ],
    });
  const hallowed = take((x) => /can’t reach the heroes/.test(x.t));
  if (hallowed.length)
    rows.push({
      key: 'hallowed',
      label: `${name(hallowed[0].actor)} → blocked`,
      value: '+0',
      detail: [...hallowed.map((x) => x.t), 'Sanctuary’s holy ground keeps the Death Bolt and the Wail from the heroes while it lasts.'],
    });
  // The loose dead: once the ritual is over, each skeleton beyond the first 3 scores 1 a turn, up to 8.
  const dead = take((x) => /The dead are loose|loose dead are held back/.test(x.t));
  if (dead.length || (!horde && deadPoints(g) > 0))
    rows.push({
      key: 'dead',
      label: '💀 The dead are loose',
      value: horde ? val(dead) : `+${deadPoints(g)}`,
      detail: [
        ...dead.map((x) => x.t),
        `Once the ritual is over, the skeletons still standing attack: ${deadLooseRule(g.tuning)}. ${wardCount(g)} stand now. Fire and holy kills thin them out.`,
      ],
    });
  const bolt = take((x) => /Death Bolt/.test(x.t));
  if (bolt.length)
    rows.push({
      key: 'bolt',
      label: `${name(bolt[0].actor)} → Death Bolt${heroHit(bolt) ? ` ⚔ ${heroHit(bolt)}` : ''}`,
      value: val(bolt),
      detail: [
        ...bolt.map((x) => x.t),
        'Every enemy turn, on top of the horde’s called play: 1.25× the Lich’s hit on the lowest-HP hero, ignoring Armor. Your defense can’t stop it; Sanctuary blocks it.',
      ],
    });
  const wail = take((x) => /· Wail/.test(x.t));
  if (wail.length)
    rows.push({
      key: 'wail',
      label: `${name(wail[0].actor)} → Wail${heroHit(wail) ? ` ⚔ ${heroHit(wail)}` : ''}`,
      value: val(wail),
      detail: [...wail.map((x) => x.t), 'The Wraith Wails every turn: its hit on the lowest-HP hero, ignoring Armor. Break the phylactery so it stays down.'],
    });

  // A turnover during your possession.
  const to = take((x) => /^Turnover/.test(x.t));
  if (to.length) rows.push({ key: 'turnover', label: 'Fast break (turnover)', value: val(to), detail: to.map((x) => x.t) });

  // Anything else that scores.
  const rest = take((x) => x.side === 'horde' && (x.pts ?? 0) > 0);
  if (rest.length) rows.push({ key: 'other', label: 'Other', value: val(rest), detail: rest.map((x) => x.t) });
  return rows;
}

/** A scoring row that isn't the called play: your defense can't stop it (the objective, the toll, the Wail…). */
const unstoppable = (r: CallRow) => !r.badge && !r.effect && !!r.value && /^\+[1-9]/.test(r.value) && r.key !== 'turnover' && r.key !== 'other';

function CallBanner(props: { game: Game; horde?: Sim['horde']; closed: boolean; onToggle: () => void; onRules: () => void }) {
  const g = props.game;
  const [open, setOpen] = useState<string | null>(null);
  if (g.phase !== 'party') return null;
  const rows = callRows(g, props.horde);
  return (
    <div className="call" aria-live="polite">
      <div className="callhead" onClick={props.onToggle}>
        <button className="callhead-label eyebrow" aria-expanded={!props.closed}>
          Horde calls
        </button>
        {!props.closed && (
          <button
            className="linkish small callrules"
            onClick={(e) => {
              e.stopPropagation();
              props.onRules();
            }}
          >
            How the horde scores
          </button>
        )}
        <span className="callspacer" />
        {props.horde && (
          <span className={`calltotal num ${props.horde.points ? '' : 'zero'}`} aria-label={`The horde will score ${props.horde.points} on its next turn`}>
            +{props.horde.points}
          </span>
        )}
        <span className="chev" aria-hidden="true">
          {props.closed ? '▸' : '▾'}
        </span>
      </div>
      {props.closed &&
        (() => {
          // Folded, the panel still shows the one thing defense can change: the called play and its stop chance.
          const called = rows.find((r) => r.badge);
          return called ? (
            <button className="callsum" onClick={props.onToggle} aria-label="Show every horde call">
              <span className="cl">{called.label}</span>
              <span className="cbadge">{called.badge}</span>
              <span className="small muted callsum-more">{rows.length > 1 ? `${rows.length - 1} more call${rows.length > 2 ? 's' : ''} ▸` : ''}</span>
            </button>
          ) : null;
        })()}
      {!props.closed && !rows.length && <span className="small">The horde has nothing to do this turn.</span>}
      {!props.closed && (
        <div className="callrows">
          {rows.map((r) => (
            <div key={r.key} className="callrowwrap" data-call={r.key}>
              <button className={`callrow ${r.badge ? 'called' : ''}`} aria-expanded={open === r.key} onClick={() => setOpen(open === r.key ? null : r.key)}>
                <span className="cl">{r.label}</span>
                <span className="cvwrap">
                  {r.badge && <span className="cbadge">{r.badge}</span>}
                  {unstoppable(r) && (
                    <span className="cbadge nostop" title="Your defense can’t stop this: only your offense can">
                      unstoppable
                    </span>
                  )}
                  {r.value && <span className={`cv num ${r.effect ? 'effect' : /^\+0$/.test(r.value) ? 'zero' : ''}`}>{r.value}</span>}
                </span>
                <span className="chev" aria-hidden="true">
                  {open === r.key ? '▾' : '▸'}
                </span>
              </button>
              {open === r.key && (
                <div className="calldetail small">
                  {r.detail.map((d, i) => (
                    <span key={i}>
                      <Rich>{d}</Rich>
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function statusChips(g: Game, e: Enemy) {
  const out: { t: string; c: string }[] = [];
  // The defenses in the way, then the statuses heroes have put on it.
  if (e.taunts && !e.disabled) out.push({ t: '🛡 Taunt', c: 'cont' });
  const armor = armorOf(g, e);
  if (armor > 0) out.push({ t: `Armor ${armor}`, c: 'cont' });
  if (hasQuick(e)) out.push({ t: '💨 Dodge', c: 'cont' });
  if (e.barrier && !e.disabled) out.push({ t: '🥁 War Drum', c: 'cont' }, { t: '✨ Barrier or Pack', c: 'cont' });
  if (e.block && blockUp(g)) out.push({ t: '✋ Block', c: 'cont' });
  // The Goblin Raid's fuses and guard.
  if (e.kind === 'charge') out.push({ t: `💣 Blows next turn (${e.gateDmg ?? 0})`, c: 'cont' });
  if (e.sapper && siegeOn(g) && !e.disabled) out.push({ t: (e.fuse ?? 1) <= 1 ? '🧨 Plants this turn' : `🧨 Plants in ${e.fuse}`, c: 'cont' });
  if (e.kind === 'shaman' && e.fuse !== undefined && siegeOn(g) && !e.disabled)
    out.push(e.fuse === 1 ? { t: '🌋 Strikes this turn', c: 'cont' } : { t: '🌋 Charging', c: 'cont' });
  if (e.troll && !e.berserk && !e.disabled) out.push({ t: '🧌 Toll', c: 'cont' });
  if (e.berserk) out.push({ t: '💢 Berserk', c: 'cont' });
  if (e.kind === 'wolf' && !e.disabled)
    out.push({ t: wolfRaiding(g) ? `🐺 Raids +${g.tuning.wolfRaid}` : `🔥 Torches the gate (${g.tuning.wolfGate})`, c: 'cont' });
  if (e.aloof) out.push({ t: '🏰 Out of reach', c: 'cont' });
  if (e.kind === 'chieftain' && troll(g) && !troll(g)!.disabled) out.push({ t: '🧌 Guarded', c: 'cont' });
  if (e.intangible) out.push(e.solid ? { t: 'Solid', c: 'ball' } : { t: '👻 Intangible', c: 'cont' });
  if (g.tuning.restless === 1 && e.undead !== undefined && e.kind !== 'goblin') out.push({ t: '💀 Restless', c: 'cont' });
  if (e.wight && !e.disabled) out.push({ t: '🧟 Unholy Vigor', c: 'cont' });
  if (e.absorbed !== undefined) out.push({ t: `🦴 ${e.absorbed} absorbed · hits ${e.damage}`, c: 'cont' });
  if (e.kind === 'grave' || e.kind === 'phylactery') out.push({ t: 'Holy only', c: 'cont' });
  if (e.necro && g.ritual.phase === 'ritual') out.push(warded(g) ? { t: `🛡 Warded (${wardCount(g)})`, c: 'cont' } : { t: 'Open', c: 'ball' });
  if ((e.kind === 'lich' || (g.encounter === 'crypt' && e.kind === 'sharpshooter')) && phylactery(g)) out.push({ t: '⚱️ Half damage', c: 'cont' });
  if (e.kind === 'wraith' && phylactery(g)) out.push({ t: '⚱️ Re-forms', c: 'cont' });
  // The Dragon's Lair.
  if (g.lair) {
    if (e.kind === 'dragon')
      out.push(e.asleep ? { t: `💤 Asleep · ambush ×${g.tuning.ambushMult}`, c: 'cont' } : { t: `🔥 Fire Breath ${breathDamage(g)}`, c: 'cont' });
    if (e.kind === 'chest')
      out.push(chestLocked(g, e) ? { t: `🔒 ${guardsOf(g, e).length} guard${guardsOf(g, e).length > 1 ? 's' : ''}`, c: 'cont' } : { t: '🔓 Open', c: 'ball' });
    if (e.kind === 'shaman' && e.fuse !== undefined && !e.disabled)
      out.push(e.fuse === 1 ? { t: '🛐 Chant ends this turn', c: 'cont' } : { t: '🛐 Begins a chant', c: 'cont' });
    if (e.kind === 'sharpshooter' && e.fuse !== undefined && !e.disabled)
      out.push({ t: (e.fuse ?? 1) <= 1 ? '🪤 Sets a snare this turn' : `🪤 Snare in ${e.fuse}`, c: 'cont' });
    if (e.kind === 'cutthroat') out.push(e.carrying ? { t: `💰 Carrying ${e.carrying}`, c: 'cont' } : { t: '💰 Shiny Thief', c: 'cont' });
    if (e.kind === 'trap') out.push({ t: `🪤 Springs this turn (${e.trapDmg ?? 0})`, c: 'cont' });
    if (e.kind === 'vent') out.push({ t: (e.fuse ?? 1) <= 1 ? `♨️ Erupts this turn (${e.trapDmg ?? 0})` : `♨️ Erupts in ${e.fuse}`, c: 'cont' });
    if (e.kind === 'gorger')
      out.push(
        e.inside
          ? { t: `😋 Digesting the ${CLASS_INFO[e.inside].name} · ${e.cut ?? 0}/${g.tuning.cutOut} to cut out`, c: 'cont' }
          : e.rearAt
            ? { t: `🪱 Rears at the ${CLASS_INFO[e.rearAt].name} · ${g.tuning.gorgerBreak}+ hit breaks it`, c: 'cont' }
            : { t: '🪱 Hungry', c: 'cont' },
      );
    if (isDragonkin(g, e)) out.push({ t: '🐲 Fire: half', c: 'cont' });
  }
  if (e.taunted) out.push({ t: 'Taunted', c: 'ball' });
  if (e.disabled) out.push({ t: 'Disabled', c: 'ball' });
  if (e.exposed > 1) out.push({ t: 'Marked', c: 'ball' });
  else if (e.exposed > 0) out.push({ t: 'Exposed', c: 'ball' });
  if (e.slowed) out.push({ t: 'Slowed', c: 'ball' });
  return out;
}

function projText(p: Proj | undefined) {
  if (!p) return '';
  const bits = [`${p.damage} dmg`];
  if (p.kills) bits.push(`${p.kills} KO`);
  bits.push(p.points ? `+${p.points}` : '+0');
  return bits.join(' · ');
}

/** The quarter's new arrivals, shown on the possession they land until closed. */
function WaveBanner({ wave, crypt, lair, onClose }: { wave: Wave; crypt?: boolean; lair?: boolean; onClose: () => void }) {
  const parts = [
    wave.goblins
      ? crypt || lair
        ? `${wave.goblins} ${crypt ? 'skeleton' : 'kobold'}${wave.goblins > 1 ? 's' : ''}`
        : `${wave.goblins} goblin${wave.goblins > 1 ? 's' : ''}${wave.onRam ? ` (${wave.onRam} to the ram)` : ''}`
      : '',
    ...wave.others,
  ].filter(Boolean);
  return (
    <div className="wavebanner" role="status">
      <div>
        <strong>
          {crypt ? '💀' : lair ? '🦎' : '👺'} Q{wave.quarter} wave: the horde reinforces
        </strong>
        <span className="small">{parts.join(', ')} just took the floor.</span>
      </div>
      <button className="x" onClick={onClose} aria-label="Close the wave banner">
        ✕
      </button>
    </div>
  );
}

/** The ram's projected hit and points from the horde's turn after your play (the same numbers as the Horde calls row). */
function ramProjection(horde: Sim['horde'] | undefined): { d: number; pts: number } | undefined {
  if (!horde) return undefined;
  const gate = horde.lines.filter((x) => x.target === 'gate');
  const hit = gate.find((x) => /hits the gate|The ritual/.test(x.t));
  return { d: hit ? Number(/(?:for|grows) (\d+)/.exec(hit.t)?.[1] ?? 0) : 0, pts: gate.reduce((s2, x) => s2 + (x.pts ?? 0), 0) };
}

function Board(props: {
  game: Game;
  /** The ram's projected hit for the play you're building (none during replays). */
  ram?: { d: number; pts: number };
  projections: Map<string, Proj>;
  picking: boolean;
  target: string | null;
  /** An earlier move in the play breaks the Barrier, so for this step it's already gone. */
  barrierHidden?: boolean;
  /** Targets picked for a multi-target move, in order. */
  picks?: string[];
  /** A multi-target move can take another target. */
  pickRoom?: boolean;
  frame: Frame | null;
  onPick: (id: string) => void;
  /** The play the horde would run after the play you're building (it switches if your play takes out a caller). */
  call?: HordeCall | null;
  /** The Simple board: cards without the player line, and at most two of the enemy's traits as chips (the rest in its details). */
  simple?: boolean;
}) {
  const g = props.game;
  const pickNo = (id: string) => (props.picks ? props.picks.indexOf(id) + 1 : 0);
  const isPicked = (id: string) => props.target === id || pickNo(id) > 0;
  const field = onField(g);
  const big = field.filter((e) => e.kind !== 'goblin');
  const ram = field.filter((e) => e.kind === 'goblin' && e.onRam);
  const free = freeGoblins(g);
  const shownCall = props.call !== undefined ? props.call : g.call;
  const callIdx = (id: string) => (shownCall ? shownCall.actors.indexOf(id) : -1);
  const hit = (id: string) => props.frame?.target === id;
  const gob = (e: Enemy) => (
    <button
      key={e.id}
      className={`gob ${shielded ? 'shielded' : ''} ${e.onRam ? 'ram' : ''} ${props.picking ? 'target' : ''} ${isPicked(e.id) ? 'picked' : ''} ${hit(e.id) ? 'hit' : ''}`}
      onClick={() => props.onPick(e.id)}
      aria-label={`${e.name}, ${e.hp} HP${e.onRam && g.encounter !== 'crypt' ? ', on the ram' : ''}`}
    >
      {pickNo(e.id) > 0 && <span className="pickno">{pickNo(e.id)}</span>}
      {enemyInfo('goblin', g.encounter).icon} <span className="num">{e.hp} HP</span>
      {e.stripped && <span className="chip ball">Stripped</span>}
      {e.exposed > 0 && <span className="chip ball">Exp</span>}
      {props.picking && !props.picks && <span className="proj">{shielded ? '✨' : `+${props.projections.get(e.id)?.points ?? 0}`}</span>}
    </button>
  );
  // Identical minions (same HP and status) share one chip: "💀 9 ×12". A tap picks the next one in the stack;
  // with a multi-target move and no room left, it unpicks the last one picked from it.
  const stackKey = (e: Enemy) => `${e.hp}|${e.maxHp}|${e.onRam}|${e.stripped}|${e.exposed > 0}|${e.slowed}|${e.disabled}|${e.taunted}`;
  const stacks = (list: Enemy[]) => {
    const out: Enemy[][] = [];
    for (const e of list) {
      const s0 = out.find((x) => stackKey(x[0]) === stackKey(e));
      if (s0) s0.push(e);
      else out.push([e]);
    }
    return out;
  };
  const stack = (members: Enemy[]) => {
    if (members.length === 1) return gob(members[0]);
    const e = members[0];
    const picked = members.filter((x) => pickNo(x.id) > 0 || props.target === x.id);
    const tap = () => {
      if (!props.picks) return props.onPick(e.id);
      const unpicked = members.filter((x) => pickNo(x.id) === 0);
      if (props.pickRoom && unpicked.length) return props.onPick(unpicked[0].id);
      if (picked.length) return props.onPick(picked[picked.length - 1].id);
      return props.onPick(e.id);
    };
    const noun = g.encounter === 'crypt' ? 'skeletons' : 'goblins';
    return (
      <button
        key={e.id}
        className={`gob gobstack ${shielded ? 'shielded' : ''} ${e.onRam ? 'ram' : ''} ${props.picking ? 'target' : ''} ${picked.length ? 'picked' : ''} ${members.some((x) => hit(x.id)) ? 'hit' : ''}`}
        onClick={tap}
        aria-label={`${members.length} ${noun}, ${e.hp} HP each${picked.length ? `, ${picked.length} picked` : ''}`}
      >
        {picked.length > 0 && <span className="pickno">{props.picks ? picked.length : '✓'}</span>}
        {enemyInfo('goblin', g.encounter).icon} <span className="num">{e.hp} HP</span>
        <span className="num stackn">×{members.length}</span>
        {e.stripped && <span className="chip ball">Stripped</span>}
        {e.exposed > 0 && <span className="chip ball">Exp</span>}
        {props.picking && !props.picks && <span className="proj">{shielded ? '✨' : `+${props.projections.get(e.id)?.points ?? 0}`}</span>}
      </button>
    );
  };
  const caster = field.find((e) => e.barrier);
  const blocker = blockUp(g) ? field.find((e) => e.block) : undefined;
  // The Barrier stands in front of the horde: cards stay readable, and any aim at them goes to the Barrier.
  const shielded = g.barrierUp && !props.barrierHidden;
  const aimLabel = (proj: ReactNode) => (shielded ? '✨ Barrier takes it' : proj);
  return (
    <div className="stack boardwrap">
      {blocker && !g.barrierUp && (
        <div className="blockbanner" role="note">
          <strong>✋ Block</strong>
          <span className="small">The {blocker.name.replace('Goblin ', '')} cancels the first hit on any enemy this possession. Sure moves get through.</span>
        </div>
      )}
      {shielded && (
        <button
          className={`barrier ${props.picking ? 'target' : ''} ${props.frame?.target === 'barrier' ? 'hit' : ''}`}
          onClick={() => props.onPick(caster?.id ?? field[0]?.id ?? '')}
          aria-label="The Barrier: it takes the first damaging hit, then breaks"
        >
          <span className="barrier-title">✨ Barrier</span>
          <span className="small">
            {props.picking
              ? 'Tap it or any enemy: the Barrier takes this hit. A damaging move breaks it.'
              : 'In front of the whole horde: it takes the first damaging hit, then breaks.'}
          </span>
        </button>
      )}
      <div className="enemies">
        {(() => {
          // Open graves are identical: one card with a count. A tap aims at the next one (or unpicks, as with minions).
          const graves = big.filter((e) => e.kind === 'grave');
          return big.filter((e) => e.kind !== 'grave' || e === graves[0]);
        })().map((e) => {
          const ci = callIdx(e.id);
          const graveSet = e.kind === 'grave' ? big.filter((x) => x.kind === 'grave') : [e];
          const gPicked = graveSet.filter((x) => isPicked(x.id));
          const tapCard = () => {
            if (graveSet.length === 1 || !props.picks) return props.onPick((graveSet.find((x) => !isPicked(x.id)) ?? e).id);
            const unpicked = graveSet.filter((x) => !isPicked(x.id));
            if (props.pickRoom && unpicked.length) return props.onPick(unpicked[0].id);
            if (gPicked.length) return props.onPick(gPicked[gPicked.length - 1].id);
            return props.onPick(e.id);
          };
          return (
            <button
              key={e.id}
              className={`ecard ${shielded ? 'shielded' : ''} ${props.picking ? 'target' : ''} ${gPicked.length ? 'picked' : ''} ${ci >= 0 ? 'inCall' : ''} ${graveSet.some((x) => hit(x.id)) ? 'hit' : ''}`}
              onClick={tapCard}
              data-kind={e.kind}
              disabled={!!props.picking && ((!!e.necro && warded(g)) || !!e.aloof)}
              title={
                props.picking && e.necro && warded(g)
                  ? `Warded: ${wardCount(g)} skeletons guard him`
                  : props.picking && e.aloof
                    ? 'Out of reach: he comes in when the horde calls him as its finisher'
                    : undefined
              }
              aria-pressed={props.picks ? pickNo(e.id) > 0 : undefined}
            >
              {graveSet.length > 1
                ? gPicked.length > 0 && <span className="pickno corner">{props.picks ? gPicked.length : '✓'}</span>
                : pickNo(e.id) > 0 && <span className="pickno corner">{pickNo(e.id)}</span>}
              {ci >= 0 && <span className="callstep">{ci + 1}</span>}
              <span className="nm">
                {enemyInfo(e.kind, g.encounter).icon} {graveSet.length > 1 ? `${graveSet.length} open graves` : e.name.replace('Goblin ', '')}
              </span>
              <span className="who">
                {e.player
                  ? `${lastName(e.player)}${e.tier && !props.simple ? ` · ${tierLabel(e.tier)}` : ''}`
                  : e.kind === 'grave'
                    ? graveForecast(g)
                      ? graveSet.length > 1
                        ? 'Each raises a skeleton every turn'
                        : 'Raises a skeleton every turn'
                      : 'Quiet now'
                    : e.kind === 'phylactery'
                      ? 'Holds his soul · holy only'
                      : e.kind === 'charge'
                        ? `Blows next turn · ${e.gateDmg ?? 0} to the gate`
                        : e.sapper
                          ? `Sapper · ${tierLabel(e.tier!)}`
                          : e.kind === 'brute'
                            ? `Taunt · ${tierLabel(e.tier!)}`
                            : e.kind === 'firebomber'
                              ? `Firepot ${g.tuning.fbSplash} to all · ${tierLabel(e.tier!)}`
                              : e.kind === 'wolf'
                                ? 'Outrider · Dodge'
                                : e.kind === 'chest'
                                  ? chestLocked(g, e)
                                    ? `Locked: ${guardsOf(g, e).length} kobold guard${guardsOf(g, e).length > 1 ? 's' : ''}`
                                    : `Open it: +${g.tuning.chestPoints} and ${g.tuning.chestGold} gold`
                                  : e.kind === 'trap'
                                    ? `Springs on your finisher · ${e.trapDmg ?? 0}`
                                    : e.kind === 'vent'
                                      ? `Erupts every ${g.tuning.ventEvery} turns · ${e.trapDmg ?? 0}`
                                      : e.kind === 'gorger'
                                        ? `Swallows the biggest meal · digests ${e.damage}`
                                        : e.kind === 'mimic'
                                          ? 'A chest with teeth'
                                          : 'Treasure'}
              </span>
              <div className={`bar ${e.kind === 'wagon' || e.kind === 'chest' ? 'gate' : 'horde'}`}>
                <i style={{ width: `${(e.hp / e.maxHp) * 100}%` }} />
              </div>
              <div className="meta num">
                <span>
                  {e.hp}/{e.maxHp}
                </span>
                <span className="pts-val">{e.points} pts</span>
              </div>
              <div className="chips">
                {(() => {
                  const all = statusChips(g, e);
                  // Simple board: the enemy's own traits are capped at two (the first are its defenses); effects you put on it always show.
                  const traits = all.filter((c) => c.c !== 'ball');
                  const shownChips = props.simple && traits.length > 2 ? [...traits.slice(0, 2), ...all.filter((c) => c.c === 'ball')] : all;
                  return (
                    <>
                      {shownChips.map((c) => (
                        <span key={c.t} className={`chip ${c.c}`}>
                          <Rich>{c.t}</Rich>
                        </span>
                      ))}
                      {shownChips.length < all.length && (
                        <span className="chip more" title="Tap the card for all its statuses">
                          +{all.length - shownChips.length}
                        </span>
                      )}
                    </>
                  );
                })()}
              </div>
              {props.picking && !props.picks && <span className="proj">{aimLabel(projText(props.projections.get(e.id)))}</span>}
            </button>
          );
        })}
      </div>
      {g.lair ? (
        <div className="panel goblins">
          <div className="gob-head">
            <strong>🦎 Kobolds</strong>
            <span className="small muted">guard the chests: a chest stays locked until its guards are down, and a loose kobold moves in each turn</span>
          </div>
          {(() => {
            const chests = field.filter((e) => e.kind === 'chest');
            const kob = field.filter((e) => e.kind === 'goblin');
            const loose = kob.filter((k) => !chests.some((c) => c.id === k.guardOf));
            return (
              <>
                {chests.map((c, i) => {
                  const gs = kob.filter((k) => k.guardOf === c.id);
                  return (
                    <div className="gob-row" key={c.id}>
                      <span className="small" style={{ minWidth: 70 }}>
                        🧰 Chest {i + 1}
                      </span>
                      {gs.length ? stacks(gs).map(stack) : <span className="small muted">unguarded</span>}
                    </div>
                  );
                })}
                {loose.length > 0 && (
                  <div className="gob-row">
                    <span className="small" style={{ minWidth: 70 }}>
                      Loose
                    </span>
                    {stacks(loose).map(stack)}
                  </div>
                )}
                {!chests.length && !loose.length && <span className="small muted">No kobolds on the floor.</span>}
              </>
            );
          })()}
          {(() => {
            const t = taunter(g);
            return t ? (
              <span className="small muted">
                <Rich>{`The ${t.name} Taunts: single-target hits go to it.`}</Rich>
              </span>
            ) : null;
          })()}
        </div>
      ) : g.encounter === 'crypt' ? (
        <div className="panel goblins">
          <div className="gob-head">
            <strong>🕯 Ritual</strong>
            <span className="small muted">
              {(() => {
                if (g.ritual.phase === 'broken') return 'broken';
                if (g.ritual.phase === 'lich') return 'done: the Lich has risen';
                if (g.sanctuary > 0) return 'frozen by Sanctuary';
                const pts = props.ram ? props.ram.pts : ritualPoints(g);
                return `+${pts} a turn · ${Math.max(0, 6 - g.possession)} to halftime`;
              })()}
            </span>
          </div>
          {g.encounter === 'crypt' && g.ritual.phase !== 'ritual' && g.tuning.deadLoose > 0 && (
            <span className="small muted">
              {`💀 The dead are loose: ${wardCount(g)} standing. Each beyond the first ${g.tuning.deadLooseFree} scores 1 a turn, up to ${g.tuning.deadLoose}${deadPoints(g) ? ` (now +${deadPoints(g)})` : ''}.`}
            </span>
          )}
          {g.ritual.phase === 'ritual' && (
            <span className="small muted">
              <Rich>
                {warded(g)
                  ? `🛡 ${wardCount(g)} skeletons ward the Necromancer (ward drops under ${g.tuning.wardMin})`
                  : `The Necromancer is open: fewer than ${g.tuning.wardMin} skeletons guard him.`}
              </Rich>
            </span>
          )}
          {g.tuning.reknit > 0 && (
            <span className="small muted">
              <Rich>🦴 Wounded skeletons reknit at the end of each turn: take them down in one possession.</Rich>
            </span>
          )}
          <div className="gob-row">
            <span className="small" style={{ minWidth: 70 }}>
              Skeletons
            </span>
            {ram.length ? stacks(ram).map(stack) : <span className="small muted">none</span>}
          </div>
          {g.tuning.restless === 1 && (
            <div className="gob-row">
              <span className="small" style={{ minWidth: 70 }}>
                Bone piles
              </span>
              {piles(g).length ? (
                piles(g).map((e) => (
                  <span key={e.id} className="gob pile" title="Rises next possession">
                    🦴 <span className="num">rises {e.maxHp}</span>
                  </span>
                ))
              ) : (
                <span className="small muted">none</span>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="panel goblins">
          <div className="gob-head">
            <strong>{g.gate.breached ? '🔥 Pillage' : '🪵 Ram'}</strong>
            {!g.gate.breached && (
              <span className="small muted">
                {(() => {
                  // The projection for your play and defense; in a replay, the ram as the board stands.
                  if (g.sanctuary > 0) return 'frozen by Sanctuary';
                  const d = props.ram ? props.ram.d : Math.min(ramHit(g, pushing(g).length), g.gate.hp);
                  if (d <= 0) return 'stalled';
                  const pts = props.ram
                    ? props.ram.pts
                    : Math.floor((g.gate.dmg + d) / g.tuning.ramPer) -
                      Math.floor(g.gate.dmg / g.tuning.ramPer) +
                      g.tuning.pushPoints +
                      (d >= g.gate.hp ? 10 : 0);
                  return `hits the gate for ${d} (${pts} point${pts === 1 ? '' : 's'})`;
                })()}
              </span>
            )}
          </div>
          {!g.gate.breached && (
            <div className="gob-row">
              <span className="small" style={{ minWidth: 70 }}>
                On the ram
              </span>
              {ram.length ? stacks(ram).map(stack) : <span className="small muted">none</span>}
            </div>
          )}
          <div className="gob-row">
            <span className="small" style={{ minWidth: 70 }}>
              {g.gate.breached ? 'Pillaging' : 'Off the ram'}
            </span>
            {free.length ? stacks(free).map(stack) : <span className="small muted">none</span>}
          </div>
          {(() => {
            const t = taunter(g);
            const b = blockUp(g);
            const bits = [
              t ? `The ${t.name.replace('Goblin ', '')} Taunts: single-target hits go to it.` : '',
              b ? 'The Chieftain’s Block cancels the first hit this possession.' : '',
            ].filter(Boolean);
            return bits.length ? (
              <span className="small muted">
                <Rich>{bits.join(' ')}</Rich>
              </span>
            ) : null;
          })()}
        </div>
      )}
    </div>
  );
}

/** A hero's HP as a bar with the number on it (or "Bench N"), and touches left. */
/** The heroes in the sticky scoreboard: HP, touches, and who is in the play, on defense or the horde's target. Tap for the hero. */
function HeroRow(props: { game: Game; inPlay: Set<Cls>; defense: Defense | null; frame: Frame | null; aim?: Cls; onTap: (c: Cls) => void }) {
  const g = props.game;
  const d = props.defense;
  const off = d ? new Set(defenders(g, props.inPlay)) : new Set<Cls>();
  return (
    <div className="heroes" aria-label="Your heroes">
      {CLASSES.map((c) => {
        const h = g.heroes[c];
        const benched = h.benched > 0 || h.hp <= 0;
        const acting = props.frame?.actor === c;
        const targeted = props.frame?.target === c || (!props.frame && (props.aim ?? g.call?.target) === c);
        const onBall = props.inPlay.has(c);
        const onD = off.has(c);
        const state = h.swallowed ? 'swallowed' : onBall ? 'in the play' : onD ? 'on defense' : '';
        return (
          <button
            key={c}
            className={`hcard ${onBall ? 'onball' : ''} ${acting ? 'acting' : ''} ${targeted ? 'targeted' : ''} ${benched ? 'benched' : ''}`}
            data-cls={c}
            onClick={() => props.onTap(c)}
            aria-label={`${CLASS_INFO[c].name}: ${benched ? `on the bench for ${h.benched}` : `${h.hp} of ${h.maxHp} HP`}, ${h.touches} touches${h.armor > 0 ? `, Armor ${h.armor}` : ''}${state ? `, ${state}` : ''}${targeted ? ', the horde’s target' : ''}`}
          >
            {targeted && (
              <span className="targetmark" aria-hidden="true">
                🎯
              </span>
            )}
            <span className="hline" aria-hidden="true">
              <span className="cl">{CLASS_INFO[c].icon}</span>
              <span className={`hpnum ${benched ? 'benched' : h.hp / h.maxHp < 0.34 ? 'low' : ''}`}>
                <i style={{ width: `${benched ? 0 : (Math.max(0, h.hp) / h.maxHp) * 100}%` }} />
                <b className="num">{benched ? `Bench ${h.benched}` : h.hp}</b>
              </span>
            </span>
            <span className="hline sub" aria-hidden="true">
              <span className={`touches num ${h.touches <= 2 ? 'low' : ''}`}>
                <span className="ball-ic">🏀</span>
                {h.touches}
              </span>
              {h.swallowed ? (
                <span className="hmark low">🪱</span>
              ) : onBall ? (
                <span className="hmark ball">Ball</span>
              ) : onD ? (
                <span className="hmark def">D</span>
              ) : null}
              {h.armor > 0 && <span className="hmark armor">+{h.armor}🛡</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function SummarySheet(props: { replay: Replay; onDone: () => void; compact: boolean }) {
  const after = props.replay.after;
  const doneLabel = after.phase === 'halftime' ? 'Halftime ▸' : after.phase === 'final' ? 'Final ▸' : 'Next ▸';
  return (
    <div className="sheet replay">
      <div className="sheet-inner">
        <PossessionSummary
          key={props.replay.possession}
          replay={props.replay}
          compact={props.compact}
          action={(page, toDefense) => (
            <button className="btn primary sum-next" onClick={page === 'offense' ? toDefense : props.onDone}>
              {page === 'offense' ? 'Next ▸' : doneLabel}
            </button>
          )}
        />
      </div>
    </div>
  );
}

// ---------- Halftime and final ----------

function BoxScore(props: { game: Game; names: Record<string, string> }) {
  const g = props.game;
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
                <td>{g.lair ? 'Objectives (the horde: the snore)' : 'Objectives'}</td>
                <td>{g.stats.party.objectives}</td>
                <td>{g.stats.horde.gate}</td>
              </tr>
              <tr>
                <td>Points off turnovers</td>
                <td>—</td>
                <td>{g.stats.horde.turnovers}</td>
              </tr>
              {g.lair ? (
                <>
                  <tr>
                    <td>Snares and vents</td>
                    <td>—</td>
                    <td>{g.stats.horde.traps ?? 0}</td>
                  </tr>
                  <tr>
                    <td>Fire Breath</td>
                    <td>—</td>
                    <td>{g.stats.horde.breath ?? 0}</td>
                  </tr>
                  <tr>
                    <td>Gorger (digesting)</td>
                    <td>—</td>
                    <td>{g.stats.horde.gorger ?? 0}</td>
                  </tr>
                </>
              ) : (
                <tr>
                  <td>{g.encounter === 'crypt' ? 'The loose dead' : 'Pillage'}</td>
                  <td>—</td>
                  <td>{g.stats.horde.pillage}</td>
                </tr>
              )}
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

/** The Crypt's graves still open. */
const openGraveCount = (g: Game) => g.enemies.filter((e) => e.kind === 'grave' && e.hp > 0).length;

function Halftime(props: {
  game: Game;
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
  const arrivals = g.enemies.filter((e) => e.quarter === 3 && e.kind !== 'goblin' && !e.arrived);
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
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
        <h1 className="num">
          {g.score.party}–{g.score.horde}
        </h1>
        <span className="muted">{g.score.party >= g.score.horde ? 'Heroes lead' : 'Horde leads'}</span>
      </div>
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
          {g.siege?.routed
            ? `The army has routed: no one else is coming.${troll(g)?.berserk ? ' The berserk Troll Rampages every turn until it falls.' : ''}`
            : `Q3 brings ${[...arrivalNames, `${g.enemies.filter((e) => e.kind === 'goblin' && e.quarter === 3).length} more ${g.encounter === 'crypt' ? 'skeletons' : g.lair ? 'kobolds' : 'goblins'}`].join(', ')}.`}
          {g.lair && g.enemies.some((e) => e.kind === 'gorger' && !e.arrived) && (
            <Rich>{` The floor is shaking: the Gorger rises, fed on ${g.lair.meals ?? 0} bodies from the first half: ${gorgerSize(g.tuning, g.lair.meals ?? 0)} HP, digesting ${g.tuning.gorgerDmg + Math.floor((g.lair.meals ?? 0) / g.tuning.gorgerDmgStep)} a turn${g.lair.awake ? '' : `, and its rising is loud (noise +${g.tuning.gorgerNoise})`}.`}</Rich>
          )}
          {g.lair
            ? g.lair.awake
              ? ` The Dragon is awake: Fire Breath, ${breathDamage(g)} to every hero, every turn.`
              : ` The Dragon still sleeps (noise ${g.lair.meter}/${g.lair.max}). You hold ${g.lair.loot} gold.`
            : g.encounter === 'crypt'
              ? g.ritual.phase === 'ritual'
                ? ' The ritual completes: the Necromancer rises as the Lich (a Death Bolt every turn; half damage while the phylactery stands).'
                : ' The ritual is broken. His Wraith keeps re-forming while the phylactery stands.'
              : g.gate.breached
                ? ' The gate is down.'
                : ` The gate is at ${g.gate.hp}/${g.gate.max}.`}
          {g.encounter === 'crypt' && g.tuning.graveSink > 0 && openGraveCount(g) > 0
            ? ` The ${openGraveCount(g) === 1 ? 'open grave sinks' : `${openGraveCount(g)} open graves sink`}: closing them scores nothing now.`
            : ''}
          {g.encounter === 'crypt' && g.tuning.deadLoose > 0 ? ` The dead are loose: ${deadLooseRule(g.tuning)} (${wardCount(g)} stand now).` : ''}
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
function LogView(props: { log: LogEntry[]; meta: LogMeta }) {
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

function Final(props: {
  game: Game;
  log: LogEntry[];
  playbook: string[];
  names: Record<string, string>;
  onAgain: () => void;
  onTitle: () => void;
  /** The Practice game just ended: point to the real thing. */
  practice?: boolean;
  onBuild?: () => void;
}) {
  const g = props.game;
  const won = g.score.party > g.score.horde;
  const avg = props.log.length ? props.log.reduce((s, x) => s + x.secs, 0) / props.log.length : 0;
  return (
    <div className="wrap">
      <span className="eyebrow">
        {g.mercy
          ? `Final · the horde is destroyed after ${g.possession} of 12`
          : g.lair?.slain
            ? `Final · the Dragon falls after ${g.possession} of 12`
            : 'Final'}
      </span>
      <div className="final-score">
        {g.score.party}–{g.score.horde}
      </div>
      <h2>
        {g.score.party === g.score.horde
          ? 'A tie at the buzzer.'
          : g.lair?.slain
            ? 'Dragonslayers!'
            : g.lair
              ? won
                ? 'The heroes get away with the loot.'
                : 'The heroes flee empty-handed.'
              : g.encounter === 'crypt'
                ? won
                  ? 'The crypt is sealed.'
                  : 'The dead walk free.'
                : won
                  ? 'The heroes hold the city.'
                  : 'The goblins take the city.'}
      </h2>
      {g.mercy && (
        <p>
          The horde is destroyed: no one left and no one coming. +{g.clearBonus ?? 0} ({g.tuning.clearBonus} for each possession left, at least one), and the
          game ends there.
        </p>
      )}
      {g.lair?.slain && (
        <p>
          The Dragon is slain, and slaying it wins: +{g.clearBonus ?? 0} ({g.tuning.clearBonus} for each possession left, or enough to win), and the hoard is
          yours.
        </p>
      )}
      {g.lair && (
        <p className="goldline">
          💰{' '}
          {g.lair.kept
            ? `${g.lair.kept} gold kept${g.lair.slain ? ` (${g.lair.kept - g.tuning.hoardGold} from chests and the ${g.tuning.hoardGold}-gold hoard)` : ''}.`
            : g.lair.loot
              ? `${g.lair.loot} gold lost: the heroes only keep their loot by winning.`
              : 'No gold this time.'}{' '}
          <span className="muted small">What gold buys comes later: for now it’s a tally.</span>
        </p>
      )}
      {(!PLAYTEST || (!!g.gold && !g.lair)) && (
        <p className="muted">
          {!PLAYTEST && `Average ${avg.toFixed(1)} seconds per possession (target: about 20). `}
          {g.gold && !g.lair ? `${g.gold} gold from the loot wagon.` : ''}
        </p>
      )}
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
      <BoxScore game={g} names={props.names} />
      <LogView log={props.log} meta={{ game: g, final: true, playbook: props.playbook, practice: props.practice }} />
      <button className={`btn big ${props.practice ? '' : 'primary'}`} onClick={props.onAgain}>
        {props.practice ? 'Practice again' : 'Play again'}
      </button>
      <button className="btn quiet" onClick={props.onTitle}>
        Back to the title
      </button>
    </div>
  );
}

// ---------- Modals ----------

function ModalShell(props: { title: string; onClose: () => void; children: ReactNode; actions?: ReactNode }) {
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => {
    body.current?.scrollTo(0, 0);
  }, [props.title]);
  return (
    <div className="modal-back" onClick={props.onClose}>
      <div className="modal" ref={body} role="dialog" aria-label={props.title} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>{props.title}</h2>
          <span className="row buildbtns">
            {props.actions}
            <button className="btn quiet" onClick={props.onClose}>
              Close
            </button>
          </span>
        </div>
        {props.children}
      </div>
    </div>
  );
}

function Library(props: {
  library: Play[];
  active: string[];
  slot: number;
  onPick: (id: string) => void;
  onNew: () => void;
  onEdit: (p: Play) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <ModalShell title="Your library" onClose={props.onClose}>
      <p className="small muted">Pick a play for slot {props.slot + 1}. Plays already in the playbook are marked.</p>
      <button className="btn primary" onClick={props.onNew}>
        Draw up a new play
      </button>
      {props.library.map((p) => {
        const inBook = props.active.includes(p.id);
        const isCustom = !TEMPLATES.some((t) => t.id === p.id);
        return (
          <div className="panel" key={p.id}>
            <div className="slot">
              <div className="stack" style={{ gap: 3, minWidth: 0 }}>
                <h3>
                  {p.name} {isCustom && <span className="chip">yours</span>}
                </h3>
                <span className="small">{chainText(p)}</span>
                {p.blurb && <span className="small muted">{p.blurb}</span>}
              </div>
              <div className="stack">
                <button className="btn" disabled={inBook} onClick={() => props.onPick(p.id)}>
                  {inBook ? 'In playbook' : 'Use'}
                </button>
                <button className="btn quiet" onClick={() => props.onEdit(p)}>
                  {isCustom ? 'Edit' : 'Copy'}
                </button>
                {isCustom && !inBook && (
                  <button className="btn quiet" onClick={() => props.onDelete(p.id)}>
                    Delete
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </ModalShell>
  );
}

function Designer(props: { tuning: Tuning; difficulty: Difficulty; initial?: Play; onSave: (p: Play) => void; onClose: () => void }) {
  const isCustom = props.initial && !TEMPLATES.some((t) => t.id === props.initial!.id);
  const [name, setName] = useState(props.initial ? (isCustom ? props.initial.name : `${props.initial.name} (mine)`) : 'New play');
  // The same layout as the possession builder: enablers in run order (slots 0–2), then the finisher (slot 3).
  const [slots, setSlots] = useState<(PlayStep | null)[]>(() => {
    const out: (PlayStep | null)[] = [null, null, null, null];
    const st = props.initial?.steps;
    if (st?.length) {
      st.slice(0, -1).forEach((x, k) => (out[k] = x));
      out[3] = st[st.length - 1];
    }
    return out;
  });
  const [stage, setStage] = useState<'enablers' | 'finisher'>('enablers');
  const [vs, setVs] = useState<string>('chieftain');
  const steps = slots.filter((x): x is PlayStep => !!x);
  const finisher = slots[3];
  const errors = !finisher ? ['Add a finisher.'] : steps.length < 2 ? ['Add at least one helper before the finisher.'] : validatePlay(steps);
  const heroLines = Object.fromEntries(getWeek().heroes.map((h) => [h.cls, h]));
  // Before a game every hero can play; specials follow the week's lines.
  const designHeroes: PickerHeroes = {
    encounter: getWeek().encounter,
    out: () => '',
    unlocked: (c, m) =>
      (m.kind !== 'signature' || !!heroLines[c]?.doubleDouble || !!heroLines[c]?.tripleDouble) && (m.kind !== 'legendary' || !!heroLines[c]?.tripleDouble),
    spent: () => false,
  };
  const remove = (i: number) =>
    setSlots((x) => {
      if (i === 3) return x.map((y, j) => (j === 3 ? null : y));
      const en = x.slice(0, 3).filter((y, j) => y && j !== i);
      return [en[0] ?? null, en[1] ?? null, en[2] ?? null, x[3]];
    });
  const finMove = finisher ? MOVE[finisher.move] : undefined;

  // Preview against one enemy, with the whole horde on the floor (so the Troll's toll is in play).
  const preview = useMemo(() => {
    if (errors.length) return null;
    const play: Play = { id: 'preview', name, steps, tags: [] };
    const base = newGame(props.tuning, props.difficulty);
    for (const e of base.enemies) {
      e.arrived = e.kind !== 'wagon';
      e.onRam = false;
    }
    base.enemies.filter((e) => e.kind === 'goblin').forEach((gb, i) => (gb.onRam = i < 4));
    const target = base.enemies.find((e) => e.kind === vs) ?? base.enemies[0];
    const open = project(base, play, target.id);
    return { target, open };
  }, [slots, vs, errors.length, name, props.tuning, props.difficulty]); // eslint-disable-line

  return (
    <ModalShell
      title="Play designer"
      onClose={props.onClose}
      actions={
        <>
          <button
            className="btn primary"
            disabled={errors.length > 0}
            onClick={() =>
              props.onSave({
                id: isCustom ? props.initial!.id : `mine-${Date.now().toString(36)}`,
                name: name.trim() || 'My play',
                steps,
                tags: ['yours'],
                blurb: undefined,
              })
            }
          >
            Save
          </button>
          <button className="btn quiet" onClick={() => setSlots([null, null, null, null])}>
            Clear
          </button>
        </>
      }
    >
      <label className="stack" htmlFor="play-name">
        <span className="eyebrow">Name</span>
        <input
          id="play-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          style={{ padding: 8, borderRadius: 8, border: '1px solid var(--line)', background: 'var(--surface)' }}
        />
      </label>
      <PlayStrip slots={slots} onRemove={remove} onFinisher={() => setStage('finisher')} />
      <div className="tabs qtabs" role="tablist">
        <button role="tab" aria-selected={stage === 'enablers'} onClick={() => setStage('enablers')}>
          1 · Enablers
        </button>
        <button role="tab" aria-selected={stage === 'finisher'} onClick={() => setStage('finisher')}>
          2 · Finisher
        </button>
      </div>
      <MovePicker
        heroes={designHeroes}
        slots={slots}
        stage={stage}
        onChoose={(i, st) => setSlots((x) => x.map((y, j) => (j === i ? { cls: st.cls, move: st.move } : y)))}
        onRemove={remove}
        onNext={() => setStage('finisher')}
      />
      {steps.some((x, k) => k < steps.length - 1 || !isFinisher(MOVE[x.move])) && (
        <div className="panel stack">
          <span className="eyebrow">Buffs for the finisher</span>
          {slots.slice(0, 3).map((st, i) => {
            if (!st) return null;
            const m = MOVE[st.move];
            const helps = passHelps(m, finMove);
            return (
              <span key={i} className="small">
                {CLASS_INFO[st.cls].icon} {m.name}: <Rich>{moveEnabler(m, getWeek().encounter) ?? 'no buff'}</Rich>{' '}
                {!finMove ? (
                  <span className="muted">(add a finisher)</span>
                ) : helps ? (
                  <span className="ok">✓ boosts {finMove.name}</span>
                ) : (
                  <span className="err">– wasted on {finMove.name}</span>
                )}
              </span>
            );
          })}
        </div>
      )}
      {errors.map((e) => (
        <p className="err" key={e}>
          {e}
        </p>
      ))}
      <div className="panel">
        <div className="row">
          <span className="eyebrow">Preview vs</span>
          <select id="preview-vs" value={vs} onChange={(e) => setVs(e.target.value)} style={{ padding: 4, borderRadius: 6 }}>
            {(['chieftain', 'ogre', 'hexer', 'sharpshooter', 'cutthroat', 'shaman', 'goblin'] as const).map((k) => (
              <option key={k} value={k}>
                {ENEMY_INFO[k].name}
              </option>
            ))}
          </select>
        </div>
        {preview ? (
          <>
            <p>
              With this week’s numbers: {preview.open.damage} damage
              {preview.open.kills ? `, ${preview.open.kills} takedown${preview.open.kills > 1 ? 's' : ''}` : ''}, +{preview.open.points} points.
            </p>
            <p className="small">
              {preview.open.open
                ? '✓ The finisher gets through and scores a bucket.'
                : preview.target.kind === 'goblin'
                  ? 'Goblins make no bucket: only their takedowns score.'
                  : 'No bucket: the defenses stop the finisher (Armor, or the Sharpshooter’s Dodge).'}
              {preview.target.kind === 'chieftain' || preview.target.kind === 'ogre' ? ' The Troll hits the finisher back (the toll).' : ''}
            </p>
          </>
        ) : (
          <p className="small muted">Add at least one enabler and a finisher to see a preview.</p>
        )}
      </div>
    </ModalShell>
  );
}

function Menu(props: {
  difficulty: Difficulty;
  setDifficulty: (d: Difficulty) => void;
  tuning: Tuning;
  onLog: () => void;
  onApplyTuning: (t: Tuning) => void;
  onRestart: () => void;
  onGuide: () => void;
  onTitle: () => void;
  onClose: () => void;
  /** Turns the first-sight cards back on and shows each again (only when some were seen or they're off). */
  onTipsAgain?: () => void;
  /** The Simple board is on; switching sets the player's choice for good. */
  simple: boolean;
  setSimple: (on: boolean) => void;
  /** The possession summary on two detailed pages, not one screen. */
  detailed: boolean;
  setDetailed: (on: boolean) => void;
}) {
  const [t, setT] = useState<Tuning>(props.tuning);
  const fields: { k: keyof Tuning; label: string; step: number }[] = [
    { k: 'gateHp', label: 'Gate HP', step: 5 },
    { k: 'goblinHp', label: 'Goblin HP', step: 1 },
    { k: 'skeletonHp', label: 'Skeleton HP (Crypt)', step: 1 },
    { k: 'championHp', label: 'Champion HP ×', step: 0.05 },
    { k: 'hordeDamage', label: 'Horde damage ×', step: 0.05 },
    { k: 'shotPoints', label: 'Shot points', step: 1 },
    { k: 'championPoints', label: 'Champion takedown points', step: 1 },
    { k: 'bossPoints', label: 'Chieftain takedown points', step: 1 },
    { k: 'bountyPoints', label: 'Wight bounty points (Crypt)', step: 1 },
    { k: 'sapperHp', label: 'Sapper HP', step: 1 },
    { k: 'chargeGate', label: 'Charge gate damage', step: 1 },
    { k: 'sapperReplant', label: 'Sapper replants every (turns)', step: 1 },
    { k: 'boltGate', label: 'Earthquake gate damage', step: 1 },
    { k: 'trollHp', label: 'Troll HP ×', step: 0.25 },
    { k: 'tollMult', label: 'Troll toll × its hit', step: 0.1 },
    { k: 'tollEnablers', label: 'Enablers pay the toll (1 = on)', step: 1 },
    { k: 'rampageMult', label: 'Berserk Rampage × its hit', step: 0.1 },
    { k: 'trollSure', label: 'Dodge can’t avoid the Troll (1 = on)', step: 1 },
    { k: 'chiefAloof', label: 'Chieftain out of reach until called (1 = on)', step: 1 },
    { k: 'brute', label: 'Bugbear Brute in Q2 (1 = on)', step: 1 },
    { k: 'bruteEarly', label: 'Brute comes when the hitters fall (1 = on)', step: 1 },
    { k: 'huntStar', label: 'Second half: hunt your top scorer (1 = on)', step: 1 },
    { k: 'firebomber', label: 'Goblin Firebomber in Q2 (1 = on)', step: 1 },
    { k: 'fbSplash', label: 'Firepot damage to every hero', step: 1 },
    { k: 'huntBonus', label: 'Hit on the top scorer: extra points', step: 1 },
    { k: 'breachBonus', label: 'Gate falls: points', step: 1 },
    { k: 'wolfRiders', label: 'Wolf Riders at halftime', step: 1 },
    { k: 'hordeHitPoints', label: 'Horde bucket points', step: 1 },
    { k: 'stopBase', label: 'Stop chance per defender', step: 0.01 },
    { k: 'stopCap', label: 'Stop chance cap', step: 0.05 },
    { k: 'armorStop', label: 'Stop chance per Armor on the horde’s target', step: 0.01 },
    { k: 'armorGuard', label: 'Provoke’s Armor goes to the horde’s target (1 = on)', step: 1 },
    { k: 'usagePerTouch', label: 'True usage per touch', step: 0.1 },
  ];
  return (
    <ModalShell title="Menu" onClose={props.onClose}>
      <div className="panel">
        <span className="eyebrow">Difficulty (next game)</span>
        <div className="opt-group">
          {(['normal', 'hard'] as Difficulty[]).map((d) => (
            <button key={d} className="opt" aria-pressed={props.difficulty === d} onClick={() => props.setDifficulty(d)}>
              {d === 'normal' ? 'Normal' : 'Hard'}
            </button>
          ))}
        </div>
      </div>
      <div className="row">
        <button className="btn" onClick={props.onGuide}>
          How it works
        </button>
        <button className="btn" onClick={props.onLog}>
          Play log
        </button>
        <div className="panel">
          <span className="eyebrow">Board</span>
          <div className="opt-group" role="radiogroup" aria-label="Board">
            {(
              [
                [true, 'Simple'],
                [false, 'Full'],
              ] as const
            ).map(([v, label]) => (
              <button
                key={label}
                className="opt"
                role="radio"
                aria-checked={props.simple === v}
                aria-pressed={props.simple === v}
                onClick={() => props.setSimple(v)}
              >
                {label}
              </button>
            ))}
          </div>
          <span className="small muted">
            Simple folds Horde calls to the play your defense can stop, and trims the enemy cards (tap one for everything). New players start on Simple for
            their first {SIMPLE_GAMES} games.
          </span>
        </div>
        <div className="panel">
          <span className="eyebrow">Summary</span>
          <div className="opt-group" role="radiogroup" aria-label="Summary">
            {(
              [
                [false, 'Simple'],
                [true, 'Detailed'],
              ] as const
            ).map(([v, label]) => (
              <button
                key={label}
                className="opt"
                role="radio"
                aria-checked={props.detailed === v}
                aria-pressed={props.detailed === v}
                onClick={() => props.setDetailed(v)}
              >
                {label}
              </button>
            ))}
          </div>
          <span className="small muted">
            Simple puts each possession on one screen: what scored on each side, and what carries over. Detailed has a card for each hero’s step and each horde
            action, with every hit and status. The Practice game always uses Simple.
          </span>
        </div>
        <button className="btn" onClick={props.onRestart}>
          Restart the game
        </button>
        {props.onTipsAgain && (
          <button className="btn" onClick={props.onTipsAgain}>
            Show the new-threat cards again
          </button>
        )}
        <button className="btn quiet" onClick={props.onTitle}>
          Title screen
        </button>
      </div>
      {!PLAYTEST && (
        <details className="panel">
          <summary>Tuning</summary>
          <p className="small muted">For testing. Applying restarts the game.</p>
          <div className="tuning">
            {fields.map((f) => (
              <label key={f.k} htmlFor={`tune-${f.k}`} style={{ display: 'contents' }}>
                <span>{f.label}</span>
                <input id={`tune-${f.k}`} type="number" step={f.step} value={Number(t[f.k])} onChange={(e) => setT({ ...t, [f.k]: Number(e.target.value) })} />
              </label>
            ))}
          </div>
          <div className="row">
            <button className="btn primary" onClick={() => props.onApplyTuning(t)}>
              Apply and restart
            </button>
            <button className="btn quiet" onClick={() => setT(DEFAULT_TUNING)}>
              Defaults
            </button>
          </div>
        </details>
      )}
    </ModalShell>
  );
}

/** The Guide's encounter entries, by encounter id and the row's name. */
const GUIDE_ENCOUNTERS: [Encounter, string][] = [
  ['goblin-horde', 'The Goblin Raid'],
  ['crypt', 'The Crypt'],
  ['dragon-lair', 'The Dragon’s Lair'],
];
/** The Guide's How to play cards: the core loop in five short steps (Dec 5, teaching phase 2). The Rules tab has the rest. */
const LEARN: [string, string, string][] = [
  [
    '1',
    'Call a play',
    'Each possession you call one play: up to three enablers pass buffs (Crit, Split, Pierce…) to a finisher, who shoots at one enemy. ✨ Coach’s Call builds a good one for you (use it as often as you like), and Why? says what it’s doing. Then tap Run.',
  ],
  [
    '2',
    'Score',
    'Your finisher scores 2 for damaging a Champion, plus the points (pts) of every enemy it takes down. Clear the whole horde early and you get a bonus for each possession left.',
  ],
  [
    '3',
    'The horde’s turn',
    'Then the horde runs its called play (shown in Horde calls) and works on its objective. Heroes not in your play defend: each one adds to the chance of stopping the called play. The objective can’t be stopped by defense, only by your offense.',
  ],
  [
    '4',
    'Touches',
    'Each hero has 🏀 touches from their real player’s week, and every play they’re in uses one. Out of touches, they can only defend. Fallen heroes sit out a few possessions.',
  ],
  [
    '5',
    'Twelve possessions',
    'Four quarters of three. At halftime: a box score, the horde’s adjustment, and up to two changes to your playbook. Two timeouts take back a possession. Most points at the end wins.',
  ],
];

function Guide(props: { onClose: () => void; encounter?: Encounter; focus?: string }) {
  // Opened from the ? overlay on one area: the Rules tab, scrolled to that area's rule.
  const [tab, setTab] = useState<'learn' | 'rules'>(props.focus ? 'rules' : 'learn');
  useEffect(() => {
    if (!props.focus) return;
    // Scroll the pop-up's body (not the page), keeping its title and Close in view.
    const el = document.querySelector(`[data-rule="${CSS.escape(props.focus)}"]`);
    const box = el?.closest('.modal');
    if (!el || !box) return;
    const head = box.querySelector('.modal-head')?.getBoundingClientRect().height ?? 0;
    box.scrollTop += el.getBoundingClientRect().top - box.getBoundingClientRect().top - head - 12;
  }, [props.focus]);
  const rows: [string, string][] = [
    [
      'Help',
      'Tap ? beside Menu in a game to label everything on the screen, then tap a label to see what it is and open its rule. The ? overlay also opens the scouting report and your last possession. The game plan’s Horde tab has the scouting report too, and a card explains each new threat the first time it appears (No more of these turns them off). Your first games use the Simple board: Horde calls folds to the play your defense can stop, and enemy cards show less (tap one for everything); Menu → Board switches to Full. New to the game? The Practice game on the title screen plays a goblin skirmish with the coach’s tips for your first possessions.',
    ],
    [
      'A possession',
      'The bar at the bottom holds ✨ Coach’s Call, your saved plays and Build. ✨ Coach’s Call builds the best play it can find from your heroes’ moves this possession, counting what each touch is worth later, and names it if it matches a saved play; Why? beside the play says what it does. Then tap Run. A saved play asks for its target on the board. To build your own, tap Build: first the enablers (tap up to three to add them, in the order they run, and tap one again, or its chip in the play, to take it out), then the finisher and its target. Each hero takes part once, and each uses one touch. Run sits at the bottom of the builder, beside what the play scores. Your heroes stay in view under the score: HP, 🏀 touches left, Ball (in the play), D (on defense), 🎯 the horde’s target. After the horde’s turn, a summary shows what scored on each side and what carries into the next possession; Menu → Summary → Detailed gives a card for each hero’s step and each horde action instead.',
    ],
    [
      'Buffs',
      'Every helper adds its buff to the finisher, wherever it sits in the play: Crit, Pierce, Sure, Split, Guided, or Armor (Provoke’s goes to the hero the horde is aiming at). Each buff counts once. Helpers aim at the finisher’s target unless you aim them elsewhere (🎯 on its chip in the play).',
    ],
    [
      'Order',
      'Enablers run in the order you add them, then the finisher. Order matters against Dodge (the first hit on it misses), so a cheap hit early clears the way. The panel under the moves warns when a defense will spoil your play.',
    ],
    [
      'Scoring',
      'Only finishers score: 2 if the finisher damages a Champion or the boss after their defenses (goblins and skeletons make no bucket). Takedowns add each enemy’s value (its pts). Enablers break defenses and set up takedowns.',
    ],
    [
      'Defenses',
      'Armor: each hit deals less (the Chieftain has 2). Dodge: the first hit on it each possession misses (the Sharpshooter). The toll (the Troll): every finisher that damages the Chieftain or the Troll is hit back once (Dodge can’t avoid it); Disable the Troll to skip it, or Taunt it to send the hit to the Warrior. In the Crypt: Taunt (single-target hits must go to the taunter, unless Guided), the ward, and Intangible.',
    ],
    [
      'Passes',
      'Armor (Provoke’s goes to the hero the horde is aiming at, and adds to the stop chance), Sure (can’t be evaded or Blocked), Crit (+50% damage), Pierce (ignores Armor), Split (+1 target; on Smite, a second hero healed too), Guided (the finisher ignores Taunt).',
    ],
    ['Takedowns', 'Each enemy shows its point value (pts). Taking it down scores it, and stops it scoring.'],
    [
      'Destroy the horde',
      `Take down every enemy, with none left to arrive, and the game ends there: +${DEFAULT_TUNING.clearBonus} for each possession left (at least +${DEFAULT_TUNING.clearBonus}). The objectives panel says when you're down to the last two.`,
    ],
    ['Touches', 'From each player’s true usage this week (shots, free throws, turnovers and assists). Out of touches, a hero can’t be in a play.'],
    [
      'Defense',
      'Heroes not in the play defend. Each one off the ball adds about 12% to the chance of stopping the horde’s play (more with a better defensive night, up to 60%): a steal or a block. Horde calls shows the chance. Armor on the hero the horde’s play is aimed at adds 5% a point (Provoke puts its Armor +3 there; Screen, Bulwark and Sanctuary give everyone Armor). A stop scores them nothing and gives your next finisher Crit (a fast break). Shorter plays leave more heroes back; an Iso leaves four. The siege on the gate, the Troll’s toll and Rampage, the ritual, the Death Bolt and the Wail can’t be stopped.',
    ],
    [
      'The horde',
      'Its Champions run one called play each turn and score 2 for a finisher that damages a hero (3 on Hard) and 4 for a hero they take down; your defense can stop that play. Its objective can’t be stopped: the siege on the gate in the Goblin Raid, the ritual in the Crypt. If your finisher is evaded, that’s a turnover: the horde scores 2 on the fast break.',
    ],
    [
      'Statuses',
      'Taunted: attacks the Warrior. Exposed: +3 from every hit this possession (Marked: through the next one too). Disabled: out of the horde’s next play, and loses its Taunt or Dodge. Slowed: loses Dodge, and its next hit deals half.',
    ],
    [
      'The Goblin Raid',
      'The goblins storm the town gate three ways: the ram (knock goblins off it to slow it), the Sappers’ charges (kill the Sapper, or hit the charge before it blows next turn) and the Shaman’s Earthquake (hit the Shaman for 6 or more when it’s about to strike). Defense stops the horde’s plays; offense stops the siege. If the gate falls, every goblin pillages each turn. The Chieftain holds the army together from behind the lines, out of reach until he has to strike himself (clear the Hexer, the Sharpshooter and the Q2 Bugbear Brute, whose Taunt shields the rest, including the Goblin Firebomber, whose Firepot hits every hero for 3 before the strike). Take him down and the army routs, but his Troll hits back every finisher on him, and goes berserk if he falls while it stands. A falling gate isn’t the end: the fight moves into the streets. In the second half the horde hunts your top scorer: a hit on them scores 3 more. At halftime three Dodge Wolf Riders ride in whatever happened: they torch the gate, or raid the town once it falls or the army routs.',
    ],
    [
      'The Crypt',
      'The second encounter. The Necromancer is turning himself into a Lich: his ritual scores every turn until halftime, and his skeletons ward him while 3 or more stand. Break the ward (Fireball, or a Spacing → Flurry, clears several skeletons at once), close the graves that keep raising skeletons, and take him down to break the ritual, though he rises again as a Wraith while his phylactery stands. Or fight his creations and face the Lich after halftime.',
    ],
    [
      'The Dragon’s Lair',
      'The third encounter: a heist. The Dragon sleeps on its hoard, and every loud play fills its sleep meter (opening a chest, takedowns, area moves, the Scale Priest’s chant); the fuller it is, the more its sleeping breath scores each turn. Clear a chest’s kobold guards (loose kobolds move in to guard it again), then break it open for points and gold, but keep the gold only if you win: the getaway. One chest is a Mimic. Tap the sleep meter for what makes noise. When the meter fills, the Dragon wakes: its Fire Breath hits every hero each turn, harder the more gold you hold, and it strikes in the horde’s plays. Hit it while it sleeps for an ambush; slay the Dragon and you win on the spot, with the hoard. Watch the Wyrmling (Shiny Thief), the Trapper’s snares and the fire vents; dragonkin take half from fire. At halftime the Gorger rises, as big as the first half’s takedowns fed it: it swallows the biggest meal unless one hit of 12 or more breaks its lunge, and any damage cuts a swallowed hero out.',
    ],
    [
      'Your playbook',
      'Four saved plays, set before tip-off. Each encounter starts on plays suggested for it; change one and that encounter keeps your book next time. Suggest plays goes back to the suggested four.',
    ],
    ['Timeouts', 'Two per game. A timeout takes back your last possession.'],
    ['Halftime', 'A box score, the horde’s adjustment, and up to two changes to your playbook. Fallen heroes return.'],
  ];
  return (
    <ModalShell title={tab === 'learn' ? 'How to play' : 'Rules'} onClose={props.onClose}>
      <div className="opt-group" role="tablist" aria-label="Guide">
        {(
          [
            ['learn', 'How to play'],
            ['rules', 'Rules'],
          ] as const
        ).map(([id, label]) => (
          <button key={id} className="opt" role="tab" aria-selected={tab === id} aria-pressed={tab === id} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>
      {tab === 'learn' ? (
        <>
          <div className="learn">
            {LEARN.map(([n, k, v]) => (
              <div className="learn-card" key={k}>
                <span className="learn-n num">{n}</span>
                <div>
                  <strong>{k}</strong>
                  <p className="small">
                    <Rich>{v}</Rich>
                  </p>
                </div>
              </div>
            ))}
          </div>
          <p className="small muted">
            <Rich>{rows.find(([k]) => k === 'Help')![1]}</Rich>
          </p>
          <button className="btn" onClick={() => setTab('rules')}>
            All the rules ▸
          </button>
        </>
      ) : (
        <>
          <div className="list">
            {rows
              .filter(([k]) => !GUIDE_ENCOUNTERS.some(([, name]) => name === k) && k !== 'Help')
              .map(([k, v]) => (
                <div className={`li ${k === props.focus ? 'focus' : ''}`} key={k} data-rule={k} style={{ gridTemplateColumns: '1fr' }}>
                  <strong>{k}</strong>
                  <span className="small">
                    <Rich>{v}</Rich>
                  </span>
                </div>
              ))}
          </div>
          <span className="eyebrow">Encounters</span>
          {[...GUIDE_ENCOUNTERS]
            .sort(([a], [b]) => Number(b === props.encounter) - Number(a === props.encounter))
            .map(([id, name]) => (
              <details
                key={id}
                className={`panel guide-enc ${name === props.focus ? 'focus' : ''}`}
                data-rule={name}
                open={id === props.encounter || name === props.focus}
              >
                <summary>
                  <strong>{name}</strong>
                  {id === props.encounter && <span className="small muted"> · this game</span>}
                </summary>
                <p className="small">
                  <Rich>{rows.find(([k]) => k === name)![1]}</Rich>
                </p>
              </details>
            ))}
        </>
      )}
    </ModalShell>
  );
}

function EnemyDetail(props: { game: Game; id: string; onClose: () => void }) {
  const e = props.game.enemies.find((x) => x.id === props.id);
  if (!e) return null;
  return (
    <ModalShell title={e.name} onClose={props.onClose}>
      <p>
        <Rich>{enemyInfo(e.kind, props.game.encounter).job}</Rich>
      </p>
      {e.player && (
        <p className="small muted">
          {e.player} ({e.team}) · {tierLabel(e.tier!)} · mirrors your {enemyInfo(e.kind, props.game.encounter).mirrors}
        </p>
      )}
      <p className="num">
        {e.hp}/{e.maxHp} HP · hits for {e.damage} · armor {e.armor} · worth {e.points} pts
      </p>
      {statusChips(props.game, e).length > 0 && (
        <div className="chips">
          {statusChips(props.game, e).map((c) => (
            <span key={c.t} className={`chip ${c.c}`}>
              <Rich>{c.t}</Rich>
            </span>
          ))}
        </div>
      )}
      <p className="small">Pick a play first, then tap an enemy to target it.</p>
    </ModalShell>
  );
}

function HeroDetail(props: { game: Game; cls: Cls; onClose: () => void }) {
  const h = props.game.heroes[props.cls];
  const l = h.line;
  const enc = props.game.encounter;
  const locked = (m: Move) => (m.kind === 'signature' && !h.dd) || (m.kind === 'legendary' && !h.td);
  // The third field: the rating stats it shows (bolded when they set this class's Offense).
  const night: [number, string, string[]?][] = [
    [l.pts, 'Pts', ['pts']],
    [l.reb, 'Reb', ['dreb', 'oreb']],
    [l.ast, 'Ast', ['ast']],
    [l.stl, 'Stl', ['stl']],
    [l.blk, 'Blk', ['blk']],
    [l.fg3m, '3PM', ['fg3m']],
    [l.tov, 'Tov'],
    [l.min, 'Min'],
  ];
  return (
    <ModalShell title={`${CLASS_INFO[props.cls].name} · ${h.player}`} onClose={props.onClose}>
      <div className="sum-step">
        <span className="small num">
          vs <strong>{h.opp}</strong> ·{' '}
          {night.map(([v, cap, key], i) => (
            <span key={cap}>
              {i > 0 && ', '}
              <span
                className={key && offenseKeys(props.cls).some((k) => key.includes(k)) ? 'stat-key' : ''}
              >{`${v} ${cap === '3PM' ? cap : cap.toLowerCase()}`}</span>
            </span>
          ))}
        </span>
        <span className="sum-boxes four">
          <BoxView b={{ v: tierLabel(h.tier), cap: 'Offense', c: 'pts' }} />
          <BoxView b={{ v: tierLabel(h.defTier), cap: 'Defense', c: 'pass' }} />
          <BoxView b={{ v: `${h.touches}/${h.touchesMax}`, cap: 'Touches', c: 'dmg' }} />
          <BoxView b={{ v: `${h.hp}/${h.maxHp}`, cap: 'HP', c: h.hp < h.maxHp ? 'hit' : 'dmg' }} />
        </span>
        {!h.out && (
          <div className="powers small" aria-label="What powers this hero">
            <span>
              <b>Offense</b> · the {CLASS_INFO[props.cls].name} is rated on {OFFENSE_STAT[props.cls]}: <span className="num">{offenseSum(props.cls, l)}</span>
            </span>
            <span>
              <b>Defense</b> · steals and blocks count triple, plus defensive rebounds: <span className="num">{defenseSum(l)}</span>
            </span>
            <span>
              <b>Touches</b> · from how much the player had the ball: <span className="num">{usageSum(l)}</span>
            </span>
          </div>
        )}
      </div>
      {MOVES.filter((m) => m.cls === props.cls).map((m) => (
        <div className={`sum-step ${locked(m) ? 'locked' : ''}`} key={m.id}>
          <div className="sum-stephead">
            <span className="sum-who">
              <strong>{m.name}</strong>
            </span>
            {isSpecial(m) ? <SpecialChip m={m} /> : <span className={`sum-kind ${m.kind}`}>{m.kind === 'enabler' ? 'Enabler' : 'Finisher'}</span>}
          </div>
          {isSpecial(m) && (
            <span className="small muted">
              {locked(m)
                ? `Needs a ${m.kind === 'legendary' ? 'triple-double' : 'double-double'}: not this week`
                : `${bigNight(l)} · once per game${h.usedSpecial.includes(m.id) ? ' · used' : ''}`}
            </span>
          )}
          <Rows rows={moveRows(m, enc)} />
          <span className="small muted">
            <Rich>{moveAction(m, enc)}</Rich>
          </span>
        </div>
      ))}
      <OffBallCard cls={props.cls} defTier={h.defTier} line={l} encounter={enc} />
    </ModalShell>
  );
}
