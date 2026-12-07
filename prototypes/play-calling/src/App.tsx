import { useEffect, useMemo, useRef, useState } from 'react';
import { CLASS_INFO, DEFAULT_ENCOUNTER, DEFAULT_PLAYBOOK, suggestedPlaybook, encounterWords, MOVE, TEMPLATES, type Cls, type Play, short } from './content';
import {
  DEFAULT_TUNING,
  activeHeroes,
  autoDefense,
  stopChance,
  beginLive,
  buildCall,
  finishLive,
  liveStep,
  maxPicks,
  taunter,
  defenders,
  halftimeAdjustment,
  holdPossession,
  newGame,
  onField,
  playAvailable,
  project,
  type Projection,
  startSecondHalf,
  type Adjustment,
  type Defense,
  type Difficulty,
  type Frame,
  type Game,
  type Tuning,
} from './engine';
import { Rich, TermLayer } from './terms';
import { ModalShell } from './modal';
import { heroHit, isBolt, isWail } from './board';
import { encounterUI } from './encounters/ui';
import { coach, tip } from './coachText';
import { Coach, HelpLayer, type CoachStep, type HelpRegion } from './coach';
import { nextFirst } from './firsts';
import { PossessionSummary } from './summary';
import { logEntry, takeBack, type LogEntry } from './log';
import { setWeek } from './week';
import { AssignScreen, EncounterScreen, GamesScreen, RosterScreen, SAMPLE_SEASON, restoreSetup, seasonData, type SetupState } from './setup/Setup';
import { buildWeek, sampleWeek } from './setup/buildWeek';
import { PRACTICE_SALT, PRACTICE_TUNING } from './practice';
import { type BuildStep, type Proj, needsTarget, playWhy, playWhyShort, presetSlots, simulateBuild } from './build';
import { PLAYTEST, SIMPLE_GAMES, TUNING_VERSION, freshSalt, load, store } from './save';
import { type Replay, beatsOf, currentFrame } from './replay';
import { Intro } from './screens/Intro';
import { PlanScreen, ScoutingReport } from './screens/Plan';
import { Board, CallBanner, HeroRow, Objectives, Scoreboard, SummarySheet, WaveBanner } from './screens/Board';
import { BuilderSheet, FastBreakLine, PlayChip } from './screens/Builder';
import { Final, Halftime, LogView } from './screens/Postgame';
import { Designer, Library } from './screens/Designer';
import { Menu } from './screens/Menu';
import { Guide } from './screens/Guide';
import { EnemyDetail, HeroDetail } from './screens/Details';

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
  const [sampleEncounter, setSampleEncounter] = useState<string>(saved.sampleEncounter ?? DEFAULT_ENCOUNTER);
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
    const hit = heroHit((sim.horde?.lines ?? []).filter((x) => !!x.actor && actors.has(x.actor) && !isBolt(x.tag) && !isWail(x.tag)));
    return hit ? (hit.toLowerCase() as Cls) : undefined;
  }, [game, sim]);
  const aimMove = aimSlot !== null && slots[aimSlot] ? MOVE[slots[aimSlot]!.move] : null;
  const aimMax = aimSlot === 3 && aimMove ? maxPicks(aimMove, sim.buffs) : 1;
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
      if (e.kind !== 'minion') return true;
      const k = `${e.hp}|${e.onObjective}|${e.stripped}|${e.exposed > 0}|${e.slowed}`;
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
            return e?.kind === 'charge' ? 'the charge' : `the ${short(e?.name ?? 'enemy')}`;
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
        const dodged = replay.frames.some((f) => f.tag.ev === 'hit' && !!f.tag.dodged);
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
          ...tip('calls-attack', { striker: short(striker?.name), hero: victim ? CLASS_INFO[victim].name : undefined }, true),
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
      label: encounterUI(game.encounter)?.help?.label ?? 'Objectives',
      guide: encounterUI(game.encounter)?.guide.name,
      text: encounterUI(game.encounter)?.help?.text ?? '',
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
      label: encounterWords(game.encounter).minionsLabel ?? 'Minions',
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
            setWeek(sampleWeek(seasonData(SAMPLE_SEASON), 'goblin-raid'));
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
            {waveUp && <WaveBanner wave={game.wave!} encounter={game.encounter} onClose={() => setWaveClosed(game.possession)} />}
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
              target={aimSlot !== null ? (slots[aimSlot]?.target ?? null) : null}
              picks={aimSlot === 3 && aimMax > 1 ? (finisher?.picks ?? (aimTaunter ? [aimTaunter.id] : [])) : undefined}
              pickRoom={aimSlot === 3 && aimMax > 1 ? (finisher?.picks?.length ?? (aimTaunter ? 1 : 0)) < aimMax : false}
              frame={curFrame}
              onPick={(id) => (aimSlot !== null && !frames ? aimAt(id) : setModal({ kind: 'enemy', id }))}
              projected={!replay && game.phase === 'party' && sim.horde ? encounterUI(game.encounter)?.objectiveProjection?.(sim.horde) : undefined}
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
                        {`${filled.map(({ s: st }) => MOVE[st.move].name).join(' → ')}${finisher ? (primaryId ? ` · ${short(game.enemies.find((e) => e.id === primaryId)?.name)}` : '') : ' · no finisher yet'}`}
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
                  const have = fin.picks ?? (fin.target ? [fin.target] : []);
                  setSlots((ss) => ss.map((x, j) => (j === i ? step : j === 3 ? { ...fin, picks: have, target: have[0] } : x)));
                  setAimPrompt(`${MOVE[step.move].name} adds Split: pick one more target for ${MOVE[fin.move].name}.`);
                  setAimSlot(3);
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
                ['+2 on a turnover', encounterUI(game.encounter)?.turnoverRule ?? 'When your finisher is stopped, the horde scores on the fast break.'],
                ...(encounterUI(game.encounter)?.scoringRules?.(tuning) ?? []),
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
