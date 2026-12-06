/** The Goblin Raid's objective turn: the siege on the gate (charges, Sappers, the Earthquake, the ram), the pillage, and the Wolf Riders. */
import { enemyInfo, tierIndex } from '../../content';
import {
  activeHeroes,
  addSplit,
  clone,
  hordeHit,
  disabledTag,
  goblin,
  onField,
  quarterOf,
  sanctuaryHolds,
  type Enemy,
  type Frame,
  type Game,
} from '../../engine';
import type { TurnCtx } from '../types';
import { shamanCast, boltDamage, chargeDamage, charges, crew, gatePoints, pushing, ramHit, riders, wolfRaiding } from './rules';

/**
 * The Wolf Riders' turn: while the gate stands (and the army hasn't routed) each torches it for wolfGate; once the
 * gate is down or the army routs, each raids the town for wolfRaid. Sanctuary holds them back.
 */
function wolfTurn(g: Game, frames: Frame[]) {
  const rs = riders(g);
  if (!rs.length) return;
  const n = rs.length;
  const who = n === 1 ? 'A Wolf Rider' : `${n} Wolf Riders`;
  if (g.sanctuary > 0) {
    frames.push({ game: clone(g), text: `Sanctuary holds: the Wolf Riders are held back this turn.`, side: 'party', tag: { ev: 'held', what: 'wolves' } });
    return;
  }
  if (!wolfRaiding(g)) {
    const before = g.stats.horde.gate;
    if (hitGate(g, n * g.tuning.wolfGate, frames, `🐺 ${who} ${n === 1 ? 'torches' : 'torch'} the gate for {d}`, 0, false, { by: 'wolves', riders: n }))
      addSplit(frames, { wolves: g.stats.horde.gate - before });
    g.stats.horde.wolves = (g.stats.horde.wolves ?? 0) + g.stats.horde.gate - before;
    return;
  }
  const pts = n * g.tuning.wolfRaid;
  if (!pts) return;
  g.score.horde += pts;
  g.stats.horde.pillage += pts;
  g.stats.horde.wolves = (g.stats.horde.wolves ?? 0) + pts;
  frames.push({
    game: clone(g),
    text: `🐺 ${who} ${n === 1 ? 'raids' : 'raid'} the town: +${pts}.`,
    side: 'horde',
    pts,
    tag: { ev: 'wolf-raid', riders: n, split: { pillage: pts, wolves: pts } },
  });
}
/** Damage to the gate: scores 1 per ramPer and +breachBonus if it falls (then the goblins pour in). Returns the points. */
function hitGate(
  g: Game,
  d: number,
  frames: Frame[],
  text: string,
  extra = 0,
  fuse = false,
  what: { by: 'ram' | 'charge' | 'earthquake' | 'wolves'; riders?: number } = { by: 'ram' },
): number {
  d = Math.min(d, g.gate.hp);
  if (d <= 0 || g.gate.breached) return 0;
  let pts = gatePoints(g, d) + extra;
  g.gate.dmg += d;
  g.gate.hp -= d;
  let t = text.replace('{d}', String(d));
  if (g.gate.hp <= 0) {
    g.gate.breached = true;
    t += `. The gate falls: +${g.tuning.breachBonus}, and the goblins pour into the city`;
    for (const e of onField(g)) e.onRam = false;
    // The siege is over: unexploded charges no longer matter.
    for (const c of charges(g)) {
      c.hp = 0;
      c.down = true;
    }
  }
  pts = Math.max(0, pts);
  g.score.horde += pts;
  g.stats.horde.gate += pts;
  if (fuse) g.stats.horde.fuses = (g.stats.horde.fuses ?? 0) + pts;
  frames.push({
    game: clone(g),
    text: `${t}${pts ? `: +${pts}` : ''}.`,
    side: 'horde',
    target: 'gate',
    pts: pts || undefined,
    tag: { ev: 'gate', ...what, dmg: d, gateFalls: g.gate.breached, split: pts ? { gate: pts } : {} },
  });
  return pts;
}
/**
 * The siege's enemy turn, while the gate stands: last turn's charges blow, the Sappers plant (each every
 * sapperReplant turns), the Shaman's Earthquake charges or strikes, and the ram hits. A routed army does none of it.
 */
function siegeTurn(g: Game, ramBoost: number, frames: Frame[]) {
  if (g.siege?.routed) return;
  for (const c of charges(g)) {
    if (g.gate.breached) break;
    c.hp = 0;
    c.down = true;
    hitGate(g, c.gateDmg ?? 0, frames, '💣 A charge blows at the gate: {d} damage', 0, true, { by: 'charge' });
  }
  for (const sp of onField(g).filter((e) => e.sapper)) {
    if (g.gate.breached) break;
    if (sp.disabled) {
      frames.push({ game: clone(g), text: `${sp.name} is Disabled: no charge this turn.`, side: 'party', actor: sp.id, tag: disabledTag(sp, 'charge') });
      continue;
    }
    if ((sp.fuse ?? 1) > 1) {
      sp.fuse = (sp.fuse ?? 1) - 1;
      continue;
    }
    sp.fuse = g.tuning.sapperReplant;
    const c: Enemy = {
      ...goblin(`e${g.nextId++}`, g.tuning, quarterOf(g.possession)),
      kind: 'charge',
      name: enemyInfo('charge').name,
      maxHp: g.tuning.chargeHp,
      hp: g.tuning.chargeHp,
      damage: 0,
      points: 1,
      arrived: true,
      summonedThisTurn: true,
      gateDmg: chargeDamage(g, sp),
    };
    g.enemies.push(c);
    frames.push({
      game: clone(g),
      text: `${sp.name} plants a charge at the gate: it blows next turn for ${c.gateDmg} damage unless a hit defuses it.`,
      side: 'horde',
      actor: sp.id,
      target: 'gate',
      tag: { ev: 'plant', who: sp.name },
    });
  }
  const shaman = onField(g).find((e) => e.kind === 'shaman' && e.fuse !== undefined);
  if (shaman && !g.gate.breached) {
    if (shaman.disabled)
      frames.push({
        game: clone(g),
        text: `${shaman.name} is Disabled: the Earthquake doesn’t charge.`,
        side: 'party',
        actor: shaman.id,
        tag: disabledTag(shaman, 'earthquake'),
      });
    else if ((shaman.fuse ?? 1) > 1) {
      shaman.fuse = (shaman.fuse ?? 1) - 1;
      frames.push({
        game: clone(g),
        text: `${shaman.name} charges an Earthquake: it strikes the gate next turn unless a hit breaks the spell.`,
        side: 'horde',
        actor: shaman.id,
        target: 'gate',
        tag: { ev: 'quake-charge', who: shaman.name },
      });
    } else {
      shaman.fuse = g.tuning.boltCharge;
      hitGate(g, boltDamage(g, shaman), frames, `🌋 ${shaman.name} · Earthquake strikes the gate for {d}`, 0, true, { by: 'earthquake' });
    }
  }
  if (g.gate.breached) return;
  const p = pushing(g);
  if (p.length > 0) {
    const d = ramHit(g, p.length, ramBoost);
    hitGate(g, d, frames, `The ram hits the gate for {d}${p.length < 4 ? ` (${p.length} of 4 crew pushing)` : ''}`, g.tuning.pushPoints);
  } else if (crew(g).length > 0)
    frames.push({ game: clone(g), text: 'The ram stalls: no crew pushing.', side: 'info', target: 'gate', tag: { ev: 'ram-stalls' } });
}
/** The Goblin Raid's objective turn: the siege on the gate (charges, Sappers, the Earthquake, the ram) or the pillage, then the Wolf Riders. */
export function raidObjective(g: Game, t: TurnCtx) {
  const { ramBoost, frames } = t;
  if (g.sanctuary > 0) sanctuaryHolds(g, frames);
  // The siege: charges, Sappers, the Shaman's Earthquake and the ram on the gate; once it falls, the pillage.
  else if (!g.gate.breached) siegeTurn(g, ramBoost, frames);
  else {
    const pillagers = onField(g).filter((e) => e.kind === 'goblin' && !e.summonedThisTurn);
    const pts = g.tuning.pillageCap > 0 ? Math.min(g.tuning.pillageCap, pillagers.length) : pillagers.length;
    if (pts) {
      g.score.horde += pts;
      g.stats.horde.pillage += pts;
      frames.push({
        game: clone(g),
        text: `${pillagers.length} goblins pillage the city: +${pts}${pts < pillagers.length ? ` (at most ${pts} a turn)` : ''}.`,
        side: 'horde',
        pts,
        tag: { ev: 'pillage', goblins: pillagers.length, split: { pillage: pts } },
      });
    }
  }
  wolfTurn(g, frames);
}

/** A Rally or the Shaman's pack: n goblins join the ram (or the pillage). */
export function summon(g: Game, n: number, frames: Frame[], by: Enemy) {
  const who = by.name;
  for (let i = 0; i < n; i++) {
    const e = goblin(`e${g.nextId++}`, g.tuning, quarterOf(g.possession), g.encounter);
    e.arrived = true;
    e.summonedThisTurn = true;
    e.onRam = !g.gate.breached && crew(g).length < g.tuning.ramCap;
    g.enemies.push(e);
  }
  const rally = by.kind === 'chieftain';
  frames.push({
    game: clone(g),
    text: rally
      ? `${who} · Rally: ${n === 1 ? 'a goblin joins' : `${n} goblins join`} ${g.gate.breached ? 'the pillage' : 'the ram'}.`
      : `${who} calls the pack: ${n} goblins${g.gate.breached ? '' : ' head for the ram'}.`,
    side: 'horde',
    actor: by.id,
    tag: { ev: 'summon', who, n, rally },
  });
}

/** The Shaman casts before the called play: Call the Pack when the ram is short of crew, otherwise the Barrier. */
export function shamanTurn(g: Game, frames: Frame[]) {
  // The Shaman casts: Call the Pack when the ram is short of crew, otherwise the Barrier.
  const shaman = onField(g).find((e) => e.barrier);
  if (shaman && !shaman.disabled) {
    const cast = shamanCast(g);
    if (cast === 'pack') summon(g, tierIndex(shaman.tier ?? 'average') >= tierIndex('great') ? 3 : 2, frames, shaman);
    else if (cast === 'barrier') {
      g.barrierUp = true;
      frames.push({
        game: clone(g),
        text: `${shaman.name} raises the Barrier: it stands in front of the horde for your next possession.`,
        side: 'horde',
        actor: shaman.id,
        tag: { ev: 'barrier', who: shaman.name },
      });
    }
  } else if (shaman?.disabled)
    frames.push({
      game: clone(g),
      text: `${shaman.name} is Disabled: no cast and no War Drum this turn.`,
      side: 'party',
      actor: shaman.id,
      tag: disabledTag(shaman, 'cast'),
    });
}

/** After the called play: the Chieftain Rallies goblins every other turn, and the berserk Troll Rampages. */
export function raidAfterCall(g: Game, t: TurnCtx) {
  const { off, defense, frames } = t;
  // The Chieftain calls two goblins every other enemy turn.
  const chief = onField(g).find((e) => e.kind === 'chieftain');
  if (chief) {
    g.chieftainTurns += 1;
    if (g.chieftainTurns % 2 === 0 && !chief.disabled) summon(g, g.tuning.rallyGoblins, frames, chief);
  }
  // The berserk Troll: a Rampage every enemy turn, on the hero who took the Chieftain down (then whoever hit it last).
  const berserk = onField(g).find((e) => e.berserk);
  if (berserk && !berserk.disabled) {
    const hs = activeHeroes(g).filter((x) => !x.untargetable);
    const pick = [g.siege?.avenger, berserk.lastHitBy].find((c) => c && hs.some((x) => x.cls === c)) ?? [...hs].sort((a, b) => a.hp - b.hp)[0]?.cls;
    if (pick)
      hordeHit(g, berserk, pick, Math.round(berserk.damage * (g.tuning.rampageMult - 1)), defense, off, frames, 'Rampage', {
        ignoreArmor: true,
        sure: !!g.tuning.trollSure,
      });
  } else if (berserk?.disabled)
    frames.push({
      game: clone(g),
      text: `${berserk.name} is Disabled: no Rampage this turn.`,
      side: 'party',
      actor: berserk.id,
      tag: disabledTag(berserk, 'rampage'),
    });
}
