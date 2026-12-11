/**
 * The horde's turn: the play it calls, the defense's chance to stop it, and the turn itself (its play, the encounter's own
 * actions, its objective).
 */
import { CLASS_INFO, hordePlays, short, tierIndex, type Cls, type EnemyKind, type HordePlay } from '../content';
import { encounterDef } from '../encounters';
import {
  clone,
  disabledTag,
  quarterOf,
  snapshot,
  splitSince,
  statSnap,
  tm,
  type Defense,
  type Enemy,
  type Frame,
  type Game,
  type Hero,
  type HordeCall,
} from './state';
import { activeHeroes, onField } from './queries';

/** The first enemy on the floor of the kinds listed (in order of preference) who isn't already in the play. */
function actorFor(g: Game, kinds: EnemyKind[], taken: Set<string>, skip?: (e: Enemy) => boolean): Enemy | undefined {
  const field = onField(g).filter((x) => !taken.has(x.id) && !skip?.(x));
  for (const k of kinds) {
    const e = field.find((x) => x.kind === k);
    if (e) return e;
  }
  return undefined;
}

/** The hero the horde hunts in the second half (huntStar): your top scorer, if they've scored; lowest HP breaks a tie. */
export function huntStarOf(g: Game): Cls | null {
  if (!encounterDef(g.encounter).hunts || !g.tuning.huntStar || quarterOf(g.possession) < 3) return null;
  const hs = activeHeroes(g).filter((h) => !h.untargetable && g.stats.heroes[h.cls].pts > 0);
  if (!hs.length) return null;
  return [...hs].sort((a, b) => g.stats.heroes[b.cls].pts - g.stats.heroes[a.cls].pts || a.hp - b.hp)[0].cls;
}

function heroTarget(g: Game, rule: HordePlay['target']): Cls | null {
  const hs = activeHeroes(g).filter((h) => !h.untargetable);
  if (!hs.length) return null;
  const lowest = [...hs].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0].cls;
  if (rule === 'cleric') return hs.some((h) => h.cls === 'cleric') ? 'cleric' : lowest;
  if (rule === 'disruptor') {
    const d = (Object.entries(g.last.crewDowns) as [Cls, number][]).filter(([c]) => hs.some((h) => h.cls === c)).sort((a, b) => b[1] - a[1])[0];
    return d ? d[0] : lowest;
  }
  if (rule === 'wounded') return lowest;
  // The encounter's own target rules (the Tavern Brawl: the hero who finished your last play).
  const own = encounterDef(g.encounter).heroTarget?.(g, rule, hs);
  if (own) return own;
  // The Goblin Raid, second half: Storm the Walls goes after the hero who has scored the most.
  const star = huntStarOf(g);
  if (rule === 'lowest' && star) return star;
  // 'lowest': the hero with the least HP left.
  return [...hs].sort((a, b) => a.hp - b.hp)[0].cls;
}

function triggered(g: Game, p: HordePlay): boolean {
  switch (p.id) {
    case 'hunt':
      return Object.values(g.last.crewDowns).some((n) => (n ?? 0) >= 2);
    case 'healer':
      return g.last.clericHealed >= 10 && activeHeroes(g).some((h) => h.cls === 'cleric');
    default:
      return true;
  }
}

/** The horde calls its next play, and the encounter reacts (the Goblin Raid: a Chieftain called as the finisher comes into reach). */
export function callHorde(g: Game) {
  g.call = chooseCall(g);
  encounterDef(g.encounter).onHordeCall?.(g);
}

/**
 * The horde's play. `midTurn`: a switch during the enemy turn (the party's play took out an actor), when a Chieftain
 * still out of reach can't step in as the finisher: he's only called at the end of a turn, so Horde calls shows him
 * a possession before he strikes.
 */
export function chooseCall(g: Game, midTurn = false): HordeCall | null {
  // Who the encounter holds back from striking (the Goblin Raid's Chieftain); otherwise a sleeping enemy (the Dragon's Lair's dragon).
  const enc = encounterDef(g.encounter);
  const benched = enc.holdsBack?.(g, midTurn);
  for (const p of hordePlays(g.encounter)) {
    if (!triggered(g, p)) continue;
    // Each step takes the first actor on the floor who isn't already in the play.
    const taken = new Set<string>();
    const actors = p.steps.map((s) => {
      // A dormant enemy (the Dragon's Lair's sleeping dragon) isn't in any play.
      const a = actorFor(g, enc.stepActors?.(g, s) ?? s.actors, taken, s.kind === 'hit' && benched ? benched : (e) => !!enc.dormant?.(e));
      if (a) taken.add(a.id);
      return a ?? null;
    });
    // An attacker missing: a helper on an optional pass who can also attack does it instead (the Goblin Raid's
    // Chieftain strikes himself when no other Champion can).
    p.steps.forEach((s, i) => {
      if (actors[i] || s.optional || !enc.standIns) return;
      const j = p.steps.findIndex((o, k) => o.optional && actors[k] && s.actors.includes(actors[k]!.kind) && !benched?.(actors[k]!));
      if (j >= 0) {
        actors[i] = actors[j];
        actors[j] = null;
      }
    });
    // A play needs its finisher; a missing optional pass is skipped.
    if (p.steps.some((s, i) => !actors[i] && !s.optional)) continue;
    const target = heroTarget(g, p.target);
    if (!target) return null;
    const names = actors.filter((a): a is Enemy => !!a).map((a) => short(a.name));
    return { playId: p.id, name: p.name, actors: actors.map((a) => a?.id ?? null), target, text: `${names.join(' → ')} → ${CLASS_INFO[target].name}` };
  }
  return null;
}

// ---------- Defense ----------

export function defenders(g: Game, inPlay: Set<Cls>): Cls[] {
  return activeHeroes(g)
    .map((h) => h.cls)
    .filter((c) => !inPlay.has(c));
}

/** Defense has nothing to choose any more: kept so callers keep one shape. */
export function autoDefense(g: Game, inPlay: Set<Cls>): Defense {
  void g;
  void inPlay;
  return {};
}

/** The hero the horde's called play will strike: its target, or the Warrior if the striker is Taunted. */
export function calledHero(g: Game, call: HordeCall | null = g.call): Hero | null {
  if (!call) return null;
  const play = hordePlays(g.encounter).find((p) => p.id === call.playId);
  const i = play ? play.steps.findIndex((s) => s.kind === 'hit') : -1;
  const striker = i >= 0 ? g.enemies.find((e) => e.id === call.actors[i] && e.hp > 0) : undefined;
  const w = g.heroes.warrior;
  if (striker?.taunted && w.benched === 0 && w.hp > 0) return w;
  const cls = call.target ?? heroTarget(g, 'lowest');
  return cls ? g.heroes[cls] : null;
}

/** The stop chance Armor on the called hero adds (armorStop per point). */
export const armorStopBonus = (g: Game, call: HordeCall | null = g.call): number =>
  g.tuning.armorStop ? (calledHero(g, call)?.armor ?? 0) * g.tuning.armorStop : 0;

/** The chance the heroes off the ball stop the horde's play: stopBase × each defender's tier, plus Armor on the called hero (armorStop), capped at stopCap. */
export function stopChance(g: Game, inPlay: Set<Cls>, call: HordeCall | null = g.call): number {
  const sum = defenders(g, inPlay).reduce((s, c) => s + g.tuning.stopBase * tm(g.heroes[c].defTier), 0) + armorStopBonus(g, call);
  return Math.min(g.tuning.stopCap, sum);
}

/** This possession's defense roll, 0–1: seeded by the game and the possession, so a replay rolls the same. */
export function defenseRoll(g: Game): number {
  let x = (g.seed ^ Math.imul(g.possession + 1, 0x9e3779b1)) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  x = (x ^ (x >>> 16)) >>> 0;
  return x / 4294967296;
}

// ---------- The enemy turn ----------

/** A horde hit held to nothing: counts the stop, credits its defenders, and sets up a fast break. */
export function recordStop(g: Game, by: Cls[]) {
  g.stats.party.stops += 1;
  for (const c of by) g.stats.heroes[c].stops += 1;
  g.stopsThisTurn = (g.stopsThisTurn ?? 0) + 1;
}

export function hordeHit(
  g: Game,
  actor: Enemy,
  targetCls: Cls,
  bonus: number,
  defense: Defense,
  off: Set<Cls>,
  frames: Frame[],
  label: string,
  opts: { ignoreArmor?: boolean; sure?: boolean } = {},
) {
  void defense;
  void off;
  let cls = targetCls;
  const w = g.heroes.warrior;
  if (actor.taunted && w.benched === 0 && w.hp > 0) cls = 'warrior';
  let h = g.heroes[cls];
  if (h.benched > 0 || h.hp <= 0 || h.untargetable) {
    const alt = activeHeroes(g)
      .filter((x) => !x.untargetable)
      .sort((a, b) => a.hp - b.hp)[0];
    if (!alt) return;
    h = alt;
    cls = alt.cls;
  }
  const notes: string[] = [];
  // Dodge (Spacing's pass): the hero dodges the first hit, a stop.
  // The Troll's swing (toll and Rampage) is Sure when trollSure is on: a hero with Dodge keeps Dodge for the next hit.
  if (h.quick && !opts.sure) {
    h.quick = false;
    recordStop(g, []);
    frames.push({
      game: snapshot(g),
      text: `${actor.name} · ${label}: the ${CLASS_INFO[cls].name} Dodges it: a stop`,
      side: 'party',
      actor: actor.id,
      target: cls,
      tag: { ev: 'hit', who: actor.name, how: label, hero: cls, dmg: 0, dodged: true },
    });
    return;
  }
  const from = statSnap(g);
  let slowed = false;
  let heroDown = false;
  let d = actor.damage + bonus + (h.exposed ? 3 : 0);
  if (actor.slowed) {
    d = Math.floor(d / 2);
    actor.slowed = false;
    notes.push('Slowed: half damage');
    slowed = true;
  }
  const before = d;
  if (opts.ignoreArmor) {
    if (h.armor > 0) notes.push('ignores Armor');
  } else {
    d = Math.max(0, d - h.armor);
    if (h.armor > 0 && before > 0) notes.push(`Armor ${h.armor}`);
  }
  h.hp -= d;
  let pts = 0;
  if (d > 0) {
    const hitPts = g.difficulty === 'hard' && g.tuning.hardHitPoints ? g.tuning.hardHitPoints : g.tuning.hordeHitPoints;
    // The hunted top scorer: a called strike on them is worth more.
    const bounty = label === 'strike' && g.tuning.huntBonus && huntStarOf(g) === cls ? g.tuning.huntBonus : 0;
    if (bounty) notes.push(`top scorer +${bounty}`);
    pts += hitPts + bounty;
    g.stats.horde.hits += hitPts + bounty;
  } else {
    notes.push('no bucket: a stop');
    recordStop(g, []);
  }
  if (h.hp <= 0) {
    if (h.lastStand) h.hp = 1;
    else {
      h.hp = 0;
      h.benched = 3;
      pts += 4;
      g.stats.horde.takedowns += 4;
      notes.push(`the ${CLASS_INFO[cls].name} goes down`);
      heroDown = true;
    }
  }
  g.score.horde += pts;
  frames.push({
    game: snapshot(g),
    text: `${actor.name} · ${label}: ${d} to the ${CLASS_INFO[cls].name}${notes.length ? ` (${notes.join(', ')})` : ''}${pts ? `: +${pts}` : ''}`,
    side: 'horde',
    actor: actor.id,
    target: cls,
    pts: pts || undefined,
    tag: {
      ev: 'hit',
      who: actor.name,
      how: label,
      hero: cls,
      dmg: d,
      ...(heroDown ? { heroDown } : {}),
      ...(slowed ? { slowed } : {}),
      ...(h.armor > 0 && !opts.ignoreArmor && before > 0 ? { armor: h.armor } : {}),
      split: splitSince(g, from),
    },
  });
}

/**
 * The Goblin Firebomber's Firepot: fbSplash to every hero on the floor (Armor counts; Dodge doesn't avoid it, and it
 * doesn't spend Dodge). It scores nothing unless it takes a hero down (+4), like Spacing's damage for the party.
 */
function firepot(g: Game, actor: Enemy, frames: Frame[]) {
  const from = statSnap(g);
  const downs: Cls[] = [];
  let pts = 0;
  for (const h of activeHeroes(g)) {
    if (h.untargetable) continue;
    const d = Math.max(0, g.tuning.fbSplash - h.armor);
    h.hp -= d;
    if (h.hp <= 0) {
      if (h.lastStand) h.hp = 1;
      else {
        h.hp = 0;
        h.benched = 3;
        pts += 4;
        g.stats.horde.takedowns += 4;
        downs.push(h.cls);
      }
    }
  }
  g.score.horde += pts;
  frames.push({
    game: snapshot(g),
    text: `${actor.name} · Firepot: ${g.tuning.fbSplash} to every hero${downs.length ? ` (${downs.map((c) => `the ${CLASS_INFO[c].name}`).join(' and ')} ${downs.length > 1 ? 'go' : 'goes'} down)` : ''}${pts ? `: +${pts}` : ''}`,
    side: 'horde',
    actor: actor.id,
    pts: pts || undefined,
    tag: { ev: 'firepot', who: actor.name, split: splitSince(g, from) },
  });
}

export function enemyTurn(g: Game, inPlay: Set<Cls>, defense: Defense, frames: Frame[], roll = true) {
  const off = new Set(defenders(g, inPlay));
  g.blocked = false;
  g.fastBreak = false;
  g.stopsThisTurn = 0;
  const enc = encounterDef(g.encounter);
  // The encounter's start of the turn (the Dragon's Lair: the noise of your play; a slain dragon ends the game here).
  if (enc.turnStart?.(g, frames)) return;
  // Sanctuary: every hero has Armor +3 while it holds.
  if (g.sanctuary > 0) for (const h of activeHeroes(g)) h.armor += 3;
  // The encounter's setups before the called play (the Dragon's Lair: the chant, and the dragon waking; the Crypt: Raise Dead).
  enc.setups?.(g, frames);

  // The called play, or a new one if its actors are gone.
  let call = g.call;
  const alive = (id: string | null) => !!id && g.enemies.some((e) => e.id === id && e.hp > 0 && e.arrived);
  if (!call || call.actors.some((a) => a !== null && !alive(a))) {
    const fresh = chooseCall(g, true);
    if (fresh && call)
      frames.push({
        game: snapshot(g),
        text: `The horde switches to ${fresh.name}.`,
        side: 'horde',
        call: clone(fresh),
        tag: { ev: 'switch', call: fresh.name },
      });
    call = fresh;
  }
  let ramBoost = 0;
  // Defense: the heroes off the ball may stop the horde's play (a steal or a block). Previews don't roll: they show the play landing.
  const chance = call ? stopChance(g, inPlay, call) : 0;
  let stopped = false;
  if (call && chance > 0) {
    if (roll && defenseRoll(g) < chance) {
      stopped = true;
      // With no one off the ball, only Armor on the called hero (armorStop) can make the stop: it's theirs.
      const by = [...off].sort((a, b) => tierIndex(g.heroes[b].defTier) - tierIndex(g.heroes[a].defTier))[0] ?? calledHero(g, call)?.cls ?? 'warrior';
      const steal = by === 'rogue' || by === 'ranger';
      g.stats.heroes[by].stops += 1;
      recordStop(g, []);
      frames.push({
        game: snapshot(g),
        text: `${CLASS_INFO[by].name} · ${steal ? 'Steal' : 'Block'}: the horde’s ${call.name} is stopped, a stop (${off.size} on defense, ${Math.round(chance * 100)}%).`,
        side: 'party',
        actor: by,
        stop: { stopped: true, chance, onDefense: off.size, call: call.name },
        tag: { ev: 'stop', hero: by, how: steal ? 'Steal' : 'Block', call: call.name, chance },
      });
    } else if (roll)
      frames.push({
        game: snapshot(g),
        text: `The defense contests (${off.size} on defense, ${Math.round(chance * 100)}%), but the horde runs ${call.name}.`,
        side: 'info',
        stop: { stopped: false, chance, onDefense: off.size, call: call.name },
        tag: { ev: 'contest', call: call.name, chance },
      });
  }
  if (call && !stopped) {
    const play = hordePlays(g.encounter).find((p) => p.id === call!.playId)!;
    let bonus = 0;
    play.steps.forEach((s, i) => {
      const actor = g.enemies.find((e) => e.id === call!.actors[i]);
      if (!actor || actor.hp <= 0) return;
      if (actor.disabled) {
        frames.push({
          game: snapshot(g),
          text: `${actor.name} is Disabled and drops out of ${call!.name}.`,
          side: 'party',
          actor: actor.id,
          tag: disabledTag(actor, 'drops-out'),
        });
        bonus = 0;
        return;
      }
      const mult = tm(actor.tier ?? 'average');
      switch (s.kind) {
        case 'command':
          // The encounter may hold a Command back (the Goblin Raid: the Chieftain Commands on the turns he doesn't Rally).
          if (enc.commandHeld?.(g, actor)) {
            bonus = 0;
            break;
          }
          if (!enc.commandHitOnly) ramBoost += 3;
          bonus = 3;
          frames.push({
            game: snapshot(g),
            text: `${actor.name} · ${enc.commandName ? `${enc.commandName}: the next hit` : enc.commandHitOnly ? 'Command: the next hit' : 'Command: the ram and the next hit'} +3.`,
            side: 'horde',
            actor: actor.id,
            tag: { ev: 'command', who: actor.name, dark: enc.commandName === 'Dark Command' },
          });
          break;
        case 'enervate': {
          const t = call!.target ? g.heroes[call!.target] : undefined;
          const drained = !!t && t.benched === 0 && t.touches > 0;
          if (drained) t!.touches -= 1;
          const unquick = !!t && t.quick && !!g.tuning.hexClearsQuick;
          if (unquick) t!.quick = false;
          bonus = 2;
          frames.push({
            game: snapshot(g),
            text: `${actor.name} · ${enc.enervateName ?? 'Enervate'}: the ${t ? CLASS_INFO[t.cls].name : 'party'} ${drained ? 'loses a touch' : 'has no touch to lose'}${unquick ? ' and loses Dodge' : ''}, and the next hit +2.`,
            side: 'horde',
            actor: actor.id,
            target: t?.cls,
            tag: { ev: 'enervate', who: actor.name, hero: t?.cls, claws: enc.enervateName === 'Paralyzing Claws', drained, loseDodge: unquick },
          });
          break;
        }
        case 'firepot': {
          firepot(g, actor, frames);
          break;
        }
        case 'hex': {
          const t = call!.target ? g.heroes[call!.target] : undefined;
          if (t && t.benched === 0) t.exposed = true;
          const unquick = !!t && t.quick && !!g.tuning.hexClearsQuick;
          if (unquick) t!.quick = false;
          bonus = 3;
          frames.push({
            game: snapshot(g),
            text: `${actor.name} · ${encounterDef(g.encounter).hexName ?? 'Hex'}: the ${t ? CLASS_INFO[t.cls].name : 'party'} is Exposed${unquick ? ' and loses Dodge' : ''}.`,
            side: 'horde',
            actor: actor.id,
            target: t?.cls,
            tag: { ev: 'hex', who: actor.name, how: encounterDef(g.encounter).hexName ?? 'Hex', hero: t?.cls, loseDodge: unquick },
          });
          break;
        }
        case 'throw':
        case 'rite':
          // The encounter's own step (the Tavern Brawl's Throw Out, the Standing Stones' Rite).
          enc.hordeStep?.(g, s.kind, actor, call!, frames);
          bonus = 0;
          break;
        case 'hit': {
          let extra = 0;
          const target = call!.target ?? heroTarget(g, 'lowest');
          // The encounter's own bonus on a strike (the Goblin Raid's Chieftain puts his Command behind it).
          extra += enc.strikeBonus?.(g, actor) ?? 0;
          // The encounter's own Sure strikes (the Standing Stones' Gore: antlers aren't dodged).
          const sure = enc.strikeSure?.(g, actor);
          if (target) hordeHit(g, actor, target, bonus + extra, defense, off, frames, 'strike', sure ? { sure } : {});
          bonus = 0;
          break;
        }
      }
      void mult;
    });
  }

  // The encounter's own actions after the horde's play (the Crypt: the Death Bolt, the Wail, the Shambling Mass; the Goblin Raid: the Rally and the berserk Troll).
  enc.afterCall?.(g, { off, defense, ramBoost, frames });
  // The encounter's own turn: its objective (the ram, the ritual, the lair), after the horde's play.
  enc.objective(g, { off, defense, ramBoost, frames });

  // A stop starts a fast break: the next finisher gets Crit.
  if (g.stopsThisTurn) {
    g.fastBreak = true;
    frames.push({
      game: snapshot(g),
      text: `Fast break: ${g.stopsThisTurn > 1 ? `${g.stopsThisTurn} stops` : 'a stop'}, so your next finisher gets Crit.`,
      side: 'party',
      tag: { ev: 'fast-break' },
    });
  }
}

/** Sanctuary freezes the horde's objective this turn (`what`: 'the ram is', 'the Ritual is'…). */
export function sanctuaryHolds(g: Game, frames: Frame[], what: string) {
  frames.push({
    game: snapshot(g),
    text: `Sanctuary holds: ${what} frozen this turn.`,
    side: 'party',
    target: 'gate',
    tag: { ev: 'held', what: 'objective' },
  });
}
