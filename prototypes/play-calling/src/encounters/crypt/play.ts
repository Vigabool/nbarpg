/** The Crypt in the party's play: its objects' takedowns, and what a takedown does to the ritual and the dead. */
import { enemyInfo, type Cls, type Move } from '../../content';
import { clone, goblin, onField, shortName as short, type Enemy, type Frame, type Game } from '../../engine';
import type { TakedownNote } from '../types';
import { isDead, phylWarded, phylactery, wardCount, warded } from './rules';

/** The graves and the phylactery score as objectives, in their own words. */
export function cryptTakedownOf(g: Game, e: Enemy, by: Cls, pts: number): string | undefined {
  void by;
  if (e.kind === 'grave') {
    g.stats.party.objectives += pts;
    return `The grave is consecrated and closes for good: +${pts}`;
  }
  if (e.kind === 'phylactery') {
    g.stats.party.objectives += pts;
    const wr = g.enemies.find((x) => x.kind === 'wraith');
    if (wr && wr.returnAt !== undefined) wr.returnAt = undefined;
    return `The phylactery shatters: +${pts}. ${
      g.crypt!.ritual.phase === 'lich'
        ? 'The Lich takes full damage now'
        : g.crypt!.ritual.phase === 'broken'
          ? 'The Necromancer’s soul has nowhere left to go: the Wraith won’t re-form'
          : 'His soul has nowhere to flee: if the Necromancer falls now, he stays down'
    }`;
  }
  return undefined;
}

/** The Restless Dead destroyed for good; the Necromancer before halftime (the ritual breaks, his Wraith); the Wraith re-forming; the Lich's phylactery. */
/** The Restless Dead: a weapon kill leaves a bone pile that rises next possession with half the HP. No points. */
export function restlessDead(g: Game, e: Enemy, by: Cls, frames: Frame[], rec: boolean): boolean {
  if (!(g.tuning.restless === 1 && e.undead && !e.pureHit && e.maxHp > 2)) return false;
  e.pile = true;
  e.undead -= 1;
  e.prevMax = e.maxHp;
  e.maxHp = Math.max(2, Math.floor(e.maxHp / 2));
  e.onRam = false;
  const text = `${e.name} crumbles into a bone pile (rises next possession with ${e.maxHp} HP)`;
  if (rec) frames.push({ game: clone(g), text, side: 'info', actor: by, target: e.id, kind: 'ko', tag: { ev: 'bone-pile', who: e.name } });
  return true;
}

export function cryptOnTakedown(g: Game, e: Enemy, by: Cls, k: TakedownNote) {
  void by;
  if (e.undead !== undefined && g.tuning.restless === 1) {
    k.text = `${e.name} is destroyed for good: +${k.pts}`;
    k.ko.forGood = true;
  }
  // The Necromancer before halftime: the ritual breaks, and he rises as a Wraith while the phylactery holds his soul.
  if (e.necro && g.crypt!.ritual.phase === 'ritual') {
    g.crypt!.ritual.phase = 'broken';
    k.pts += g.tuning.necroBounty;
    g.stats.party.objectives += g.tuning.necroBounty;
    k.text += `, and the ritual breaks: +${g.tuning.necroBounty}`;
    k.ko.ritualBreaks = true;
    if (phylactery(g)) {
      g.enemies.push({
        ...goblin(`e${g.nextId++}`, g.tuning, 1, 'crypt'),
        kind: 'wraith',
        name: enemyInfo('wraith', 'crypt').name,
        player: e.player,
        team: e.team,
        tier: e.tier,
        undead: undefined,
        maxHp: Math.round(e.maxHp * 0.7),
        hp: Math.round(e.maxHp * 0.7),
        damage: e.damage,
        points: g.tuning.championPoints,
        champ: true,
        intangible: true,
        solid: false,
        arrived: false,
        returnAt: g.possession + 1,
      });
      k.text += '. His soul flees into the phylactery: he rises as a Wraith next possession';
    }
  }
  // The Wraith re-forms while the phylactery stands.
  if (e.kind === 'wraith') {
    if (phylactery(g)) {
      e.returnAt = g.possession + g.tuning.wraithReform;
      k.text += ` (re-forms in ${g.tuning.wraithReform} possessions: the phylactery holds his soul)`;
    } else {
      k.text = `${e.name} is destroyed for good: +${k.pts}`;
      k.ko.forGood = true;
    }
  }
  if (e.kind === 'lich') {
    const ph = phylactery(g);
    if (ph) {
      ph.hp = 0;
      ph.down = true;
      k.text += '; its phylactery crumbles';
    }
  }
  // The Wight's bounty, before the end of Q1.
  if (e.kind === 'shaman' && g.crypt!.bounty === 'open') {
    g.crypt!.bounty = 'won';
    k.pts += g.tuning.bountyPoints;
    g.stats.party.objectives += g.tuning.bountyPoints;
    k.text += `, and the ${e.name.replace('Goblin ', '')} bounty: +${g.tuning.bountyPoints}`;
    k.ko.bounty = e.name.replace('Goblin ', '');
  }
}

type Strike = { fire: boolean; holy: boolean; spell: boolean; note: (s: string) => void };

/** Why a hit can't land in the Crypt: graves and the phylactery take only holy damage, the ward, and the Wraith (only spells and holy hits touch it; the first makes it solid). */
export function cryptGuarded(g: Game, e: Enemy, s: Strike): string | undefined {
  const { fire, holy, spell, note } = s;
  if (e.kind === 'grave' && !holy) {
    return 'only holy damage consecrates a grave';
  }
  if (e.kind === 'phylactery' && !holy) {
    return 'only holy damage touches the phylactery';
  }
  if (g.tuning.restless === 2 && e.kind === 'goblin' && !fire && !holy) {
    return 'only fire or holy damage touches skeletons';
  }
  if (e.kind === 'phylactery' && phylWarded(g)) {
    return `the phylactery is guarded by ${wardCount(g)} skeletons`;
  }
  if (e.necro && warded(g)) {
    return `the Necromancer is warded by ${wardCount(g)} skeletons`;
  }
  if (e.intangible && !e.solid) {
    if (!spell && !holy) {
      return `passes through the ${short(e)}`;
    }
    e.solid = true;
    note(`the ${short(e)} turns solid`);
  }
  return undefined;
}

/** Holy damage is ×1.5 against the dead. */
export const cryptStrikeMult = (g: Game, e: Enemy, s: { holy: boolean }) => (s.holy && isDead(g, e) ? 1.5 : 1);

/** The phylactery shields the Lich and its Death Knight: half damage while it stands. A fire or holy hit is pure (the Restless Dead don't leave a bone pile). */
export function cryptDamageTo(g: Game, e: Enemy, d: number, s: Strike): number {
  const { note } = s;
  if ((e.kind === 'lich' || e.kind === 'sharpshooter') && phylactery(g)) {
    d = d / 2;
    note(`the phylactery shields the ${e.name}: half damage`);
  }
  e.pureHit = s.fire || s.holy;
  return d;
}

/** A Smite that destroys one of the dead arcs to the next skeleton, up to 3 kills. */
export function cryptAfterStrike(
  g: Game,
  m: Move,
  res: { x: Enemy; d: number }[],
  ctx: { hit: (e: Enemy, dmg: number) => number; roles: Record<string, 'split' | 'arc'>; note: (s: string) => void },
) {
  if (m.id === 'smite') {
    let kills = res.filter((r) => isDead(g, r.x) && r.x.hp <= 0).length;
    let arcs = 0;
    while (kills > 0 && kills < 3) {
      const next = onField(g).find((e) => e.kind === 'goblin' && !res.some((r) => r.x.id === e.id));
      if (!next) break;
      const d = ctx.hit(next, m.damage!);
      res.push({ x: next, d });
      ctx.roles[next.id] = 'arc';
      arcs += 1;
      if (next.hp > 0) break;
      kills += 1;
    }
    if (arcs) ctx.note(`Smite arcs to ${arcs} more skeleton${arcs > 1 ? 's' : ''}`);
  }
}
