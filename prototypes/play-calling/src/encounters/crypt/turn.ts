/** The Crypt's enemy turn: the Wight's Raise Dead, the Death Bolt and the Wail, the Shambling Mass, the ritual, the graves and the loose dead. */
import {
  activeHeroes,
  disabledTag,
  minion,
  hordeHit,
  onField,
  quarterOf,
  sanctuaryHolds,
  type Defense,
  type Enemy,
  type Frame,
  type Game,
  snapshot,
} from '../../engine';
import type { Cls } from '../../content';
import type { TurnCtx } from '../types';
import { deadPoints, massMeal, piles, ritualPoints, wardCount, wight } from './rules';

/** The Wight casts Raise Dead when there are bone piles to raise (before the horde's play). */
export function raiseDead(g: Game, frames: Frame[]) {
  // The Wight casts Raise Dead when there are bone piles to raise.
  const w = onField(g).find((e) => e.wight);
  if (w && w.disabled)
    frames.push({
      game: snapshot(g),
      text: `${w.name} is Disabled: no cast and no Unholy Vigor this turn.`,
      side: 'party',
      actor: w.id,
      tag: disabledTag(w, 'vigor'),
    });
  else if (w) {
    const ps = piles(g);
    if (ps.length) {
      for (const e of ps) {
        e.pile = false;
        e.down = false;
        e.maxHp = e.prevMax ?? e.maxHp;
        e.hp = e.maxHp;
        e.undead = (e.undead ?? 0) + 1;
        e.onObjective = e.kind === 'minion';
        e.summonedThisTurn = true;
      }
      frames.push({
        game: snapshot(g),
        text: `${w.name} · Raise Dead: ${ps.length} bone pile${ps.length > 1 ? 's rise' : ' rises'} at full strength.`,
        side: 'horde',
        actor: w.id,
        tag: { ev: 'raise-dead', who: w.name, n: ps.length },
      });
    }
  }
}

/** After the horde's play: the Death Bolt and the Wail (held off by Sanctuary on hallowed ground), then the Shambling Mass feeds. */
export function cryptAfterCall(g: Game, t: TurnCtx) {
  const { off, defense, frames } = t;
  // Sanctuary in the Crypt after the ritual: the holy ground keeps the Death Bolt and the Wail from the heroes.
  const hallowed = g.encounter === 'crypt' && g.sanctuary > 0 && g.crypt!.ritual.phase !== 'ritual';
  const unholy = onField(g).find((e) => (e.kind === 'lich' || e.kind === 'wraith') && !e.disabled);
  if (hallowed && unholy)
    frames.push({
      game: snapshot(g),
      text: `Sanctuary holds: the ${unholy.kind === 'lich' ? 'Lich’s Death Bolt' : 'Wraith’s Wail'} can’t reach the heroes this turn.`,
      side: 'party',
      actor: unholy.id,
      tag: { ev: 'held', what: unholy.kind === 'lich' ? 'bolt' : 'wail' },
    });
  // The Lich: Death Bolt every enemy turn: 1.5× to the lowest-HP hero, ignoring Armor.
  const lich = hallowed ? undefined : onField(g).find((e) => e.kind === 'lich');
  if (lich) {
    const target = activeHeroes(g)
      .filter((x) => !x.untargetable)
      .sort((a, b) => a.hp - b.hp)[0];
    if (target && !lich.disabled)
      hordeHit(g, lich, target.cls, Math.round(lich.damage * (g.tuning.boltMult - 1)), defense, off, frames, 'Death Bolt', { ignoreArmor: true });
  }
  // The Wraith: a Wail every enemy turn, part of its hit (wailMult) on the lowest-HP hero, ignoring Armor (a lesser Death Bolt).
  const wraith = hallowed ? undefined : onField(g).find((e) => e.kind === 'wraith');
  if (wraith && !wraith.disabled) {
    const target = activeHeroes(g)
      .filter((x) => !x.untargetable)
      .sort((a, b) => a.hp - b.hp)[0];
    if (target) hordeHit(g, wraith, target.cls, Math.round(wraith.damage * (g.tuning.wailMult - 1)), defense, off, frames, 'Wail', { ignoreArmor: true });
  }
  // The Crypt's Shambling Mass absorbs a standing skeleton (unless Disabled): its hit grows, and the guard thins.
  massTurn(g, frames);
}

function massTurn(g: Game, frames: Frame[]) {
  const meal = massMeal(g);
  if (!meal) return;
  const { mass, skeleton } = meal;
  skeleton.hp = 0;
  skeleton.down = true;
  skeleton.onObjective = false;
  mass.absorbed = (mass.absorbed ?? 0) + 1;
  mass.damage += g.tuning.massGrowth;
  frames.push({
    game: snapshot(g),
    text: `${mass.name} absorbs a skeleton: its hit grows to ${mass.damage} (${mass.absorbed} absorbed)${g.crypt!.ritual.phase === 'ritual' ? `, and ${wardCount(g)} skeletons guard the Necromancer` : ''}.`,
    side: 'horde',
    actor: mass.id,
    tag: { ev: 'absorb', who: mass.name, hit: mass.damage },
  });
}

function deadTurn(g: Game, frames: Frame[]) {
  const pts = deadPoints(g);
  if (!pts) return;
  g.score.horde += pts;
  g.stats.horde.pillage += pts;
  frames.push({
    game: snapshot(g),
    text: `The dead are loose: ${wardCount(g)} skeletons claw at the heroes: +${pts}.`,
    side: 'horde',
    pts,
    tag: { ev: 'loose-dead', skeletons: wardCount(g), split: { pillage: pts } },
  });
}

function ritualTurn(g: Game, off: Set<Cls>, defense: Defense, frames: Frame[]) {
  void off;
  void defense;
  if (g.crypt!.ritual.phase !== 'ritual') return;
  const pts = ritualPoints(g);
  g.crypt!.ritual.scored += pts;
  g.score.horde += pts;
  g.stats.horde.objective += pts;
  frames.push({
    game: snapshot(g),
    text: `The ritual: the Necromancer chants${wight(g) ? `, Unholy Vigor +${g.tuning.vigor}` : ''}: +${pts}.`,
    side: 'horde',
    target: 'gate',
    pts: pts || undefined,
    tag: { ev: 'ritual', ...(wight(g) ? { vigor: g.tuning.vigor } : {}), split: pts ? { objective: pts } : {} },
  });
  const graves = onField(g).filter((e) => e.kind === 'grave');
  for (const grave of graves) {
    const sk = minion(`e${g.nextId++}`, g.tuning, quarterOf(g.possession), 'crypt');
    sk.arrived = true;
    sk.onObjective = true;
    sk.summonedThisTurn = true;
    g.enemies.push(sk);
    void grave;
  }
  if (graves.length)
    frames.push({
      game: snapshot(g),
      text: `The open grave${graves.length > 1 ? 's raise' : ' raises'} ${graves.length} skeleton${graves.length > 1 ? 's' : ''}.`,
      side: 'horde',
      target: 'gate',
      tag: { ev: 'graves', n: graves.length },
    });
}

/** The Crypt's objective turn: the ritual and the open graves, then the loose dead; Sanctuary freezes them. */
export function cryptObjective(g: Game, t: TurnCtx) {
  const { off, defense, frames } = t;
  if (g.sanctuary > 0 && g.crypt!.ritual.phase === 'ritual') sanctuaryHolds(g, frames, 'the Ritual is');
  else if (g.sanctuary <= 0) {
    ritualTurn(g, off, defense, frames);
    deadTurn(g, frames);
  } else if (deadPoints(g) > 0)
    frames.push({ game: snapshot(g), text: 'Sanctuary holds: the loose dead are held back this turn.', side: 'party', tag: { ev: 'held', what: 'dead' } });
}

/** Wounded skeletons reknit to full at the end of every possession, so a skeleton has to fall in one. */
export function reknit(g: Game, frames: Frame[]) {
  if (g.tuning.reknit) {
    const hurt = g.enemies.filter((e) => e.kind === 'minion' && e.arrived && e.hp > 0 && e.hp < e.maxHp);
    for (const e of hurt) e.hp = e.maxHp;
    if (hurt.length)
      frames.push({
        game: snapshot(g),
        text: `The skeletons reknit: ${hurt.length} wounded ${hurt.length === 1 ? 'one is' : 'are'} back to full.`,
        side: 'horde',
        tag: { ev: 'reknit', n: hurt.length },
      });
  }
}

/**
 * Restless Dead: bone piles rise at their halved HP at the end of every possession. Returns the telling of it, which
 * comes after the Champions' returns.
 */
export function pilesRise(g: Game, frames: Frame[]): (() => void) | undefined {
  const rising = piles(g);
  for (const e of rising) {
    e.pile = false;
    e.down = false;
    e.hp = e.maxHp;
    e.onObjective = e.kind === 'minion';
  }
  if (!rising.length) return undefined;
  return () =>
    frames.push({
      game: snapshot(g),
      text: `${rising.length} bone pile${rising.length > 1 ? 's reassemble' : ' reassembles'}.`,
      side: 'info',
      tag: { ev: 'piles-rise', n: rising.length },
    });
}

/** The Necromancer's Wraith: rises once he falls, and re-forms at half HP while the phylactery stands. */
export function wraithReturns(g: Game, e: Enemy, frames: Frame[]): boolean {
  if (e.kind !== 'wraith') return false;
  const first = !e.arrived;
  e.arrived = true;
  if (!first) {
    e.maxHp = Math.max(4, Math.ceil(e.maxHp / 2));
    // A re-formed Wraith scores nothing: knocking it down buys time; breaking the phylactery ends it.
    e.points = 0;
  }
  e.hp = e.maxHp;
  frames.push({
    game: snapshot(g),
    text: first ? `The Necromancer rises as a Wraith (${e.hp} HP).` : `The Wraith re-forms with ${e.hp} HP.`,
    side: 'horde',
    actor: e.id,
    tag: { ev: 'wraith', hp: e.hp, first },
  });
  return true;
}

/** Halftime: the ritual completes, and a Necromancer still standing becomes the Lich; the open graves sink. */
export function cryptHalftime(g: Game) {
  // The Crypt: the ritual completes at halftime. A Necromancer still standing becomes the Lich.
  if (g.crypt!.ritual.phase === 'ritual') {
    const necro = g.enemies.find((e) => e.necro && e.hp > 0);
    const lich = g.enemies.find((e) => e.kind === 'lich');
    if (necro && lich) {
      necro.hp = 0;
      necro.down = true;
      necro.arrived = false;
      lich.arrived = true;
      lich.quarter = 3;
      lich.points = g.tuning.lichPoints;
      lich.maxHp = Math.round(lich.maxHp * g.tuning.lichHp);
      lich.hp = lich.maxHp;
      lich.player = necro.player ?? lich.player;
      g.crypt!.ritual.phase = 'lich';
      g.log.push({ t: 'The ritual completes: the Necromancer rises as the Lich.', side: 'horde' });
    }
  }
  // The Crypt: the open graves sink at halftime, so closing them only scores in the first half.
  if (g.tuning.graveSink) {
    const open = g.enemies.filter((e) => e.kind === 'grave' && e.hp > 0).length;
    if (open)
      g.log.push({ t: `The ${open === 1 ? 'open grave sinks' : `${open} open graves sink`} into the earth: no more points for closing them.`, side: 'info' });
    g.enemies = g.enemies.filter((e) => e.kind !== 'grave');
  }
}
