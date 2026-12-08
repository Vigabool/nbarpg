/** The Caravan Run's own events (their tags; events.ts holds the shared ones) and their words. */
import type { PointSplit } from '../../events';
import { s, type EncounterTagWords } from '../tagWords';

export type CaravanTag =
  /** The road is clear after your play: the wagon rolls (and may reach the city). */
  | { ev: 'wagon-rolls'; miles: number; city: number; arrives: boolean; split: PointSplit }
  /** Raiders in the road at the end of the horde's turn: each scores. */
  | { ev: 'stalled'; raiders: number; split: PointSplit }
  /** The Ogre holds the bridge: the wagon can't roll, and he scores. */
  | { ev: 'ford-hold'; split: PointSplit }
  /** The Firebrand lights a torch, or throws it at the wagon. */
  | { ev: 'torch'; who: string; step: 'lights' | 'throws'; miles?: number; split?: PointSplit }
  /** Raiders step into the road (one more at the Bandit Captain's whistle). */
  | { ev: 'step-in'; raiders: number; whistled: boolean };

export const CARAVAN_TAG_WORDS: EncounterTagWords<CaravanTag> = {
  'wagon-rolls': {
    note: (t) => (t.arrives ? `the wagon reaches the city` : `the wagon rolls to mile ${t.miles}/${t.city}`),
    row: (t, P) => ({
      name: 'Wagon',
      boxes: [{ v: t.arrives ? '🏰' : `${t.miles}/${t.city}`, cap: t.arrives ? 'The city!' : 'Miles', c: 'fx' }, ...P('Rolls')],
    }),
    label: (t) => (t.arrives ? 'The wagon reaches the city' : `The wagon rolls (mile ${t.miles})`),
  },
  stalled: {
    recap: (t) => `${t.raiders} raider${s(t.raiders)} stall the wagon`,
    row: (t, P) => ({ name: 'Raiders', boxes: [{ v: `${t.raiders}`, cap: 'In the road', c: 'fx' }, ...P('Stalled')] }),
    label: (t) => `Stalled: ${t.raiders} raider${s(t.raiders)}`,
  },
  'ford-hold': {
    recap: () => 'the Ogre holds the bridge',
    row: (_t, P) => ({ name: 'Ford', boxes: [{ v: '🌉', cap: 'Bridge held', c: 'fx' }, ...P('Ford')] }),
    label: () => 'The Ogre holds the bridge',
  },
  torch: {
    recap: (t) => (t.step === 'throws' ? 'the Torch' : undefined),
    note: (t) => (t.step === 'lights' ? `${t.who} lights a torch` : undefined),
    row: (t, P) => (t.step === 'throws' ? { name: 'Torch', boxes: [{ v: '🔥', cap: `Wagon to mile ${t.miles ?? 0}`, c: 'fx' }, ...P('Torch')] } : undefined),
    label: (t) => (t.step === 'throws' ? 'The Torch hits the wagon' : 'A torch is lit'),
  },
  'step-in': {
    note: (t) => `${t.raiders} raider${s(t.raiders)} step${t.raiders === 1 ? 's' : ''} into the road${t.whistled ? ' (one at the whistle)' : ''}`,
    label: (t) => `${t.raiders} raider${s(t.raiders)} step${t.raiders === 1 ? 's' : ''} into the road`,
  },
};
