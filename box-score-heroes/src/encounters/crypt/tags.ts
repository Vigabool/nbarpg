/** The Crypt's own events (their tags; events.ts holds the shared ones) and their words. */
import type { PointSplit } from '../../events';
import { s, short, type EncounterTagWords } from '../tagWords';

export type CryptTag =
  | { ev: 'ritual'; vigor?: number; split: PointSplit }
  | { ev: 'graves'; n: number }
  | { ev: 'raise-dead'; who: string; n: number }
  | { ev: 'absorb'; who: string; hit: number }
  | { ev: 'loose-dead'; skeletons: number; split: PointSplit }
  | { ev: 'reknit'; n: number }
  | { ev: 'wraith'; hp: number; first: boolean }
  | { ev: 'returns'; who: string; hp: number }
  | { ev: 'piles-rise'; n: number };

export const CRYPT_TAG_WORDS: EncounterTagWords<CryptTag> = {
  ritual: {
    recap: () => 'ritual',
    row: (t, P) => ({ name: 'Ritual', boxes: [...P('Ritual'), ...(t.vigor ? [{ v: `+${t.vigor}`, cap: 'Unholy Vigor', c: 'fx' as const }] : [])] }),
    label: (t) => (t.vigor ? `Ritual (Unholy Vigor +${t.vigor})` : 'Ritual'),
  },
  graves: {
    row: (t) => ({ name: 'Graves', boxes: [{ v: `+${t.n}`, cap: 'Skeletons', c: 'fx' }] }),
    label: (t) => `Graves raise ${t.n} skeleton${s(t.n)}`,
  },
  'raise-dead': {
    row: (t) => ({ name: short(t.who), boxes: [{ v: `+${t.n}`, cap: 'Raise Dead', c: 'fx' }] }),
    label: (t) => `${short(t.who)}: Raise Dead (${t.n})`,
  },
  absorb: {
    row: (t) => ({
      name: short(t.who),
      boxes: [
        { v: '1', cap: 'Absorbed', c: 'fx' },
        { v: `${t.hit}`, cap: 'Hit now', c: 'fx' },
      ],
    }),
    label: (t) => `${short(t.who)} absorbs a skeleton · hit ${t.hit}`,
  },
  'loose-dead': {
    recap: (t) => `loose dead (${t.skeletons} standing)`,
    row: (t, P) => ({ name: 'Loose dead', boxes: [{ v: `${t.skeletons}`, cap: 'Skeletons', c: 'fx' }, ...P('Loose dead')] }),
    label: (t) => `Loose dead (${t.skeletons} skeletons)`,
  },
  reknit: {
    note: (t) => `${t.n} skeleton${s(t.n)} reknit`,
    row: (t) => ({ name: 'Skeletons', boxes: [{ v: `${t.n}`, cap: 'Reknit', c: 'fx' }] }),
    label: (t) => `Skeletons reknit (${t.n})`,
  },
  wraith: {
    note: (t) => (t.first ? 'the Necromancer rises as a Wraith' : 'the Wraith re-forms'),
    row: (t) => ({ name: 'Wraith', boxes: [{ v: `${t.hp}`, cap: t.first ? 'Rises · HP' : 'Re-forms · HP', c: 'fx' }] }),
    label: (t) => (t.first ? `Wraith rises (${t.hp} HP)` : `Wraith re-forms (${t.hp} HP)`),
  },
  returns: {
    row: (t) => ({ name: short(t.who), boxes: [{ v: `${t.hp}`, cap: 'Returns · HP', c: 'fx' }] }),
    label: (t) => `${short(t.who)} returns (${t.hp} HP)`,
  },
  'piles-rise': {
    row: (t) => ({ name: 'Bone piles', boxes: [{ v: `${t.n}`, cap: 'Rise', c: 'fx' }] }),
    label: (t) => `Bone piles rise (${t.n})`,
  },
};
