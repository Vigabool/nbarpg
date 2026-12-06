// The Goblin Raid's part in the party's play: the Shaman's spell broken, the Troll's toll, the charges defused and the rout.
import type { Cls } from '../../content';
import { clone, hordeHit, type Enemy, type Frame, type Game } from '../../engine';
import type { TakedownNote } from '../types';
import { siegeOn, troll } from './rules';

const short = (e: Enemy) => e.name.replace('Goblin ', '');

/** A hit that lands: the Shaman's spell breaks; a hit on the Chieftain (or the Troll) provokes the toll. */
export function raidAfterHit(g: Game, e: Enemy, dealt: number, by: Cls, note: (s: string) => void): boolean {
  if (!g.siege) return false;
  e.lastHitBy = by;
  // The Shaman about to strike: any damage breaks the spell, and it starts charging again.
  if (e.kind === 'shaman' && e.fuse === 1 && e.hp > 0 && siegeOn(g) && dealt < g.tuning.boltBreak)
    note(`too light to break the ${short(e)}’s spell (${g.tuning.boltBreak} needed)`);
  else if (e.kind === 'shaman' && e.fuse === 1 && e.hp > 0 && siegeOn(g)) {
    e.fuse = g.tuning.boltCharge;
    note(`the ${short(e)}’s Earthquake is broken`);
    g.last.crewDowns[by] = (g.last.crewDowns[by] ?? 0) + 1;
  }
  return e.kind === 'chieftain' || (!!e.troll && !!g.tuning.tollOnTroll);
}

/** After a scoring step: the toll, on a finisher (or any step, with tollEnablers). */
export function raidAfterStep(g: Game, frames: Frame[], s: { by: Cls; fin: boolean; provoked: boolean }) {
  if (s.provoked && (s.fin || g.tuning.tollEnablers)) payToll(g, s.by, frames);
}

/** A defused charge scores as an objective. */
export function raidTakedownOf(g: Game, e: Enemy, _by: Cls, pts: number): string | undefined {
  if (e.kind !== 'charge') return undefined;
  g.stats.party.objectives += pts;
  return `The charge is defused: +${pts}`;
}

/** The Chieftain falls, and the army routs. */
export function raidOnTakedown(g: Game, e: Enemy, by: Cls, k: TakedownNote) {
  if (e.kind === 'chieftain' && g.siege && !g.siege.routed) {
    k.text += rout(g, by);
    k.ko.routs = true;
  }
}

/**
 * The rout: the Chieftain is down, and nothing holds the army together. The ram is abandoned, the Sappers and the
 * Shaman flee (their charges with them), and so do the goblins unless the gate has fallen; no more waves come, and a standing Troll goes berserk. Returns the log's words.
 */
export function rout(g: Game, by: Cls): string {
  g.siege = { ...(g.siege ?? { tolled: [] }), routed: true, avenger: by };
  let sappers = 0;
  let shaman = false;
  let goblins = 0;
  // Before a breach the goblins flee with the rest (routGoblins); inside the town they keep pillaging.
  const scatter = !g.gate.breached && !!g.tuning.routGoblins;
  for (const x of g.enemies) {
    // The Wolf Riders answer to no one: the rout doesn't stop them coming, or send them home.
    if (x.kind === 'wolf') continue;
    if (!x.arrived && x.hp > 0) x.quarter = 99;
    if (!x.arrived || x.hp <= 0) continue;
    x.onRam = false;
    if (x.sapper || x.kind === 'shaman' || x.kind === 'charge') {
      x.hp = 0;
      x.down = true;
      if (x.sapper) sappers += 1;
      if (x.kind === 'shaman') shaman = true;
    } else if (scatter && x.kind === 'goblin') {
      x.hp = 0;
      x.down = true;
      goblins += 1;
    }
  }
  const t = troll(g);
  if (t) {
    t.berserk = true;
    t.taunted = false;
    t.disabled = false;
  }
  const who = [
    goblins ? `${goblins > 1 ? `${goblins} goblins` : 'the last goblin'}` : '',
    sappers > 1 ? 'the Sappers' : sappers ? 'the Sapper' : '',
    shaman ? 'the Shaman' : '',
  ].filter(Boolean);
  const many = goblins + sappers + (shaman ? 1 : 0) > 1;
  const flee = who.length ? `${who.length > 1 ? `${who.slice(0, -1).join(', ')} and ${who[who.length - 1]}` : who[0]} flee${many ? '' : 's'}, ` : '';
  const lead = `${g.gate.breached ? '' : 'the ram is abandoned, '}${flee}`;
  return `. The army routs: ${lead ? `${lead}and no` : 'no'} more goblins are coming${g.enemies.some((e) => e.kind === 'wolf' && !e.arrived && e.hp > 0) ? ' (the Wolf Riders still ride in at halftime)' : ''}${t ? '. The Troll goes berserk' : ''}`;
}

/** The Troll's toll: it hits back the hero who damaged the Chieftain (or itself), once a possession. */
function payToll(g: Game, cls: Cls, frames: Frame[]) {
  const t = troll(g);
  if (!t || !g.siege || g.siege.tolled.includes(cls)) return;
  const h = g.heroes[cls];
  if (h.benched > 0 || h.hp <= 0) return;
  g.siege.tolled.push(cls);
  if (t.disabled) {
    frames.push({ game: clone(g), text: `${t.name} is Disabled: no toll.`, side: 'party', actor: t.id, tag: { ev: 'disabled', who: t.name, what: 'toll' } });
    return;
  }
  const before = g.score.horde;
  hordeHit(g, t, cls, Math.round(t.damage * (g.tuning.tollMult - 1)), {}, new Set(), frames, 'toll', { sure: !!g.tuning.trollSure });
  g.stats.horde.toll = (g.stats.horde.toll ?? 0) + (g.score.horde - before);
}
