import { DEFAULT_ENCOUNTER, DEFAULT_PLAYBOOK, MOVE, TEMPLATES, suggestedPlaybook, type Play } from './content';
import { DEFAULT_TUNING, type Difficulty, type Tuning } from './engine';
import { type SetupState } from './setup/Setup';

// What the game keeps between visits (localStorage): settings, the playbook, the setup flow's choices, the coach's progress.

export interface Saved {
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
export const TUNING_VERSION = 29;

/** The friends' site (the `playtest` build sets VITE_PLAYTEST=1): no Tuning panel, no possession timer, default tuning only. */
export const PLAYTEST = import.meta.env.VITE_PLAYTEST === '1';

/** A new game's own dice: each game rolls its defense differently (a timeout still replays the same roll). */
export const freshSalt = () => Math.floor(Math.random() * 0x100000000);

/** New players get the Simple board for this many games (unless they choose in Menu). */
export const SIMPLE_GAMES = 3;

export function load(): Saved {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Saved) : {};
  } catch {
    return {};
  }
}

export function store(s: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // Storage can be unavailable; the prototype still works for this visit.
  }
}

/** A saved play whose moves all still exist (a renamed or removed move drops the play). */
const playable = (p: Play) => p.steps.every((s) => MOVE[s.move]);

/** An encounter's starting book: the player's own for it, if all four plays still exist, else its suggested plays. */
export function bookFor(books: Record<string, string[]>, encounter: string, library: Play[]): string[] {
  const b = (books[encounter] ?? []).filter((id) => library.some((p) => p.id === id));
  return b.length === 4 ? b : suggestedPlaybook(encounter);
}

/**
 * What a visit starts with, from what was saved (everything but the setup flow's choices, which `restoreSetup` checks
 * against the bundled seasons). Old or stale parts fall back to the defaults: tuning from an older TUNING_VERSION (or any
 * on the friends' site), custom plays whose moves are gone, a playbook that isn't four plays that still exist.
 */
export function restore(saved: Saved, playtest = PLAYTEST) {
  const custom = (saved.custom ?? []).filter(playable);
  const active = (saved.active ?? DEFAULT_PLAYBOOK).filter((id) => [...TEMPLATES, ...custom].some((p) => p.id === id));
  // A save from before the games-played counter existed belongs to someone who has played (enough to start on the full board).
  const played = saved.played ?? (Object.keys(saved).length ? SIMPLE_GAMES : 0);
  return {
    difficulty: saved.difficulty ?? 'normal',
    tuning: { ...DEFAULT_TUNING, ...(!playtest && saved.tuningVersion === TUNING_VERSION ? (saved.tuning ?? {}) : {}) } as Tuning,
    custom,
    active: active.length === 4 ? active : DEFAULT_PLAYBOOK,
    books: saved.books ?? {},
    callsClosed: saved.callsClosed ?? false,
    planTucked: saved.planTucked ?? false,
    sampleEncounter: saved.sampleEncounter ?? DEFAULT_ENCOUNTER,
    played,
    coachDone: saved.coachDone ?? false,
    seen: saved.seen ?? [],
    seenOff: saved.seenOff ?? false,
    simple: saved.simple,
    detailed: saved.detailed ?? false,
  };
}
