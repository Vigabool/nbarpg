/**
 * The setup a player gets by tapping through: auto-draft, the heroes, Smart pick. One function, used by the setup
 * screens' rules and by every simulator, so the rosters the game is tuned on are the rosters players get.
 * Node-safe (no React).
 */
import type { SeasonData } from '../../../src/data/types';
import { formView } from '../../../src/data/form';
import { FIT_POINTS, autoDraft, type Draft, type DraftMode } from '../../../src/app/autoDraft';
import { seasonTier } from '../../../src/engine/rating';
import type { Week } from '../../../src/data/types';
import { rules, tierIndex } from '../../../src/rules';
import { playerGamesInWeek } from '../../../src/engine/week';
import type { HeroClass } from '../../../src/rules';
import type { WeekData } from '../week';
import { SETUP_CLASSES, buildWeek, touchesOf } from './buildWeek';
import { DEFAULT_ENCOUNTER } from '../content';
import { openGames, smartPicks, type PickWeights } from './picks';

export const DRAFT_MODE_IDS: DraftMode[] = ['balance', 'offense', 'defense', 'flexibility'];

type Slots = Partial<Record<HeroClass, number>>;

/** What the game's draft adds to the shared auto-draft's class-fit score (an Elite fit is 6 points, ×3 for a mode's classes). */
export interface DraftWeights {
  /** Per touch a game the player averages (touchesOf on the season or form line): touches are moves in this game. */
  touch: number;
  /** How much more Offense and Defense weigh a fit in their own classes (the shared draft's default is 3). */
  emphasis?: Partial<Record<DraftMode, number>>;
  /** Offense and Defense: the touch value in their own classes is multiplied by this. */
  modeTouch?: number;
  /** Per mode and class: the touch value in that class's slot is multiplied by this (the Wizard's Fireball and Spacing run on touches). */
  classTouch?: Partial<Record<DraftMode, Partial<Record<HeroClass, number>>>>;
  /** Per game this week beyond the first: more games give Smart pick more to choose from. */
  games?: number;
}
export const DRAFT_WEIGHTS: DraftWeights = {
  touch: 2,
  emphasis: { offense: 2 },
  classTouch: { offense: { wizard: 2 }, defense: { wizard: 2 }, balance: { wizard: 2 }, flexibility: { wizard: 2 } },
  games: 2,
};
const MODE_CLASSES: Partial<Record<DraftMode, HeroClass[]>> = { offense: ['wizard', 'ranger', 'rogue'], defense: ['warrior', 'cleric'] };

/** The game's auto-draft: the shared one, with the game's own value (touches) added to each slot. `data` is the week's form view. */
export function gameDraft(data: SeasonData, week: Week | undefined, mode: DraftMode, w: DraftWeights = DRAFT_WEIGHTS, cap = rules.salary.cap): Draft | null {
  return autoDraft(data, week, mode, undefined, undefined, cap, {
    value: (c, p) =>
      w.touch * touchesOf(p.avg) * (MODE_CLASSES[mode]?.includes(c) ? (w.modeTouch ?? 1) : 1) * (w.classTouch?.[mode]?.[c] ?? 1) +
      (w.games && week ? w.games * Math.max(0, playerGamesInWeek(data, week, p.id).length - 1) : 0),
    emphasis: w.emphasis,
  });
}

/** Of a finished season's games, how many a player must have been in for a season-long draft to take them. */
export const SEASON_DRAFT_GAMES = 50;

/**
 * The Road Trip's auto-draft: one roster for the whole season. In a finished season it takes only players who were in most
 * of it, and one week's games don't count (whole seasons with the smart bot, Dec 29: about 65 of 100 Headliners won at
 * the first try, against 50 with the weekly draft). A live season can't know that yet, so it drafts on form and the week.
 */
export function seasonDraft(data: SeasonData, week: Week | undefined, mode: DraftMode, cap = rules.salary.cap): Draft | null {
  if (data.prior) return gameDraft(data, week, mode, DRAFT_WEIGHTS, cap);
  const players = Object.fromEntries(Object.entries(data.players).filter(([, p]) => p.gp >= SEASON_DRAFT_GAMES));
  return gameDraft({ ...data, players }, week, mode, { ...DRAFT_WEIGHTS, games: 0 }, cap);
}

/**
 * A player's value in a hero slot on the draft's own scale: the class fit (FIT_POINTS: an Elite fit is 6), touches, and
 * games this week beyond the first. Suggest heroes uses it, so it places a roster the way the draft would.
 */
export function slotValue(
  full: SeasonData,
  week: Week,
  cls: HeroClass,
  id: number,
  data: SeasonData,
  w: DraftWeights = DRAFT_WEIGHTS,
  spent?: ReadonlySet<string>,
): number {
  const p = data.players[id];
  if (!p) return -50;
  const games = openGames(full, week, id, spent).length;
  return FIT_POINTS[tierIndex(seasonTier(cls, p.avg))] + w.touch * touchesOf(p.avg) + (w.games ?? 0) * Math.max(0, games - 1) + (games > 0 ? 100 : 0);
}

/**
 * Suggested heroes: the assignment of rostered players to the five heroes with the highest total `slotValue`. Players
 * with a game this week come first (one the Road Trip has `spent` doesn't count). `data` should be the week's form view (ratings as of that week).
 */
export function suggestHeroes(
  data: SeasonData,
  full: SeasonData,
  weekIndex: number,
  roster: number[],
  w: DraftWeights = DRAFT_WEIGHTS,
  spent?: ReadonlySet<string>,
): Partial<Record<HeroClass, number>> {
  const week = full.weeks.find((x) => x.index === weekIndex)!;
  const value = new Map<string, number>();
  for (const id of roster) for (const c of SETUP_CLASSES) value.set(`${c}:${id}`, slotValue(full, week, c, id, data, w, spent));
  let best: { v: number; a: Slots } = { v: -Infinity, a: {} };
  const walk = (i: number, used: Set<number>, a: Slots, v: number) => {
    if (i === SETUP_CLASSES.length || used.size === roster.length) {
      if (v > best.v) best = { v, a: { ...a } };
      return;
    }
    const c = SETUP_CLASSES[i];
    for (const id of roster) {
      if (used.has(id)) continue;
      used.add(id);
      a[c] = id;
      walk(i + 1, used, a, v + value.get(`${c}:${id}`)!);
      delete a[c];
      used.delete(id);
    }
  };
  walk(0, new Set(), {}, 0);
  return best.a;
}

/**
 * Who plays when a hero's player has no game left this week: everyone else stays put, and the best reserve with a game
 * (`slotValue`) takes each open spot, for as long as there are reserves with games.
 */
export function coverHeroes(
  full: SeasonData,
  weekIndex: number,
  slots: Slots,
  reserves: number[],
  spent?: ReadonlySet<string>,
): { slots: Slots; reserves: number[] } {
  const week = full.weeks.find((w) => w.index === weekIndex)!;
  const view = formView(full, weekIndex);
  const plays = (id: number | undefined) => id !== undefined && openGames(full, week, id, spent).length > 0;
  const out = { slots: { ...slots }, reserves: [...reserves] };
  let open = SETUP_CLASSES.filter((c) => !plays(slots[c]));
  while (open.length) {
    const best = open
      .flatMap((c) => out.reserves.filter(plays).map((id) => ({ c, id, v: slotValue(full, week, c, id, view, DRAFT_WEIGHTS, spent) })))
      .sort((a, b) => b.v - a.v)[0];
    if (!best) break;
    const sat = out.slots[best.c];
    out.slots[best.c] = best.id;
    out.reserves = [...out.reserves.filter((id) => id !== best.id), ...(sat !== undefined ? [sat] : [])];
    open = open.filter((c) => c !== best.c);
  }
  return out;
}

/** Every hero has a player with a game this week. The setup then skips the Heroes step and keeps the slots as signed. */
export function everyHeroPlays(full: SeasonData, weekIndex: number, slots: Slots, spent?: ReadonlySet<string>): boolean {
  const week = full.weeks.find((w) => w.index === weekIndex);
  if (!week) return false;
  return SETUP_CLASSES.every((c) => {
    const id = slots[c];
    return id !== undefined && openGames(full, week, id, spent).length > 0;
  });
}

export interface AutoSetupOptions {
  /**
   * How the heroes are set. 'app' (the default): as the setup screens do after an auto-draft: the drafted slots when
   * every hero plays (the Heroes step is skipped), otherwise Suggest. 'suggest': always Suggest, which re-deals the
   * roster across the heroes (what the simulators did until Dec 6, 2026).
   */
  assign?: 'app' | 'suggest';
  pickWeights?: PickWeights;
  draftWeights?: DraftWeights;
}

export interface AutoSetup {
  weekIndex: number;
  mode: DraftMode;
  draft: Draft;
  roster: number[];
  assignments: Slots;
  gamePicks: Partial<Record<HeroClass, string>>;
  week: WeekData;
}

/** Auto-draft under the cap (on the week's form view), then the heroes, then Smart pick for the encounter. */
export function autoSetup(
  full: SeasonData,
  weekIndex: number,
  mode: DraftMode,
  encounter: string = DEFAULT_ENCOUNTER,
  opts: AutoSetupOptions = {},
): AutoSetup | null {
  const w = full.weeks.find((x) => x.index === weekIndex);
  if (!w) return null;
  const view = formView(full, weekIndex);
  const draft = gameDraft(view, w, mode, opts.draftWeights);
  if (!draft) return null;
  const roster = [...Object.values(draft.slots), ...draft.reserves];
  const keep = (opts.assign ?? 'app') === 'app' && everyHeroPlays(full, weekIndex, draft.slots);
  const assignments: Slots = keep ? { ...draft.slots } : suggestHeroes(view, full, weekIndex, roster, opts.draftWeights);
  const gamePicks = smartPicks(full, weekIndex, assignments, opts.pickWeights, encounter);
  return { weekIndex, mode, draft, roster, assignments, gamePicks, week: buildWeek(full, weekIndex, assignments, gamePicks, encounter) };
}

/**
 * The built rosters the tuning reads: the first `weeks` weeks with games × the draft modes, each set up by `autoSetup`.
 * 8 weeks × 4 modes = the 32 built rosters.
 */
export function builtRosters(
  full: SeasonData,
  encounter: string = DEFAULT_ENCOUNTER,
  opts: AutoSetupOptions & { weeks?: number; modes?: DraftMode[] } = {},
): AutoSetup[] {
  const out: AutoSetup[] = [];
  for (const w of full.weeks.filter((x) => x.gameIds.length > 0).slice(0, opts.weeks ?? 8))
    for (const mode of opts.modes ?? DRAFT_MODE_IDS) {
      const s = autoSetup(full, w.index, mode, encounter, opts);
      if (s) out.push(s);
    }
  return out;
}
