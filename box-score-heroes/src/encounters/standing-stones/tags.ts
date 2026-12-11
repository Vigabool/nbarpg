/** The Standing Stones' own events (their tags; events.ts holds the shared ones) and their words. */
import type { Cls } from '../../content';
import type { PointSplit } from '../../events';
import { heroName, s, type EncounterTagWords } from '../tagWords';
import { STONE_NAMES } from './rules';

export type StonesTag =
  /** A side works a stone's Sway (stone 0 to 4): your hits on the stones, the chanters, the Druid's Rite, the King's Rite. */
  | { ev: 'stones-sway'; by: 'party' | 'chant' | 'rite' | 'king'; stone: number; from: number; to: number; drained: boolean }
  /** A side claims a stone (or takes it back). snipe: you claimed with the horde's chanting. */
  | { ev: 'stones-claim'; side: 'party' | 'horde'; stone: number; took: boolean; snipe: boolean; split: PointSplit }
  /** The holder scores for the stones it holds, at the end of its turn. */
  | { ev: 'stones-hold'; side: 'party' | 'horde'; stones: number[]; march?: number; split: PointSplit }
  /** Chanters step into the ring. */
  | { ev: 'chant-in'; chanters: number }
  /** The Moon Archer draws on your top scorer, or looses the Moonshot. */
  | { ev: 'moonshot'; who: string; step: 'draws' | 'looses'; hero: Cls }
  /** The Druid tends the briars (the ward regrows next turn), or the ward regrows. */
  | { ev: 'briar'; who: string; step: 'grows' | 'regrows' };

const BY = { party: 'Your hits', chant: 'The chant', rite: 'The Rite', king: 'The King’s Rite' } as const;

const nameOf = (i: number) => STONE_NAMES[i] ?? 'stone';
const namesOf = (xs: number[]) => xs.map(nameOf).join(', ');

export const STONES_TAG_WORDS: EncounterTagWords<StonesTag> = {
  'stones-sway': {
    note: (t) => `${BY[t.by].toLowerCase()} ${t.drained ? 'drain' : 'push'} the ${nameOf(t.stone)}’s Sway ${t.from} → ${t.to}`,
    row: (t) => ({ name: nameOf(t.stone), boxes: [{ v: `${t.from}→${t.to}`, cap: t.drained ? `${BY[t.by]} drain` : BY[t.by], c: 'fx' }] }),
    label: (t) => `${BY[t.by]}: the ${nameOf(t.stone)}’s Sway ${t.from} → ${t.to}`,
  },
  'stones-claim': {
    recap: (t) => (t.side === 'horde' ? `the horde ${t.took ? 'takes back' : 'claims'} the ${nameOf(t.stone)}` : undefined),
    note: (t) => (t.side === 'party' ? `you ${t.took ? 'take back' : 'claim'} the ${nameOf(t.stone)}${t.snipe ? ' (a snipe)' : ''}` : undefined),
    row: (t, P) => ({ name: nameOf(t.stone), boxes: [{ v: '🪨', cap: t.side === 'party' ? 'You claim' : 'Horde claims', c: 'fx' }, ...P('Claim')] }),
    label: (t) =>
      t.side === 'party'
        ? `You ${t.took ? 'take back' : 'claim'} the ${nameOf(t.stone)}${t.snipe ? ' (a snipe)' : ''}`
        : `The horde ${t.took ? 'takes back' : 'claims'} the ${nameOf(t.stone)}`,
  },
  'stones-hold': {
    recap: (t) =>
      t.side === 'horde'
        ? [t.stones.length ? `the horde holds ${namesOf(t.stones)}` : '', t.march ? `the Host marches (+${t.march})` : ''].filter(Boolean).join(', ')
        : undefined,
    note: (t) => (t.side === 'party' ? `you hold ${namesOf(t.stones)}` : undefined),
    row: (t, P) => ({ name: 'Stones', boxes: [{ v: '🪨', cap: t.side === 'party' ? 'You hold' : 'Horde holds', c: 'fx' }, ...P('Hold')] }),
    label: (t) =>
      t.side === 'party'
        ? `You hold ${namesOf(t.stones)}`
        : [t.stones.length ? `The horde holds ${namesOf(t.stones)}` : '', t.march ? `the Host marches +${t.march}` : ''].filter(Boolean).join(' · '),
  },
  'chant-in': {
    note: (t) => `${t.chanters} chanter${s(t.chanters)} step into the ring`,
    label: (t) => `${t.chanters} chanter${s(t.chanters)} step${t.chanters === 1 ? 's' : ''} into the ring`,
  },
  moonshot: {
    note: (t) => (t.step === 'draws' ? `${t.who} draws on the ${heroName(t.hero)}` : `${t.who} looses the Moonshot`),
    label: (t) => (t.step === 'draws' ? `🌙 The Archer draws on the ${heroName(t.hero)}` : `🌙 Moonshot at the ${heroName(t.hero)}`),
  },
  briar: {
    note: (t) => (t.step === 'regrows' ? 'the briar ward regrows' : 'the briars grow back'),
    label: (t) => (t.step === 'regrows' ? '🌿 The briar ward regrows' : '🌿 The ward regrows next turn'),
  },
};
