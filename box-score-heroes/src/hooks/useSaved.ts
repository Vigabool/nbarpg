import { useEffect, useMemo, useState } from 'react';
import { TEMPLATES, type Play } from '../content';
import { type Difficulty, type Tuning } from '../engine';
import { restoreSetup, type SetupState } from '../setup/Setup';
import { SIMPLE_GAMES, TUNING_VERSION, bookFor as bookFrom, load, restore, store } from '../save';

// The settings and progress the game keeps between visits, as state: read once from storage, written back on every change.

export function useSaved() {
  const saved = useMemo(load, []);
  const init = useMemo(() => restore(saved), [saved]);
  const [difficulty, setDifficulty] = useState<Difficulty>(init.difficulty);
  const [tuning, setTuning] = useState<Tuning>(init.tuning);
  const [custom, setCustom] = useState<Play[]>(init.custom);
  const library = useMemo(() => [...TEMPLATES, ...custom], [custom]);
  const [active, setActive] = useState<string[]>(init.active);
  const playbook = useMemo(() => active.map((id) => library.find((p) => p.id === id)!).filter(Boolean), [active, library]);
  const [books, setBooks] = useState<Record<string, string[]>>(init.books);
  /** The book an encounter starts on: the player's own for it, if all four plays still exist, else its suggested plays. */
  const bookFor = (encounter: string) => bookFrom(books, encounter, library);
  const [callsClosed, setCallsClosed] = useState(init.callsClosed);
  const [planTucked, setPlanTucked] = useState(init.planTucked);
  const [sampleEncounter, setSampleEncounter] = useState<string>(init.sampleEncounter);
  const [setup, setSetup] = useState<SetupState>(() => restoreSetup(saved.setup));
  const [played, setPlayed] = useState<number>(init.played);
  const [coachDone, setCoachDone] = useState(init.coachDone);
  /** First-sight cards the player has closed, and whether they turned them all off. */
  const [seen, setSeen] = useState<string[]>(init.seen);
  const [seenOff, setSeenOff] = useState(init.seenOff);
  /** The player's board choice; unset, the board is Simple for their first SIMPLE_GAMES games. */
  const [simpleSet, setSimpleSet] = useState<boolean | undefined>(init.simple);
  const simple = simpleSet ?? played < SIMPLE_GAMES;
  /** The detailed possession summary, which a player opts into in Menu. The Practice game always shows the compact one. */
  const [detailed, setDetailed] = useState(init.detailed);

  useEffect(() => {
    store({
      // A save from a newer build (the friends' site ahead of this one) keeps its version, so that build doesn't migrate it again.
      version: saved.version,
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
  }, [
    saved,
    custom,
    active,
    books,
    difficulty,
    tuning,
    callsClosed,
    planTucked,
    setup,
    sampleEncounter,
    played,
    coachDone,
    seen,
    seenOff,
    simpleSet,
    detailed,
  ]);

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
