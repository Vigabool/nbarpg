/**
 * The simulators' bots, in one place: how a bot plays a whole game. books.ts, the report card (report.ts) and the
 * player-bot calibration (calibrate-player.ts) use it; auto-select.ts and trace.ts too, and the reference run's smart and builder
 * bots make their calls with `smartCall` and `builderCall`. Every loop is play.ts's `playOut`.
 *
 * - smart: the four-play book, the best (play, target) by `project` (one turn ahead), an Iso when the book runs dry,
 *   else hold. Automatic defense. **The tuning reference** (the handoff's "Tuning method").
 * - builder: Coach's Call (`buildCall`): designs each play from the heroes' moves, seeded with the library (or the book).
 * - player: the builder, played like a person: a narrower search, and one of its best few plays picked at random,
 *   weighted by how good each looks (`PLAYER` below; calibrated on the user's playtests by calibrate-player.ts).
 *
 * Games run `quietly`: the frames hold the live game instead of a copy at every beat, since nobody reads them here.
 */
import { TEMPLATES, type BotPath, type Play } from '../src/content';
import {
  DEFAULT_TUNING,
  activeHeroes,
  autoDefense,
  bestCall,
  buildCall,
  holdPossession,
  isoPlay,
  newGame,
  playAvailable,
  quietly,
  runPossession,
  type BuildStyle,
  type Difficulty,
  type Game,
  type Tuning,
} from '../src/engine';
import { playOut, type Possession } from './play';
import type { WeekData } from '../src/week';

export type BotKind = 'smart' | 'builder' | 'player';

/**
 * The player bot's style: about a skilled player's level. Fitted by calibrate-player.ts (Dec 7, 2026; the sample week,
 * Hard, 12 seeds) to the user's lead of about 15 over the smart bot: it led by +21 (Goblin Raid), +15 (Crypt) and +10
 * (Dragon's Lair), RMS 4.5 (the full builder: +37, +25, +12). PLAYER='{"build":0.75}' tries another.
 */
export const PLAYER: PlayerStyle = { beam: 2, temperature: 5, choices: 6, build: 0.5, ...JSON.parse(process.env.PLAYER ?? '{}') };

/**
 * How the player bot plays: the builder's search (`beam`, `temperature`, `choices`: BuildStyle in the engine), and
 * `build`: the share of possessions it builds a play (0–1); otherwise it calls the best play from its book, as the
 * smart bot does. A player who builds on the fly only now and then sits between the two bots.
 */
export interface PlayerStyle extends Omit<BuildStyle, 'random'> {
  build?: number;
}

export interface BotSpec {
  kind: BotKind;
  /** The four-play book (the smart bot's plays; the halftime adjustment reads it for every bot). */
  book: Play[];
  path?: BotPath;
  /** builder and player: seed the search with the book instead of the whole library. */
  seedWithBook?: boolean;
  style?: PlayerStyle;
}

/** What a finished game leaves besides the game itself. */
export interface Played {
  game: Game;
  /** The possession the Goblin Raid's army routed on (0: it didn't). */
  routedOn: number;
  /** The score at halftime. */
  half: { party: number; horde: number };
}

/** The bot kind from the environment: BOTKIND=smart|builder|player (BUILDER=1 and PLAYER_BOT=1 still work). */
export function botKindFromEnv(): BotKind {
  const k = process.env.BOTKIND ?? (process.env.BUILDER ? 'builder' : process.env.PLAYER_BOT ? 'player' : 'smart');
  if (k !== 'smart' && k !== 'builder' && k !== 'player') throw new Error(`BOTKIND=${k}: smart, builder or player`);
  return k;
}

/** The tuning from TUNE (JSON) over the defaults. */
export function tuningFromEnv(env: string | undefined = process.env.TUNE): Tuning {
  return { ...DEFAULT_TUNING, ...JSON.parse(env ?? '{}') };
}

/** A small seeded random (mulberry32), apart from the game's dice. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

/** What a bot's call leaves: the possession, the play it ran (null: it held the ball) and its target. */
export interface BotCall extends Possession {
  play: Play | null;
  targetId?: string;
}

const hold = (g: Game): BotCall => ({ ...holdPossession(g, autoDefense(g, new Set())), play: null });
const run = (g: Game, play: Play, targetId: string): BotCall => ({
  ...runPossession(g, play, targetId, autoDefense(g, new Set(play.steps.map((s) => s.cls)))),
  play,
  targetId,
});

/** The smart bot's call: the book's best (play, target), an Iso when the book runs dry, else hold. */
export function smartCall(g: Game, book: Play[], path?: BotPath): BotCall {
  let pool = book.filter((p) => playAvailable(g, p).ok);
  if (!pool.length)
    pool = activeHeroes(g)
      .map((h) => isoPlay(h.cls))
      .filter((p) => playAvailable(g, p).ok);
  const best = pool.length ? bestCall(g, pool, path) : null;
  return best
    ? run(
        g,
        pool.find((p) => p.id === best.playId)!,
        best.targetId,
      )
    : hold(g);
}

/** The builder's call (Coach's Call): a play designed from the heroes' moves, its search seeded with `seeds`; else hold. */
export function builderCall(g: Game, seeds: Play[], path?: BotPath, style?: BuildStyle): BotCall {
  const b = buildCall(g, seeds, path, style);
  return b ? run(g, b.play, b.targetId) : hold(g);
}

/** One game of `week`, start to final, by the bot `spec`. `salt` picks the dice (0: the game's own, as the reference run). */
export function playGame(spec: BotSpec, week: WeekData, difficulty: Difficulty, salt = 0, tuning: Tuning = tuningFromEnv()): Played {
  return quietly(() => {
    let routedOn = 0;
    const random = rng(salt ^ (difficulty === 'hard' ? 0x5bd1e995 : 0x27d4eb2f));
    const style: PlayerStyle & BuildStyle = spec.kind === 'player' ? { ...PLAYER, ...spec.style, random } : { ...spec.style };
    const build = spec.kind === 'smart' ? 0 : spec.kind === 'builder' ? 1 : (style.build ?? 1);
    const routed = (g: Game) => {
      if (!routedOn && g.siege?.routed) routedOn = g.possession;
    };
    // The builder always builds; the player bot builds on `build` of its possessions (its own dice decide which).
    const call = (g: Game) =>
      build >= 1 || (build > 0 && random() < build)
        ? builderCall(g, spec.seedWithBook ? spec.book : TEMPLATES, spec.path, style)
        : smartCall(g, spec.book, spec.path);
    let half = { party: 0, horde: 0 };
    const game = playOut(newGame(week, tuning, difficulty, salt), spec.book, call, {
      halftime: (_, g) => {
        routed(g);
        half = { party: g.score.party, horde: g.score.horde };
      },
      possession: (r) => routed(r.game),
    });
    return { game, routedOn, half };
  });
}
