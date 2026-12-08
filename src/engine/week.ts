import type { SeasonData, Week } from '../data/types';

/** Games a player appeared in during a week. */
export function playerGamesInWeek(data: SeasonData, week: Week, playerId: number): string[] {
  return week.gameIds.filter((gid) => data.games[gid].lines.some((l) => l.playerId === playerId));
}
