/** The Dragon's Lair's own events (their tags; events.ts holds the shared ones) and their words. */
import type { Cls } from '../../content';
import type { PointSplit } from '../../events';
import { heroName, type EncounterTagWords } from '../tagWords';

export type LairTag =
  | { ev: 'noise'; total: number; parts: string; meter: number; max: number }
  | { ev: 'chant'; who: string; step: 'begins' | 'heals' | 'stirs' }
  | { ev: 'wake'; ambush: boolean }
  | { ev: 'dragon-joins' }
  | { ev: 'snare-set'; who: string }
  | { ev: 'kobold-guard'; relock: boolean }
  | { ev: 'hoard'; who: string; gold: number }
  | { ev: 'snatch'; who: string; gold: number }
  | { ev: 'snore'; split: PointSplit }
  | { ev: 'gorger'; step: 'digests' | 'swallows' | 'rears'; hero: Cls; heroDown?: boolean; split?: PointSplit };

export const LAIR_TAG_WORDS: EncounterTagWords<LairTag> = {
  noise: { note: (t) => `noise +${t.total} (${t.parts}) → ${t.meter}/${t.max}` },
  chant: {},
  wake: { note: (t) => (t.ambush ? 'the ambush wakes the dragon' : 'the noise wakes the dragon') },
  'dragon-joins': { note: () => 'the Dragon joins the play' },
  'snare-set': {},
  'kobold-guard': {},
  hoard: {},
  snatch: {},
  snore: { recap: () => 'The Dragon snores' },
  gorger: {
    recap: (t) => {
      const h = heroName(t.hero);
      if (t.step === 'digests') return t.heroDown ? `Gorger digests the ${h}, ${h} down` : `Gorger digests the ${h}`;
    },
    note: (t) =>
      t.step === 'rears' ? `the Gorger rears at the ${heroName(t.hero)}` : t.step === 'swallows' ? `the Gorger swallows the ${heroName(t.hero)}` : undefined,
  },
};
