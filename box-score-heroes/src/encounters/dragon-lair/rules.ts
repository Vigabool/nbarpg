// The Dragon's Lair's rules: the dragon and its sleep meter, the chests and their guards, the traps, the Gorger.
import { type Cls } from '../../content';
import { activeHeroes, onField, type Enemy, type Frame, type Game, type Tuning, snapshot } from '../../engine';

export const gorgerSize = (t: Tuning, meals: number) => Math.min(t.gorgerCap, t.gorgerHp + t.gorgerPerMeal * meals);
export const gorgerOf = (g: Game) => onField(g).find((e) => e.kind === 'gorger');

/** Bring in this quarter's arrivals; goblins fill the ram to 4 first. */
/** The dragon (asleep or awake), standing. */
export const dragon = (g: Game) => onField(g).find((e) => e.kind === 'dragon');
/** The kobolds still guarding a chest: it can't be touched until they're down. */
export const guardsOf = (g: Game, chest: Enemy) => onField(g).filter((e) => e.kind === 'minion' && e.guardOf === chest.id);
/** Whether a chest (or a Mimic still posing as one) is locked by its guards. */
export const chestLocked = (g: Game, e: Enemy) => e.kind === 'chest' && guardsOf(g, e).length > 0;
/** Dragonkin take half damage from fire (Dragonscale): the dragon, the Magma Drake and the Wyrmling. */
export const isDragonkin = (g: Game, e: Enemy) => !!g.lair && (e.kind === 'dragon' || e.kind === 'ogre' || e.kind === 'cutthroat');
/** What the sleeping breath scores this enemy turn: snoreBase, +1 for every snoreStep of noise on the meter. */
export const snorePoints = (g: Game) =>
  g.lair && !g.lair.awake && dragon(g)
    ? g.tuning.snoreBase + (g.difficulty === 'hard' ? g.tuning.hardSnore : 0) + Math.floor(g.lair.meter / g.tuning.snoreStep)
    : 0;
/** Fire Breath's damage to every hero: breathMult × the dragon's hit, + its fury (live: the gold held now). */
export const breathDamage = (g: Game) => {
  const d = dragon(g);
  return d && g.lair ? Math.round(d.damage * g.tuning.breathMult) + furyNow(g) : 0;
};
/** The fury the dragon would wake with now: +1 to Fire Breath for every furyPer gold the party holds (the Wyrmling's haul too). */
export const furyNow = (g: Game) => {
  if (!g.lair) return 0;
  const held = g.lair.loot + onField(g).reduce((s, e) => s + (e.carrying ?? 0), 0);
  return Math.floor(held / g.tuning.furyPer);
};
/** The dragon will wake on this enemy turn: the meter is full, or a hit has stirred it. */
export const wakesNow = (g: Game) => !!g.lair && !g.lair.awake && !!dragon(g) && (g.lair.ambushed || g.lair.meter >= g.lair.max);
/** Noise on the meter (the dragon wakes when it fills). */
export function makeNoise(g: Game, n: number, source: string) {
  if (!g.lair || g.lair.awake || n <= 0) return;
  const before = g.lair.meter;
  g.lair.meter = Math.min(g.lair.max, g.lair.meter + n);
  const added = g.lair.meter - before;
  if (!added) return;
  const wanted = n;
  // The chant has its own line in the horde's turn; everything else is the party's play.
  const t = source === 'chant' ? {} : (g.lair.noiseTurn ??= {});
  t[source] = { n: (t[source]?.n ?? 0) + 1, pts: (t[source]?.pts ?? 0) + added, want: (t[source]?.want ?? 0) + wanted };
  const by = (g.lair.noiseBy ??= {});
  by[source] = (by[source] ?? 0) + added;
}
/** How a noise source reads: "Spacing 2", "3 kobolds 3", "a guardian 2", "a chest 3". */
export function noiseParts(t: Record<string, { n: number; pts: number; want?: number }>): string[] {
  return Object.entries(t).map(([k, v]) => {
    const many = v.n > 1;
    const name =
      k === 'kobold'
        ? many
          ? `${v.n} kobolds`
          : 'a kobold'
        : k === 'guardian'
          ? many
            ? `${v.n} guardians`
            : 'a guardian'
          : k === 'chest'
            ? many
              ? `${v.n} chests`
              : 'a chest'
            : k === 'chant'
              ? 'the chant'
              : many
                ? `${k} ×${v.n}`
                : k;
    return `${name} ${v.pts}${v.want && v.pts < v.want ? ` of ${v.want}, the meter is full` : ''}`;
  });
}
/** After the party's play: what it added to the sleep meter, and from what (then it starts over). */
export function noiseFrame(g: Game, frames: Frame[]) {
  const t = g.lair?.noiseTurn;
  if (!g.lair || !t || !Object.keys(t).length) return;
  const total = Object.values(t).reduce((a, v) => a + v.pts, 0);
  frames.push({
    game: snapshot(g),
    text: `Noise +${total} (${noiseParts(t).join(', ')}): the sleep meter is at ${g.lair.meter}/${g.lair.max}${g.lair.meter >= g.lair.max ? ', and the Dragon wakes' : ''}.`,
    side: 'info',
    target: 'gate',
    tag: { ev: 'noise', total, parts: noiseParts(t).join(', '), meter: g.lair.meter, max: g.lair.max },
  });
  g.lair.noiseTurn = {};
}
/** The snares and fire vents on the floor. */
export const traps = (g: Game) => onField(g).filter((e) => e.kind === 'trap' || e.kind === 'vent');
/** The hero a snare or a vent springs on: the one who finished the last play, else the one with the least HP. */
export function trapTarget(g: Game): Cls | null {
  const hs = activeHeroes(g).filter((h) => !h.untargetable);
  if (!hs.length) return null;
  const f = g.lair?.finisher;
  if (f && hs.some((h) => h.cls === f)) return f;
  return [...hs].sort((a, b) => a.hp - b.hp)[0].cls;
}
/** The gold the party would keep if the game ended now with a win. */
export const lootHeld = (g: Game) => g.lair?.loot ?? 0;
