// Rules that hold whatever the tuning: random rosters, a random tuning, random dice and random calls (the random
// play's, scripts/random-calls.ts), in every encounter on both difficulties. No number here should move when the game
// is rebalanced. The random play (npm run check:random) plays more games, but checks only that they end without a crash.
import { describe, expect, it } from 'vitest';
import { ENCOUNTERS, planPlay, suggestedPlaybook, type Play } from '../src/content';
import { autoDefense, newGame, onField, playAvailable, runPossession, type Difficulty, type Frame, type Game } from '../src/engine';
import { buildWeek } from '../src/setup/buildWeek';
import { setWeek } from '../src/week';
import { playOut } from '../scripts/play';
import { pick, randomCall, randomTuning, rng, type Rand } from '../scripts/random-calls';
import { CLASSES } from '../../../src/rules';
import { boxLine, season } from '../../../tests/helpers';

const between = (r: Rand, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));

/** A box score line for one player, from the dice: anything from a quiet night to a big one. */
function randomLine(r: Rand, id: number, team: string) {
  const fga = between(r, 2, 26);
  const fgm = between(r, 0, fga);
  const fg3m = between(r, 0, Math.min(fgm, 8));
  const fta = between(r, 0, 12);
  const ftm = between(r, 0, fta);
  return boxLine(id, team, {
    min: between(r, 12, 42),
    pts: 2 * fgm + fg3m + ftm,
    fga,
    fgm,
    fg3m,
    fta,
    ftm,
    oreb: between(r, 0, 5),
    dreb: between(r, 0, 12),
    ast: between(r, 0, 13),
    stl: between(r, 0, 4),
    blk: between(r, 0, 4),
    tov: between(r, 0, 6),
  });
}

/** A week from the dice: the five heroes (players 1–5) on one team, against five players who become the horde. */
function randomWeek(r: Rand, encounter: string) {
  const lines = [...CLASSES.map((_, i) => randomLine(r, i + 1, 'AAA')), ...[101, 102, 103, 104, 105].map((id) => randomLine(r, id, 'BBB'))];
  const data = season([{ id: 'g1', date: '2025-10-21', home: 'AAA', away: 'BBB', lines }]);
  const slots = Object.fromEntries(CLASSES.map((c, i) => [c, i + 1]));
  const picks = Object.fromEntries(CLASSES.map((c) => [c, 'g1']));
  return buildWeek(data, 1, slots, picks, encounter);
}

interface Check {
  game: Game;
  frames: Frame[][];
  problems: string[];
}

/**
 * One game from `seed`, played to the final with random calls, checking as it goes: no HP below 0 and no score going
 * down at any beat, and the game a call (or a preview) starts from is left as it was.
 */
function play(encounter: string, difficulty: Difficulty, seed: number): Check {
  const r = rng(seed);
  setWeek(randomWeek(r, encounter));
  const book: Play[] = suggestedPlaybook(encounter).map((id) => planPlay(id)!);
  const problems: string[] = [];
  const frames: Frame[][] = [];
  let last = { party: 0, horde: 0 };
  const look = (g: Game, where: string) => {
    for (const h of Object.values(g.heroes)) if (!(h.hp >= 0)) problems.push(`${where}: the ${h.cls} at ${h.hp} HP`);
    for (const e of g.enemies) if (!(e.hp >= 0)) problems.push(`${where}: ${e.name} at ${e.hp} HP`);
    if (g.score.party < last.party || g.score.horde < last.horde)
      problems.push(`${where}: the score went from ${last.party}-${last.horde} to ${g.score.party}-${g.score.horde}`);
    last = { ...g.score };
  };
  const call = (g: Game) => {
    const before = JSON.stringify(g);
    // A preview, as the builder shows one: a play from the book on a random target.
    const ready = book.filter((p) => playAvailable(g, p).ok);
    if (ready.length && onField(g).length) {
      const p = pick(r, ready);
      runPossession(g, p, pick(r, onField(g)).id, autoDefense(g, new Set(p.steps.map((s) => s.cls))), { preview: true });
      if (JSON.stringify(g) !== before) problems.push(`P${g.possession + 1}: a preview changed the game`);
    }
    const res = randomCall(r, g, book);
    if (JSON.stringify(g) !== before) problems.push(`P${g.possession + 1}: the call changed the game it started from`);
    return res;
  };
  const game = playOut(newGame(randomTuning(r), difficulty, Math.floor(r() * 0x100000000)), book, call, {
    halftime: (_, g) => look(g, 'halftime'),
    possession: (res, before) => {
      frames.push(res.frames);
      res.frames.forEach((f, i) => look(f.game, `P${before.possession + 1} beat ${i + 1}`));
      look(res.game, `after P${before.possession + 1}`);
    },
  });
  return { game, frames, problems };
}

const SEEDS = [1, 2, 3, 4];
const cases = ENCOUNTERS.flatMap((enc) => (['normal', 'hard'] as const).flatMap((d) => SEEDS.map((s) => [enc, d, s] as const)));

describe('the rules hold on random rosters, tunings, dice and calls', () => {
  it.each(cases)('%s, %s, seed %i', (enc, d, seed) => {
    const salt = seed * 7919 + ENCOUNTERS.indexOf(enc) * 31 + (d === 'hard' ? 1 : 0);
    const { game, frames, problems } = play(enc, d, salt);
    // Every game ends (playOut throws past 60 possessions), with possessions played.
    expect(game.phase).toBe('final');
    expect(frames.length).toBeGreaterThan(0);
    // HP never below 0, the score only goes up, and neither a call nor a preview changes the game it starts from.
    expect(problems).toEqual([]);
  });

  it.each(ENCOUNTERS)('the same seed gives the same game (%s)', (enc) => {
    const a = play(enc, 'hard', 42);
    const b = play(enc, 'hard', 42);
    expect(JSON.stringify(b.game)).toBe(JSON.stringify(a.game));
    expect(b.frames.map((p) => p.map((f) => f.text))).toEqual(a.frames.map((p) => p.map((f) => f.text)));
  });
});
