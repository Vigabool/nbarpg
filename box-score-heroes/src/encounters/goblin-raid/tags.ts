/** The Goblin Raid's own events (their tags; events.ts holds the shared ones) and their words. */
import type { PointSplit } from '../../events';
import type { Box } from '../../summary';
import { short, type EncounterTagWords } from '../tagWords';

export type RaidTag =
  /** The Chieftain's Rally. */
  | { ev: 'summon'; who: string; n: number; rally: boolean }
  /** Damage to the gate. by: what dealt it. */
  | { ev: 'gate'; by: 'ram' | 'charge' | 'earthquake' | 'wolves'; dmg: number; gateFalls: boolean; riders?: number; split: PointSplit }
  | { ev: 'ram-stalls' }
  | { ev: 'plant'; who: string }
  | { ev: 'quake-charge'; who: string }
  | { ev: 'pillage'; goblins: number; split: PointSplit }
  | { ev: 'wolf-raid'; riders: number; split: PointSplit };

export const RAID_TAG_WORDS: EncounterTagWords<RaidTag> = {
  summon: {
    row: (t) => ({ name: short(t.who), boxes: [{ v: `+${t.n}`, cap: 'Rally', c: 'fx' }] }),
    label: (t) => `${short(t.who)}: Rally (+${t.n})`,
  },
  gate: {
    recap: (t) => ({ ram: 'ram', charge: 'charge', earthquake: 'lightning', wolves: 'wolf riders on the gate' })[t.by],
    row: (t, P) => {
      const falls: Box[] = t.gateFalls ? [{ cap: 'Gate falls', c: 'fx' }] : [];
      if (t.by === 'ram')
        return t.gateFalls
          ? { name: 'Ram', boxes: [...falls, ...P('Gate')] }
          : { name: 'Ram', boxes: [{ v: `${t.dmg}`, cap: 'To the gate', c: 'fx' }, ...P('Ram')] };
      return {
        name: { charge: 'Charge', earthquake: 'Earthquake', wolves: 'Wolf Riders' }[t.by],
        boxes: [{ v: `${t.dmg}`, cap: 'To the gate', c: 'fx' }, ...falls, ...P('Gate')],
      };
    },
    label: (t) => {
      if (t.by === 'charge') return t.gateFalls ? 'Charge breaks the gate' : `Charge blows (${t.dmg})`;
      if (t.by === 'earthquake') return t.gateFalls ? 'Earthquake breaks the gate' : `Earthquake (${t.dmg})`;
      if (t.by === 'wolves') return t.gateFalls ? 'Wolf Riders break the gate' : `Wolf Riders torch the gate (${t.dmg})`;
      return t.gateFalls ? 'Ram breaks the gate' : `Ram hits the gate (${t.dmg})`;
    },
  },
  'ram-stalls': {
    row: () => ({ name: 'Ram', boxes: [{ cap: 'Stalls', c: 'note' }] }),
    label: () => 'Ram stalls: no crew',
  },
  plant: {
    row: () => ({ name: 'Sapper', boxes: [{ cap: 'Plants a charge', c: 'fx' }] }),
    label: () => 'Sapper plants a charge',
  },
  'quake-charge': {
    row: () => ({ name: 'Shaman', boxes: [{ cap: 'Charging', c: 'fx' }] }),
    label: () => 'Shaman charges an Earthquake',
  },
  pillage: {
    recap: () => 'pillage',
    row: (t, P) => ({ name: 'Pillage', boxes: [{ v: `${t.goblins}`, cap: 'Goblins', c: 'fx' }, ...P('Pillage')] }),
    label: (t) => `Pillage (${t.goblins} goblins)`,
  },
  'wolf-raid': {
    recap: () => 'wolf rider raid',
    row: (t, P) => ({ name: 'Wolf Riders', boxes: [{ v: `${t.riders}`, cap: 'Raiding', c: 'fx' }, ...P('Raid')] }),
    label: (t) => `Wolf Riders raid (${t.riders})`,
  },
};
