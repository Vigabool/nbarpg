/**
 * The setup a player gets by tapping through: auto-draft, the heroes, Smart pick. One function, used by the setup
 * screens' rules and by every simulator, so the rosters the game is tuned on are the rosters players get.
 * Node-safe (no React).
 */
import type { SeasonData } from '../../../../src/data/types';
import { formView } from '../../../../src/data/form';
import { autoDraft, type Draft, type DraftMode } from '../../../../src/app/autoDraft';
import { playerGamesInWeek } from '../../../../src/engine/week';
import type { HeroClass } from '../../../../src/rules';
import type { WeekData } from '../week';
import { ENCOUNTER, SETUP_CLASSES, buildWeek } from './buildWeek';
import { PICK_WEIGHTS, smartPicks, suggestHeroes, type PickWeights } from './picks';

export const DRAFT_MODE_IDS: DraftMode[] = ['balance', 'offense', 'defense', 'flexibility'];

type Slots = Partial<Record<HeroClass, number>>;

/** Every hero has a player with a game this week. The setup then skips the Heroes step and keeps the slots as signed. */
export function everyHeroPlays(full: SeasonData, weekIndex: number, slots: Slots): boolean {
  const week = full.weeks.find((w) => w.index === weekIndex);
  if (!week) return false;
  return SETUP_CLASSES.every((c) => {
    const id = slots[c];
    return id !== undefined && playerGamesInWeek(full, week, id).length > 0;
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
export function autoSetup(full: SeasonData, weekIndex: number, mode: DraftMode, encounter: string = ENCOUNTER, opts: AutoSetupOptions = {}): AutoSetup | null {
  const w = full.weeks.find((x) => x.index === weekIndex);
  if (!w) return null;
  const view = formView(full, weekIndex);
  const draft = autoDraft(view, w, mode);
  if (!draft) return null;
  const roster = [...Object.values(draft.slots), ...draft.reserves];
  const keep = (opts.assign ?? 'app') === 'app' && everyHeroPlays(full, weekIndex, draft.slots);
  const assignments: Slots = keep ? { ...draft.slots } : suggestHeroes(view, full, weekIndex, roster, opts.pickWeights ?? PICK_WEIGHTS);
  const gamePicks = smartPicks(full, weekIndex, assignments, opts.pickWeights ?? PICK_WEIGHTS, encounter);
  return { weekIndex, mode, draft, roster, assignments, gamePicks, week: buildWeek(full, weekIndex, assignments, gamePicks, encounter) };
}

/**
 * The built rosters the tuning reads: the first `weeks` weeks with games × the draft modes, each set up by `autoSetup`.
 * 8 weeks × 4 modes = the 32 built rosters.
 */
export function builtRosters(
  full: SeasonData,
  encounter: string = ENCOUNTER,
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
