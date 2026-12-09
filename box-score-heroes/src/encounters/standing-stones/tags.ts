/** The Standing Stones' own events (their tags; events.ts holds the shared ones) and their words. */
import type { Cls } from '../../content';
import type { PointSplit } from '../../events';
import { heroName, s, type EncounterTagWords } from '../tagWords';

export type StonesTag =
  /** A side works the Sway: your hits on the stones, the chanters, the Druid's Rite, the King's Rite. */
  | { ev: 'stones-sway'; by: 'party' | 'chant' | 'rite' | 'king'; from: number; to: number; drained: boolean }
  /** A side claims the Circle (or takes it back). snipe: you claimed with the horde's chanting. */
  | { ev: 'stones-claim'; side: 'party' | 'horde'; took: boolean; snipe: boolean; split: PointSplit }
  /** The holder scores for holding the Circle at the end of its turn. */
  | { ev: 'stones-hold'; side: 'party' | 'horde'; split: PointSplit }
  /** Chanters step into the ring. */
  | { ev: 'chant-in'; chanters: number }
  /** The Moon Archer draws on your top scorer, or looses the Moonshot. */
  | { ev: 'moonshot'; who: string; step: 'draws' | 'looses'; hero: Cls }
  /** The Druid tends the briars (the ward regrows next turn), or the ward regrows. */
  | { ev: 'briar'; who: string; step: 'grows' | 'regrows' };

const BY = { party: 'Your hits', chant: 'The chant', rite: 'The Rite', king: 'The King’s Rite' } as const;

export const STONES_TAG_WORDS: EncounterTagWords<StonesTag> = {
  'stones-sway': {
    note: (t) => `${BY[t.by].toLowerCase()} ${t.drained ? 'drain' : 'push'} the Sway ${t.from} → ${t.to}`,
    row: (t) => ({ name: 'Sway', boxes: [{ v: `${t.from}→${t.to}`, cap: t.drained ? `${BY[t.by]} drain` : BY[t.by], c: 'fx' }] }),
    label: (t) => `${BY[t.by]}: the Sway ${t.from} → ${t.to}`,
  },
  'stones-claim': {
    recap: (t) => (t.side === 'horde' ? (t.took ? 'the horde takes the Circle back' : 'the horde claims the Circle') : undefined),
    note: (t) => (t.side === 'party' ? `you ${t.took ? 'take the Circle back' : 'claim the Circle'}${t.snipe ? ' (a snipe)' : ''}` : undefined),
    row: (t, P) => ({ name: 'Circle', boxes: [{ v: '🪨', cap: t.side === 'party' ? 'You claim' : 'Horde claims', c: 'fx' }, ...P('Claim')] }),
    label: (t) =>
      t.side === 'party'
        ? `You ${t.took ? 'take the Circle back' : 'claim the Circle'}${t.snipe ? ' (a snipe)' : ''}`
        : `The horde ${t.took ? 'takes the Circle back' : 'claims the Circle'}`,
  },
  'stones-hold': {
    recap: (t) => (t.side === 'horde' ? 'the horde holds the Circle' : undefined),
    note: (t) => (t.side === 'party' ? 'you hold the Circle' : undefined),
    row: (t, P) => ({ name: 'Circle', boxes: [{ v: '🪨', cap: t.side === 'party' ? 'You hold' : 'Horde holds', c: 'fx' }, ...P('Hold')] }),
    label: (t) => (t.side === 'party' ? 'You hold the Circle' : 'The horde holds the Circle'),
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
