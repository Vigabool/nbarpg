/** The Crypt's helpers: the guard, the ritual, the phylactery, the dead and the Shambling Mass's meal. */
import { onField, type Enemy, type Game, type Tuning } from '../../engine';

/** The Crypt's bone piles: crumbled skeletons waiting to rise. */
export const piles = (g: Game) => g.enemies.filter((e) => e.arrived && e.pile);
/** The Wight standing (and not Disabled). */
export const wight = (g: Game) => onField(g).find((e) => e.wight && !e.disabled);
/** The skeletons guarding the Necromancer now: standing (not bone piles). */
export const wardCount = (g: Game) => onField(g).filter((e) => e.kind === 'minion').length;
/** The Necromancer can't be hit while the ritual lasts and enough skeletons guard him. */
export const warded = (g: Game) => g.encounter === 'crypt' && g.crypt!.ritual.phase === 'ritual' && wardCount(g) >= g.tuning.wardMin;
/** What the ritual scores this enemy turn. */
export const ritualPoints = (g: Game) =>
  g.encounter === 'crypt' && g.crypt!.ritual.phase === 'ritual'
    ? g.tuning.ritualClock +
      (g.difficulty === 'hard' ? g.tuning.hardClock : 0) +
      (wight(g) ? g.tuning.vigor : 0) +
      Math.floor(g.tuning.graveRitual * onField(g).filter((e) => e.kind === 'grave').length)
    : 0;
/** After the ritual, the skeletons guard the phylactery (tuning.phylWard; 0 = off). */
export const phylWarded = (g: Game) =>
  g.encounter === 'crypt' && g.tuning.phylWard > 0 && (g.crypt!.ritual.phase !== 'ritual' || !!g.tuning.phylWardAlways) && wardCount(g) >= g.tuning.phylWard;
export const phylactery = (g: Game) => onField(g).find((e) => e.kind === 'phylactery');
/** Whether the Wight will cast Raise Dead (it needs bone piles on the floor). */
export const wightCast = (g: Game): 'raise' | null => (wight(g) && piles(g).length ? 'raise' : null);
/**
 * The Crypt's dead, for holy damage (×1.5) and Smite's arcs: skeletons and every undead Champion (the Wight,
 * Ghoul, Shambling Mass, Death Knight, Lich and Wraith). The Necromancer is alive; graves and the phylactery are objects.
 */
export const isDead = (g: Game, e: Enemy) =>
  g.encounter === 'crypt' && (e.undead !== undefined || ['shaman', 'cutthroat', 'sharpshooter', 'ogre', 'lich', 'wraith'].includes(e.kind));
export const skeletonsStand = (g: Game) => onField(g).some((e) => e.kind === 'minion');
/** The Crypt's open graves: each raises a skeleton every enemy turn while the ritual lasts. */
export function graveForecast(g: Game): { graves: number } | null {
  if (g.encounter !== 'crypt' || g.crypt!.ritual.phase !== 'ritual') return null;
  const graves = onField(g).filter((e) => e.kind === 'grave').length;
  return graves ? { graves } : null;
}

/** The Shambling Mass: the skeleton it will absorb this enemy turn, if any. */
export function massMeal(g: Game): { mass: Enemy; skeleton: Enemy } | null {
  if (g.encounter !== 'crypt') return null;
  const mass = onField(g).find((e) => e.absorbed !== undefined);
  if (!mass || mass.disabled) return null;
  const skeleton = onField(g)
    .filter((e) => e.kind === 'minion')
    .sort((a, b) => a.hp - b.hp)[0];
  return skeleton ? { mass, skeleton } : null;
}

/** What the loose dead score this enemy turn: once the ritual is over, each standing skeleton (beyond the free ones), capped. */
/** The loose dead's rule in words, for the explainers. */
export const deadLooseRule = (t: Tuning) => `each skeleton standing beyond the first ${t.deadLooseFree} scores 1 a turn, up to ${t.deadLoose}`;

export const deadPoints = (g: Game) =>
  g.encounter === 'crypt' && g.tuning.deadLoose > 0 && g.crypt!.ritual.phase !== 'ritual'
    ? Math.min(g.tuning.deadLoose, Math.max(0, wardCount(g) - g.tuning.deadLooseFree))
    : 0;
