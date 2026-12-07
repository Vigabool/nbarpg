/** The Dragon's Lair on screen: the board's rows, the objectives panel, the plan's objectives, the scouting report and the builder's notes. */
import { useState, type ReactNode } from 'react';
import { CLASS_INFO, enemyInfo } from '../../content';
import { onKind } from '../../firsts';
import { rules } from '../../../../../src/rules';
import { DEFAULT_TUNING, onField, quarterOf, taunter, type Enemy, type Game, type Tuning } from '../../engine';
import { Rich } from '../../terms';
import { ModalShell } from '../../modal';
import { heroHit, isEvDisabled, isHeld, type CallRow, type HordeLine } from '../../board';
import type { Sim } from '../../build';
import type { EncounterUI } from '../ui';
import {
  breathDamage,
  chestLocked,
  dragon,
  isDragonkin,
  furyNow,
  gorgerOf,
  gorgerSize,
  guardsOf,
  noiseParts,
  snorePoints,
  trapTarget,
  traps,
  wakesNow,
} from './rules';

/** The plan screen's scouting report for the Lair. */
function lairScouting(g: Game): [string, string][] {
  const t = g.tuning;
  return [
    [
      'How they score',
      `The sleeping Dragon’s breath scores every turn, more as its sleep meter fills; awake, its Fire Breath hits every hero every turn. Its guardians run a called play too: ${g.difficulty === 'hard' && t.hardHitPoints ? t.hardHitPoints : t.hordeHitPoints} for a hit on a hero, 4 for a takedown.`,
    ],
    [
      'How you stop it',
      'Defense (heroes not in your play, and Armor on the hero it’s aimed at) can stop the guardians’ called play. Stay quiet: chests, takedowns, area moves and the Scale Priest’s chant all make noise. Clear a chest’s kobold guards, then open it for points and gold (kept only if you win). Slay the Dragon and you win on the spot.',
    ],
    [
      'Watch for',
      'One chest is a Mimic. Hitting the sleeping Dragon wakes it (an ambush). The Wyrmling steals gold, and snares and fire vents hit your last finisher. At halftime the Gorger rises.',
    ],
  ];
}

/** The builder's notes on what a play does in the Lair: `after` is the game once the play has run. */
function lairNotes(g: Game, after: Game, primary: string | undefined): { t: string; ok: boolean }[] {
  const notes: { t: string; ok: boolean }[] = [];
  if (!g.lair) return notes;
  const la = after.lair!;
  const gone = (e: Enemy) => (after.enemies.find((x) => x.id === e.id)?.hp ?? 0) <= 0;
  const target = g.enemies.find((e) => e.id === primary);
  if (target && chestLocked(g, target))
    notes.push({
      t: `The chest is locked: take down its ${guardsOf(g, target).length} kobold guard${guardsOf(g, target).length > 1 ? 's' : ''} first.`,
      ok: false,
    });
  if (la.slain) notes.push({ t: 'Slays the Dragon: the heroes win, with the hoard.', ok: true });
  else if (la.ambushed && !g.lair.awake)
    notes.push({
      t: `Ambush: the sleeping Dragon takes ×${g.tuning.ambushMult} damage, and it wakes after your play. Fire Breath hits every hero every turn from then on${furyNow(after) ? ` (+${furyNow(after)} for the gold you hold)` : ''}.`,
      ok: false,
    });
  else if (!g.lair.awake && la.meter > g.lair.meter)
    notes.push({
      t: `Noise +${la.meter - g.lair.meter}${la.noiseTurn && Object.keys(la.noiseTurn).length ? ` (${noiseParts(la.noiseTurn).join(', ')})` : ''}: the sleep meter goes to ${la.meter}/${la.max}${la.meter >= la.max ? ': the Dragon wakes' : ''}.`,
      ok: la.meter < la.max,
    });
  const gold = la.loot - g.lair.loot;
  if (la.opened > g.lair.opened)
    notes.push({
      t: `Opens ${la.opened - g.lair.opened > 1 ? 'two chests' : 'a chest'}: +${g.tuning.chestGold * (la.opened - g.lair.opened)} gold (kept only if you win).`,
      ok: true,
    });
  const hurt = (e: Enemy) => (after.enemies.find((x) => x.id === e.id)?.carrying ?? 0) === 0;
  for (const w of onField(g).filter((e) => e.carrying && hurt(e))) notes.push({ t: `Hits the Wyrmling: its ${w.carrying} gold comes back.`, ok: true });
  void gold;
  const gw = gorgerOf(g);
  const gw2 = gw && after.enemies.find((x) => x.id === gw.id);
  if (gw && gw2) {
    if (gw.rearAt && !gw2.rearAt && gw2.hp > 0) notes.push({ t: `Breaks the Gorger’s lunge: the ${CLASS_INFO[gw.rearAt].name} isn’t swallowed.`, ok: true });
    if (gw.inside && !after.heroes[gw.inside].swallowed)
      notes.push({ t: `Cuts the ${CLASS_INFO[gw.inside].name} out of the Gorger (+${g.tuning.cutPoints}).`, ok: true });
    else if (gw.inside && (gw2.cut ?? 0) > (gw.cut ?? 0))
      notes.push({ t: `${gw2.cut} of ${g.tuning.cutOut} to cut the ${CLASS_INFO[gw.inside].name} out of the Gorger.`, ok: true });
  }
  const pr = onField(g).find((e) => e.kind === 'shaman' && e.fuse === 1);
  const pr2 = pr && after.enemies.find((x) => x.id === pr.id);
  if (pr && pr2 && pr2.hp > 0 && pr2.fuse !== 1) notes.push({ t: 'Breaks the Scale Priest’s chant.', ok: true });
  const snared = traps(g).filter((e) => e.kind === 'trap' && gone(e)).length;
  if (snared) notes.push({ t: `Disarms ${snared > 1 ? `${snared} snares` : 'the snare'} before ${snared > 1 ? 'they spring' : 'it springs'}.`, ok: true });
  const vents = traps(g).filter((e) => e.kind === 'vent' && gone(e)).length;
  if (vents) notes.push({ t: `Blocks ${vents > 1 ? `${vents} fire vents` : 'a fire vent'} for good.`, ok: true });
  return notes;
}

export function LairPlan(props: { game: Game; open: string | null; toggle: (id: string) => void }) {
  const g = props.game;
  const t = g.tuning;
  const d = g.enemies.find((e) => e.kind === 'dragon');
  const item = (id: string, icon: string, title: string, sub: string) => (
    <button className={`mini ${props.open === id ? 'on' : ''}`} aria-expanded={props.open === id} onClick={() => props.toggle(id)}>
      <span>{icon}</span>
      <strong>{title}</strong>
      <span className="small muted">{sub}</span>
    </button>
  );
  const text: Record<string, string> = {
    noise: `The Dragon sleeps on its hoard. Every loud thing you do fills its sleep meter (${t.sleepMax}): opening a chest ${t.noiseChest}, a kobold taken down ${t.noiseKobold}, a guardian ${t.noiseChampion}, an area move (Spacing, Chain Lightning, Volley, Meteor) ${t.noiseArea}, and the Scale Priest’s chant ${t.chantNoise}. While it sleeps its breath scorches the floor every turn: ${t.snoreBase}, +1 for every ${t.snoreStep} noise. When the meter fills, it wakes.`,
    chests: `${t.chests} treasure chests: two at tip-off, one in Q2 and one in Q3. Each is locked until its kobold guards are down. Breaking one open scores ${t.chestPoints} and ${t.chestGold} gold, and it’s loud. One of them is a Mimic: it bites the hero who opens it and fights with the horde. The getaway: you keep your gold only if you win (or slay the Dragon). Lose and it’s all gone. The Wyrmling steals from you, too.`,
    traps: `Fire vents are built into the lair: each erupts every ${t.ventEvery} turns on the hero who finished your play. From Q2 the Kobold Trapper sets a snare every ${t.snareEvery} turns that springs the turn after, on the same hero. Dodge can’t avoid them and your defense can’t stop them; a real hit disarms a snare or blocks a vent for good (+1).`,
    gorger: `It rises at halftime (+${t.gorgerNoise} noise), fed on the first half’s bodies: ${t.gorgerHp} HP, +${t.gorgerPerMeal} per meal (each takedown before halftime: a kobold is one meal, any other foe two), at most ${t.gorgerCap}. Each enemy turn it rears at the biggest meal (the hero with the most HP, or a Taunter) and swallows them the next. A single hit of ${t.gorgerBreak}+ on it, or a Disable, breaks the lunge. Inside, a hero sits out your plays and is digested every turn (+${t.digestPoints} for the horde); any damage to the Gorger, splash too, cuts them out at ${t.cutOut} (+${t.cutPoints}). Take it down for +${t.gorgerPoints}. Every takedown in the first half makes it bigger.`,
    dragon: `${d ? `${d.maxHp} HP. ` : ''}It never has to be fought: you can win while it sleeps. A hit while it sleeps is an ambush (×${t.ambushMult} damage), and it wakes after your play. Awake, it breathes fire on every hero every turn (about a third of its hit, less Armor, +1 for every ${t.furyPer} gold you hold, counted live), strikes in the horde’s plays, and the Scale Priest’s chant heals it. Dragonkin (the Dragon, the Magma Drake and the Wyrmling) take half from fire. Slay it (+${t.dragonPoints}) and the heroes win on the spot, with the ${t.hoardGold}-gold hoard.`,
  };
  return (
    <section className="stack">
      <span className="eyebrow">Objectives</span>
      <div className="mini-grid">
        {item('noise', '💤', 'Keep it asleep', g.lair ? `noise ${g.lair.meter}/${g.lair.max}` : '')}
        {item('chests', '🧰', 'Rob the chests', `${t.chestGold} gold each · one bites`)}
        {item('traps', '🪤', 'Traps', 'vents and snares')}
        {item(
          'gorger',
          '🪱',
          'The Gorger',
          quarterOf(g.possession) >= 3 ? 'rose at halftime' : `rises at halftime · ${gorgerSize(t, g.lair?.meals ?? 0)} HP so far`,
        )}
        {item('dragon', '🐉', 'Slay the Dragon', 'win on the spot')}
      </div>
      {props.open && text[props.open] && (
        <div className="panel detail small">
          <span>
            <Rich>{text[props.open]}</Rich>
          </span>
        </div>
      )}
    </section>
  );
}

/** The Dragon's Lair at a glance: the sleep meter (or the waking dragon), the gold, and the chests. */
export function LairObjectives(props: { game: Game }) {
  const g = props.game;
  const lair = g.lair!;
  const d = dragon(g);
  const chests = onField(g).filter((e) => e.kind === 'chest');
  const locked = chests.filter((e) => chestLocked(g, e)).length;
  const carried = onField(g).reduce((s2, e) => s2 + (e.carrying ?? 0), 0);
  const [why, setWhy] = useState(false);
  return (
    <div className="panel objectives">
      <button className="gate gatebtn" onClick={() => setWhy(true)} aria-label="What wakes the Dragon">
        <span title="The noise so far: the Dragon wakes when it fills">{lair.awake ? '🐉 Awake' : '💤 Sleep'}</span>
        <div
          className="bar noise"
          role="meter"
          aria-valuenow={lair.meter}
          aria-valuemin={0}
          aria-valuemax={lair.max}
          aria-label="Noise: the Dragon wakes when it fills"
        >
          <i style={{ width: `${(lair.meter / lair.max) * 100}%` }} />
        </div>
        <span className="num small">{lair.slain ? 'slain ✓' : lair.awake ? `Fire Breath ${breathDamage(g)}` : `noise ${lair.meter}/${lair.max}`} ⓘ</span>
      </button>
      {why && <WakeExplainer game={g} onClose={() => setWhy(false)} />}
      <div className="objline">
        <span>
          <Rich>{`💰 Gold ${lair.loot}${carried ? ` (+${carried} the Wyrmling is running off with)` : ''}: kept only if you win`}</Rich>
        </span>
        <span>
          🧰 Chests: {lair.opened} opened{chests.length ? `, ${chests.length} on the floor${locked ? ` (${locked} guarded)` : ''}` : ''}
        </span>
        {d && !lair.awake && (
          <span>
            <Rich>{`🐉 Snore +${snorePoints(g)} a turn${wakesNow(g) ? ' · wakes this turn!' : ''}`}</Rich>
          </span>
        )}
        {gorgerOf(g) && (
          <span>
            <Rich>
              {gorgerOf(g)!.inside
                ? `🪱 The Gorger is digesting the ${CLASS_INFO[gorgerOf(g)!.inside!].name}: ${gorgerOf(g)!.cut ?? 0}/${g.tuning.cutOut} to cut them out`
                : gorgerOf(g)!.rearAt
                  ? `🪱 The Gorger rears at the ${CLASS_INFO[gorgerOf(g)!.rearAt!].name}: a hit of ${g.tuning.gorgerBreak}+ breaks it`
                  : '🪱 The Gorger is hungry'}
            </Rich>
          </span>
        )}
      </div>
    </div>
  );
}

/** What wakes the Dragon: the noise rules, this game's noise by source, and what waking costs. */
function WakeExplainer(props: { game: Game; onClose: () => void }) {
  const g = props.game;
  const t = g.tuning;
  const lair = g.lair!;
  const by = Object.entries(lair.noiseBy ?? {}).sort((a, b) => b[1] - a[1]);
  const rules: [string, string][] = [
    ['Opening a chest', `+${t.noiseChest}`],
    ['A guardian taken down (a Champion, the Mimic)', `+${t.noiseChampion}`],
    ['A kobold taken down', `+${t.noiseKobold}`],
    ['An area move that deals damage (Spacing, Chain Lightning, Meteor, Volley)', `+${t.noiseArea}`],
    ['The Scale Priest’s chant, when it finishes', `+${t.chantNoise}`],
    ['A hit on the sleeping Dragon (an ambush)', 'wakes it at once'],
    ['Single-target hits, heals, buffs, splash on one target', 'quiet'],
  ];
  return (
    <ModalShell title="What wakes the Dragon" onClose={props.onClose}>
      <p className="small">
        <Rich>{`The Dragon sleeps until the sleep meter reaches ${lair.max}. ${lair.awake ? `It woke at possession ${(lair.wokeAt ?? 0) + 1}${lair.wokeBy === 'ambush' ? ', from an ambush' : ', from the noise'}.` : `It’s at ${lair.meter} now.`}`}</Rich>
      </p>
      <div className="list">
        {rules.map(([k, v]) => (
          <div className="li" key={k}>
            <span className="small">{k}</span>
            <strong className="small num">{v}</strong>
          </div>
        ))}
      </div>
      <span className="eyebrow">This game’s noise</span>
      {by.length ? (
        <div className="list">
          {by.map(([k, v]) => (
            <div className="li" key={k}>
              <span className="small">
                {k === 'kobold' ? 'Kobolds' : k === 'guardian' ? 'Guardians' : k === 'chest' ? 'Chests' : k === 'chant' ? 'The chant' : k}
              </span>
              <strong className="small num">+{v}</strong>
            </div>
          ))}
        </div>
      ) : (
        <p className="small muted">Not a sound yet.</p>
      )}
      <p className="small muted">
        <Rich>{`While it sleeps, its sleeping breath scores ${t.snoreBase}${g.difficulty === 'hard' && t.hardSnore ? ` (+${t.hardSnore} on Hard)` : ''} a turn, +1 for every ${t.snoreStep} noise. Awake, its Fire Breath hits every hero every turn, it strikes in the horde’s plays, and the chant heals it instead.`}</Rich>
      </p>
    </ModalShell>
  );
}

/**
 * The Dragon's Lair's rows: the chant, the dragon waking, the snore or Fire Breath, snares and vents, the Trapper,
 * and the Wyrmling. With a projection they read the projected turn; without one, the board as it stands.
 */
export function lairRows(g: Game, horde: Sim['horde'] | undefined, take: (f: (x: HordeLine) => boolean) => HordeLine[]): CallRow[] {
  const rows: CallRow[] = [];
  const lair = g.lair!;
  const pts = (xs: HordeLine[]) => xs.reduce((s2, x) => s2 + (x.pts ?? 0), 0);
  const noise = take((x) => x.tag.ev === 'noise');
  const chant = take((x) => x.tag.ev === 'chant' || isEvDisabled(x.tag, 'chant'));
  const woke = take((x) => x.tag.ev === 'wake' || x.tag.ev === 'dragon-joins');
  const roam = take((x) => x.tag.ev === 'kobold-guard');
  const gorge = take((x) => x.tag.ev === 'gorger' || isEvDisabled(x.tag, 'gorger') || isHeld(x.tag, 'digest'));
  const snore = take((x) => x.tag.ev === 'snore' || isHeld(x.tag, 'snore'));
  const breath = take((x) => x.tag.ev === 'breath');
  const springs = take((x) => x.tag.ev === 'hit' && (x.tag.how === 'springs' || x.tag.how === 'erupts'));
  const sets = take((x) => x.tag.ev === 'snare-set' || isEvDisabled(x.tag, 'snare'));
  const wyrm = take((x) => x.tag.ev === 'snatch' || x.tag.ev === 'hoard' || isEvDisabled(x.tag, 'steal'));
  const d = dragon(g);
  if (noise.length && d && !lair.awake) {
    const added = noise[0].tag.ev === 'noise' ? noise[0].tag.total : undefined;
    rows.push({
      key: 'noise',
      label: '🔔 Your play’s noise',
      value: `+${added ?? '?'} NOISE`,
      effect: true,
      detail: [...noise.map((x) => x.t), 'Tap the sleep meter in the objectives for what makes noise and this game’s tally.'],
    });
  }
  const pr = onField(g).find((e) => e.kind === 'shaman' && e.fuse !== undefined);
  if (pr && d && (chant.length || !horde)) {
    const done = horde ? chant.some((x) => x.tag.ev === 'chant' && x.tag.step !== 'begins') : pr.fuse === 1;
    rows.push({
      key: 'chant',
      label: `🛐 Priest → ${done ? (lair.awake ? 'heals the Dragon' : 'chant stirs the Dragon') : pr.disabled ? 'Disabled' : 'begins a chant'}`,
      value: done ? (lair.awake ? 'HEAL' : `+${g.tuning.chantNoise} NOISE`) : '—',
      effect: true,
      detail: [
        ...chant.map((x) => x.t),
        lair.awake
          ? `Awake, the Dragon is healed by the chant: ${g.tuning.chantHeal} (more with a better Priest) every ${g.tuning.chantCharge} turns. Any damage on the Priest while it’s about to finish breaks the chant.`
          : `The Scale Priest chants to wake the Dragon: a turn to begin, then the chant adds ${g.tuning.chantNoise} to the sleep meter. Any damage on the Priest while it’s about to finish breaks the chant, and it starts over. A splash counts, but it’s loud.`,
      ],
    });
  }
  if (woke.length || (!horde && wakesNow(g)))
    rows.push({
      key: 'wake',
      label: '🐉 The Dragon wakes',
      value: '!',
      effect: true,
      detail: [
        ...woke.map((x) => x.t),
        `It breathes fire from this turn on: ${breathDamage(g) || '?'} to every hero each turn, less each hero’s Armor (Dodge doesn’t avoid it), plus 1 for every ${g.tuning.furyPer} gold you hold (counted every turn, so robbing chests after it wakes costs you). It also strikes in the horde’s plays. Slay it to win, or outlast it.`,
      ],
    });
  if (d && !lair.awake && !woke.length && (snore.length || !horde))
    rows.push({
      key: 'snore',
      label: '💤 Sleeping breath',
      value: `+${horde ? pts(snore) : snorePoints(g)}`,
      detail: [
        ...snore.map((x) => x.t),
        `The Dragon’s sleeping breath scorches the floor every turn: ${g.tuning.snoreBase}, +1 for every ${g.tuning.snoreStep} noise on the meter (${lair.meter}/${lair.max} now). Your defense can’t stop it; staying quiet keeps it low. Sanctuary holds it back.`,
      ],
    });
  if (breath.length || (!horde && d && lair.awake))
    rows.push({
      key: 'breath',
      label: '🐉 Fire Breath → every hero',
      value: horde ? `+${pts(breath)}` : `+${g.tuning.breathPoints}`,
      detail: [
        ...breath.map((x) => x.t),
        `Every enemy turn: ${breathDamage(g)} to every hero (Armor counts; Dodge doesn’t avoid it). It scores ${g.tuning.breathPoints}, and 4 for each hero it takes down. Your defense can’t stop it. Slay the Dragon to end it.`,
      ],
    });
  const live = traps(g);
  const due = live.filter((e) => e.kind === 'trap' || (e.fuse ?? 1) <= 1);
  if (springs.length || (!horde && due.length)) {
    const who = trapTarget(g);
    rows.push({
      key: 'traps',
      label: `🪤 ${due.length > 1 ? `${due.length} traps` : due[0]?.kind === 'vent' ? 'Fire vent' : 'Snare'} → ${heroHit(springs) ?? (who ? CLASS_INFO[who].name : 'a hero')}`,
      value: horde
        ? `+${pts(springs)}`
        : `+${due.length * (g.difficulty === 'hard' && g.tuning.hardHitPoints ? g.tuning.hardHitPoints : g.tuning.hordeHitPoints)}`,
      detail: [
        ...springs.map((x) => x.t),
        'Snares and fire vents spring on the hero who finishes your play (the one with the least HP if no one did). Dodge can’t avoid them, and your defense can’t stop them. A real hit disarms a snare or blocks a vent for good (+1); a splash won’t.',
      ],
    });
  } else if (horde && due.length)
    rows.push({ key: 'traps', label: '🪤 Traps → disarmed', value: '+0', detail: ['Your play disarms every trap due to spring.'] });
  const trapper = onField(g).find((e) => e.kind === 'sharpshooter' && e.fuse !== undefined);
  if (sets.length || (!horde && trapper && (trapper.fuse ?? 1) <= 1))
    rows.push({
      key: 'snare',
      label: '🪤 Trapper → sets a snare',
      value: sets.some((x) => x.tag.ev === 'snare-set') || !horde ? 'SNARE' : '—',
      effect: true,
      detail: [
        ...sets.map((x) => x.t),
        `A snare springs on the next enemy turn. Disarm it with a real hit, or take down the Trapper to stop the snares for good. It sets another every ${g.tuning.snareEvery} turns.`,
      ],
    });
  const w = onField(g).find((e) => e.kind === 'cutthroat');
  const gw = gorgerOf(g);
  if (gw && (gorge.length || !horde)) {
    const inside = gw.inside ? CLASS_INFO[gw.inside].name : '';
    const gt = (step: 'swallows' | 'digests' | 'rears') => {
      const x = gorge.find((y) => y.tag.ev === 'gorger' && y.tag.step === step)?.tag;
      return x?.ev === 'gorger' ? CLASS_INFO[x.hero].name : undefined;
    };
    const label = gt('swallows')
      ? `🪱 Gorger → swallows the ${gt('swallows')}`
      : gt('digests')
        ? `🪱 Gorger → digests the ${gt('digests')}`
        : gt('rears')
          ? `🪱 Gorger → rears at the ${gt('rears')}`
          : gorge.some((x) => isEvDisabled(x.tag, 'gorger'))
            ? '🪱 Gorger → Disabled'
            : gorge.some((x) => isHeld(x.tag, 'digest'))
              ? '🪱 Gorger → held by Sanctuary'
              : inside
                ? `🪱 Gorger → digests the ${inside}`
                : gw.rearAt
                  ? `🪱 Gorger → swallows the ${CLASS_INFO[gw.rearAt].name}`
                  : '🪱 Gorger → rears';
    rows.push({
      key: 'gorger',
      label,
      value: label.startsWith('🪱 Gorger → swallows') ? 'SWALLOW' : pts(gorge) ? `+${pts(gorge)}` : '—',
      effect: !pts(gorge),
      detail: [
        ...gorge.map((x) => x.t),
        `The Gorger rears at the biggest meal (the hero with the most HP; the Warrior if it’s Taunted) and swallows them on the next enemy turn, unless a single hit of ${g.tuning.gorgerBreak} or more lands on it, or it’s Disabled. A swallowed hero is out of the game and digested every turn for ${gw.damage} (+${g.tuning.digestPoints}; Armor doesn’t help). ${g.tuning.cutOut} damage on the Gorger from anything, splash included, cuts them out (+${g.tuning.cutPoints}). Digested to 0, they go down and the Gorger grows. Sanctuary holds back digestion; Slowed halves it.`,
      ],
    });
  }
  if (roam.length)
    rows.push({
      key: 'roam',
      label: `🦎 Kobolds → ${roam.length > 1 ? `${roam.length} chests` : 'a chest'}`,
      value: roam.some((x) => x.tag.ev === 'kobold-guard' && x.tag.relock) ? '🔒 RELOCK' : '🔒',
      effect: true,
      detail: [
        ...roam.map((x) => x.t),
        `One loose kobold moves to guard a chest short of guards each enemy turn (up to ${g.tuning.chestGuards} a chest). A chest you’d unlocked locks again until they’re down.`,
      ],
    });
  if (wyrm.length || (!horde && w && (w.carrying || lair.loot > 0)))
    rows.push({
      key: 'wyrm',
      label: `🦖 Wyrmling → ${w?.carrying ? 'the hoard' : 'your gold'}`,
      value: w?.carrying ? `−${w.carrying} 💰` : `−${Math.min(lair.loot, g.tuning.stealGold)} 💰`,
      effect: true,
      detail: [
        ...wyrm.map((x) => x.t),
        w?.carrying
          ? `The Wyrmling is running off with ${w.carrying} gold: hit it this possession (any damage) and it drops the gold; otherwise it’s gone on the next enemy turn.`
          : `Shiny Thief: the Wyrmling snatches up to ${g.tuning.stealGold} of your gold and runs for the hoard. Hit it before the next enemy turn and it drops the gold. Dodge: the first hit on it each possession misses.`,
      ],
    });
  return rows;
}

/** The Lair's status chips on an enemy card. */
function lairChips(g: Game, e: Enemy): { t: string; c: string }[] {
  const out: { t: string; c: string }[] = [];
  if (e.kind === 'dragon')
    out.push(e.asleep ? { t: `💤 Asleep · ambush ×${g.tuning.ambushMult}`, c: 'cont' } : { t: `🔥 Fire Breath ${breathDamage(g)}`, c: 'cont' });
  if (e.kind === 'chest')
    out.push(chestLocked(g, e) ? { t: `🔒 ${guardsOf(g, e).length} guard${guardsOf(g, e).length > 1 ? 's' : ''}`, c: 'cont' } : { t: '🔓 Open', c: 'ball' });
  if (e.kind === 'shaman' && e.fuse !== undefined && !e.disabled)
    out.push(e.fuse === 1 ? { t: '🛐 Chant ends this turn', c: 'cont' } : { t: '🛐 Begins a chant', c: 'cont' });
  if (e.kind === 'sharpshooter' && e.fuse !== undefined && !e.disabled)
    out.push({ t: (e.fuse ?? 1) <= 1 ? '🪤 Sets a snare this turn' : `🪤 Snare in ${e.fuse}`, c: 'cont' });
  if (e.kind === 'cutthroat') out.push(e.carrying ? { t: `💰 Carrying ${e.carrying}`, c: 'cont' } : { t: '💰 Shiny Thief', c: 'cont' });
  if (e.kind === 'trap') out.push({ t: `🪤 Springs this turn (${e.trapDmg ?? 0})`, c: 'cont' });
  if (e.kind === 'vent') out.push({ t: (e.fuse ?? 1) <= 1 ? `♨️ Erupts this turn (${e.trapDmg ?? 0})` : `♨️ Erupts in ${e.fuse}`, c: 'cont' });
  if (e.kind === 'gorger')
    out.push(
      e.inside
        ? { t: `😋 Digesting the ${CLASS_INFO[e.inside].name} · ${e.cut ?? 0}/${g.tuning.cutOut} to cut out`, c: 'cont' }
        : e.rearAt
          ? { t: `🪱 Rears at the ${CLASS_INFO[e.rearAt].name} · ${g.tuning.gorgerBreak}+ hit breaks it`, c: 'cont' }
          : { t: '🪱 Hungry', c: 'cont' },
    );
  if (isDragonkin(g, e)) out.push({ t: '🐲 Fire: half', c: 'cont' });
  return out;
}

/** The kobolds' panel: each chest with its guards, and the loose ones. */
function KoboldPanel(props: { game: Game; field: Enemy[]; stacks: (list: Enemy[]) => Enemy[][]; stack: (members: Enemy[]) => ReactNode }) {
  const { game: g, field, stacks, stack } = props;
  return (
    <div className="panel goblins">
      <div className="gob-head">
        <strong>🦎 Kobolds</strong>
        <span className="small muted">guard the chests: a chest stays locked until its guards are down, and a loose kobold moves in each turn</span>
      </div>
      {(() => {
        const chests = field.filter((e) => e.kind === 'chest');
        const kob = field.filter((e) => e.kind === 'minion');
        const loose = kob.filter((k) => !chests.some((c) => c.id === k.guardOf));
        return (
          <>
            {chests.map((c, i) => {
              const gs = kob.filter((k) => k.guardOf === c.id);
              return (
                <div className="gob-row" key={c.id}>
                  <span className="small" style={{ minWidth: 70 }}>
                    🧰 Chest {i + 1}
                  </span>
                  {gs.length ? stacks(gs).map(stack) : <span className="small muted">unguarded</span>}
                </div>
              );
            })}
            {loose.length > 0 && (
              <div className="gob-row">
                <span className="small" style={{ minWidth: 70 }}>
                  Loose
                </span>
                {stacks(loose).map(stack)}
              </div>
            )}
            {!chests.length && !loose.length && <span className="small muted">No kobolds on the floor.</span>}
          </>
        );
      })()}
      {(() => {
        const t = taunter(g);
        return t ? (
          <span className="small muted">
            <Rich>{`The ${t.name} Taunts: single-target hits go to it.`}</Rich>
          </span>
        ) : null;
      })()}
    </div>
  );
}

/** The heist's end: slaying the Dragon, and the gold kept or lost. */
function LairEnd(props: { game: Game }) {
  const g = props.game;
  if (!g.lair) return null;
  return (
    <>
      {g.lair?.slain && (
        <p>
          The Dragon is slain, and slaying it wins: +{g.clearBonus ?? 0} ({g.tuning.clearBonus} for each possession left, or enough to win), and the hoard is
          yours.
        </p>
      )}
      {g.lair && (
        <p className="goldline">
          💰{' '}
          {g.lair.kept
            ? `${g.lair.kept} gold kept${g.lair.slain ? ` (${g.lair.kept - g.tuning.hoardGold} from chests and the ${g.tuning.hoardGold}-gold hoard)` : ''}.`
            : g.lair.loot
              ? `${g.lair.loot} gold lost: the heroes only keep their loot by winning.`
              : 'No gold this time.'}{' '}
          <span className="muted small">What gold buys comes later: for now it’s a tally.</span>
        </p>
      )}
    </>
  );
}

/** What the horde scores in the Lair, for "How the horde scores". */
const lairScoring = (tuning: Tuning): [string, string][] => [
  [
    `+${tuning.snoreBase} to +${tuning.snoreBase + Math.floor(tuning.sleepMax / tuning.snoreStep)} a turn from the sleeping breath`,
    `While the Dragon sleeps it scorches the floor every turn: ${tuning.snoreBase}, +1 for every ${tuning.snoreStep} noise on the sleep meter. Stay quiet to keep it low.`,
  ],
  [
    `+${tuning.breathPoints} a turn from Fire Breath, once it wakes`,
    `Awake, the Dragon breathes fire on every hero every turn (Armor counts; Dodge doesn’t avoid it), +4 for each hero it takes down. It wakes when the meter fills or when you hit it.`,
  ],
  [
    'Snares and fire vents',
    `They spring on the hero who finished your play: a hit, and it can take one down. Disarm them with a real hit. Dodge can’t avoid them.`,
  ],
  ['The Mimic', 'One chest is a Mimic: it bites the hero who opens it, then joins the horde’s plays.'],
];

export const lairUI: EncounterUI = {
  tile: { icon: '🐉', name: 'Dragon’s Lair', line: 'Rob a sleeping dragon' },
  guide: {
    name: 'The Dragon’s Lair',
    text: 'The third encounter: a heist. The Dragon sleeps on its hoard, and every loud play fills its sleep meter (opening a chest, takedowns, area moves, the Scale Priest’s chant); the fuller it is, the more its sleeping breath scores each turn. Clear a chest’s kobold guards (loose kobolds move in to guard it again), then break it open for points and gold, but keep the gold only if you win: the getaway. One chest is a Mimic. Tap the sleep meter for what makes noise. When the meter fills, the Dragon wakes: its Fire Breath hits every hero each turn, harder the more gold you hold, and it strikes in the horde’s plays. Hit it while it sleeps for an ambush; slay the Dragon and you win on the spot, with the hoard. Watch the Wyrmling (Shiny Thief), the Trapper’s snares and the fire vents; dragonkin take half from fire. At halftime the Gorger rises, as big as the first half’s takedowns fed it: it swallows the biggest meal unless one hit of 12 or more breaks its lunge, and any damage cuts a swallowed hero out.',
  },
  pick: {
    blurb: 'A heist: rob a sleeping dragon’s hoard without waking it, or wake it and slay it for everything.',
    boss: () => (
      <>
        Boss: {enemyInfo('dragon', 'dragon-lair').icon} <strong>the Dragon</strong>, asleep on its hoard · {DEFAULT_TUNING.chests} chests (one a Mimic), snares,
        fire vents and the Gorger
      </>
    ),
    rules: () => (
      <Rich>
        Every loud play fills the sleep meter, and the Dragon’s sleeping breath scores more the fuller it gets. Break open chests once their kobolds are down
        for points and gold; keep the gold only if you win (the getaway). Loose kobolds move in to guard them again. When the meter fills, the Dragon wakes: its
        Fire Breath hits every hero each turn, and it joins the horde’s plays. Slay the Dragon and you win on the spot. The Scale Priest’s chant, the Wyrmling
        (Shiny Thief), the Trapper’s snares and two fire vents want answers; dragonkin shrug off half of fire. At halftime the Gorger rises, fed on the first
        half’s takedowns, and swallows the biggest meal unless a hard hit breaks its lunge.
      </Rich>
    ),
    horde: (minions) => (
      <>
        🦎 {minions} kobolds guard {DEFAULT_TUNING.chests} chests (1 per {rules.horde.minions.teamPointsPerGoblin} opposing points) · 🐉 the Dragon sleeps until
        the noise reaches {DEFAULT_TUNING.sleepMax}
      </>
    ),
  },
  firsts: [
    {
      id: 'awake',
      title: '🐉 The Dragon is awake',
      when: (g) => !!g.lair?.awake,
      text: () =>
        'Its Fire Breath hits every hero every turn, harder the more gold you hold, and it strikes in the horde’s called plays, so defense matters again. Slay it and you win on the spot, with the hoard.',
    },
    {
      id: 'mimic',
      title: '📦 A Mimic',
      when: (g) => !!onKind(g, 'mimic'),
      text: () => 'That chest was a Mimic: it bit the hero who opened it, and now it joins the horde’s plays. Take it down like a Champion.',
    },
    {
      id: 'steal',
      title: '🪙 The Wyrmling stole gold',
      when: (g) => onField(g).some((e) => (e.carrying ?? 0) > 0),
      text: () => 'Hit it before the next enemy turn and it drops the gold. Careful: it has Dodge, so the first hit on it misses.',
    },
    {
      id: 'snare',
      title: '🪤 A snare',
      when: (g) => traps(g).some((e) => e.kind === 'trap'),
      text: () => 'It springs next turn on the hero who finished your play. Any real hit disarms it (+1); a splash won’t.',
    },
    {
      id: 'vent',
      title: '♨️ A fire vent',
      when: (g) => traps(g).some((e) => e.kind === 'vent'),
      text: () => 'It erupts every few turns on the hero who finished your play. Take its HP down to block it for good (+1).',
    },
    {
      id: 'gorger',
      title: '🪱 The Gorger rises',
      when: (g) => !!gorgerOf(g),
      text: (g) =>
        `Each turn it rears at the biggest meal and swallows them next turn, unless one hit of ${g.tuning.gorgerBreak} or more, or a Disable, breaks the lunge. A swallowed hero sits out until enough damage on the Gorger cuts them out.`,
    },
  ],
  scouting: lairScouting,
  Plan: LairPlan,
  Objectives: LairObjectives,
  builderNotes: lairNotes,
  callRows: lairRows,
  // The Lair has no ram: its own rows stand in for the objective's.
  objectiveRow: () => ({ label: '', detail: [], hidden: true }),
  help: {
    label: 'The heist',
    text: 'The Dragon sleeps on its hoard. Noise fills its sleep meter, and the fuller it is, the more its sleeping breath scores. Tap the meter for what makes noise. Open chests for points and gold; wake it and its Fire Breath hits every hero.',
  },
  turnoverRule: 'When your finisher is evaded (the Wyrmling has Dodge) or hits a guarded chest, the horde scores on the fast break.',
  scoringRules: lairScoring,
  chips: lairChips,
  MinionPanel: KoboldPanel,
  objectivesLabel: 'Objectives (the horde: the snore)',
  boxRows: (g) => [
    ['Snares and vents', g.stats.horde.traps ?? 0],
    ['Fire Breath', g.stats.horde.breath ?? 0],
    ['Gorger (digesting)', g.stats.horde.gorger ?? 0],
  ],
  halftime: (g) =>
    g.lair && (
      <>
        {g.enemies.some((e) => e.kind === 'gorger' && !e.arrived) && (
          <Rich>{` The floor is shaking: the Gorger rises, fed on ${g.lair.meals ?? 0} bodies from the first half: ${gorgerSize(g.tuning, g.lair.meals ?? 0)} HP, digesting ${g.tuning.gorgerDmg + Math.floor((g.lair.meals ?? 0) / g.tuning.gorgerDmgStep)} a turn${g.lair.awake ? '' : `, and its rising is loud (noise +${g.tuning.gorgerNoise})`}.`}</Rich>
        )}
        {g.lair.awake
          ? ` The Dragon is awake: Fire Breath, ${breathDamage(g)} to every hero, every turn.`
          : ` The Dragon still sleeps (noise ${g.lair.meter}/${g.lair.max}). You hold ${g.lair.loot} gold.`}
      </>
    ),
  finalEyebrow: (g) => (g.lair?.slain ? `Final · the Dragon falls after ${g.possession} of 12` : undefined),
  headline: (g, won) => (g.lair?.slain ? 'Dragonslayers!' : won ? 'The heroes get away with the loot.' : 'The heroes flee empty-handed.'),
  EndNotes: LairEnd,
  wonNote: (g) => (g.lair?.slain ? `Dragonslayers: +${g.clearBonus}, and the game ends with your win.` : undefined),
  logLines: (g) =>
    g.lair
      ? [
          `Lair: noise ${g.lair.meter}/${g.lair.max}${g.lair.awake ? `, woke at P${(g.lair.wokeAt ?? 0) + 1}` : ', asleep'} · gold held ${g.lair.loot}, stolen ${g.lair.stolen}${g.lair.kept !== undefined ? `, kept ${g.lair.kept}` : ''}`,
        ]
      : [],
  finalStatus: (g) => (g.lair?.slain ? `final (the Dragon is slain after ${g.possession} of 12)` : undefined),
  cardLine: (g, e) =>
    e.kind === 'chest'
      ? chestLocked(g, e)
        ? `Locked: ${guardsOf(g, e).length} kobold guard${guardsOf(g, e).length > 1 ? 's' : ''}`
        : `Open it: +${g.tuning.chestPoints} and ${g.tuning.chestGold} gold`
      : e.kind === 'trap'
        ? `Springs on your finisher · ${e.trapDmg ?? 0}`
        : e.kind === 'vent'
          ? `Erupts every ${g.tuning.ventEvery} turns · ${e.trapDmg ?? 0}`
          : e.kind === 'gorger'
            ? `Swallows the biggest meal · digests ${e.damage}`
            : e.kind === 'mimic'
              ? 'A chest with teeth'
              : undefined,
  objectBar: (e) => e.kind === 'chest',
  notChampions: ['chest', 'vent', 'trap'],
  noBucketNote: (g, e) =>
    e.kind === 'chest'
      ? `No bucket: a chest is treasure. Opening it scores ${g.tuning.chestPoints} and ${g.tuning.chestGold} gold.`
      : e.kind === 'trap' || e.kind === 'vent'
        ? `No bucket for a trap: disarming it scores 1.`
        : undefined,
};
