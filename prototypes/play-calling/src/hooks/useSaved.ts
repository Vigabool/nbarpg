import { useEffect, useMemo, useState } from 'react';
import { DEFAULT_ENCOUNTER, DEFAULT_PLAYBOOK, suggestedPlaybook, MOVE, TEMPLATES, type Play } from '../content';
import { DEFAULT_TUNING, type Difficulty, type Tuning } from '../engine';
import { restoreSetup, type SetupState } from '../setup/Setup';
import { PLAYTEST, SIMPLE_GAMES, TUNING_VERSION, load, store } from '../save';

// The settings and progress the game keeps between visits, as state: read once from storage, written back on every change.

export function useSaved() {
  const saved = useMemo(load, []);
  const [difficulty, setDifficulty] = useState<Difficulty>(saved.difficulty ?? 'normal');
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
  const [callsClosed, setCallsClosed] = useState(saved.callsClosed ?? false);
  const [planTucked, setPlanTucked] = useState(saved.planTucked ?? false);
  const [sampleEncounter, setSampleEncounter] = useState<string>(saved.sampleEncounter ?? DEFAULT_ENCOUNTER);
  const [setup, setSetup] = useState<SetupState>(() => restoreSetup(saved.setup));
  // A save from before this counter existed belongs to someone who has played (enough to start on the full board).
  const [played, setPlayed] = useState<number>(saved.played ?? (Object.keys(saved).length ? SIMPLE_GAMES : 0));
  const [coachDone, setCoachDone] = useState(saved.coachDone ?? false);
  /** First-sight cards the player has closed, and whether they turned them all off. */
  const [seen, setSeen] = useState<string[]>(saved.seen ?? []);
  const [seenOff, setSeenOff] = useState(saved.seenOff ?? false);
  /** The player's board choice; unset, the board is Simple for their first SIMPLE_GAMES games. */
  const [simpleSet, setSimpleSet] = useState<boolean | undefined>(saved.simple);
  const simple = simpleSet ?? played < SIMPLE_GAMES;
  /** The detailed possession summary, which a player opts into in Menu. The Practice game always shows the compact one. */
  const [detailed, setDetailed] = useState(saved.detailed ?? false);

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

  return {
    difficulty,
    setDifficulty,
    tuning,
    setTuning,
    custom,
    setCustom,
    library,
    active,
    setActive,
    playbook,
    books,
    setBooks,
    bookFor,
    callsClosed,
    setCallsClosed,
    planTucked,
    setPlanTucked,
    sampleEncounter,
    setSampleEncounter,
    setup,
    setSetup,
    played,
    setPlayed,
    coachDone,
    setCoachDone,
    seen,
    setSeen,
    seenOff,
    setSeenOff,
    simple,
    setSimpleSet,
    detailed,
    setDetailed,
  };
}
