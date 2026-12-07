// The Dragon's Lair's enemy turn: the chant and the dragon waking before the horde's play, then the lair's own turn.
import { CLASS_INFO, enemyInfo, type Cls } from '../../content';
import {
  activeHeroes,
  addSplit,
  chooseCall,
  clone,
  disabledTag,
  minion,
  hordeHit,
  onField,
  quarterOf,
  splitSince,
  statSnap,
  tm,
  type Enemy,
  type Frame,
  type Game,
  snapshot,
} from '../../engine';
import { breathDamage, chestLocked, dragon, furyNow, gorgerOf, guardsOf, makeNoise, snorePoints, traps, trapTarget } from './rules';

/** The Scale Priest chants: a turn to begin, then the chant fills the sleep meter (awake, it heals the dragon instead). */
export function chantTurn(g: Game, frames: Frame[]) {
  const p = onField(g).find((e) => e.kind === 'shaman' && e.fuse !== undefined);
  if (!p || !g.lair) return;
  if (p.disabled) {
    frames.push({ game: snapshot(g), text: `${p.name} is Disabled: no chant this turn.`, side: 'party', actor: p.id, tag: disabledTag(p, 'chant') });
    return;
  }
  const d = dragon(g);
  if (!d) return;
  if ((p.fuse ?? 1) > 1) {
    p.fuse = (p.fuse ?? 1) - 1;
    frames.push({
      game: snapshot(g),
      text: g.lair.awake
        ? `${p.name} begins a chant: it heals the Dragon next turn unless a hit breaks it.`
        : `${p.name} begins a chant: it stirs the Dragon next turn (noise +${g.tuning.chantNoise}) unless a hit breaks it.`,
      side: 'horde',
      actor: p.id,
      tag: { ev: 'chant', who: p.name, step: 'begins' },
    });
    return;
  }
  p.fuse = g.tuning.chantCharge;
  if (g.lair.awake) {
    const heal = Math.min(d.maxHp - d.hp, Math.round(g.tuning.chantHeal * tm(p.tier ?? 'average')));
    d.hp += heal;
    frames.push({
      game: snapshot(g),
      text: `${p.name}’s chant heals the Dragon ${heal}.`,
      side: 'horde',
      actor: p.id,
      target: d.id,
      tag: { ev: 'chant', who: p.name, step: 'heals' },
    });
    return;
  }
  makeNoise(g, g.tuning.chantNoise, 'chant');
  frames.push({
    game: snapshot(g),
    text: `${p.name}’s chant stirs the Dragon: noise +${g.tuning.chantNoise} (${g.lair.meter}/${g.lair.max}).`,
    side: 'horde',
    actor: p.id,
    tag: { ev: 'chant', who: p.name, step: 'stirs' },
  });
}

/** The dragon wakes: its fury is set by the gold the party holds, and it breathes fire from this turn on. */
export function wake(g: Game, frames: Frame[]) {
  const d = dragon(g);
  if (!g.lair || !d) return;
  g.lair.awake = true;
  g.lair.wokeAt = g.possession;
  g.lair.fury = furyNow(g);
  g.lair.meter = g.lair.max;
  d.asleep = false;
  g.lair.wokeBy = g.lair.ambushed ? 'ambush' : 'noise';

  const ambush = g.lair.ambushed;
  const why = ambush ? 'The ambush wakes the Dragon' : 'The noise wakes the Dragon';
  g.lair.ambushed = false;
  frames.push({
    game: snapshot(g),
    text: `${why}!${g.lair.fury ? ` It smells its stolen gold: Fire Breath +${g.lair.fury}.` : ''}`,
    side: 'horde',
    actor: d.id,
    tag: { ev: 'wake', ambush },
  });
  // Awake, the dragon takes over the horde's play this turn.
  const fresh = g.tuning.dragonCalls ? chooseCall(g, true) : null;
  if (fresh && fresh.actors.includes(d.id)) {
    g.call = fresh;
    frames.push({
      game: snapshot(g),
      text: `The Dragon joins the horde’s play: ${fresh.name}.`,
      side: 'horde',
      actor: d.id,
      call: clone(fresh),
      tag: { ev: 'dragon-joins' },
    });
  }
}

/** The hero the Gorger rears at: the taunter if it's Taunted, else the biggest meal (the most HP). */
export function gorgerTarget(g: Game, w: Enemy): Cls | null {
  const hs = activeHeroes(g).filter((h) => !h.untargetable);
  if (!hs.length) return null;
  if (w.taunted && hs.some((h) => h.cls === 'warrior')) return 'warrior';
  return [...hs].sort((a, b) => b.hp - a.hp)[0].cls;
}

/**
 * The Gorger's turn: digest the hero inside, or swallow the hero it reared at, or rear at the biggest meal. Disabled,
 * it does nothing (a rear breaks); Sanctuary holds back digestion; Slowed halves it.
 */
function gorgerTurn(g: Game, frames: Frame[]) {
  const w = gorgerOf(g);
  if (!w || !g.lair) return;
  if (w.disabled) {
    const was = w.rearAt;
    w.rearAt = undefined;
    frames.push({
      game: snapshot(g),
      text: `The Gorger is Disabled: ${w.inside ? 'no digestion this turn' : was ? `its lunge at the ${CLASS_INFO[was].name} breaks` : 'it lies still this turn'}.`,
      side: 'party',
      actor: w.id,
      tag: disabledTag(w, 'gorger'),
    });
    return;
  }
  if (w.inside) {
    const h = g.heroes[w.inside];
    if (g.sanctuary > 0) {
      frames.push({
        game: snapshot(g),
        text: `Sanctuary holds: the ${CLASS_INFO[h.cls].name} isn’t digested this turn.`,
        side: 'party',
        actor: w.id,
        tag: { ev: 'held', what: 'digest', hero: h.cls },
      });
      return;
    }
    const from = statSnap(g);
    const dmg = w.slowed ? Math.ceil(w.damage / 2) : w.damage;
    h.hp -= dmg;
    let pts = g.tuning.digestPoints;
    g.stats.horde.gorger = (g.stats.horde.gorger ?? 0) + pts;
    let end = '';
    if (h.hp <= 0) {
      if (h.lastStand) h.hp = 1;
      else {
        h.hp = 0;
        h.benched = 3;
        h.swallowed = false;
        pts += 4;
        g.stats.horde.takedowns += 4;
        w.inside = undefined;
        w.cut = 0;
        w.maxHp += g.tuning.gorgerFeed;
        w.hp = Math.min(w.maxHp, w.hp + g.tuning.gorgerFeed);
        end = ` The ${CLASS_INFO[h.cls].name} is digested: the Gorger heals ${g.tuning.gorgerFeed} and grows.`;
      }
    }
    g.score.horde += pts;
    frames.push({
      game: snapshot(g),
      text: `The Gorger digests the ${CLASS_INFO[h.cls].name}: ${dmg}${w.slowed ? ' (Slowed: half)' : ''}: +${pts}.${end}`,
      side: 'horde',
      actor: w.id,
      pts,
      tag: { ev: 'gorger', step: 'digests', hero: h.cls, ...(end ? { heroDown: true } : {}), split: splitSince(g, from) },
    });
    return;
  }
  if (w.rearAt) {
    const h = g.heroes[w.rearAt];
    w.rearAt = undefined;
    if (activeHeroes(g).includes(h) && !h.untargetable) {
      h.swallowed = true;
      if (g.lair.gorger) g.lair.gorger.swallows += 1;
      w.inside = h.cls;
      w.cut = 0;
      frames.push({
        game: snapshot(g),
        text: `The Gorger swallows the ${CLASS_INFO[h.cls].name}: out of the game until ${g.tuning.cutOut} damage on the Gorger cuts them out.`,
        side: 'horde',
        actor: w.id,
        tag: { ev: 'gorger', step: 'swallows', hero: h.cls },
      });
      return;
    }
  }
  const t = gorgerTarget(g, w);
  if (!t) return;
  w.rearAt = t;
  frames.push({
    game: snapshot(g),
    text: `The Gorger rears at the ${CLASS_INFO[t].name}${w.taunted ? ' (Taunted)' : ', the biggest meal'}: it swallows them next turn unless a hit of ${g.tuning.gorgerBreak} or more lands on it, or it’s Disabled.`,
    side: 'horde',
    actor: w.id,
    tag: { ev: 'gorger', step: 'rears', hero: t },
  });
}

/**
 * The Dragon's Lair's turn after the horde's play: snares and vents spring on the hero who finished your play, the
 * Trapper sets a new snare, the Wyrmling runs off with gold or snatches more, and the dragon breathes: the sleeping
 * breath (by the meter) while it sleeps, Fire Breath on every hero once it's awake. Sanctuary holds back the snore.
 */
export function lairTurn(g: Game, frames: Frame[]) {
  const lair = g.lair!;
  // Snares spring; vents count down and erupt.
  for (const t of traps(g)) {
    if (t.kind === 'vent' && (t.fuse ?? 1) > 1) {
      t.fuse = (t.fuse ?? 1) - 1;
      continue;
    }
    const who = trapTarget(g);
    if (t.kind === 'trap') {
      t.hp = 0;
      t.down = true;
    } else t.fuse = g.tuning.ventEvery;
    if (!who) continue;
    const before = g.score.horde;
    hordeHit(g, { ...t, damage: t.trapDmg ?? 0, taunted: false, slowed: false }, who, 0, {}, new Set(), frames, t.kind === 'trap' ? 'springs' : 'erupts', {
      sure: true,
    });
    const hitsWere = g.stats.horde.hits;
    g.stats.horde.traps = (g.stats.horde.traps ?? 0) + (g.score.horde - before);
    // hordeHit counted it as a hit; keep the hit count for the called plays.
    g.stats.horde.hits -= Math.min(g.stats.horde.hits, g.score.horde - before);
    if (g.score.horde > before) addSplit(frames, { traps: g.score.horde - before, hits: g.stats.horde.hits - hitsWere });
  }
  // The Kobold Trapper sets a snare every snareEvery turns.
  for (const tr of onField(g).filter((e) => e.kind === 'sharpshooter' && e.fuse !== undefined)) {
    if (tr.disabled) {
      frames.push({ game: snapshot(g), text: `${tr.name} is Disabled: no snare this turn.`, side: 'party', actor: tr.id, tag: disabledTag(tr, 'snare') });
      continue;
    }
    if ((tr.fuse ?? 1) > 1) {
      tr.fuse = (tr.fuse ?? 1) - 1;
      continue;
    }
    tr.fuse = g.tuning.snareEvery;
    const dmg = Math.round(g.tuning.snareDamage * tm(tr.tier ?? 'average'));
    g.enemies.push({
      ...minion(`e${g.nextId++}`, g.tuning, quarterOf(g.possession), g.encounter),
      kind: 'trap',
      name: enemyInfo('trap', g.encounter).name,
      maxHp: g.tuning.snareHp,
      hp: g.tuning.snareHp,
      damage: 0,
      points: 1,
      arrived: true,
      summonedThisTurn: true,
      trapDmg: dmg,
    });
    frames.push({
      game: snapshot(g),
      text: `${tr.name} sets a snare: it springs next turn on the hero who finishes your play (${dmg}) unless a hit disarms it.`,
      side: 'horde',
      actor: tr.id,
      tag: { ev: 'snare-set', who: tr.name },
    });
  }
  gorgerTurn(g, frames);
  // Loose kobolds move to guard a chest short of guards, one per chest a turn: an open chest locks again.
  if (g.tuning.koboldRoam) {
    let moves = 0;
    for (const c of onField(g)
      .filter((e) => e.kind === 'chest')
      .sort((a, b) => guardsOf(g, a).length - guardsOf(g, b).length)) {
      if (moves >= g.tuning.koboldRoam) break;
      if (guardsOf(g, c).length >= g.tuning.chestGuards) continue;
      const loose = onField(g).find(
        (k) => k.kind === 'minion' && !k.disabled && (!k.guardOf || !onField(g).some((x) => x.id === k.guardOf && x.kind === 'chest')),
      );
      if (!loose) break;
      const wasOpen = !chestLocked(g, c);
      loose.guardOf = c.id;
      moves += 1;
      frames.push({
        game: snapshot(g),
        text: `A loose kobold moves to guard a chest${wasOpen ? ': it’s locked again' : ''}.`,
        side: 'horde',
        actor: loose.id,
        target: c.id,
        tag: { ev: 'kobold-guard', relock: wasOpen },
      });
    }
  }
  // The Wyrmling: last turn's haul reaches the hoard, then it snatches more.
  for (const w of onField(g).filter((e) => e.kind === 'cutthroat')) {
    if (w.carrying) {
      lair.stolen += w.carrying;
      frames.push({
        game: snapshot(g),
        text: `${w.name} drops ${w.carrying} gold on the hoard: it’s gone.`,
        side: 'horde',
        actor: w.id,
        tag: { ev: 'hoard', who: w.name, gold: w.carrying },
      });
      w.carrying = 0;
    } else if (w.disabled) {
      if (lair.loot > 0)
        frames.push({ game: snapshot(g), text: `${w.name} is Disabled: it can’t steal this turn.`, side: 'party', actor: w.id, tag: disabledTag(w, 'steal') });
    } else if (lair.loot > 0) {
      const take = Math.min(lair.loot, g.tuning.stealGold);
      lair.loot -= take;
      w.carrying = take;
      frames.push({
        game: snapshot(g),
        text: `${w.name} snatches ${take} gold and runs for the hoard: hit it before the next enemy turn to get it back.`,
        side: 'horde',
        actor: w.id,
        tag: { ev: 'snatch', who: w.name, gold: take },
      });
    }
  }
  const d = dragon(g);
  if (!d) return;
  if (!lair.awake) {
    if (g.sanctuary > 0) {
      frames.push({
        game: snapshot(g),
        text: 'Sanctuary holds: the sleeping breath is held back this turn.',
        side: 'party',
        target: 'gate',
        tag: { ev: 'held', what: 'snore' },
      });
      return;
    }
    const pts = snorePoints(g);
    g.score.horde += pts;
    g.stats.horde.objective += pts;
    frames.push({
      game: snapshot(g),
      text: `The Dragon snores: its sleeping breath scorches the floor: +${pts} (noise ${lair.meter}/${lair.max}).`,
      side: 'horde',
      target: 'gate',
      pts,
      tag: { ev: 'snore', split: { objective: pts } },
    });
    return;
  }
  // Fire Breath: every hero takes it (Armor counts; Dodge doesn't avoid it). It scores breathPoints, and takedowns.
  const from = statSnap(g);
  const splash = breathDamage(g);
  const downs: Cls[] = [];
  const shielded: string[] = [];
  let pts = g.tuning.breathPoints;
  for (const h of activeHeroes(g)) {
    if (h.untargetable) continue;
    const dealt = Math.max(0, splash - h.armor);
    if (h.armor > 0) shielded.push(`the ${CLASS_INFO[h.cls].name} ${dealt}`);
    h.hp -= dealt;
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
  g.stats.horde.breath = (g.stats.horde.breath ?? 0) + pts - 4 * downs.length;
  // Armor's cut: one line when every hero has the same, a list otherwise.
  const hit = activeHeroes(g).filter((h) => !h.untargetable).length + downs.length;
  const through = new Set(shielded.map((x) => x.split(' ').pop()));
  const armorNote = !shielded.length
    ? ''
    : shielded.length === hit && through.size === 1
      ? [...through][0] === '0'
        ? ' (Armor stops it on every hero)'
        : ` (Armor: ${[...through][0]} gets through to every hero)`
      : ` (Armor: ${shielded.join(', ')})`;
  frames.push({
    game: snapshot(g),
    text: `${d.name} · Fire Breath: ${splash} to every hero${armorNote}${downs.length ? ` (${downs.map((c) => `the ${CLASS_INFO[c].name}`).join(' and ')} ${downs.length > 1 ? 'go' : 'goes'} down)` : ''}: +${pts}.`,
    side: 'horde',
    actor: d.id,
    pts,
    tag: { ev: 'breath', who: d.name, split: splitSince(g, from) },
  });
}

/** The gold kept at the final buzzer: all of it with a win (and the hoard if the dragon was slain), none with a loss. */
export function settleLoot(g: Game) {
  if (!g.lair || g.lair.kept !== undefined) return;
  const won = g.lair.slain || g.score.party > g.score.horde;
  const back = onField(g).reduce((s, e) => s + (e.carrying ?? 0), 0);
  g.lair.kept = won ? g.lair.loot + back + (g.lair.slain ? g.tuning.hoardGold : 0) : 0;
}
