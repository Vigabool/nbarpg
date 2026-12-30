/**
 * How a hero's real box score becomes its power: which stats set each class's Offense tier, what sets Defense, and
 * where touches come from. The hero pop-up and the setup screens show it, so a player can see why their guy is Good.
 * The weights come from the rules (src/rules/classes.json, buildWeek's defRating and trueUsage), so the words follow them.
 */
import classes from '../../src/rules/classes.json';
import { defRating, trueUsage } from './setup/buildWeek';
import type { WeekLine } from './week';

/** The rules take a full stat line; a week's line has every stat they read. */
const full = (l: WeekLine) => l as unknown as Parameters<typeof defRating>[0];

type Cls = 'warrior' | 'cleric' | 'rogue' | 'wizard' | 'ranger';

/** What each class is rated on, in plain words. */
export const OFFENSE_STAT: Record<Cls, string> = {
  warrior: 'rebounds and blocks',
  cleric: 'assists',
  rogue: 'steals and free throws',
  wizard: 'threes made',
  ranger: 'points',
};

const ABBR: Record<string, string> = { pts: 'pts', fg3m: '3PM', ast: 'ast', stl: 'stl', ftm: 'FTM', dreb: 'dreb', oreb: 'oreb', blk: 'blk' };

/** A class's Offense rating: each stat and what it's worth. */
export const classRating = (cls: Cls) => (classes as Record<string, { rating: Record<string, number> }>)[cls].rating;

/** The stats in a class's Offense rating (for highlighting them in the stat line). */
export const offenseKeys = (cls: Cls): string[] => Object.keys(classRating(cls));

/** "4 3PM", or "6 dreb + 2×3 oreb + 3×1 blk = 21" when the rating weighs several stats. */
export function offenseSum(cls: Cls, l: WeekLine): string {
  const f = classRating(cls);
  const parts = Object.entries(f).map(([k, w]) => {
    const v = (l as unknown as Record<string, number>)[k] ?? 0;
    return `${w === 1 ? '' : `${w}×`}${v} ${ABBR[k] ?? k}`;
  });
  if (parts.length === 1) return parts[0];
  const total = Object.entries(f).reduce((s, [k, w]) => s + ((l as unknown as Record<string, number>)[k] ?? 0) * w, 0);
  return `${parts.join(' + ')} = ${total}`;
}

const STAT_WORDS: Record<string, string> = {
  pts: 'Points',
  fg3m: 'Threes made',
  ast: 'Assists',
  stl: 'Steals',
  ftm: 'Free throws made',
  dreb: 'Defensive rebounds',
  oreb: 'Offensive rebounds',
  blk: 'Blocks',
};

/** The Offense math in words, one row per stat: [“Offensive rebounds, 2 each”, “5 × 2 = 10”], then the total. */
export function offenseRows(cls: Cls, l: WeekLine): { rows: [string, string][]; total: number } {
  const f = classRating(cls);
  const val = (k: string) => (l as unknown as Record<string, number>)[k] ?? 0;
  const rows = Object.entries(f).map(([k, w]): [string, string] => [
    `${STAT_WORDS[k] ?? k}${w === 1 ? '' : `, ${w} each`}`,
    w === 1 ? `${val(k)}` : `${val(k)} × ${w} = ${val(k) * w}`,
  ]);
  return { rows, total: Object.entries(f).reduce((n, [k, w]) => n + val(k) * w, 0) };
}

/** "3×2 stl + 3×1 blk + 6 dreb = 15". */
export const defenseSum = (l: WeekLine): string => `3×${l.stl} stl + 3×${l.blk} blk + ${l.dreb} dreb = ${defRating(full(l))}`;

/** "21 FGA, 8 FTA, 5 ast, 2 tov": the plays the player ran, which set the touches. */
export const usageSum = (l: WeekLine): string => `${l.fga} FGA, ${l.fta} FTA, ${l.ast} ast, ${l.tov} tov (usage ${Math.round(trueUsage(full(l)) * 10) / 10})`;
