/**
 * The game state as the reference run and `check:random` hash it: under the names and in the places the fields had
 * when the reference was recorded, with the keys sorted. A refactor that moves or renames a field maps it back here,
 * so a pure refactor still matches; one that changes play changes the values, which still shows.
 */
import { ramDamageFromFg, type Game, type Tuning } from '../src/engine';
import type { Tag } from '../src/events';

/**
 * The state, with moved and renamed fields back under their recorded names. Moved (Dec 7): the ram's base and bonus
 * and the Chieftain's turns into the Raid's `siege` (every game had them: the base from the opponents' shooting, the
 * rest 0); the ritual and the Wight's bounty into `crypt` (every game had a ritual, and a bounty of 'lost'); `gold`,
 * a copy of the Lair's `kept` (0 until it's set). Added (Dec 7): `oppFg`, the week's opponents' shooting, left out.
 */
export function legacyState(g: Game): Record<string, unknown> {
  const { siege, crypt, oppFg, ...rest } = g;
  const out: Record<string, unknown> = { ...rest };
  out.ramBase = siege?.ramBase ?? ramDamageFromFg(oppFg);
  out.ramBonus = siege?.ramBonus ?? 0;
  out.bounty = crypt?.bounty ?? 'lost';
  out.gold = g.lair?.kept ?? 0;
  out.chieftainTurns = siege?.chieftainTurns ?? 0;
  out.ritual = crypt?.ritual ?? { phase: 'ritual', scored: 0 };
  out.encounter = legacyEncounter(g.encounter);
  if (siege) {
    const { ramBase, ramBonus, chieftainTurns, ...s } = siege;
    void [ramBase, ramBonus, chieftainTurns];
    out.siege = s;
  }
  // Renamed (Dec 7): an enemy's `onRam` is `onObjective`, the minions' kind 'goblin' is 'minion', the wave's `onRam`
  // is `onObjective`, and the horde's `gate` points are `objective`.
  out.enemies = g.enemies.map((e) => renamed(e as unknown as Record<string, unknown>, ENEMY_KEYS, true));
  if (g.wave) out.wave = renamed(g.wave as unknown as Record<string, unknown>, ENEMY_KEYS);
  out.stats = { ...g.stats, horde: renamed(g.stats.horde as unknown as Record<string, unknown>, SPLIT_KEYS) };
  return out;
}

/** An encounter id under its recorded name (renamed Dec 7: the Raid's 'goblin-horde' is 'goblin-raid'). */
export const legacyEncounter = (id: string) => (id === 'goblin-raid' ? 'goblin-horde' : id);

const ENEMY_KEYS: Record<string, string> = { onObjective: 'onRam' };
const SPLIT_KEYS: Record<string, string> = { objective: 'gate' };
const TUNING_KEYS: Record<string, string> = { minionHp: 'goblinHp' };
const kindOf = (k: unknown) => (k === 'minion' ? 'goblin' : k);

/** An object with its keys renamed in place (the order kept), and its `kind` mapped back if `kind` is set. */
function renamed(o: Record<string, unknown>, keys: Record<string, string>, kind = false): Record<string, unknown> {
  return Object.fromEntries(Object.entries(o).map(([k, v]) => [keys[k] ?? k, kind && k === 'kind' ? kindOf(v) : v]));
}

/** A tag, with renamed fields back under their recorded names (the order kept: check:random hashes it as it stands). */
export function legacyTag(t: Tag): unknown {
  return Object.fromEntries(
    Object.entries(t).map(([k, v]) => [k, k === 'split' && v ? renamed(v as Record<string, unknown>, SPLIT_KEYS) : k === 'kind' ? kindOf(v) : v]),
  );
}

/** The tuning, with renamed settings back under their recorded names (the order kept). */
export function legacyTuning(t: Tuning): Record<string, unknown> {
  return renamed(t as unknown as Record<string, unknown>, TUNING_KEYS);
}

/** JSON with every object's keys sorted, so where a field sits doesn't change the hash. */
export function canonical(x: unknown): string {
  return JSON.stringify(x, (_k, v: unknown) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
      : v,
  );
}
