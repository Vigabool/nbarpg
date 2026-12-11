// What a visit starts with from localStorage: an old, partial or broken save must load, and stale parts fall back to the
// defaults rather than reaching the game.
import { createHash } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_ENCOUNTER, DEFAULT_PLAYBOOK, ENCOUNTERS, TEMPLATES, suggestedPlaybook, type Play } from '../src/content';
import { DEFAULT_TUNING } from '../src/engine';
import { SAVE_VERSION, SIMPLE_GAMES, TUNING_VERSION, bookFor, load, migrate, restore, store, type Saved } from '../src/save';

/** A stand-in for the browser's localStorage, holding one raw value. */
function storage(raw: string | null, opts: { throws?: boolean } = {}) {
  const box = { raw };
  vi.stubGlobal('localStorage', {
    getItem: () => {
      if (opts.throws) throw new Error('storage is off');
      return box.raw;
    },
    setItem: (_k: string, v: string) => {
      if (opts.throws) throw new Error('storage is off');
      box.raw = v;
    },
  });
  return box;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

const t = TEMPLATES.map((p) => p.id);
const custom: Play = { id: 'mine', name: 'Mine', steps: TEMPLATES[0].steps, tags: [] };
const broken: Play = { id: 'gone', name: 'Gone', steps: [{ cls: 'warrior', move: 'a-move-that-was-removed' }], tags: [] };

describe('load and store', () => {
  it('reads back what it stored', () => {
    storage(null);
    store({ difficulty: 'hard', played: 4 });
    expect(load()).toEqual({ version: SAVE_VERSION, difficulty: 'hard', played: 4 });
  });

  it('stamps what it stores with the save version', () => {
    const box = storage(null);
    store({ played: 1 });
    expect(JSON.parse(box.raw!)).toEqual({ version: SAVE_VERSION, played: 1 });
  });

  it('keeps a newer build’s version when it stores that save again', () => {
    const box = storage(JSON.stringify({ version: SAVE_VERSION + 1, played: 3 }));
    store(load());
    expect(JSON.parse(box.raw!).version).toBe(SAVE_VERSION + 1);
    store({ version: undefined, played: 1 });
    expect(JSON.parse(box.raw!).version).toBe(SAVE_VERSION);
  });

  it('brings an old save up to date as it loads', () => {
    storage(JSON.stringify({ sampleEncounter: 'goblin-horde' }));
    expect(load()).toEqual({ version: SAVE_VERSION, sampleEncounter: 'goblin-raid' });
  });

  it('starts empty with nothing saved', () => {
    storage(null);
    expect(load()).toEqual({});
  });

  it.each([
    ['broken JSON', '{"difficulty": "ha'],
    ['null', 'null'],
    ['a number', '42'],
    ['a string', '"hello"'],
    ['an array', '[1, 2]'],
  ])('starts empty from %s', (_name, raw) => {
    storage(raw);
    expect(load()).toEqual({});
  });

  it('works without storage (blocked or full): load is empty and store does nothing', () => {
    storage(null, { throws: true });
    expect(load()).toEqual({});
    expect(() => store({ played: 1 })).not.toThrow();
  });
});

describe('restore', () => {
  it('gives a new player the defaults', () => {
    const r = restore({}, false);
    expect(r).toMatchObject({
      difficulty: 'normal',
      tuning: DEFAULT_TUNING,
      custom: [],
      active: DEFAULT_PLAYBOOK,
      books: {},
      sampleEncounter: DEFAULT_ENCOUNTER,
      played: 0,
      coachDone: false,
      seen: [],
      seenOff: false,
      detailed: false,
    });
    expect(r.simple).toBeUndefined();
  });

  it('keeps what a player chose', () => {
    const saved: Saved = {
      difficulty: 'hard',
      custom: [custom],
      active: [t[1], t[2], 'mine', t[0]],
      books: { [ENCOUNTERS[0]]: [t[0], t[1], t[2], t[3]] },
      callsClosed: true,
      planTucked: true,
      sampleEncounter: ENCOUNTERS[ENCOUNTERS.length - 1],
      played: 7,
      coachDone: true,
      seen: ['a'],
      seenOff: true,
      simple: false,
      detailed: true,
    };
    expect(restore(saved, false)).toMatchObject({ ...saved, custom: [custom] });
  });

  describe('tuning', () => {
    const tuned = { ...DEFAULT_TUNING, gateHp: DEFAULT_TUNING.gateHp + 11 };

    it('keeps tuning saved with the current defaults', () => {
      expect(restore({ tuning: tuned, tuningVersion: TUNING_VERSION }, false).tuning).toEqual(tuned);
    });

    it('drops tuning saved with older defaults (or none), so new defaults apply', () => {
      expect(restore({ tuning: tuned, tuningVersion: TUNING_VERSION - 1 }, false).tuning).toEqual(DEFAULT_TUNING);
      expect(restore({ tuning: tuned }, false).tuning).toEqual(DEFAULT_TUNING);
    });

    it('fills numbers a saved tuning lacks from the defaults', () => {
      const { gateHp: _, ...partial } = tuned;
      expect(restore({ tuning: partial as typeof tuned, tuningVersion: TUNING_VERSION }, false).tuning).toEqual(DEFAULT_TUNING);
    });

    it('ignores saved tuning on the friends’ site', () => {
      expect(restore({ tuning: tuned, tuningVersion: TUNING_VERSION }, true).tuning).toEqual(DEFAULT_TUNING);
    });
  });

  describe('plays', () => {
    it('drops a custom play whose move no longer exists', () => {
      expect(restore({ custom: [custom, broken] }, false).custom).toEqual([custom]);
    });

    it('falls back to the default playbook when a play in it is gone', () => {
      expect(restore({ custom: [broken], active: [t[0], t[1], t[2], 'gone'] }, false).active).toEqual(DEFAULT_PLAYBOOK);
      expect(restore({ active: [t[0], t[1], t[2], 'never-existed'] }, false).active).toEqual(DEFAULT_PLAYBOOK);
    });

    it('falls back to the default playbook unless it holds four plays', () => {
      expect(restore({ active: [t[0], t[1], t[2]] }, false).active).toEqual(DEFAULT_PLAYBOOK);
    });

    it('the default playbook is four suggested plays', () => {
      expect(DEFAULT_PLAYBOOK).toHaveLength(4);
      for (const id of DEFAULT_PLAYBOOK) expect(t).toContain(id);
    });
  });

  describe('games played (which board a player starts on)', () => {
    it('a new player starts at 0 and gets the Simple board', () => {
      expect(restore({}, false).played).toBe(0);
    });

    it('a save from before the counter belongs to someone who has played: the full board', () => {
      expect(restore({ difficulty: 'normal' }, false).played).toBe(SIMPLE_GAMES);
    });
  });
});

describe('bookFor', () => {
  const library = [...TEMPLATES, custom];

  it.each(ENCOUNTERS)('%s: starts on its suggested plays', (enc) => {
    expect(bookFor({}, enc, library)).toEqual(suggestedPlaybook(enc));
  });

  it('keeps a player’s own book for an encounter', () => {
    const book = [t[3], 'mine', t[1], t[0]];
    expect(bookFor({ [ENCOUNTERS[0]]: book }, ENCOUNTERS[0], library)).toEqual(book);
  });

  it('falls back to the suggested plays when a play in the book is gone', () => {
    const book = [t[3], 'gone', t[1], t[0]];
    expect(bookFor({ [ENCOUNTERS[0]]: book }, ENCOUNTERS[0], library)).toEqual(suggestedPlaybook(ENCOUNTERS[0]));
  });
});

describe('migrate', () => {
  it('stamps a save with no version (version 0) as current', () => {
    expect(migrate({ played: 2 }).version).toBe(SAVE_VERSION);
  });

  it('0 → 1: the Goblin Raid’s old id goblin-horde becomes goblin-raid (its book, the sample encounter, the setup)', () => {
    const book = [t[0], t[1], t[2], t[3]];
    const m = migrate({ books: { 'goblin-horde': book, crypt: book }, sampleEncounter: 'goblin-horde', setup: { weekIndex: 3, encounter: 'goblin-horde' } });
    expect(m.books).toEqual({ 'goblin-raid': book, crypt: book });
    expect(m.sampleEncounter).toBe('goblin-raid');
    expect(m.setup).toEqual({ weekIndex: 3, encounter: 'goblin-raid' });
  });

  it('0 → 1 keeps a book already saved under the new id', () => {
    const old = [t[0], t[1], t[2], t[3]];
    const now = [t[3], t[2], t[1], t[0]];
    expect(migrate({ books: { 'goblin-horde': old, 'goblin-raid': now } }).books?.['goblin-raid']).toEqual(now);
  });

  it('leaves a save that is already current alone', () => {
    const s: Saved = { version: SAVE_VERSION, sampleEncounter: 'crypt', books: { 'goblin-horde': [t[0]] } };
    expect(migrate(s)).toEqual(s);
  });

  it('leaves a save from a newer build at its version', () => {
    expect(migrate({ version: SAVE_VERSION + 1, played: 3 })).toEqual({ version: SAVE_VERSION + 1, played: 3 });
  });

  it('a new player stays new: the version alone isn’t a save from someone who has played', () => {
    expect(restore(migrate({}), false).played).toBe(0);
  });

  it('every encounter the migrated save names is one that exists', () => {
    const m = migrate({ sampleEncounter: 'goblin-horde', setup: { encounter: 'goblin-horde' } });
    expect(ENCOUNTERS).toContain(m.sampleEncounter);
    expect(ENCOUNTERS).toContain(m.setup?.encounter);
  });
});

describe('stale ids', () => {
  it('a sample encounter that no longer exists falls back to the default', () => {
    expect(restore({ sampleEncounter: 'the-old-keep' }, false).sampleEncounter).toBe(DEFAULT_ENCOUNTER);
  });
});

describe('TUNING_VERSION', () => {
  // DEFAULT_TUNING's values, keys sorted. When this fails, DEFAULT_TUNING changed: bump TUNING_VERSION in src/save.ts
  // (so players' saved tuning picks up the new defaults), then record the new version and fingerprint here.
  const RECORDED = { version: 40, fingerprint: '4197b59a89fb99d2' };
  it('is bumped whenever DEFAULT_TUNING changes', () => {
    const sorted = Object.fromEntries(Object.entries(DEFAULT_TUNING).sort(([a], [b]) => (a < b ? -1 : 1)));
    const fingerprint = createHash('sha256').update(JSON.stringify(sorted)).digest('hex').slice(0, 16);
    expect({ version: TUNING_VERSION, fingerprint }).toEqual(RECORDED);
  });
});
