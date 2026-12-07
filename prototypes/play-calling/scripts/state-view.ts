/**
 * The game state as the reference run and `check:random` hash it: under the names and in the places the fields had
 * when the reference was recorded, with the keys sorted. A refactor that moves or renames a field maps it back here,
 * so a pure refactor still matches; one that changes play changes the values, which still shows.
 */
import { opponentsFg, ramDamageFromFg, type Game } from '../src/engine';
import type { Tag } from '../src/events';

/**
 * The state, with moved and renamed fields back under their recorded names. Moved (Dec 7): the ram's base and bonus
 * and the Chieftain's turns into the Raid's `siege` (every game had them: the base from the opponents' shooting, the
 * rest 0); the ritual and the Wight's bounty into `crypt` (every game had a ritual, and a bounty of 'lost'); `gold`,
 * a copy of the Lair's `kept` (0 until it's set).
 */
export function legacyState(g: Game): Record<string, unknown> {
  const { siege, crypt, ...rest } = g;
  const out: Record<string, unknown> = { ...rest };
  out.ramBase = siege?.ramBase ?? ramDamageFromFg(opponentsFg());
  out.ramBonus = siege?.ramBonus ?? 0;
  out.bounty = crypt?.bounty ?? 'lost';
  out.gold = g.lair?.kept ?? 0;
  out.chieftainTurns = siege?.chieftainTurns ?? 0;
  out.ritual = crypt?.ritual ?? { phase: 'ritual', scored: 0 };
  if (siege) {
    const { ramBase, ramBonus, chieftainTurns, ...s } = siege;
    void [ramBase, ramBonus, chieftainTurns];
    out.siege = s;
  }
  return out;
}

/** A tag, with renamed fields back under their recorded names. */
export function legacyTag(t: Tag): unknown {
  return t;
}

/** JSON with every object's keys sorted, so where a field sits doesn't change the hash. */
export function canonical(x: unknown): string {
  return JSON.stringify(x, (_k, v: unknown) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
      : v,
  );
}
