import { DEFAULT_ENCOUNTER, DEFAULT_PLAYBOOK, MOVE, TEMPLATES, isEncounter, suggestedPlaybook, type Play } from './content';
import { DEFAULT_TUNING, type Difficulty, type Tuning } from './engine';
import { type SetupState } from './setup/Setup';

// What the game keeps between visits (localStorage): settings, the playbook, the coach's progress. The Road Trip has
// its own save (roadTrip/trip.ts).

export interface Saved {
  /** The save's shape (SAVE_VERSION when it was written); none is version 0, from before saves had one. */
  version?: number;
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
  /** The roster and picks from before the Road Trip kept its own save (Dec 23, 2026), which takes the roster over. */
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

/**
 * The save's shape. Saves keep plays and encounters by id, so a renamed id would silently drop a player's book, their
 * sample encounter or their setup: when an id or a field is renamed or reshaped, bump this and add the step to
 * MIGRATIONS (with a test in tests/save.test.ts).
 */
export const SAVE_VERSION = 1;

/** An encounter's id renamed throughout a save: its book, the sample encounter and the setup's choice. */
function renameEncounter(s: Saved, from: string, to: string): Saved {
  const out = { ...s };
  if (out.books?.[from] && !out.books[to]) {
    const { [from]: book, ...rest } = out.books;
    out.books = { ...rest, [to]: book };
  }
  if (out.sampleEncounter === from) out.sampleEncounter = to;
  if (out.setup?.encounter === from) out.setup = { ...out.setup, encounter: to };
  return out;
}

/** MIGRATIONS[n] takes a save of version n to version n + 1. */
const MIGRATIONS: ((s: Saved) => Saved)[] = [
  // 0 → 1 (Dec 7, 2026): the Goblin Raid's id 'goblin-horde' became 'goblin-raid'.
  (s) => renameEncounter(s, 'goblin-horde', 'goblin-raid'),
];

/** A save brought up to SAVE_VERSION. One from a newer build (a friend's site ahead of this one) is left as it is. */
export function migrate(s: Saved): Saved {
  let out = s;
  for (let v = s.version ?? 0; v < SAVE_VERSION; v++) out = MIGRATIONS[v](out);
  return { ...out, version: Math.max(SAVE_VERSION, s.version ?? 0) };
}

/** Bump when DEFAULT_TUNING changes, so players' saved tuning (which stores every value) picks up the new defaults. */
export const TUNING_VERSION = 40;

/** The friends' site (the `playtest` build sets VITE_PLAYTEST=1): no Tuning panel, no possession timer, default tuning only. */
export const PLAYTEST = import.meta.env.VITE_PLAYTEST === '1';

/** A new game's own dice: each game rolls its defense differently (a timeout still replays the same roll). */
export const freshSalt = () => Math.floor(Math.random() * 0x100000000);

/** New players get the Simple board for this many games (unless they choose in Menu). */
export const SIMPLE_GAMES = 3;

export function load(): Saved {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    if (!v || typeof v !== 'object' || Array.isArray(v) || !Object.keys(v).length) return {};
    return migrate(v as Saved);
  } catch {
    return {};
  }
}

export function store(s: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...s, version: Math.max(SAVE_VERSION, s.version ?? 0) }));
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
 * What a visit starts with, from what was saved (everything but the old setup, which the Road Trip's
 * `adoptSetup` reads). Old or stale parts fall back to the defaults: tuning from an older TUNING_VERSION (or any
 * on the friends' site), custom plays whose moves are gone, a playbook that isn't four plays that still exist, an
 * encounter that no longer exists. `load` has already brought the save up to SAVE_VERSION.
 */
export function restore(saved: Saved, playtest = PLAYTEST) {
  const custom = (saved.custom ?? []).filter(playable);
  const active = (saved.active ?? DEFAULT_PLAYBOOK).filter((id) => [...TEMPLATES, ...custom].some((p) => p.id === id));
  // A save from before the games-played counter existed belongs to someone who has played (enough to start on the full board).
  const played = saved.played ?? (Object.keys(saved).some((k) => k !== 'version') ? SIMPLE_GAMES : 0);
  return {
    difficulty: saved.difficulty ?? 'normal',
    tuning: { ...DEFAULT_TUNING, ...(!playtest && saved.tuningVersion === TUNING_VERSION ? (saved.tuning ?? {}) : {}) } as Tuning,
    custom,
    active: active.length === 4 ? active : DEFAULT_PLAYBOOK,
    books: saved.books ?? {},
    callsClosed: saved.callsClosed ?? false,
    planTucked: saved.planTucked ?? false,
    sampleEncounter: saved.sampleEncounter && isEncounter(saved.sampleEncounter) ? saved.sampleEncounter : DEFAULT_ENCOUNTER,
    played,
    coachDone: saved.coachDone ?? false,
    seen: saved.seen ?? [],
    seenOff: saved.seenOff ?? false,
    simple: saved.simple,
    detailed: saved.detailed ?? false,
  };
}
