/** The Tavern Brawl's own events (their tags; events.ts holds the shared ones) and their words. */
import type { Cls } from '../../content';
import type { PointSplit } from '../../events';
import { heroName, s, type EncounterTagWords } from '../tagWords';
import type { ItemId } from './state';

const ICON: Record<ItemId, string> = { chair: '🪑', mug: '🍺', poker: '🔩', lid: '🛡️', bottle: '🍾', rug: '🧶' };
const NAME: Record<ItemId, string> = { chair: 'Chair', mug: 'Mug', poker: 'Poker', lid: 'Pot lid', bottle: 'Bottle', rug: 'Rug' };

export type BrawlTag =
  /** Drunken brawlers stagger into the fight. */
  | { ev: 'brawl-in'; brawlers: number }
  /** The damages: each brawler standing breaks something (twice under the Ballad). */
  | { ev: 'damages'; brawlers: number; ballad: boolean; split: PointSplit }
  /** The brawl knocks an item loose onto the floor. */
  | { ev: 'item-drop'; item: ItemId; fresh: boolean }
  /** A rival grabs the item he eyed: his swing is bigger. */
  | { ev: 'item-grab'; who: string; item: ItemId }
  /** Lute strikes up the Ballad, or plays it. */
  | { ev: 'ballad'; who: string; step: 'strikes' | 'plays' }
  /** Grog throws a hero out the door (or Dodged, or nobody to throw). */
  | { ev: 'throw-out'; who: string; hero?: Cls; dodged?: boolean; missed?: boolean; split?: PointSplit }
  /** A thrown-out hero walks back in. */
  | { ev: 'back-in'; hero: Cls };

export const BRAWL_TAG_WORDS: EncounterTagWords<BrawlTag> = {
  'brawl-in': {
    note: (t) => `${t.brawlers} brawler${s(t.brawlers)} stagger in`,
    label: (t) => `${t.brawlers} brawler${s(t.brawlers)} stagger${t.brawlers === 1 ? 's' : ''} in`,
  },
  damages: {
    recap: (t) => `${t.brawlers} brawler${s(t.brawlers)} break things${t.ballad ? ' (the Ballad)' : ''}`,
    row: (t, P) => ({ name: 'Damages', boxes: [{ v: `${t.brawlers}`, cap: 'Brawlers', c: 'fx' }, ...P('Damages')] }),
    label: (t) => `The damages: ${t.brawlers} brawler${s(t.brawlers)}${t.ballad ? ' (Ballad: twice)' : ''}`,
  },
  'item-drop': {
    note: (t) => `a ${NAME[t.item]} on the floor`,
    label: (t) => `${ICON[t.item]} A ${NAME[t.item]} on the floor`,
  },
  'item-grab': {
    note: (t) => `${t.who} grabs the ${NAME[t.item]}`,
    label: (t) => `${t.who} grabs the ${ICON[t.item]} ${NAME[t.item]}`,
  },
  ballad: {
    note: (t) => (t.step === 'plays' ? `${t.who} plays the Ballad` : `${t.who} strikes up the Ballad`),
    label: (t) => (t.step === 'plays' ? '🎻 The Ballad plays' : '🎻 Lute strikes up the Ballad'),
  },
  'throw-out': {
    recap: (t) => (t.hero && !t.dodged && !t.missed ? `the ${heroName(t.hero)} thrown out` : undefined),
    row: (t, P) => (t.hero && !t.dodged && !t.missed ? { name: 'Throw Out', boxes: [{ v: '🚪', cap: heroName(t.hero), c: 'fx' }, ...P('Thrown')] } : undefined),
    label: (t) =>
      t.dodged && t.hero
        ? `The ${heroName(t.hero)} Dodges the throw`
        : t.missed || !t.hero
          ? 'Throw Out: nobody to throw'
          : `The ${heroName(t.hero)} is thrown out`,
  },
  'back-in': {
    label: (t) => `The ${heroName(t.hero)} walks back in`,
  },
};
