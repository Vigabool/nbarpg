import { emptyStatLine } from '../src/data/build';
import type { BoxLine, SeasonData, StatLine } from '../src/data/types';

export function stats(partial: Partial<StatLine> = {}): StatLine {
  const s = { ...emptyStatLine(), min: 30, ...partial };
  if (partial.reb === undefined) s.reb = s.oreb + s.dreb;
  return s;
}

export function boxLine(playerId: number, team: string, partial: Partial<StatLine> = {}): BoxLine {
  return { playerId, team, ...stats(partial) };
}

export function season(games: { id: string; date: string; home: string; away: string; lines: BoxLine[] }[], names: Record<number, string> = {}): SeasonData {
  const players: SeasonData['players'] = {};
  for (const g of games)
    for (const l of g.lines) players[l.playerId] ??= { id: l.playerId, name: names[l.playerId] ?? `P${l.playerId}`, team: l.team, gp: 1, avg: stats() };
  return {
    season: 'test',
    source: 'test',
    generatedAt: '',
    synthetic: true,
    weeks: [{ index: 1, start: '2025-10-20', end: '2025-10-26', gameIds: games.map((g) => g.id) }],
    games: Object.fromEntries(games.map((g) => [g.id, g])),
    players,
  };
}
