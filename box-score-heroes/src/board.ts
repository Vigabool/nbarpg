/** The horde-call board's shared pieces: its lines and rows, and the predicates that read the lines' tags. */
import type { ReactNode } from 'react';
import { CLASS_INFO, type Tier } from './content';
import type { Game } from './engine';
import type { DisabledWhat, HeldWhat, Tag, TagOf } from './events';

/** A tier in a word: Cold, Average, Good, Great, Elite. */
export const tierLabel = (t: Tier) => t[0].toUpperCase() + t.slice(1);

export const isToll = (t: Tag) => t.ev === 'hit' && t.how === 'toll';
export const isBolt = (t: Tag) => (t.ev === 'hit' && t.how === 'Death Bolt') || (t.ev === 'held' && t.what === 'bolt');
export const isWail = (t: Tag) => t.ev === 'hit' && t.how === 'Wail';
export const isHeld = (t: Tag, what: HeldWhat) => t.ev === 'held' && t.what === what;
export const isGate = (t: Tag, by: TagOf<'gate'>['by']): t is TagOf<'gate'> => t.ev === 'gate' && t.by === by;
export const isEvDisabled = (t: Tag, what: DisabledWhat) => t.ev === 'disabled' && t.what === what;

export interface HordeLine {
  t: string;
  /** What the line is (src/events.ts): the rows read this, not the words. */
  tag: Tag;
  pts?: number;
  side: string;
  actor?: string;
  target?: string;
  game: Game;
}
export interface CallRow {
  key: string;
  label: ReactNode;
  /** Points, or a word for actions that don't score (BARRIER, PACK). */
  value?: string;
  /** A tag beside the value: the chance your defense stops this. */
  badge?: string;
  /** An action that doesn't score (a buff, a summon): shown in the effect color, not the horde's points color. */
  effect?: boolean;
  detail: string[];
}

/** The hero a projected horde line hits ("… to the Warrior", or a Dodge), so rows follow Taunts and new lowest-HP heroes. */
export function heroHit(lines: HordeLine[]): string | undefined {
  for (const x of [...lines].reverse()) if (x.tag.ev === 'hit') return CLASS_INFO[x.tag.hero].name;
  return undefined;
}
