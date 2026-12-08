import { onField, type Game } from './engine';
import { encounterUI } from './encounters/ui';

/*
 * First-sight cards (Dec 5, teaching phase 2): the first time a player meets a mechanic mid-game, a card says what it is
 * and what to do about it. Each shows once per player (`Saved.seen`); "No more of these" turns them all off. They wait
 * while the Practice game's coach is talking and while a wave banner is up, and never show on the first possession (the
 * plan screen's scouting report covers the start). The first card whose test passes is the one shown.
 */
export interface First {
  id: string;
  title: string;
  when: (g: Game) => boolean;
  text: (g: Game) => string;
}

/** The enemy of this kind on the floor, if any. */
export const onKind = (g: Game, kind: string) => onField(g).find((e) => e.kind === kind);

/** The cards for every encounter; each encounter's own are in its ui.tsx (`firsts`), checked after these. */
export const FIRSTS: First[] = [
  {
    id: 'hero-down',
    title: '🚑 A hero is down',
    when: (g) => Object.values(g.heroes).some((h) => !h.out && h.benched > 0),
    text: () =>
      'The horde scored 4 for the takedown, and the hero sits out the next 3 possessions (everyone is back at halftime). The hero with 🎯 on their chip is the horde’s target: a Taunt sends the strike to the Warrior, and more heroes on defense means a better chance to stop it.',
  },
  {
    id: 'touches-out',
    title: '🏀 Out of touches',
    when: (g) => Object.values(g.heroes).some((h) => !h.out && h.touches === 0),
    text: () =>
      'Every play a hero is in uses one of their touches, set by how much the real player had the ball this week. Out of touches, a hero can only defend. Spread the ball, and save a scarce hero for the plays only they can make.',
  },
];

/** The card to show now: the first unseen one whose test passes. */
export function nextFirst(g: Game, seen: string[]): First | null {
  if (g.phase !== 'party' || g.possession === 0) return null;
  return [...FIRSTS, ...(encounterUI(g.encounter)?.firsts ?? [])].find((f) => !seen.includes(f.id) && f.when(g)) ?? null;
}
