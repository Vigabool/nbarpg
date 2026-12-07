// Building the week from the setup's choices, in every encounter.
import { describe, expect, it } from 'vitest';
import { ENCOUNTERS, TIERS, encounterHorde, type Tier } from '../src/content';
import { newGame } from '../src/engine';
import { buildWeek } from '../src/setup/buildWeek';
import { setWeek } from '../src/week';
import { boxLine, season } from '../../../tests/helpers';

// One game: the party's Warrior (player 1) on AAA against BBB, whose five players become the horde.
const data = season(
  [
    {
      id: 'g1',
      date: '2025-10-21',
      home: 'AAA',
      away: 'BBB',
      lines: [
        boxLine(1, 'AAA', { pts: 12, dreb: 9 }),
        boxLine(101, 'BBB', { pts: 30, fgm: 11, fga: 20, ast: 3 }),
        boxLine(102, 'BBB', { pts: 18, fgm: 7, fga: 16, dreb: 12 }),
        boxLine(103, 'BBB', { pts: 10, fgm: 4, fga: 9, ast: 9 }),
        boxLine(104, 'BBB', { pts: 8, fgm: 3, fga: 8, stl: 3 }),
        boxLine(105, 'BBB', { pts: 6, fgm: 2, fga: 6 }),
      ],
    },
  ],
  { 1: 'Our Warrior', 101: 'Their Scorer' },
);

describe.each(ENCOUNTERS)('a week in %s', (encounter) => {
  // Only the Warrior has a game: the other four heroes sit out.
  const week = buildWeek(data, 1, { warrior: 1 }, { warrior: 'g1' }, encounter);

  it('brings a Champion for every role and a boss, with stand-ins for the heroes who sit out', () => {
    expect(week.champions).toHaveLength(6);
    expect(week.champions.filter((c) => c.boss)).toHaveLength(1);
    const standIns = week.champions.filter((c) => !c.player);
    expect(standIns).toHaveLength(4);
    for (const c of standIns) expect(c.tier).toBe('average');
    expect(week.heroes.filter((h) => h.out)).toHaveLength(4);
  });

  it('starts a game', () => {
    setWeek(week);
    const g = newGame();
    expect(g.encounter).toBe(encounter);
    expect(g.enemies.filter((e) => e.champ).length).toBeGreaterThanOrEqual(6);
  });
});

describe('the boss', () => {
  it.each(ENCOUNTERS)('in %s is its own boss, at the best opposing performance’s tier', (encounter) => {
    const week = buildWeek(data, 1, { warrior: 1 }, { warrior: 'g1' }, encounter);
    const boss = week.champions.find((c) => c.boss)!;
    const spec = encounterHorde(encounter).boss;
    expect(boss.kind).toBe(spec.kind);
    expect(boss.player).toBe('Their Scorer');
    expect(boss.hp).toBe(spec.hp[TIERS.indexOf(boss.tier as Tier)]);
  });
});
