import { type Play } from './content';
import { type Difficulty, type Tuning } from './engine';
import { type SetupState } from './setup/Setup';

// What the game keeps between visits (localStorage): settings, the playbook, the setup flow's choices, the coach's progress.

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
export const TUNING_VERSION = 29;

/** The friends' site (the `playtest` build sets VITE_PLAYTEST=1): no Tuning panel, no possession timer, default tuning only. */
export const PLAYTEST = import.meta.env.VITE_PLAYTEST === '1';

/** A new game's own dice: each game rolls its defense differently (a timeout still replays the same roll). */
export const freshSalt = () => Math.floor(Math.random() * 0x100000000);

/** New players get the Simple board for this many games (unless they choose in Menu). */
export const SIMPLE_GAMES = 3;

export function load(): Saved {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Saved;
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
