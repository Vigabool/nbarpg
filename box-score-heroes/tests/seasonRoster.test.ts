// The Road Trip's one roster: its auto-draft, and who covers when a hero's player has no game left.
import { describe, expect, it } from 'vitest';
import { loadSeasonFile } from '../../scripts/load-season';
import { SEASON_DRAFT_GAMES, coverHeroes, seasonDraft } from '../src/setup/auto';
import { openGames } from '../src/setup/picks';

const full = loadSeasonFile('2025-26');
const week = full.weeks[0];
const draft = seasonDraft(full, week, 'balance')!;

describe('the season-long roster', () => {
  it('drafts only players who were in most of a finished season', () => {
    for (const id of [...Object.values(draft.slots), ...draft.reserves]) expect(full.players[id].gp).toBeGreaterThanOrEqual(SEASON_DRAFT_GAMES);
  });
  it('puts a reserve on a hero whose games are spent, and moves nobody else', () => {
    const star = draft.slots.wizard;
    const spent = new Set(openGames(full, week, star).map((g) => `${star}:${g}`));
    const c = coverHeroes(full, week.index, draft.slots, draft.reserves, spent);
    expect(draft.reserves).toContain(c.slots.wizard);
    expect({ ...c.slots, wizard: star }).toEqual(draft.slots);
    expect([...c.reserves].sort()).toEqual([...draft.reserves.filter((id) => id !== c.slots.wizard), star].sort());
  });
  it('leaves the hero’s own player on when no reserve has a game', () => {
    const all = [...Object.values(draft.slots), ...draft.reserves];
    const spent = new Set(all.flatMap((id) => openGames(full, week, id).map((g) => `${id}:${g}`)));
    expect(coverHeroes(full, week.index, draft.slots, draft.reserves, spent)).toEqual({ slots: draft.slots, reserves: draft.reserves });
  });
});
