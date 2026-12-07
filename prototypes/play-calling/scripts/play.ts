/**
 * The scripts' one play-a-game loop: from a new game to the final, the halftime adjustment at the half and a call
 * every possession. The bots (bots.ts), the simulators (sim.ts), the reference run (reference.ts), the random play
 * (random-play.ts) and the rule checks (tests/rules.test.ts) all play their games through it, each with its own call.
 *
 * It imports only the engine (and a type from content), so random-play.ts --base can copy it into an older commit.
 */
import type { Play } from '../src/content';
import { halftimeAdjustment, startSecondHalf, type Adjustment, type Frame, type Game } from '../src/engine';

/** What one possession leaves: the next game and its frames. A call may add more (the play it ran, the words). */
export interface Possession {
  game: Game;
  frames: Frame[];
}

export interface PlayOutHooks<P extends Possession> {
  /** After the halftime adjustment: the adjustment and the game it left. */
  halftime?: (adjustment: Adjustment, after: Game) => void;
  /** After each possession: what the call returned, and the game before it. */
  possession?: (r: P, before: Game) => void;
}

/**
 * Plays `g` to the final. `book` is the playbook the horde's halftime adjustment reads; `call` plays one possession.
 * Throws if the game runs past `limit` possessions (a game that never ends).
 */
export function playOut<P extends Possession>(g: Game, book: Play[], call: (g: Game) => P, on: PlayOutHooks<P> = {}, limit = 60): Game {
  let steps = 0;
  while (g.phase !== 'final') {
    if (++steps > limit) throw new Error('the game did not end');
    if (g.phase === 'halftime') {
      const adjustment = halftimeAdjustment(g, book);
      g = startSecondHalf(g, adjustment);
      on.halftime?.(adjustment, g);
      continue;
    }
    const before = g;
    const r = call(g);
    g = r.game;
    on.possession?.(r, before);
  }
  return g;
}
