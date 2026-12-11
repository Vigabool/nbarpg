/** The Hydra's Fen's own events (their tags; events.ts holds the shared ones) and their words. */
import type { Cls } from '../../content';
import type { PointSplit } from '../../events';
import { heroName, s, type EncounterTagWords } from '../tagWords';

export type HydraTag =
  /** The heads standing drip venom at the end of the horde's turn. */
  | { ev: 'venom'; heads: number; split: PointSplit }
  /** A stump regrows its heads (`total`: the heads standing after). */
  | { ev: 'regrow'; heads: number; total: number; body: boolean }
  /** A stump festers (it regrows next turn), or the Lizardfolk tear a seared stump open. */
  | { ev: 'stump'; step: 'festers' | 'torn' }
  /** The Tail sweeps every hero. */
  | { ev: 'tail-sweep'; dmg: number; downs: Cls[]; thrash: boolean; split: PointSplit };

export const HYDRA_TAG_WORDS: EncounterTagWords<HydraTag> = {
  venom: {
    recap: (t) => `venom (${t.heads} head${s(t.heads)})`,
    row: (t, P) => ({ name: 'Venom', boxes: [{ v: '🐍', cap: `${t.heads} head${s(t.heads)}`, c: 'fx' }, ...P('Venom')] }),
    label: (t) => `🐍 Venom: ${t.heads} head${s(t.heads)} drip`,
  },
  regrow: {
    note: (t) =>
      t.body
        ? `the Hydra’s body grows ${t.heads} new head${s(t.heads)}`
        : t.heads
          ? `${t.heads} head${s(t.heads)} regrow from an unseared stump`
          : 'a stump closes over',
    row: (t) => ({ name: t.body ? 'The Hydra' : 'Stump', boxes: [{ v: `+${t.heads}`, cap: t.body ? 'Grows' : 'Heads regrow', c: 'fx' }] }),
    label: (t) =>
      t.body
        ? `🐍 The Hydra’s body grows ${t.heads} new head${s(t.heads)} (${t.total} standing)`
        : t.heads
          ? `🩸 An unseared stump regrows ${t.heads} head${s(t.heads)} (${t.total} standing)`
          : '🩸 A stump closes over',
  },
  stump: {
    note: (t) => (t.step === 'torn' ? 'the Lizardfolk tear a seared stump open' : undefined),
    label: (t) => (t.step === 'torn' ? '🦎 The Lizardfolk tear a seared stump open' : '🩸 A stump festers: heads next turn'),
  },
  'tail-sweep': {
    recap: (t) => `Tail Sweep${t.downs.length ? ` (${t.downs.map(heroName).join(', ')} down)` : ''}`,
    row: (t, P) => ({ name: 'Tail Sweep', boxes: [{ v: `${t.dmg}`, cap: 'to every hero', c: 'hit' }, ...P('Sweep')] }),
    label: (t) => `🌊 Tail Sweep: ${t.dmg} to every hero${t.thrash ? ' (thrashing)' : ''}`,
  },
};
