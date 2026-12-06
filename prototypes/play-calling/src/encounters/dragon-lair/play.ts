// The Dragon's Lair during the party's play: guarded chests, the Mimic, Dragonscale and the ambush, hits on its
// Priest, Wyrmling and Gorger, loud moves, and what its takedowns do.
import { CLASS_INFO, enemyInfo, type Cls, type HordePlay, type EnemyKind, type Move } from '../../content';
import { hordeHit, isObject, onField, quarterOf, type Enemy, type Frame, type Game } from '../../engine';
import { chestLocked, guardsOf, isDragonkin, makeNoise } from './rules';

const short = (e: Enemy) => e.name.replace('Goblin ', '');

/** The Dragon's Lair: once awake, the dragon strikes in the horde's plays (first, or after the other hitters: dragonCalls). */
export function lairActors(g: Game, s: HordePlay['steps'][number]): EnemyKind[] {
  if (!g.lair || s.kind !== 'hit' || !g.tuning.dragonCalls) return s.actors;
  return g.tuning.dragonCalls === 2 ? ['dragon', ...s.actors] : [...s.actors, 'dragon'];
}

/** A chest still guarded can't be hit. */
export function guarded(g: Game, e: Enemy): string | undefined {
  if (!chestLocked(g, e)) return undefined;
  const n = guardsOf(g, e).length;
  return `the chest is guarded by ${n} kobold${n > 1 ? 's' : ''}`;
}

/** A chest that's really a Mimic shows its teeth (and bites back after this step). The builder's preview and the bots see a chest like any other. */
export function onStruck(g: Game, e: Enemy, by: Cls, note: (s: string) => void) {
  if (e.mimic && e.kind === 'chest') revealMimic(g, e, by, note);
}

/** A chest that's really a Mimic: it turns into a guardian with its own HP, and bites the hero who struck it after the step. */
function revealMimic(g: Game, e: Enemy, by: Cls, note: (s: string) => void) {
  const mult = g.difficulty === 'normal' ? 1 : g.tuning.hardMult;
  e.kind = 'mimic';
  e.name = enemyInfo('mimic', g.encounter).name;
  e.maxHp = Math.round(g.tuning.mimicHp * mult);
  e.hp = e.maxHp;
  e.damage = Math.round(g.tuning.mimicDamage * mult);
  e.points = g.tuning.championPoints;
  e.tier = 'average';
  if (g.lair) g.lair.bite = by;
  note('it’s a Mimic');
}

/** The Mimic's bite on the hero who opened it (Dodge can't avoid it). */
export function mimicBite(g: Game, frames: Frame[]) {
  const by = g.lair?.bite;
  if (!g.lair || !by) return;
  g.lair.bite = undefined;
  const m = onField(g).find((e) => e.kind === 'mimic');
  if (!m) return;
  hordeHit(g, m, by, 0, {}, new Set(), frames, 'bite', { sure: true });
}

/** Dragonscale halves fire; a hit on the sleeping dragon is an ambush, and it wakes. */
export function damageTo(g: Game, e: Enemy, d: number, hit: { fire: boolean; note: (s: string) => void }): number {
  const { fire, note } = hit;
  if (g.lair) {
    if (fire && isDragonkin(g, e)) {
      d = d / 2;
      note(`Dragonscale: the ${short(e)} takes half from fire`);
    }
    if (e.asleep) {
      d *= g.tuning.ambushMult;
      g.lair.ambushed = true;
      note(`an ambush on the sleeping Dragon (×${g.tuning.ambushMult}): it wakes after your play`);
    }
  }
  return d;
}

/** A hit that lands on the Priest, the Wyrmling or the Gorger. */
export function afterHit(g: Game, e: Enemy, dealt: number, by: Cls, note: (s: string) => void) {
  const h = g.heroes[by];
  // The Scale Priest: any damage breaks its chant, and it starts over.
  if (g.lair && dealt > 0 && e.kind === 'shaman' && e.hp > 0 && (e.fuse ?? 0) <= 1 && e.fuse !== undefined) {
    e.fuse = g.tuning.chantCharge;
    note(`the ${short(e)}’s chant breaks`);
    g.last.crewDowns[h.cls] = (g.last.crewDowns[h.cls] ?? 0) + 1;
  }
  // The Wyrmling: any damage makes it drop the gold it's running off with.
  if (g.lair && dealt > 0 && e.kind === 'cutthroat' && e.hp > 0 && e.carrying) {
    g.lair.loot += e.carrying;
    note(`the ${short(e)} drops the ${e.carrying} gold it was carrying`);
    e.carrying = 0;
    g.last.crewDowns[h.cls] = (g.last.crewDowns[h.cls] ?? 0) + 1;
  }
  // The Gorger: a big enough hit breaks its rear; any damage cuts toward a swallowed hero.
  if (g.lair && dealt > 0 && e.kind === 'gorger' && e.hp > 0) {
    if (e.rearAt && dealt >= g.tuning.gorgerBreak) {
      note(`the Gorger’s lunge at the ${CLASS_INFO[e.rearAt].name} breaks`);
      if (g.lair.gorger) g.lair.gorger.breaks += 1;
      e.rearAt = undefined;
    } else if (e.rearAt) note(`too light to break the Gorger’s lunge (${g.tuning.gorgerBreak} in one hit)`);
    if (e.inside) {
      e.cut = (e.cut ?? 0) + dealt;
      if (e.cut >= g.tuning.cutOut) {
        const freed = e.inside;
        if (g.lair.gorger) g.lair.gorger.cuts += 1;
        g.heroes[freed].swallowed = false;
        e.inside = undefined;
        e.cut = 0;
        g.score.party += g.tuning.cutPoints;
        g.stats.party.objectives += g.tuning.cutPoints;
        g.stats.heroes[h.cls].pts += g.tuning.cutPoints;
        note(`the ${CLASS_INFO[freed].name} is cut out of the Gorger (+${g.tuning.cutPoints})`);
      } else note(`${e.cut} of ${g.tuning.cutOut} to cut the ${CLASS_INFO[e.inside].name} out`);
    }
  }
}

/** An area move that deals damage is loud. */
export function afterScoredStep(g: Game, m: Move, deals: boolean) {
  if (g.lair && deals && m.targets === 'all') makeNoise(g, g.tuning.noiseArea, m.name);
}

/** The Lair's own takedowns: a chest opened, a snare or vent, the dragon slain. Undefined for anything else. */
export function takedownOf(g: Game, e: Enemy, by: Cls, pts: number): string | undefined {
  if (e.kind === 'chest' && g.lair) {
    g.stats.party.objectives += pts;
    g.lair.loot += g.tuning.chestGold;
    g.lair.opened += 1;
    makeNoise(g, g.tuning.noiseChest, 'chest');
    g.last.crewDowns[by] = (g.last.crewDowns[by] ?? 0) + 2;
    return `The chest bursts open: +${pts} and ${g.tuning.chestGold} gold (loud: noise +${g.tuning.noiseChest})`;
  }
  if (e.kind === 'trap' || e.kind === 'vent') {
    g.stats.party.objectives += pts;
    return e.kind === 'trap' ? `The snare is disarmed: +${pts}` : `The fire vent is blocked for good: +${pts}`;
  }
  if (e.kind === 'dragon' && g.lair) {
    g.stats.party.takedowns += pts;
    g.lair.slain = true;
    return `The Dragon is slain: +${pts}. The hoard is yours, and the heroes win`;
  }
  return undefined;
}

/** Any takedown: noise, the Gorger's meals, a swallowed hero climbing out, a guard's Stop, Thief!, dropped gold. Returns words for the log. */
export function afterTakedown(g: Game, e: Enemy, by: Cls): string {
  let text = '';
  // The Dragon's Lair: takedowns make noise; guards taken down provoke Stop, Thief!; a Wyrmling down drops its haul.
  if (g.lair && !isObject(e) && e.kind !== 'dragon' && e.kind !== 'gorger' && quarterOf(g.possession) <= 2)
    g.lair.meals = (g.lair.meals ?? 0) + (e.kind === 'goblin' ? 1 : 2);
  if (g.lair?.gorger && e.kind === 'gorger') g.lair.gorger.downAt = g.possession;
  if (g.lair && e.kind === 'gorger' && e.inside) {
    const h = g.heroes[e.inside];
    h.swallowed = false;
    text += ` and the ${CLASS_INFO[e.inside].name} climbs out`;
    e.inside = undefined;
  }
  if (g.lair && !isObject(e) && e.kind !== 'dragon') {
    makeNoise(g, e.kind === 'goblin' ? g.tuning.noiseKobold : g.tuning.noiseChampion, e.kind === 'goblin' ? 'kobold' : 'guardian');
    if (e.kind === 'goblin' && e.guardOf) g.last.crewDowns[by] = (g.last.crewDowns[by] ?? 0) + 1;
    if (e.carrying) {
      g.lair.loot += e.carrying;
      text += ` and drops the ${e.carrying} gold it was carrying`;
      e.carrying = 0;
    }
  }
  return text;
}
