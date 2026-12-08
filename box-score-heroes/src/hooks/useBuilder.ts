import { useEffect, useMemo, useRef, useState } from 'react';
import { MOVE, type Cls, type Play } from '../content';
import { activeHeroes, autoDefense, buildCall, maxPicks, onField, playAvailable, project, taunter, type Defense, type Game, type Projection } from '../engine';
import { heroHit, isBolt, isWail } from '../board';
import { type BuildStep, type Proj, needsTarget, presetSlots, simulateBuild } from '../build';

// The possession builder's state: the play being built (Start, Support, Support, Finish), aiming, Coach's Call, and what
// the play would do (the shot, the horde's turn after it, each enemy's projection while aiming, each play chip's).

export type Builder = ReturnType<typeof useBuilder>;

export function useBuilder(args: {
  game: Game;
  playbook: Play[];
  library: Play[];
  /** The Practice game, with its tips still running: Coach's Call makes the coach's own first two calls. */
  coached: boolean;
  /** Aiming scrolls the first enemy into view on the game screen. */
  onGameScreen: boolean;
}) {
  const { game, playbook, library, coached, onGameScreen } = args;
  /** The possession being built: Start, Support, Support, Finish. */
  const [slots, setSlots] = useState<(BuildStep | null)[]>([null, null, null, null]);
  const [aimSlot, setAimSlot] = useState<number | null>(null);
  /** The play as it stood when aiming began, for Cancel. */
  const aimStart = useRef<(BuildStep | null)[] | null>(null);
  useEffect(() => {
    if (aimSlot === null) aimStart.current = null;
    else if (!aimStart.current) aimStart.current = slots;
  }, [aimSlot, slots]);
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
    if (aimSlot === null || !onGameScreen) return;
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
  }, [aimSlot, onGameScreen]);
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
    if (coached && game.possession === 0) {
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
    if (coached && game.possession === 1) {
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
  /** A move picked in the builder for a slot. */
  function choose(i: number, step: BuildStep) {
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
  }
  /** A move taken out of the play. */
  function remove(i: number) {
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
  }
  function aimDone() {
    setAimSlot(null);
    setAimPrompt(null);
  }
  /** Cancel aiming: the targets go back to what they were when it began. */
  function aimCancel() {
    if (aimStart.current) setSlots(aimStart.current);
    aimDone();
  }

  return {
    slots,
    aimSlot,
    setAimSlot,
    presetName,
    suggesting,
    fromSuggest,
    whyOpen,
    setWhyOpen,
    planOpen,
    setPlanOpen,
    aimPrompt,
    finisher,
    primaryId,
    filled,
    inPlay,
    defense,
    sim,
    aim,
    aimMax,
    aimTaunter,
    aimProjections,
    anyTouches,
    chipProj,
    pickChip,
    clearBuild,
    suggest,
    aimAt,
    choose,
    remove,
    aimDone,
    aimCancel,
  };
}
