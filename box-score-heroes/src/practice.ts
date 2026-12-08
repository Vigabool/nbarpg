// The Practice game's setup, shared by the app and the reference run (scripts/reference.ts).
import type { Tuning } from './engine';

/**
 * The Practice game (Dec 5): the sample week's Goblin Raid on Normal with its later layers switched off, so a first game
 * teaches the core loop: one Sapper, no Wolf Riders, Bugbear Brute or Firebomber, no hunt. The Chieftain stays out of
 * reach until he's called as the finisher, as in the full siege. See the handoff for its margins.
 */
export const PRACTICE_TUNING: Partial<Tuning> = { sappers: 1, wolfRiders: 0, brute: 0, firebomber: 0, huntStar: 0 };
/**
 * The Practice game's dice are fixed, so the coach's walkthrough plays out the same every time (Dec 6). The walkthrough's
 * numbers (P1 2–4, P2 11–10 with the Warrior's Dodge stop, P3 25–13) are checked by `npm run check:game`.
 */
export const PRACTICE_SALT = 0;
