/**
 * The game state as the reference run and `check:random` hash it: under the names and in the places the fields had
 * when the reference was recorded, with the keys sorted. A refactor that moves or renames a field maps it back here,
 * so a pure refactor still matches; one that changes play changes the values, which still shows.
 */
import type { Game } from '../src/engine';
import type { Tag } from '../src/events';

/** The state, with moved and renamed fields back under their recorded names (nothing has moved yet). */
export function legacyState(g: Game): Record<string, unknown> {
  return { ...g };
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
