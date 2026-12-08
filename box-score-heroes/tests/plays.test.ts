// Building and calling plays: the rules a play must follow, when a hero can't run it, and how many targets a move picks.
// These are rules, not tuning: no number here should move when the game is rebalanced.
import { describe, expect, it } from 'vitest';
import { CLASSES, CLASS_INFO, MOVE, MOVES, REFERENCE_PLAYS, TEMPLATES, type Cls, type Move, type Play } from '../src/content';
import { emptyCarry, maxPicks, newGame, playAvailable, validatePlay, type Game } from '../src/engine';
import { FIXED_WEEK } from '../src/week';

const enablerOf = (c: Cls) => MOVES.find((m) => m.cls === c && m.kind === 'enabler')!;
const finisherOf = (c: Cls) => MOVES.find((m) => m.cls === c && m.kind === 'finisher')!;
const step = (m: Move) => ({ cls: m.cls, move: m.id });
const [a, b, c, d, e] = CLASSES;

describe('validatePlay', () => {
  it('every class has an enabler and a finisher (the tests below build from them)', () => {
    for (const cls of CLASSES) {
      expect(enablerOf(cls), cls).toBeDefined();
      expect(finisherOf(cls), cls).toBeDefined();
    }
  });

  it.each([...TEMPLATES, ...REFERENCE_PLAYS].map((p) => [p.name, p] as const))('the bundled play %s is legal', (_name, p) => {
    expect(validatePlay(p.steps)).toEqual([]);
  });

  it('accepts 2, 3 and 4 steps ending in a finisher', () => {
    expect(validatePlay([step(enablerOf(a)), step(finisherOf(b))])).toEqual([]);
    expect(validatePlay([step(enablerOf(a)), step(enablerOf(b)), step(finisherOf(c))])).toEqual([]);
    expect(validatePlay([step(enablerOf(a)), step(enablerOf(b)), step(enablerOf(c)), step(finisherOf(d))])).toEqual([]);
  });

  it('refuses fewer than 2 or more than 4 steps', () => {
    expect(validatePlay([step(finisherOf(a))])).toContain('A play has 2 to 4 steps.');
    expect(validatePlay([step(enablerOf(a)), step(enablerOf(b)), step(enablerOf(c)), step(enablerOf(d)), step(finisherOf(e))])).toContain(
      'A play has 2 to 4 steps.',
    );
  });

  it('refuses a move the hero doesn’t have', () => {
    expect(validatePlay([{ cls: a, move: enablerOf(b).id }, step(finisherOf(c))])).toContain('Step 1: pick a move for this hero.');
    expect(validatePlay([{ cls: a, move: 'no-such-move' }, step(finisherOf(c))])).toContain('Step 1: pick a move for this hero.');
  });

  it('puts the finisher last, and only there', () => {
    expect(validatePlay([step(finisherOf(a)), step(finisherOf(b))])).toContain('Step 1: finishers go last.');
    expect(validatePlay([step(enablerOf(a)), step(enablerOf(b))])).toContain('The last step must be a finisher.');
  });

  it('lets each hero take part once', () => {
    expect(validatePlay([step(enablerOf(a)), step(finisherOf(a))])).toContain(`${CLASS_INFO[a].name} can only take part once.`);
  });
});

describe('playAvailable', () => {
  /** A fresh game with every hero ready: in the game, with touches and both specials earned. */
  function ready(): Game {
    const g = newGame(FIXED_WEEK);
    for (const cls of CLASSES)
      Object.assign(g.heroes[cls], { benched: 0, hp: Math.max(1, g.heroes[cls].hp), touches: 5, swallowed: false, dd: true, td: true, usedSpecial: [] });
    return g;
  }
  const play: Play = { id: 'p', name: 'P', steps: [step(enablerOf(a)), step(finisherOf(b))], tags: [] };

  it('runs with every hero ready', () => {
    expect(playAvailable(ready(), play)).toEqual({ ok: true });
  });

  it.each([
    ['benched', { benched: 1 }, 'is on the bench'],
    ['out of HP', { hp: 0 }, 'is on the bench'],
    ['swallowed', { swallowed: true }, 'is inside the Gorger'],
    ['out of touches', { touches: 0 }, 'is out of touches'],
  ])('not when a hero in it is %s', (_name, change, why) => {
    const g = ready();
    Object.assign(g.heroes[b], change);
    const r = playAvailable(g, play);
    expect(r.ok).toBe(false);
    expect(r.why).toContain(why);
  });

  it('ignores the state of heroes not in the play', () => {
    const g = ready();
    Object.assign(g.heroes[c], { benched: 1, touches: 0 });
    expect(playAvailable(g, play).ok).toBe(true);
  });

  describe.each([
    ['signature', 'dd', 'needs a double-double'],
    ['legendary', 'td', 'needs a triple-double'],
  ] as const)('a %s move', (kind, earned, why) => {
    const m = MOVES.find((x) => x.kind === kind)!;
    const other = CLASSES.find((x) => x !== m.cls)!;
    const special: Play = { id: 's', name: 'S', steps: [step(enablerOf(other)), step(m)], tags: [] };

    it('runs once earned', () => {
      expect(playAvailable(ready(), special).ok).toBe(true);
    });

    it('needs its stat line first', () => {
      const g = ready();
      g.heroes[m.cls][earned] = false;
      expect(playAvailable(g, special)).toEqual({ ok: false, why: `${m.name} ${why}` });
    });

    it('runs once a game', () => {
      const g = ready();
      g.heroes[m.cls].usedSpecial = [m.id];
      expect(playAvailable(g, special)).toEqual({ ok: false, why: `${m.name} is used` });
    });
  });
});

describe('maxPicks', () => {
  const split = { ...emptyCarry(), split: true };
  const picks = (id: string) => [maxPicks(MOVE[id], emptyCarry()), maxPicks(MOVE[id], split)];

  it('a single-target finisher picks one, two with Split', () => {
    expect(picks('backstab')).toEqual([1, 2]);
  });

  it('a multi-target finisher picks up to its count, one more with Split', () => {
    expect(picks('fireball')).toEqual([3, 4]);
  });

  it('Split only widens finishers', () => {
    expect(picks('provoke')).toEqual([1, 1]);
  });

  it('a move that hits everyone, or no one, picks no one', () => {
    expect(picks('volley')).toEqual([0, 0]);
    expect(picks('screen')).toEqual([0, 0]);
  });
});
