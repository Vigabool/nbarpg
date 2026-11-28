import { describe, expect, it } from 'vitest';
import { newGame, type SaveGame } from '../src/app/game';
import { afterEncounter, canRevisit, skipsHeroes, withSmartPicks } from '../src/app/setupFlow';
import { CLASSES } from '../src/rules';
import { boxLine, season } from './helpers';

// Players 1–5 (team AAA) play twice this week; player 6 (team DDD) doesn't play at all.
const aaa = (g: number) => CLASSES.map((_, i) => boxLine(i + 1, 'AAA', { pts: 10 + g * i, dreb: 5 + g, ast: 3, stl: 1, fg3m: g }));
const bbb = [101, 102, 103].map((id) => boxLine(id, 'BBB', { pts: 12, dreb: 6 }));
const ccc = [201, 202, 203].map((id) => boxLine(id, 'CCC', { pts: 9, dreb: 4 }));
const data = season([
  { id: 'g1', date: '2025-10-21', home: 'AAA', away: 'BBB', lines: [...aaa(1), ...bbb] },
  { id: 'g2', date: '2025-10-23', home: 'AAA', away: 'CCC', lines: [...aaa(2), ...ccc] },
]);
data.players[6] = { id: 6, name: 'P6', team: 'DDD', gp: 1, avg: data.players[1].avg };

const ready = (over: Partial<SaveGame> = {}): SaveGame => ({
  ...newGame('test', 1),
  roster: [1, 2, 3, 4, 5],
  assignments: Object.fromEntries(CLASSES.map((c, i) => [c, i + 1])),
  phase: 'encounter',
  ...over,
});

describe('setup flow', () => {
  it('skips Heroes before the first battle when every hero has a game', () => {
    expect(skipsHeroes(ready(), data)).toBe(true);
    const next = afterEncounter(ready(), data);
    expect(next.phase).toBe('select');
    // And the Games screen opens with a game picked for everyone.
    for (const c of CLASSES) expect(['g1', 'g2']).toContain(next.gamePicks[c]);
  });

  it('shows Heroes when a hero would sit out, or after the first battle (the Armory lives there)', () => {
    const sitsOut = ready({ assignments: { ...ready().assignments, wizard: 6 } });
    expect(afterEncounter(sitsOut, data).phase).toBe('assign');
    const later = ready({ history: [{ weekIndex: 0, outcome: 'won', rounds: 5, rewards: {} as never }] });
    expect(afterEncounter(later, data).phase).toBe('assign');
  });

  it('keeps games the player already picked', () => {
    const g = withSmartPicks(ready({ gamePicks: { warrior: 'g1' } }), data);
    expect(g.gamePicks.warrior).toBe('g1');
    expect(Object.keys(g.gamePicks)).toHaveLength(5);
  });

  it('reopens done steps only, and the roster only before the first battle', () => {
    const atGames = ready({ phase: 'select' });
    expect(canRevisit(atGames, 'encounter')).toBe(true);
    expect(canRevisit(atGames, 'roster')).toBe(true);
    expect(canRevisit(atGames, 'select')).toBe(false);
    expect(canRevisit(ready({ phase: 'encounter' }), 'assign')).toBe(false);
    const later = { ...atGames, history: [{ weekIndex: 0, outcome: 'won' as const, rounds: 5, rewards: {} as never }] };
    expect(canRevisit(later, 'roster')).toBe(false);
  });
});
