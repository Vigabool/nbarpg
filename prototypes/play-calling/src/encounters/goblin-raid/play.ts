// The Goblin Raid's part in the party's play: the charges defused and the rout.
import type { Cls } from '../../content';
import type { Enemy, Game } from '../../engine';
import type { TakedownNote } from '../types';
import { troll } from './rules';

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
