import { CLASS_INFO, minionWord, MOVE, type Cls, type Play, buffShort, short } from './content';
import {
  stopChance,
  armorStopBonus,
  calledHero,
  beginLive,
  finishLive,
  liveStepFast,
  taunter,
  defenders,
  type Defense,
  type Game,
  type HordeCall,
  type Carry,
} from './engine';
import { isToll, type HordeLine } from './board';
import { encounterUI } from './encounters/ui';

// ---------- The possession builder: the game logic behind it (no React) ----------
// What a built play would do (the builder's preview, the coach's Why?, the scripts' reference run).

export type Proj = { damage: number; kills: number; points: number };

export const needsTarget = (m: { targets?: string }) => m.targets === 'primary' || m.targets === 'multi' || m.targets === 'double';

/** One slot of the builder: a hero, their move, and (for aimed moves) a target or the finisher's picks. */
export interface BuildStep {
  cls: Cls;
  move: string;
  target?: string;
  picks?: string[];
}

export interface Sim {
  /** The buffs the helpers have built up for the finisher. */
  buffs: Carry;
  /** What the play does: damage, takedowns and points. */
  shot: Proj;
  bucket: boolean;
  notes: { t: string; ok: boolean }[];
  /** What the play does beyond its points, in short lines (the encounter's `playExtras`: the Tavern Brawl's item). */
  extras: string[];
  ready: boolean;
  /** Every enemy the whole play damages: HP before and after. */
  hits: { id: string; name: string; before: number; after: number; max: number; ko: boolean }[];
  /** The horde's turn that would follow this play (with the current defenders). */
  horde?: {
    points: number;
    lines: HordeLine[];
    /** What the ram would score if the Rogue weren't Stripping the Ball (only when the Rogue defends). */
    /** The chance the heroes off the ball stop the horde's play, and who they are. */
    stop: number;
    defenders: Cls[];
    /** What Armor on the hero the play is aimed at adds to the stop (after this play), and that hero. */
    armorStop: number;
    guard: Cls | null;
    /**
     * The play the horde would actually run: its called play, or the one it switches to when this play takes out
     * one of the called play's actors (null when no one is left to run one).
     */
    call: HordeCall | null;
  };
}

/** Why? on the Simple board: one sentence, the finisher, what it scores and takes down, and the defense left back. */
export function playWhyShort(g: Game, slots: (BuildStep | null)[], sim: Sim): string {
  const fin = slots[3];
  if (!fin) return '';
  const target = g.enemies.find((e) => e.id === (fin.picks?.[0] ?? fin.target));
  const count = new Map<string, number>();
  for (const h of sim.hits) if (h.ko) count.set(short(h.name), (count.get(short(h.name)) ?? 0) + 1);
  const downs = [...count].map(([n, k]) => (k > 1 ? `${k} ${n}s` : `the ${n}`));
  const back = sim.horde ? `, with ${sim.horde.defenders.length} back on defense (${Math.round(sim.horde.stop * 100)}% to stop)` : '';
  return `${MOVE[fin.move].name}${target ? ` on the ${short(target.name)}` : ''}: +${sim.shot.points}${downs.length ? `, taking down ${downs.join(' and ')}` : ''}${back}.`;
}

/**
 * The plan bar's preview of a play, so Coach's Call reads without opening the builder: who does what and at whom, then
 * what it does (points, takedowns, the encounter's extras such as the Tavern Brawl's item, and the stop chance left).
 */
export function planPreview(g: Game, slots: (BuildStep | null)[], sim: Sim): { who: string; what: string } {
  const fin = slots[3];
  const steps = slots.flatMap((st) => (st ? [`${CLASS_INFO[st.cls].name} ${MOVE[st.move].name}`] : []));
  const target = fin ? g.enemies.find((e) => e.id === (fin.picks?.[0] ?? fin.target)) : undefined;
  const who = `${steps.join(' → ')}${fin ? (target ? ` on the ${short(target.name)}` : '') : ' · no finisher yet'}`;
  if (!fin || !sim.ready) return { who, what: '' };
  const count = new Map<string, number>();
  for (const h of sim.hits) if (h.ko) count.set(short(h.name), (count.get(short(h.name)) ?? 0) + 1);
  const downs = [...count].map(([n, k]) => (k > 1 ? `${k} ${n}s` : `the ${n}`));
  const parts = [`+${sim.shot.points}`];
  if (downs.length) parts.push(`takes down ${downs.join(', ')}`);
  parts.push(...sim.extras);
  if (sim.horde?.call) parts.push(`${sim.horde.defenders.length} on defense: ${Math.round(sim.horde.stop * 100)}% to stop`);
  return { who, what: parts.join(' · ') };
}

/** The coach's reason for a play: what sets up whom, what it scores, and who stays back on defense. */
export function playWhy(g: Game, slots: (BuildStep | null)[], sim: Sim): string {
  const fin = slots[3];
  if (!fin) return '';
  const hero = (c: Cls) => CLASS_INFO[c].name;
  const helpers = slots.slice(0, 3).flatMap((st) => {
    if (!st) return [];
    const m = MOVE[st.move];
    const b = buffShort(m, g.encounter);
    return [`the ${hero(st.cls)}’s ${m.name}${b ? ` (${b})` : ''}`];
  });
  const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
  const target = g.enemies.find((e) => e.id === (fin.picks?.[0] ?? fin.target));
  const shot = `the ${hero(fin.cls)}’s ${MOVE[fin.move].name}${target ? ` on the ${short(target.name)}` : ''}`;
  const head = helpers.length ? `${list(helpers)} set${helpers.length === 1 ? 's' : ''} up ${shot}` : `An Iso: ${shot}`;
  const downs = new Map<string, number>();
  for (const h of sim.hits) if (h.ko) downs.set(short(h.name), (downs.get(short(h.name)) ?? 0) + 1);
  const downText = list([...downs].map(([n, k]) => (k > 1 ? `${k} ${n}s` : `the ${n}`)));
  const def = sim.horde
    ? ` ${sim.horde.defenders.length} ${sim.horde.defenders.length === 1 ? 'hero stays' : 'heroes stay'} back: ${Math.round(sim.horde.stop * 100)}% to stop the horde’s play.`
    : '';
  const sentence = `${head}: +${sim.shot.points}${downText ? `, taking down ${downText}` : ''}.${def}`;
  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}

/** A saved play laid into the builder's slots: its last step finishes, the rest start and support. */
export function presetSlots(p: Play, targetId?: string): (BuildStep | null)[] {
  const next: (BuildStep | null)[] = [null, null, null, null];
  p.steps.slice(0, -1).forEach((st, k) => (next[k] = { cls: st.cls, move: st.move }));
  const last = p.steps[p.steps.length - 1];
  next[3] = { cls: last.cls, move: last.move, target: targetId };
  return next;
}

/** Play the built slots on a copy of the game, without frames, to show what the shot will do. */
export function simulateBuild(g: Game, slots: (BuildStep | null)[], defense?: Defense): Sim {
  const fin = slots[3];
  const primary = fin?.picks?.[0] ?? fin?.target;
  const finMove = fin ? MOVE[fin.move] : null;
  const ready = !!fin && (!needsTarget(finMove!) || !!primary);
  let l = beginLive(g);
  // An enabler evaded by Dodge (the Sharpshooter) lands nothing on it: no damage and no status. Warn only when that enemy
  // is the one the move was aimed at. A move that reaches several enemies (Spacing) using up a Dodge on the way is the
  // point of it: say so (✓) when the finisher goes on to hit that enemy, and say nothing otherwise.
  const evaded: string[] = [];
  const quickUsed: string[] = [];
  for (const st of slots.slice(0, 3))
    if (st) {
      const aimedId = st.target ?? primary;
      l = liveStepFast(l, { cls: st.cls, move: st.move }, aimedId);
      // The first enemy whose Dodge a step's hit was evaded by, so far in the play.
      const whoId = l.ctx.frames.map((f) => (f.tag.ev === 'step' ? f.tag.evaded?.[0] : undefined)).find(Boolean);
      const who = short(l.ctx.g.enemies.find((e) => e.id === whoId)?.name);
      const m = MOVE[st.move];
      const atAimed = !!who && m.targets !== 'all' && whoId === aimedId;
      const finIds = fin?.picks?.length ? fin.picks : primary ? [primary] : [];
      const forFinisher = !!who && finIds.includes(whoId!);
      if (who && !atAimed && forFinisher) quickUsed.push(`${m.name} uses up the ${who}’s Dodge, so the next hit on it lands.`);
      if (who && atAimed) {
        const status = ({ taunt: 'Taunt', expose: 'Exposed', mark: 'Mark', strip: 'Disable', slow: 'Slow' } as Record<string, string>)[m.effect ?? ''];
        evaded.push(
          `${m.name} misses: the ${who} has Dodge (the first hit on it each possession misses)${status ? `, so no ${status}` : ''}. Hit it first with another move, Slow it, or use a Sure pass.`,
        );
      }
    }
  const buffs = l.ctx.carry;
  const before = new Map(l.ctx.g.enemies.map((e) => [e.id, e.hp]));
  const shotsBefore = l.ctx.g.stats.party.shots;
  if (fin && ready) l = liveStepFast(l, { cls: fin.cls, move: fin.move }, primary, fin.picks);
  let damage = 0;
  let kills = 0;
  for (const e of l.ctx.g.enemies) {
    const b0 = g.enemies.find((x) => x.id === e.id)?.hp ?? 0;
    if (b0 > 0) damage += b0 - Math.max(0, e.hp);
    if (b0 > 0 && e.hp <= 0) kills += 1;
  }
  void before;
  const hits = g.enemies
    .filter((e) => e.arrived && e.hp > 0)
    .map((e) => {
      const after = Math.max(0, l.ctx.g.enemies.find((x) => x.id === e.id)?.hp ?? e.hp);
      return { id: e.id, name: short(e.name), before: e.hp, after, max: e.maxHp, ko: after <= 0 };
    })
    .filter((x) => x.after < x.before);
  const points = l.ctx.g.score.party - g.score.party;
  const bucket = l.ctx.g.stats.party.shots > shotsBefore;

  // Notes on the defenses in the way, and what handles them.
  const notes: { t: string; ok: boolean }[] = [];
  for (const t of evaded) notes.push({ t, ok: false });
  for (const t of quickUsed) notes.push({ t, ok: true });
  const t = taunter(g);
  if (t && fin && buffs.guided && (finMove?.damage ?? 0) > 0) notes.push({ t: `Guided: your finisher goes past the ${short(t.name)}’s Taunt.`, ok: true });
  else if (t && fin && finMove?.targets === 'primary' && primary && primary !== t.id && (finMove.damage ?? 0) > 0)
    notes.push({ t: `The ${short(t.name)} Taunts: your finisher will hit it instead.`, ok: false });
  if (fin && ready && !bucket) {
    const target = g.enemies.find((e) => e.id === primary);
    notes.push({
      t:
        target?.kind === 'minion'
          ? `No bucket: ${minionWord(g.encounter)} only score their takedowns.`
          : ((target && encounterUI(g.encounter)?.noBucketNote?.(g, target)) ?? 'No bucket: the finisher doesn’t get damage through.'),
      ok: false,
    });
  }
  // The encounter's own notes (the Dragon's Lair: noise, chests, the chant, the Wyrmling's haul, traps and the dragon).
  notes.push(...(encounterUI(g.encounter)?.builderNotes?.(g, l.ctx.g, primary, { fin: !!fin, guided: !!buffs.guided }) ?? []));
  if (l.ctx.g.stats.horde.turnovers > g.stats.horde.turnovers)
    notes.push({ t: `Turnover: your finisher is stopped, and the horde scores ${g.tuning.turnoverPoints} on the fast break.`, ok: false });
  // The encounter's notes on the play's outcome, after the turnover (the Goblin Raid: the siege and the Troll's toll).
  notes.push(...(encounterUI(g.encounter)?.outcomeNotes?.(g, l.ctx.g, l.ctx.frames, notes) ?? []));
  // Play out the horde's turn that would follow.
  let horde: Sim['horde'];
  let bonus = 0;
  if (defense) {
    const res = finishLive(l, defense, { preview: true });
    if (res.game.mercy && res.game.clearBonus) {
      bonus = res.game.clearBonus;
      notes.push({ t: `Destroys the horde: no one left and no one coming, +${bonus}, and the game ends.`, ok: true });
    } else if (res.game.clearBonus && encounterUI(res.game.encounter)?.wonNote?.(res.game)) {
      bonus = res.game.clearBonus;
      notes.push({ t: encounterUI(res.game.encounter)!.wonNote!(res.game)!, ok: true });
    }
    // Your points that land as the horde's turn starts (the Caravan Run's wagon) are your play's.
    bonus += encounterUI(g.encounter)?.playPoints?.(res.frames) ?? 0;
    const lines = res.frames
      .filter((f) => (f.phase === 'horde' || f.tag.ev === 'turnover' || isToll(f.tag)) && f.tag.ev !== 'end')
      .map((f) => ({ t: f.text, tag: f.tag, pts: f.side === 'horde' ? f.pts : undefined, side: f.side, actor: f.actor, target: f.target, game: f.game }));
    const inPlay = new Set(l.steps.map((s2) => s2.cls));
    const switched = res.frames.find((f) => f.call)?.call;
    const callGone = !!g.call && g.call.actors.some((a) => a !== null && !l.ctx.g.enemies.some((e) => e.id === a && e.hp > 0 && e.arrived));
    const call = switched ?? (callGone ? null : g.call);
    // Read the stop after the play: Armor it leaves on the horde's target counts toward it.
    const stop = call ? stopChance(l.ctx.g, inPlay, call) : 0;
    horde = {
      points: res.game.score.horde - g.score.horde,
      lines,
      stop,
      defenders: defenders(g, inPlay),
      armorStop: call ? Math.min(stop, armorStopBonus(l.ctx.g, call)) : 0,
      guard: call ? (calledHero(l.ctx.g, call)?.cls ?? null) : null,
      call,
    };
  }
  const extras = fin && ready ? (encounterUI(g.encounter)?.playExtras?.(g, l.ctx.g) ?? []) : [];
  return { buffs, shot: { damage, kills, points: points + bonus }, bucket, notes, extras, ready, hits, horde };
}
