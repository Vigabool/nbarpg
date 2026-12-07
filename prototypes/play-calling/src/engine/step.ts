/**
 * One hero's step in the party's possession: the buffs passed to the finisher (Carry), the move's hits and effects, takedowns
 * and the points they score.
 */
import { CLASSES, CLASS_INFO, FIRE_MOVES, MOVE, isFinisher, type Cls, type Enabler, type Move, type PlayStep } from '../content';
import type { Tag } from '../events';
import { encounterDef } from '../encounters';
import { snapshot, splitSince, statSnap, tm, type Enemy, type Frame, type Game } from './state';
import { activeHeroes, armorOf, hasQuick, isChampion, onField, shortName, taunter } from './queries';
import { calledHero } from './horde';

/** The buffs the possession's helpers have built up for the finisher. Each counts once; Armor keeps the biggest. */
export interface Carry {
  armor: number;
  sure: boolean;
  crit: boolean;
  pierce: boolean;
  split: boolean;
  /** Guided: the finisher ignores Taunt. */
  guided: boolean;
  /** Dodge (Spacing): the finisher dodges the first horde hit this turn. */
  quick?: boolean;
  /** Heroes whose buffs are in the shot (credited with assists if it scores). */
  helpers: Cls[];
}
export const emptyCarry = (): Carry => ({ armor: 0, sure: false, crit: false, pierce: false, split: false, guided: false, helpers: [] });

/** Add a helper's buff to the shot. Buffs don't stack: a second Crit adds nothing. */
function addBuff(c0: Carry, e: Enabler | undefined, mult: number, from: Cls): Carry {
  const c = { ...c0, helpers: [...c0.helpers] };
  if (!e) return c;
  c.helpers.push(from);
  if (e.quick) c.quick = true;
  if (e.kind === 'armor') c.armor = Math.max(c.armor, Math.round(e.amount * mult));
  else c[e.kind] = true;
  return c;
}

function pickTargets(g: Game, primary: Enemy, n: number): Enemy[] {
  const enc = encounterDef(g.encounter);
  // A dormant enemy is only hit on purpose, and the encounter's own skips (objects, the ward, the Chieftain out of reach) never.
  const others = onField(g)
    .filter((e) => e.id !== primary.id && !enc.dormant?.(e) && !enc.splitSkips?.(g, e))
    .sort((a, b) => Number(b.onObjective) - Number(a.onObjective) || a.hp - b.hp);
  return [primary, ...others].slice(0, n);
}

function takedown(g: Game, e: Enemy, by: Cls, frames: Frame[], rec: boolean, playId?: string) {
  if (e.hp > 0 || e.down) return;
  const from = statSnap(g);
  e.hp = 0;
  e.down = true;
  // A takedown the encounter turns into something else (the Crypt's Restless Dead: a bone pile, no points).
  if (encounterDef(g.encounter).downInstead?.(g, e, by, frames, rec)) return;
  const wasCrew = e.kind === 'minion' && e.onObjective;
  e.onObjective = false;
  let pts = e.points;
  let text = `${e.name} goes down: +${pts}`;
  // The encounter's own objects and bosses (the Dragon's Lair: chests, traps, the dragon; the Goblin Raid's charges) score their own way.
  let own: string | undefined;
  /** What the recap needs to know about this takedown. */
  const ko: { forGood?: boolean; bounty?: string; ritualBreaks?: boolean; routs?: boolean } = {};
  if ((own = encounterDef(g.encounter).takedownOf?.(g, e, by, pts)) !== undefined) {
    text = own;
  } else g.stats.party.takedowns += pts;
  // The encounter's own word on the takedown (the Crypt: the Restless Dead, the ritual breaking, the Wraith, the Lich's phylactery;
  // the Goblin Raid: the Chieftain falls, and the army routs).
  const k = { pts, text, ko };
  encounterDef(g.encounter).onTakedown?.(g, e, by, k);
  pts = k.pts;
  text = k.text;
  // Champions come back (tuning): once, at half HP, a few possessions later.
  if (g.tuning.champReturn && e.champ && !e.boss && !e.returned && e.kind !== 'wraith') {
    e.returnAt = g.possession + g.tuning.champReturn;
    text += ` (back in ${g.tuning.champReturn} possession${g.tuning.champReturn > 1 ? 's' : ''})`;
  }
  // Crew takedowns (and the encounter's own: the Goblin Raid's Sappers and charges) provoke the horde's Hunt.
  if (wasCrew || encounterDef(g.encounter).provokesHunt?.(e)) g.last.crewDowns[by] = (g.last.crewDowns[by] ?? 0) + 1;
  // The encounter's own consequences of any takedown (the Dragon's Lair: noise, the Gorger's meals, dropped gold).
  text += encounterDef(g.encounter).afterTakedown?.(g, e, by) ?? '';
  award(g, by, pts, playId);
  if (rec)
    frames.push({
      game: snapshot(g),
      text,
      side: 'party',
      actor: by,
      target: e.id,
      pts,
      kind: 'ko',
      tag: { ev: 'takedown', who: e.name, kind: e.kind, ...ko, split: splitSince(g, from) },
    });
}

/** Score every enemy that has just gone down. */
function sweep(g: Game, by: Cls, frames: Frame[], rec: boolean, playId?: string) {
  for (const e of g.enemies) if (e.arrived && e.hp <= 0 && !e.down) takedown(g, e, by, frames, rec, playId);
}

function award(g: Game, by: Cls, pts: number, playId?: string) {
  g.score.party += pts;
  g.stats.heroes[by].pts += pts;
  if (playId) {
    g.stats.plays[playId] ??= { calls: 0, pts: 0 };
    g.stats.plays[playId].pts += pts;
  }
}

/** A possession in progress: the game, its frames (recorded unless `rec` is off), and the buffs carried to the finisher. */
export interface StepCtx {
  g: Game;
  frames: Frame[];
  rec: boolean;
  carry: Carry;
  scouted: boolean;
  playId: string;
}

/** Points off turnovers: your finisher was stopped, so the horde scores on the fast break. */
function turnover(g: Game, frames: Frame[], rec: boolean, why: string) {
  const pts = g.tuning.turnoverPoints;
  g.score.horde += pts;
  g.stats.horde.turnovers += pts;
  frames.push({
    game: rec ? snapshot(g) : g,
    text: `Turnover (${why}): the horde runs the fast break: +${pts}.`,
    side: 'horde',
    pts,
    tag: { ev: 'turnover', split: { turnovers: pts } },
  });
}

/** One hero's step: receive the pass, act, score, then pass on. */
/** `picks`: the targets the player chose, in order (live moves). Without picks, the move fills its own targets. */
export function doStep(ctx: StepCtx, step: PlayStep, i: number, primaryId: string, picks?: string[]) {
  const { g, frames, rec, scouted } = ctx;
  const snap = () => (rec ? snapshot(g) : g);
  const carry = ctx.carry;
  const firstFrame = frames.length;
  const from = statSnap(g);
  /** The step's tag: what the summary's step card needs, filled in as the step plays. */
  const tag: Extract<Tag, { ev: 'step' }> = { ev: 'step' };
  const h = g.heroes[step.cls];
  const m = MOVE[step.move];
  const mult = tm(h.tier);
  h.touches -= 1;
  g.stats.heroes[h.cls].touches += 1;
  const fin = isFinisher(m);
  // Every buff the helpers built up goes to the finisher; helpers' own hits get none.
  let buff = fin ? carry : emptyCarry();
  let fastBreak = false;
  if (fin && g.fastBreak) {
    buff = { ...buff, crit: true, sure: buff.sure || buff.crit };
    g.fastBreak = false;
    fastBreak = true;
  }
  // Provoke's Armor: on the finisher, or with armorGuard on the hero the horde's play is aimed at.
  const guard = buff.armor && g.tuning.armorGuard ? calledHero(g) : null;
  const armored = guard && guard.benched === 0 && guard.hp > 0 ? guard : h;
  if (buff.armor) armored.armor += buff.armor;
  if (buff.quick) h.quick = true;
  if (m.kind === 'signature' || m.kind === 'legendary') h.usedSpecial.push(m.id);
  const scoreBefore = g.score.party;
  const parts: string[] = [];
  if (fastBreak) {
    tag.fastBreak = buff.sure && carry.crit ? 'Sure' : 'Crit';
    parts.push(`fast break: ${tag.fastBreak}`);
  }
  if (buff.quick) parts.push(`the ${CLASS_INFO[h.cls].name} has Dodge`);
  if (buff.armor && armored !== h) parts.push(`the ${CLASS_INFO[armored.cls].name} has Armor +${buff.armor}`);
  const chosen = g.enemies.find((e) => e.id === primaryId && e.hp > 0 && e.arrived) ?? onField(g)[0];

  // Effects on the party.
  switch (m.effect) {
    case 'partyArmor': {
      const a = Math.round((m.amount ?? 0) * mult);
      for (const x of activeHeroes(g)) x.armor += a;
      parts.push(`every hero Armor +${a}`);
      break;
    }
    case 'healAlly': {
      // The most injured heroes; a Split finisher heals a second one.
      const ts = [...activeHeroes(g)].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp).slice(0, buff.split ? 2 : 1);
      const healedText: string[] = [];
      for (const t of ts) {
        const healed = Math.min(t.maxHp - t.hp, Math.round((m.amount ?? 0) * mult));
        t.hp += healed;
        g.last.clericHealed += healed;
        if (healed) healedText.push(`the ${CLASS_INFO[t.cls].name} ${healed}`);
      }
      if (ts.length) parts.push(healedText.length ? `heals ${healedText.join(' and ')}` : 'no one needs healing');
      break;
    }
    case 'healParty': {
      let total = 0;
      for (const x of activeHeroes(g)) {
        const healed = Math.min(x.maxHp - x.hp, Math.round((m.amount ?? 0) * mult));
        x.hp += healed;
        total += healed;
      }
      g.last.clericHealed += total;
      parts.push(`heals the party ${total}`);
      break;
    }
    case 'sanctuary':
      g.sanctuary = 2;
      parts.push(encounterDef(g.encounter).sanctuaryText?.(g) ?? 'the horde’s objective is frozen and every hero has Armor +3, this enemy turn and the next');
      break;
    case 'lastStand':
      h.lastStand = true;
      parts.push("can't fall for the rest of the game");
      break;
    case 'shadow':
      h.untargetable = true;
      break;
    case 'revive':
      for (const x of CLASSES.map((c) => g.heroes[c]))
        if (x.benched > 0 && !x.out) {
          x.benched = 0;
          x.hp = x.maxHp;
          parts.push(`the ${CLASS_INFO[x.cls].name} returns`);
        }
      break;
  }

  if (m.enabler?.kind === 'guided') parts.push('lights a lane: the finisher ignores Taunt');

  if (chosen) {
    const sure = !!m.sure || buff.sure;
    const pierce = !!m.pierce || buff.pierce;
    const deals = (m.damage ?? 0) > 0;
    const extra = buff.split ? 1 : 0;
    const short = shortName;
    // Fire (Fireball, Meteor), and holy damage where the encounter has it (the Crypt: a Cleric hit, or a Blessed finisher, Guide passed to it).
    const enc = encounterDef(g.encounter);
    const fire = FIRE_MOVES.includes(m.id);
    const holy = !!enc.holy && deals && (h.cls === 'cleric' || (fin && buff.guided));
    const spell = h.cls === 'wizard';
    if (holy && h.cls !== 'cleric') parts.push('Blessed');

    // Taunt: a single-target hit must go to the taunter; a wider one must include it.
    const t = deals && !buff.guided ? taunter(g) : undefined;
    if (deals && buff.guided && taunter(g)) parts.push('Guided: past the Taunt');
    let primary = chosen;
    if (t && m.targets === 'primary' && t.id !== chosen.id) {
      primary = t;
      parts.push(`the ${short(t)} Taunts: the hit goes to it`);
    }
    let targets: Enemy[] = [];
    const picked = (picks ?? []).map((id) => g.enemies.find((e) => e.id === id && e.hp > 0 && e.arrived)).filter((e): e is Enemy => !!e);
    const n = maxPicks(m, buff);
    if (m.targets === 'all') targets = onField(g).filter((e) => !enc.dormant?.(e) && !enc.locked?.(g, e));
    else if (picked.length && n > 1) {
      // The player's own picks; a Taunting big must be one of them.
      targets = picked.slice(0, n);
      if (t && !targets.some((x) => x.id === t.id)) {
        targets = [t, ...targets].slice(0, n);
        parts.push(`the ${short(t)} Taunts: it takes one of the picks`);
      }
      primary = targets[0];
    } else if (m.targets === 'multi') {
      targets = pickTargets(g, chosen, n);
      if (t && !targets.some((x) => x.id === t.id)) targets = [t, ...targets].slice(0, n);
    } else if (m.targets === 'primary') targets = extra && !m.hits ? pickTargets(g, primary, 2) : [primary];
    const roles: Record<string, 'split' | 'arc'> = {};
    if (extra && m.targets !== 'all' && targets.length > 1) roles[targets[targets.length - 1].id] = 'split';

    let champDamaged = false;
    /** A hit in this step provoked the encounter's reprisal (the Goblin Raid: the Chieftain or the Troll was hit, so the Troll hits back). */
    let provoked = false;
    const notes: string[] = [];
    const note = (s: string) => {
      if (!notes.includes(s)) notes.push(s);
    };
    /** One hit. Returns the damage dealt, or -1 if it was cancelled or evaded. */
    const hit = (e: Enemy, base: number): number => {
      if (e.hp <= 0) return 0;
      if (enc.outOfReach?.(g, e)) {
        note(`the ${short(e)} is out of reach`);
        return -1;
      }
      // The encounter's own reasons a hit can't land (the Dragon's Lair: a chest's guards; the Crypt: holy-only objects, the ward, the Wraith).
      const why = enc.guarded?.(g, e, { fire, holy, spell, note });
      if (why) {
        note(why);
        return -1;
      }
      // Backstab is Sure against a target that's Taunted (looking at the Warrior) or Disabled.
      if (!sure && !(m.doubleVsShaken && (e.taunted || e.disabled))) {
        if (hasQuick(e)) {
          e.quickUsed = true;
          note(`the ${short(e)} evades`);
          if (!tag.evaded?.includes(e.id)) tag.evaded = [...(tag.evaded ?? []), e.id];
          return -1;
        }
      }
      e.quickUsed = true;
      // The encounter's own reaction to being struck (the Dragon's Lair: a Mimic shows its teeth, on a played step only).
      if (rec) encounterDef(g.encounter).onStruck?.(g, e, h.cls, note);
      let d = base * mult;
      // The encounter's own multiplier before Exposed, Crit and Armor (the Crypt: holy damage ×1.5 against the dead).
      if (enc.strikeMult) d *= enc.strikeMult(g, e, { fire, holy, spell });
      if (e.exposed > 0) d += 3;
      if (m.doubleVsShaken && (e.taunted || e.disabled)) d *= 2.5;
      if (buff.crit) d *= 1.5;
      if (!pierce) d -= armorOf(g, e);
      // The encounter's own damage rules (the Dragon's Lair: Dragonscale against fire, the ambush on the sleeping dragon; the Crypt: the phylactery's shield).
      const adjust = enc.damageTo;
      if (adjust) d = adjust(g, e, d, { fire, holy, spell, note });
      const dealt = Math.max(0, Math.min(e.hp, Math.round(d)));
      e.hp -= dealt;
      // The encounter's own effects of a hit that lands (the Dragon's Lair: the chant breaks, the Wyrmling drops its gold, the Gorger;
      // the Goblin Raid: the Shaman's spell breaks, and a hit on the Chieftain or the Troll provokes the toll).
      if (dealt > 0 && encounterDef(g.encounter).afterHit?.(g, e, dealt, h.cls, note)) provoked = true;
      g.stats.heroes[h.cls].dmg += dealt;
      if (dealt > 0 && isChampion(e)) champDamaged = true;
      return dealt;
    };

    // Whether the move connected with its main target (statuses need that).
    let connected = !deals;
    /** Every hit was Blocked or evaded: a finisher like that is a turnover. */
    let stopped = false;
    if (m.effect === 'assassinate' && !primary.boss) {
      g.stats.heroes[h.cls].dmg += primary.hp;
      if (isChampion(primary)) champDamaged = true;
      primary.hp = 0;
      connected = true;
      parts.push(`assassinates the ${short(primary)}`);
    } else if (deals && m.hits) {
      const total = m.hits + extra;
      let idx = 0;
      let dmg = 0;
      let landed = 0;
      for (let k = 0; k < total; k++) {
        const alive = targets.filter((x) => x.hp > 0);
        let e: Enemy | undefined;
        if (m.spread) e = targets[idx % Math.max(1, targets.length)];
        else e = targets[Math.min(k, targets.length - 1)];
        // Leftover hits find another foe, but never a sleeping dragon (it's only hit on purpose) or a locked chest.
        if (!e || e.hp <= 0) e = alive[0] ?? onField(g).find((x) => !enc.dormant?.(x) && !enc.locked?.(g, x));
        if (!e) break;
        const r = hit(e, m.damage!);
        if (r >= 0) {
          dmg += r;
          landed += 1;
          if (e.id === primary.id) connected = true;
          if (m.spread) idx += 1;
        }
      }
      parts.push(`${dmg} damage from ${landed} of ${total} hits`);
      stopped = landed === 0;
    } else if (deals) {
      const res = targets.map((x) => ({ x, d: hit(x, m.damage!) }));
      // The encounter's own follow-ups to a strike (the Crypt: Smite arcs).
      enc.afterStrike?.(g, m, res, { hit: (x, dmg) => hit(x, dmg), roles, note });
      if (m.effect === 'markAll') {
        const marked = res.filter((r) => r.d >= 0 && r.x.hp > 0);
        for (const r of marked) r.x.exposed = 2;
        if (marked.length) note(`${marked.length > 1 ? 'both' : 'the target'} Marked`);
      }
      connected = res.some((r) => r.x.id === primary.id && r.d >= 0);
      const landed = res.filter((r) => r.d >= 0);
      const dmg = landed.reduce((s, r) => s + r.d, 0);
      stopped = res.length > 0 && landed.length === 0;
      // A hit that's Blocked or evaded is explained by its note, so it isn't also called a miss.
      if (res.length === 1) {
        if (landed.length) parts.push(`${dmg} to the ${short(res[0].x)}`);
      } else parts.push(`${dmg} across ${landed.length} of ${res.length} enemies`);
    }
    for (const n of notes) parts.push(n);

    // Statuses on the enemy.
    if (m.effect === 'tauntAll') {
      // An enemy out of reach (the aloof Chieftain) or that shrugs off statuses (the berserk Troll) isn't Taunted.
      for (const e of onField(g)) if (!enc.statusProof?.(g, e) && !enc.outOfReach?.(g, e)) e.taunted = true;
      parts.push('every enemy Taunted');
    } else if (connected && primary.hp > 0 && (m.effect === 'taunt' || m.effect === 'strip') && enc.statusProof?.(g, primary)) {
      parts.push(`${enc.statusProof!(g, primary)}: it can’t be ${m.effect === 'taunt' ? 'Taunted' : 'Disabled'}`);
    } else if (connected && primary.hp > 0) {
      switch (m.effect) {
        case 'taunt':
          primary.taunted = true;
          parts.push('Taunted');
          break;
        case 'expose':
          primary.exposed = Math.max(primary.exposed, 1);
          parts.push('Exposed');
          break;
        case 'mark':
          primary.exposed = 2;
          parts.push('Marked');
          break;
        case 'strip':
          if (isChampion(primary) && !primary.boss) {
            primary.disabled = true;
            parts.push('Disabled');
          } else {
            primary.exposed = Math.max(primary.exposed, 1);
            parts.push('Exposed');
          }
          break;
        case 'slow':
          primary.slowed = true;
          parts.push('Slowed');
          break;
      }
    }

    if (fin) {
      if (champDamaged) {
        const pts = g.tuning.shotPoints;
        g.stats.party.shots += pts;
        award(g, h.cls, pts, ctx.playId);
        for (const helper of buff.helpers) g.stats.heroes[helper].ast += 1;
        parts.push(`bucket: +${pts}`);
        tag.bucket = pts;
      } else {
        parts.push('no bucket');
        tag.noBucket = true;
      }
    }
    frames.push({
      game: snap(),
      text: `${CLASS_INFO[h.cls].name} · ${m.name}: ${parts.join(', ')}`,
      side: 'party',
      actor: h.cls,
      target: primary.id,
      pts: g.score.party - scoreBefore || undefined,
      kind: 'step',
      result: parts.join(', '),
      roles: Object.keys(roles).length ? roles : undefined,
      tag: { ...tag, split: splitSince(g, from) },
    });
    if (fin && stopped) turnover(g, frames, rec, notes.join(' and ') || 'the shot was stopped');
    // The encounter's own consequences of a step that scored (the Dragon's Lair: an area move is loud).
    encounterDef(g.encounter).afterScoredStep?.(g, m, deals);
    sweep(g, h.cls, frames, rec, ctx.playId);
    // After the step's takedowns (the Goblin Raid: the Troll's toll; the Dragon's Lair: the Mimic bites).
    encounterDef(g.encounter).afterStep?.(g, frames, { by: h.cls, fin, provoked });
  } else {
    frames.push({
      game: snap(),
      text: `${CLASS_INFO[h.cls].name} · ${m.name}: ${parts.join(', ') || 'no target'}`,
      side: 'party',
      actor: h.cls,
      kind: 'step',
      result: parts.join(', ') || 'no target',
      tag,
    });
  }

  // Who finished the play (the Dragon's Lair: snares and vents spring on them).
  if (fin) encounterDef(g.encounter).onFinisher?.(g, h.cls);
  // Pass on.
  ctx.carry = fin ? emptyCarry() : addBuff(carry, m.enabler, mult, h.cls);
  void scouted;
  for (let k = firstFrame; k < frames.length; k++) frames[k].step = i;
}

/** How many targets the player picks for this move: several for multi-target moves and multi-hit finishers, one more with Split. */
export function maxPicks(m: Move, carry: Carry): number {
  const extra = carry.split && isFinisher(m) ? 1 : 0;
  if (m.targets === 'multi') return (m.count ?? 1) + extra;
  if (m.targets === 'primary' && m.hits) return m.hits + extra;
  if (m.targets === 'primary') return 1 + extra;
  return 0;
}

export function describeCarry(c: Carry): string[] {
  const out: string[] = [];
  if (c.armor) out.push(`Armor +${c.armor}`);
  if (c.sure) out.push('Sure');
  if (c.crit) out.push('Crit (+50%)');
  if (c.pierce) out.push('Pierce');
  if (c.split) out.push('Split (+1 target)');
  if (c.guided) out.push('Guided (ignores Taunt)');
  if (c.quick) out.push('Dodge (dodges the first hit)');
  return out;
}
