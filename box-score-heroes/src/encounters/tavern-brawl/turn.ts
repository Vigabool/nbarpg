/** The Tavern Brawl's enemy turn: the Ballad and Brick's grab first, then Throw Out, the brawlers, the damages and the floor. */
import { CLASS_INFO } from '../../content';
import { countdown, disabledTag, snapshot, splitSince, statSnap, type Enemy, type Frame, type Game, type HordeCall } from '../../engine';
import { ITEMS, brawlOf, brawlOver, brawlers, damagesPoints, eyer, heroWord, itemName, lute, newBrawler, newItemDue, stepIns, throwPoints } from './rules';
import type { ItemId } from './state';

/** The start of the enemy turn: the Ballad plays (or Lute strikes it up), and Brick grabs the item he has his eye on. */
export function brawlTurnStart(g: Game, frames: Frame[]) {
  const b = brawlOf(g);
  const t = g.tuning;
  b.ballad = false;
  b.armed = 0;
  const l = lute(g);
  if (l && l.disabled) {
    if (l.fuse === 1) l.fuse = t.brawlBalladEvery;
    frames.push({ game: snapshot(g), text: `${l.name} is Disabled: no Ballad this turn.`, side: 'party', actor: l.id, tag: disabledTag(l, 'ballad') });
  } else if (l) {
    if (countdown(l, t.brawlBalladEvery)) {
      b.ballad = true;
      frames.push({
        game: snapshot(g),
        text: `🎻 ${l.name} plays the Ballad: every rival’s strike +${t.brawlBalladBonus}, and every brawler breaks ${t.brawlBalladBreaks} this turn.`,
        side: 'horde',
        actor: l.id,
        tag: { ev: 'ballad', who: l.name, step: 'plays' },
      });
    } else
      frames.push({
        game: snapshot(g),
        text: `🎻 ${l.name} strikes up the Ballad: it plays next turn unless he’s hit or Disabled first.`,
        side: 'horde',
        actor: l.id,
        tag: { ev: 'ballad', who: l.name, step: 'strikes' },
      });
  }
  // The rival who eyed an item grabs it, if it's still on the floor and he's still in the horde's play.
  const k = eyer(g);
  b.armedBy = undefined;
  if (t.brawlHordeGrabs && k && !k.disabled && b.eyed && b.floor.includes(b.eyed) && g.call?.actors.includes(k.id)) {
    const item = b.eyed;
    b.floor = b.floor.filter((i) => i !== item);
    b.eyed = undefined;
    b.armed = t.brawlBrickGrab;
    b.armedBy = k.id;
    b.brickGot += 1;
    frames.push({
      game: snapshot(g),
      text: `${k.name} grabs the ${itemName(item)} off the floor: his swing +${t.brawlBrickGrab}.`,
      side: 'horde',
      actor: k.id,
      tag: { ev: 'item-grab', who: k.name, item },
    });
  }
}

/** Added to a rival's strike: the Ballad, and Brick's grabbed item. */
export function brawlStrikeBonus(g: Game, actor: Enemy): number {
  const b = brawlOf(g);
  let n = b.ballad ? g.tuning.brawlBalladBonus : 0;
  if (actor.id === b.armedBy && b.armed) {
    n += b.armed;
    b.armed = 0;
  }
  return n;
}

/**
 * Throw Out: Grog throws the hero out the door. No damage, and Dodge doesn't help (it isn't a hit): they sit out your
 * next possession, and the horde scores. Only a stop (defense, and Armor on that hero) or a Disable saves them.
 */
export function throwOut(g: Game, actor: Enemy, call: HordeCall, frames: Frame[]) {
  const b = brawlOf(g);
  const w = g.heroes.warrior;
  let cls = call.target;
  if (actor.taunted && w.benched === 0 && w.hp > 0 && !w.outside) cls = 'warrior';
  const h = cls ? g.heroes[cls] : undefined;
  b.throws += 1;
  if (!h || h.benched > 0 || h.hp <= 0 || h.outside || h.swallowed) {
    frames.push({
      game: snapshot(g),
      text: `${actor.name} · Throw Out: ${cls ? `${heroWord(cls)} is already down` : 'nobody to throw'}.`,
      side: 'info',
      actor: actor.id,
      tag: { ev: 'throw-out', who: actor.name, hero: cls ?? undefined, missed: true },
    });
    return;
  }
  const from = statSnap(g);
  const pts = throwPoints(g);
  h.outside = true;
  b.out[h.cls] = g.possession + 1;
  b.thrown += 1;
  b.throwPts += pts;
  g.score.horde += pts;
  g.stats.horde.hits += pts;
  frames.push({
    game: snapshot(g),
    text: `${actor.name} · Throw Out: ${heroWord(h.cls)} goes out the door and sits out your next possession: +${pts}`,
    side: 'horde',
    actor: actor.id,
    target: h.cls,
    pts,
    tag: { ev: 'throw-out', who: actor.name, hero: h.cls, split: splitSince(g, from) },
  });
}

/** The horde's objective turn: brawlers stagger in, the damages, and the brawl knocks a new item loose for Brick to eye. */
export function brawlTurn(g: Game, frames: Frame[]) {
  const b = brawlOf(g);
  const t = g.tuning;
  const held = g.sanctuary > 0;
  const n = stepIns(g);
  for (let i = 0; i < n; i++) g.enemies.push(newBrawler(g));
  if (n)
    frames.push({
      game: snapshot(g),
      text: `${n} drunken brawler${n === 1 ? ' staggers' : 's stagger'} into the fight.`,
      side: 'horde',
      target: 'gate',
      tag: { ev: 'brawl-in', brawlers: n },
    });
  // The damages: every brawler standing breaks something. Sanctuary holds them back.
  const standing = brawlers(g).length;
  const pts = held ? 0 : damagesPoints(g, standing);
  if (pts) {
    const from = statSnap(g);
    g.score.horde += pts;
    g.stats.horde.objective += pts;
    b.damagesPts += pts;
    b.broken += standing * (b.ballad ? t.brawlBalladBreaks : 1);
    if (b.ballad) b.balladPts += standing * t.brawlDamages * (t.brawlBalladBreaks - 1);
    frames.push({
      game: snapshot(g),
      text: `The damages: ${standing} brawler${standing === 1 ? '' : 's'} break${standing === 1 ? 's' : ''} ${b.ballad ? 'twice as much' : 'the furniture'}: +${pts}.`,
      side: 'horde',
      pts,
      target: 'gate',
      tag: { ev: 'damages', brawlers: standing, ballad: b.ballad, split: splitSince(g, from) },
    });
  }
  b.ballad = false;
  // The brawl knocks an item loose (a new kind first, bumping the oldest if the floor is full), unless the brawl is over.
  if (!brawlOver(g))
    for (let k = 0; k < t.brawlDrop; k++) {
      const fresh = newItemDue(g);
      let item: ItemId | undefined = fresh;
      if (!item && b.floor.length < t.brawlFloor && b.met.length) {
        const pool = b.met.filter((i) => !b.floor.includes(i));
        if (pool.length) item = pool[b.rot++ % pool.length];
      }
      if (!item) break;
      if (!b.met.includes(item)) b.met.push(item);
      if (b.floor.length >= t.brawlFloor) b.floor.shift();
      b.floor.push(item);
      frames.push({
        game: snapshot(g),
        text: `The brawl knocks a ${itemName(item)} loose${fresh ? ' (new!)' : ''}: ${ITEMS[item].does}.`,
        side: 'info',
        target: 'gate',
        tag: { ev: 'item-drop', item, fresh: !!fresh },
      });
    }
}

/** The end of a possession: thrown-out heroes walk back in, and the pick resets. */
export function brawlEnd(g: Game, frames: Frame[]) {
  const b = brawlOf(g);
  b.pick = undefined;
  b.bottle = false;
  b.grab = undefined;
  for (const [c, missed] of Object.entries(b.out) as [keyof typeof b.out, number][]) {
    if (g.possession < missed) continue;
    const h = g.heroes[c];
    h.outside = false;
    delete b.out[c];
    frames.push({
      game: snapshot(g),
      text: `The ${CLASS_INFO[c].name} walks back in through the door.`,
      side: 'party',
      actor: c,
      tag: { ev: 'back-in', hero: c },
    });
  }
}
