// The class panel's tables add up the way the game does.
import { describe, expect, it } from 'vitest';
import type { StatLine } from '../../src/data/types';
import { DEFENSE_WEIGHTS, TOUCH_WEIGHTS, total } from '../src/setup/ClassPower';
import { defRating, trueUsage } from '../src/setup/buildWeek';

const line = { min: 30, pts: 20, reb: 11, ast: 7, stl: 2, blk: 1, tov: 3, fgm: 8, fga: 17, fg3m: 2, fg3a: 5, ftm: 2, fta: 5, oreb: 4, dreb: 7 } as StatLine;

describe('how a class is powered', () => {
  it('scores Defense and Touches with the weights the game uses', () => {
    const l = line as unknown as Record<string, number>;
    expect(total(DEFENSE_WEIGHTS, l)).toBe(defRating(line));
    expect(total(TOUCH_WEIGHTS, l)).toBeCloseTo(trueUsage(line));
  });
});
