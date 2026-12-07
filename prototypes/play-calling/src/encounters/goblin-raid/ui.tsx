/** The Goblin Raid on screen: the gate's objectives, the board's siege rows, the scouting report, the ? help and "How the horde scores". */
import type { ReactNode } from 'react';
import { huntStarOf, onField, opponentsFg, ramDamageFromFg, taunter, type Enemy, type Frame, type Game, type Tuning } from '../../engine';
import { freeGoblins } from './rules';
import { CLASS_INFO, enemyInfo, short } from '../../content';
import { onKind } from '../../firsts';
import { rules } from '../../../../../src/rules';
import { heroHit, isEvDisabled, isGate, isHeld, isToll, tierLabel, type CallRow, type HordeLine } from '../../board';
import type { Sim } from '../../build';
import { Rich } from '../../terms';
import { DestroyLine } from '../../blocks';
import type { EncounterUI } from '../ui';
import { boltDamage, chargeDamage, charges, gateOf, gatePoints, pushing, ramHit, riders, siegeOn, siegeRally, troll, wolfRaiding } from './rules';

function SiegeLine(props: { game: Game }) {
  const g = props.game;
  const chief = onField(g).find((e) => e.kind === 'chieftain');
  const tr = troll(g);
  const out: string[] = [];
  if (siegeOn(g)) {
    const live = charges(g);
    if (live.length) out.push(`💣 ${live.length === 1 ? 'A charge blows' : `${live.length} charges blow`} next turn`);
    const planting = onField(g).filter((e) => e.sapper && (e.fuse ?? 1) <= 1).length;
    if (planting) out.push(`🧨 ${planting === 1 ? 'A Sapper plants' : `${planting} Sappers plant`} this turn`);
    const sh = onField(g).find((e) => e.kind === 'shaman' && e.fuse !== undefined);
    if (sh) out.push(sh.fuse === 1 ? '🌋 Earthquake next turn' : '🌋 Shaman charging');
  }
  const coming = g.enemies.filter((e) => e.kind === 'wolf' && !e.arrived && e.hp > 0).length;
  if (coming) out.push(`🐺 ${coming} Wolf Riders at halftime`);
  if (g.siege?.routed) out.push(tr?.berserk ? '🏳 Routed · 🧌 the Troll is berserk' : '🏳 The army routed ✓');
  else if (chief) out.push(`👑 Chieftain ${chief.aloof ? 'out of reach' : `${chief.hp} HP`}${tr ? ' · 🧌 Troll guards him' : ' · unguarded'}`);
  return (
    <>
      {out.map((t) => (
        <span key={t}>
          <Rich>{t}</Rich>
        </span>
      ))}
    </>
  );
}

function RaidObjectives(props: { game: Game }) {
  const g = props.game;
  return (
    <div className="panel objectives">
      <div className="gate">
        <span title="The city gate">🚪 Gate</span>
        <div className={`bar gate`} role="meter" aria-valuenow={gateOf(g).hp} aria-valuemin={0} aria-valuemax={gateOf(g).max} aria-label="Gate HP">
          <i style={{ width: `${(gateOf(g).hp / gateOf(g).max) * 100}%` }} />
        </div>
        <span className="num small">{gateOf(g).breached ? 'Broken: pillage!' : `${gateOf(g).hp}/${gateOf(g).max}`}</span>
      </div>
      <div className="objline">
        <SiegeLine game={g} />
        <DestroyLine game={g} />
      </div>
    </div>
  );
}

/**
 * The Goblin Raid's rows: charges blowing, Sappers planting, the Shaman's Earthquake, and the berserk Troll's
 * Rampage. With a projection they read the projected turn; without one, the board as it stands.
 */
function siegeRows(
  g: Game,
  horde: Sim['horde'] | undefined,
  ls: { blastLines: HordeLine[]; plantLines: HordeLine[]; boltLines: HordeLine[] },
  take: (f: (x: HordeLine) => boolean) => HordeLine[],
): CallRow[] {
  const rows: CallRow[] = [];
  const pts = (xs: HordeLine[]) => xs.reduce((s, x) => s + (x.pts ?? 0), 0);
  const live = charges(g);
  if (ls.blastLines.length || (!horde && live.length && siegeOn(g)))
    rows.push({
      key: 'charges',
      label: `💣 ${live.length > 1 ? `${live.length} charges` : 'Charge'} → Gate`,
      value: `+${horde ? pts(ls.blastLines) : live.reduce((s, c) => s + gatePoints(g, c.gateDmg ?? 0), 0)}`,
      detail: [
        ...ls.blastLines.map((x) => x.t),
        `A planted charge blows on the enemy turn. Take its ${g.tuning.chargeHp} HP down first to defuse it (+1): a real hit or a split will; a splash like Spacing’s won’t.`,
      ],
    });
  else if (horde && live.length && siegeOn(g))
    rows.push({ key: 'charges', label: '💣 Charge → defused', value: '+0', detail: ['Your play defuses every charge before it blows.'] });
  const sappers = onField(g).filter((e) => e.sapper);
  const planting = horde ? ls.plantLines : [];
  const due = sappers.filter((e) => (e.fuse ?? 1) <= 1);
  if (siegeOn(g) && (planting.length || (!horde && due.length)))
    rows.push({
      key: 'plant',
      label: `🧨 ${due.length > 1 ? `${due.length} Sappers` : 'Sapper'} → plants`,
      value: planting.some((x) => x.tag.ev === 'plant') || !horde ? 'CHARGE' : '—',
      effect: true,
      detail: [
        ...planting.map((x) => x.t),
        `A charge blows on the next enemy turn for ${due[0] ? chargeDamage(g, due[0]) : g.tuning.chargeGate} gate damage. Kill the Sapper to stop its charges for good, or defuse the charge next possession. It plants again ${g.tuning.sapperReplant} turns later.`,
      ],
    });
  const sh = onField(g).find((e) => e.kind === 'shaman' && e.fuse !== undefined);
  if (sh && siegeOn(g)) {
    const strike = horde ? ls.boltLines.find((x) => isGate(x.tag, 'earthquake')) : sh.fuse === 1 ? ({} as HordeLine) : undefined;
    rows.push({
      key: 'bolt',
      label: `🌋 Shaman → ${strike ? 'Earthquake → Gate' : 'charging'}`,
      value: strike ? `+${horde ? pts(ls.boltLines) : gatePoints(g, boltDamage(g, sh))}` : sh.disabled ? '—' : 'CHARGING',
      effect: !strike,
      detail: [
        ...(horde ? ls.boltLines.map((x) => x.t) : []),
        strike
          ? `The Earthquake strikes the gate this turn for ${boltDamage(g, sh)}. A hit of 6 or more on the Shaman now breaks the spell (a splash won’t), and it starts charging again.`
          : 'The Shaman spends this turn charging. Next turn it’s about to strike (🌋 1): that’s when a hit of 6 or more breaks the spell.',
      ],
    });
  }
  const toll = take((x) => isToll(x.tag));
  if (toll.length)
    rows.unshift({
      key: 'toll',
      label: `🧌 Troll → toll${heroHit(toll) ? ` ⚔ ${heroHit(toll)}` : ''}`,
      value: `+${pts(toll)}`,
      detail: [
        ...toll.map((x) => x.t),
        'Your finisher damages the Chieftain (or the Troll), so the Troll hits it back once this possession. Dodge can’t avoid it. Disable the Troll to skip the toll, or Taunt it to send the hit to the Warrior.',
      ],
    });
  const rampage = take((x) => (x.tag.ev === 'hit' && x.tag.how === 'Rampage') || isEvDisabled(x.tag, 'rampage'));
  const berserk = onField(g).find((e) => e.berserk);
  if (rampage.length || (!horde && berserk))
    rows.push({
      key: 'rampage',
      label: `🧌 Troll → Rampage${heroHit(rampage) ? ` ⚔ ${heroHit(rampage)}` : ''}`,
      value: horde ? `+${pts(rampage)}` : '⚔',
      detail: [
        ...rampage.map((x) => x.t),
        'With the Chieftain gone, the Troll goes berserk: it can’t be Taunted or Disabled, and every enemy turn it Rampages on the hero who felled him (then whoever hit it last), ignoring Armor. Your defense can’t stop it and Dodge can’t avoid it. Take it down to end it.',
      ],
    });
  return rows;
}

const pts = (xs: HordeLine[]) => xs.reduce((s, x) => s + (x.pts ?? 0), 0);

/** The board's rows before the ram's: the fuses and the Wolf Riders (their lines are gate lines too), shown after the called play. */
function raidCallRows(g: Game, horde: Sim['horde'] | undefined, take: (f: (x: HordeLine) => boolean) => HordeLine[]): CallRow[] {
  const rows: CallRow[] = [];
  // The fuses: last turn's charges, the Sappers planting, the Shaman's Earthquake.
  const blastLines = take((x) => isGate(x.tag, 'charge'));
  const plantLines = take((x) => x.tag.ev === 'plant' || isEvDisabled(x.tag, 'charge'));
  const boltLines = take((x) => isGate(x.tag, 'earthquake') || isEvDisabled(x.tag, 'earthquake') || x.tag.ev === 'quake-charge');
  // The Wolf Riders: they torch the gate (a gate line) or raid, so they're taken before the ram's lines.
  const wolfLines = take((x) => isGate(x.tag, 'wolves') || x.tag.ev === 'wolf-raid' || isHeld(x.tag, 'wolves'));
  rows.push(...siegeRows(g, horde, { blastLines, plantLines, boltLines }, take));
  {
    const rs = riders(g);
    const raid = wolfRaiding(g);
    if (rs.length || wolfLines.length) {
      const n = rs.length;
      const value = horde ? pts(wolfLines) : raid ? n * g.tuning.wolfRaid : gatePoints(g, n * g.tuning.wolfGate);
      rows.push({
        key: 'wolves',
        label: `🐺 ${n === 1 ? 'Wolf Rider' : `${n} Wolf Riders`} → ${raid ? 'raid' : 'Gate'}`,
        value: `+${value}`,
        detail: [
          ...wolfLines.map((x) => x.t),
          raid
            ? `Each Wolf Rider standing raids the town for ${g.tuning.wolfRaid} a turn. They don’t flee at the rout: take them down to stop it.`
            : `Each Wolf Rider standing torches the gate for ${g.tuning.wolfGate} a turn (the horde scores 1 per ${g.tuning.ramPer} gate damage). Once the gate falls or the army routs, they raid the town for ${g.tuning.wolfRaid} each instead.`,
          'Dodge: the first hit on each one every possession misses. A splash (Spacing) spends it, so the finisher after it lands. Your defense can’t stop them.',
        ],
      });
    } else if (siegeOn(g) || g.siege) {
      const coming = g.enemies.filter((e) => e.kind === 'wolf' && !e.arrived && e.hp > 0).length;
      if (coming)
        rows.push({
          key: 'wolves',
          label: `🐺 ${coming} Wolf Riders → at halftime`,
          value: '—',
          effect: true,
          detail: [
            `${coming} Wolf Riders ride in at halftime, whatever happens to the Chieftain: they answer to no one, so the rout doesn’t send them home. While the gate stands each torches it for ${g.tuning.wolfGate} a turn; once it falls or the army routs, each raids the town for ${g.tuning.wolfRaid}. Dodge.`,
          ],
        });
    }
  }
  return rows;
}

/** The ram's row (or, once the gate is down, the pillage). */
function raidObjectiveRow(g: Game, horde: Sim['horde'] | undefined, ramLines: HordeLine[]) {
  const detail: string[] = [];
  if (gateOf(g).breached) detail.push('The gate is down: every goblin on the field pillages for 1 a turn.', ...ramLines.map((x) => x.t));
  else if (g.siege?.routed) detail.push('The army has routed: nobody pushes the ram any more.');
  else if (!horde) detail.push('Each goblin pushing the ram adds a quarter of its hit on the gate.');
  else {
    const hitLine = ramLines.find((x) => isGate(x.tag, 'ram'));
    const scored = pts(ramLines);
    if (!hitLine) detail.push('No goblins are pushing: the ram stalls this turn.');
    else {
      const n = pushing(hitLine.game).length;
      const d = hitLine.tag.ev === 'gate' ? hitLine.tag.dmg : 0;
      detail.push(
        `With ${n === 1 ? 'one goblin' : `${['', '', 'two', 'three', 'four', 'five', 'six'][n] ?? n} goblins`} pushing, the ram deals ${d} damage to the gate and scores ${scored} point${scored === 1 ? '' : 's'}.`,
      );
      detail.push('Knock goblins off the ram to slow it: each one pushing adds a quarter of its hit. Your defense can’t stop the siege.');
      if (isGate(hitLine.tag, 'ram') && hitLine.tag.gateFalls) detail.push(`The gate falls: +${g.tuning.breachBonus}, and the goblins start pillaging.`);
    }
  }
  return { label: gateOf(g).breached ? '🔥 Pillage' : g.siege?.routed ? '🪵 Ram (abandoned)' : '🪵 Ram → Gate', detail, hidden: false };
}

/** The board's rows after the called play: the Chieftain's call. */
function raidLaterRows(g: Game, horde: Sim['horde'] | undefined, take: (f: (x: HordeLine) => boolean) => HordeLine[]): CallRow[] {
  const rows: CallRow[] = [];
  const name = (id?: string) => short(g.enemies.find((e) => e.id === id)?.name) ?? 'The horde';
  // The Chieftain's call.
  const chief = take((x) => x.tag.ev === 'summon');
  const rally = chief[0]?.tag.ev === 'summon' && chief[0].tag.rally;
  if (chief.length)
    rows.push({
      key: 'chief',
      label: `${name(chief[0].actor)} →`,
      value: rally ? `RALLY +${g.tuning.rallyGoblins}` : 'PACK',
      effect: true,
      detail: [
        ...chief.map((x) => x.t),
        ...(rally ? ['Every other turn the Chieftain Rallies goblins to the ram; on the others he Commands the horde’s play (+3).'] : []),
      ],
    });
  else if (!horde && onField(g).some((e) => e.kind === 'chieftain') && siegeRally(g))
    rows.push({
      key: 'chief',
      label: 'Chieftain →',
      value: `RALLY +${g.tuning.rallyGoblins}`,
      effect: true,
      detail: ['Every other turn the Chieftain Rallies goblins to the ram; on the others he Commands the horde’s play (+3).'],
    });
  return rows;
}

/** The builder's notes on the play's outcome (after the turnover note): what it does to the siege, and the Troll's toll. */
function raidOutcomeNotes(g: Game, after: Game, frames: Frame[], prior: { t: string; ok: boolean }[]) {
  const notes: { t: string; ok: boolean }[] = [];
  const gone = (e: Enemy) => (after.enemies.find((x) => x.id === e.id)?.hp ?? 0) <= 0;
  const defused = charges(g).filter(gone).length;
  if (defused) notes.push({ t: `Defuses ${defused > 1 ? `${defused} charges` : 'the charge'} before it blows.`, ok: true });
  const sh = onField(g).find((e) => e.kind === 'shaman');
  const sh2 = sh && after.enemies.find((x) => x.id === sh.id);
  if (sh && sh2 && sh2.hp > 0 && sh.fuse === 1 && sh2.fuse !== 1) notes.push({ t: 'Breaks the Shaman’s Earthquake.', ok: true });
  const sappers = onField(g).filter((e) => e.sapper && gone(e)).length;
  if (sappers && !after.siege?.routed) notes.push({ t: `Stops ${sappers > 1 ? `${sappers} Sappers’` : 'a Sapper’s'} charges for good.`, ok: true });
  if (after.siege?.routed && !g.siege?.routed) {
    notes.push({
      t: gateOf(g).breached
        ? 'Takes down the Chieftain: the army routs. The Sappers and the Shaman flee and no more waves come; the goblins in the town keep pillaging.'
        : 'Takes down the Chieftain: the army routs. The goblins, the Sappers and the Shaman flee, and no more waves come.',
      ok: true,
    });
    if (troll(after)) notes.push({ t: 'The Troll goes berserk: it Rampages every turn on the hero who felled him.', ok: false });
  }
  for (const f of frames.slice(-12))
    if ((isToll(f.tag) || isEvDisabled(f.tag, 'toll')) && f.game.possession === g.possession && ![...prior, ...notes].some((n) => n.t.endsWith(f.text))) {
      const off = isEvDisabled(f.tag, 'toll');
      notes.push({ t: off ? f.text : `The Troll’s toll: ${f.text.replace(/^Troll · toll: /, '')}`, ok: off });
    }
  return notes;
}

/** Status chips on an enemy's card: the fuses, the toll and the guard. */
function raidChips(g: Game, e: Enemy) {
  const out: { t: string; c: string }[] = [];
  if (e.kind === 'charge') out.push({ t: `💣 Blows next turn (${e.gateDmg ?? 0})`, c: 'cont' });
  if (e.sapper && siegeOn(g) && !e.disabled) out.push({ t: (e.fuse ?? 1) <= 1 ? '🧨 Plants this turn' : `🧨 Plants in ${e.fuse}`, c: 'cont' });
  if (e.kind === 'shaman' && e.fuse !== undefined && siegeOn(g) && !e.disabled)
    out.push(e.fuse === 1 ? { t: '🌋 Strikes this turn', c: 'cont' } : { t: '🌋 Charging', c: 'cont' });
  if (e.troll && !e.berserk && !e.disabled) out.push({ t: '🧌 Toll', c: 'cont' });
  if (e.berserk) out.push({ t: '💢 Berserk', c: 'cont' });
  if (e.kind === 'wolf' && !e.disabled)
    out.push({ t: wolfRaiding(g) ? `🐺 Raids +${g.tuning.wolfRaid}` : `🔥 Torches the gate (${g.tuning.wolfGate})`, c: 'cont' });
  if (e.aloof) out.push({ t: '🏰 Out of reach', c: 'cont' });
  if (e.kind === 'chieftain' && troll(g) && !troll(g)!.disabled) out.push({ t: '🧌 Guarded', c: 'cont' });
  return out;
}

/** The minions' panel: the ram's crew, or the pillage once the gate is down. */
function RaidPanel(props: {
  game: Game;
  field: Enemy[];
  stacks: (list: Enemy[]) => Enemy[][];
  stack: (members: Enemy[]) => ReactNode;
  projected?: { d: number; pts: number };
}) {
  const { game: g, field, stacks, stack, projected } = props;
  const ram = field.filter((e) => e.kind === 'minion' && e.onObjective);
  const free = freeGoblins(g);
  return (
    <div className="panel goblins">
      <div className="gob-head">
        <strong>{gateOf(g).breached ? '🔥 Pillage' : '🪵 Ram'}</strong>
        {!gateOf(g).breached && (
          <span className="small muted">
            {(() => {
              // The projection for your play and defense; in a replay, the ram as the board stands.
              if (g.sanctuary > 0) return 'frozen by Sanctuary';
              const d = projected ? projected.d : Math.min(ramHit(g, pushing(g).length), gateOf(g).hp);
              if (d <= 0) return 'stalled';
              const pts = projected
                ? projected.pts
                : Math.floor((gateOf(g).dmg + d) / g.tuning.ramPer) -
                  Math.floor(gateOf(g).dmg / g.tuning.ramPer) +
                  g.tuning.pushPoints +
                  (d >= gateOf(g).hp ? 10 : 0);
              return `hits the gate for ${d} (${pts} point${pts === 1 ? '' : 's'})`;
            })()}
          </span>
        )}
      </div>
      {!gateOf(g).breached && (
        <div className="gob-row">
          <span className="small" style={{ minWidth: 70 }}>
            On the ram
          </span>
          {ram.length ? stacks(ram).map(stack) : <span className="small muted">none</span>}
        </div>
      )}
      <div className="gob-row">
        <span className="small" style={{ minWidth: 70 }}>
          {gateOf(g).breached ? 'Pillaging' : 'Off the ram'}
        </span>
        {free.length ? stacks(free).map(stack) : <span className="small muted">none</span>}
      </div>
      {(() => {
        const t = taunter(g);
        const bits = [t ? `The ${short(t.name)} Taunts: single-target hits go to it.` : ''].filter(Boolean);
        return bits.length ? (
          <span className="small muted">
            <Rich>{bits.join(' ')}</Rich>
          </span>
        ) : null;
      })()}
    </div>
  );
}

/** The plan screen's objective tiles: the gate, the fuses, the Chieftain. */
function RaidPlan(props: { game: Game; open: string | null; toggle: (id: string) => void }) {
  const { game: g, open, toggle } = props;
  return (
    <section className="stack">
      <span className="eyebrow">Objectives</span>
      <div className="mini-grid">
        <button className={`mini ${open === 'gate' ? 'on' : ''}`} aria-expanded={open === 'gate'} onClick={() => toggle('gate')}>
          <span>🚪</span>
          <strong>Storm the Gate</strong>
          <span className="small muted">theirs · {gateOf(g).max} HP</span>
        </button>
        <button className={`mini ${open === 'fuses' ? 'on' : ''}`} aria-expanded={open === 'fuses'} onClick={() => toggle('fuses')}>
          <span>💣</span>
          <strong>Sappers and the Earthquake</strong>
          <span className="small muted">stop them with offense</span>
        </button>
        <button className={`mini ${open === 'chief' ? 'on' : ''}`} aria-expanded={open === 'chief'} onClick={() => toggle('chief')}>
          <span>👑</span>
          <strong>The Chieftain</strong>
          <span className="small muted">his fall routs the army</span>
        </button>
      </div>
      {open === 'gate' && (
        <div className="panel detail small">
          <span>
            <Rich>
              {`The goblins attack the ${gateOf(g).max}-HP gate three ways: the ram, the Sappers’ charges and the Shaman’s Earthquake${g.tuning.wolfRiders ? `, and from halftime ${g.tuning.wolfRiders} Wolf Riders torch it too (${g.tuning.wolfGate} each a turn)` : ''}. The horde scores 1 per ${g.tuning.ramPer} gate damage and +${g.tuning.breachBonus} when it falls; after that, every goblin on the field pillages for 1 a turn. Each goblin pushing the ram adds a quarter of its hit: with 4 pushing it hits for ${g.siege?.ramBase} each enemy turn, +1 per extra goblin (the ram holds ${g.tuning.ramCap} crew; the opponents shot ${(opponentsFg() * 100).toFixed(1)}% this week).`}
            </Rich>
          </span>
        </div>
      )}
      {open === 'fuses' && (
        <div className="panel detail small">
          <span>
            <Rich>
              {`Your defense can’t stop the siege: your offense can. A Sapper plants a charge the turn after it arrives, and another every ${g.tuning.sapperReplant} turns: kill it and the charges stop, or hit the charge before it blows next turn (a real hit defuses it, +1; a splash won’t). The Shaman charges an Earthquake for a turn, then strikes the gate: a hit of 6 or more while it’s about to strike (🌋 1) breaks the spell; a splash won’t. ${g.tuning.sappers} Sappers come, one a quarter.`}
            </Rich>
          </span>
        </div>
      )}
      {open === 'chief' && (
        <div className="panel detail small">
          <span>
            <Rich>
              {`${g.tuning.firebomber ? `A Goblin Firebomber arrives with the Brute: its Firepot hits every hero for ${g.tuning.fbSplash} before the horde’s strike. ` : ''}The Goblin Chieftain holds the army together from behind the lines${g.tuning.chiefAloof ? ', out of reach: he comes into reach only when the horde has no one else to strike, and calls him as its finisher (Horde calls shows it a possession ahead)' : ''}. ${g.tuning.brute ? 'A Bugbear Brute arrives in Q2 to shield the horde with Taunt and Armor. ' : ''}Every other turn he Rallies ${g.tuning.rallyGoblins === 1 ? 'another goblin' : `${g.tuning.rallyGoblins} goblins`} to the ram; on the others he Commands the horde’s play (+3), and when no other Champion can strike he strikes himself. The Troll guards him: every finisher that damages the Chieftain or the Troll is hit back once (the toll), and Dodge can’t avoid it. Take him down (+${g.tuning.bossPoints}) and the army routs: the goblins, the Sappers and the Shaman flee (inside a fallen gate the goblins keep pillaging) and no more waves come${g.tuning.wolfRiders ? ' (except the Wolf Riders, who answer to no one and still ride in at halftime)' : ''}, but a standing Troll goes berserk: it can’t be Taunted or Disabled, and it Rampages every turn, going after the hero who felled him. Take the Troll down first and there’s no toll and no berserker.`}
            </Rich>
          </span>
        </div>
      )}
    </section>
  );
}

/** The plan screen's scouting report. Keep it in step with the rules. */
function raidScouting(g: Game, practice?: boolean): [string, string][] {
  const t = g.tuning;
  return [
    [
      'How they score',
      `${practice ? 'The ram, a Sapper’s charge' : 'The ram, the Sappers’ charges'} and the Shaman’s Earthquake batter the gate: 1 point for every ${t.ramPer} damage, +${t.breachBonus} if it falls, then the goblins pillage. Their Champions run a called play too: ${g.difficulty === 'hard' && t.hardHitPoints ? t.hardHitPoints : t.hordeHitPoints} for a hit on a hero, 4 for a takedown.`,
    ],
    [
      'How you stop it',
      'Defense (heroes not in your play, and Armor on the hero it’s aimed at) can stop the called play, but only your offense stops the siege: knock goblins off the ram, take down the Sapper or hit its charge, and hit the Shaman when it’s about to strike. Take the Chieftain down and the army routs.',
    ],
    [
      'Watch for',
      practice
        ? 'The Sharpshooter has Dodge: the first hit on it each possession misses, so lead with Spacing. The Chieftain is out of reach until the horde calls him as its finisher; a card says what to do when he steps in.'
        : 'The Chieftain stays out of reach until the horde calls him: clear the Hexer, the Sharpshooter and the Q2 Bugbear Brute first. The Troll hits back every finisher on the Chieftain or itself. Wolf Riders ride in at halftime, and in the second half the horde hunts your top scorer.',
    ],
  ];
}

/** "How the horde scores": the siege's rows. */
function raidScoringRules(tuning: Tuning): [string, string][] {
  return [
    [
      `+1 for every ${tuning.ramPer} gate damage`,
      `Three things hit the gate, and your defense stops none of them: the ram every turn (each goblin pushing adds a quarter of its hit), a Sapper’s charge the turn after it’s planted, and the Shaman’s Earthquake every ${tuning.boltCharge} turns. Kill a Sapper or defuse its charge; hit the Shaman for 6 or more when it’s about to strike.`,
    ],
    [`+${tuning.breachBonus} when the gate falls`, 'Then the goblins pour into the town. The game goes on: the fight moves into the streets.'],
    [
      `+1 per goblin, pillaging${tuning.pillageCap ? ` (at most ${tuning.pillageCap} a turn)` : ''}`,
      'After the gate falls, every goblin on the field scores 1 each turn.',
    ],
    ['The Troll’s toll', 'Every finisher that damages the Chieftain or the Troll is hit back once by the Troll: a hit on a hero, and it can take one down.'],
    [
      'The berserk Troll',
      'If the Chieftain falls while the Troll stands, the army routs (the siege stops) but the Troll Rampages every turn, ignoring Armor, until it falls.',
    ],
    ...(tuning.wolfRiders
      ? [
          [
            `Wolf Riders: +1 per ${tuning.ramPer} gate damage, then +${tuning.wolfRaid} each a turn`,
            `${tuning.wolfRiders} Wolf Riders ride in at halftime, even after a rout. Each torches the gate for ${tuning.wolfGate} a turn; once the gate falls or the army routs, each raids the town for ${tuning.wolfRaid} a turn until it falls.`,
          ],
        ]
      : []),
  ] as [string, string][];
}

export const raidUI: EncounterUI = {
  tile: { icon: '👺', name: 'Goblin Raid', line: 'Hold the town gate' },
  guide: {
    name: 'The Goblin Raid',
    text: 'The goblins storm the town gate three ways: the ram (knock goblins off it to slow it), the Sappers’ charges (kill the Sapper, or hit the charge before it blows next turn) and the Shaman’s Earthquake (hit the Shaman for 6 or more when it’s about to strike). Defense stops the horde’s plays; offense stops the siege. If the gate falls, every goblin pillages each turn. The Chieftain holds the army together from behind the lines, out of reach until he has to strike himself (clear the Hexer, the Sharpshooter and the Q2 Bugbear Brute, whose Taunt shields the rest, including the Goblin Firebomber, whose Firepot hits every hero for 3 before the strike). Take him down and the army routs, but his Troll hits back every finisher on him, and goes berserk if he falls while it stands. A falling gate isn’t the end: the fight moves into the streets. In the second half the horde hunts your top scorer: a hit on them scores 3 more. At halftime three Dodge Wolf Riders ride in whatever happened: they torch the gate, or raid the town once it falls or the army routs.',
  },
  pick: {
    blurb: 'A goblin army storms the town gate, held together by its Chieftain and guarded by his Troll.',
    boss: () => (
      <>
        Boss: {enemyInfo('chieftain', 'goblin-raid').icon} <strong>{enemyInfo('chieftain', 'goblin-raid').name}</strong> · the gate, the ram, Sappers and the
        Earthquake
      </>
    ),
    rules: () => (
      <Rich>
        The ram, the Sappers’ charges and the Shaman’s Earthquake all hit the gate; your offense stops them, your defense stops the horde’s plays. If the gate
        falls, the goblins pillage. The Chieftain stays out of reach until he has to strike; the Troll hits back every finisher on him. Take him down and the
        army routs, but the Troll goes berserk. In Q2 a Bugbear Brute and a Goblin Firebomber arrive; at halftime, Wolf Riders ride in whatever happened.
      </Rich>
    ),
    horde: (minions, fg) => (
      <>
        👺 {minions} goblins (1 per {rules.horde.minions.teamPointsPerGoblin} opposing points) · 🪵 the ram hits for {ramDamageFromFg(fg)} (opponents shot{' '}
        {(fg * 100).toFixed(1)}%)
      </>
    ),
  },
  firsts: [
    {
      id: 'charge',
      title: '🧨 A charge is planted',
      when: (g) => charges(g).length > 0,
      text: (g) =>
        `It blows next turn and hits the gate hard, and defense can’t stop it. Hit the charge (${g.tuning.chargeHp} HP; a splash won’t do it) or take down its Sapper first.`,
    },
    {
      id: 'bolt',
      title: '🌋 Earthquake next turn',
      when: (g) => !!onField(g).find((e) => e.kind === 'shaman' && e.fuse === 1),
      text: () => 'The Shaman’s Earthquake hits the gate next turn. A hit of 6 or more on the Shaman this possession breaks it.',
    },
    {
      id: 'breach',
      title: '🚪 The gate has fallen',
      when: (g) => gateOf(g).breached,
      text: (g) =>
        `The horde scored +${g.tuning.breachBonus}, and the fight moves into the streets: every goblin on the field pillages for 1 a turn (at most ${g.tuning.pillageCap}). Clear goblins, and keep scoring. The game isn’t over.`,
    },
    {
      id: 'brute',
      title: '🐻 The Bugbear Brute has Taunt',
      when: (g) => !!onKind(g, 'brute'),
      text: () =>
        'Your single-target hits must go to it unless the finisher is Guided, and wider ones must include it. It shields everything behind it, the Firebomber too. It’s the last hitter to clear before the Chieftain steps in.',
    },
    {
      id: 'firebomber',
      title: '🔥 The Goblin Firebomber',
      when: (g) => !!onKind(g, 'firebomber'),
      text: (g) =>
        `Its Firepot hits every hero for ${g.tuning.fbSplash} before the horde’s strike (Armor counts). It’s part of the horde’s called play, so a stop cancels it.`,
    },
    {
      id: 'chief-reach',
      title: '👑 The Chieftain steps in',
      when: (g) => !!g.tuning.chiefAloof && !!onField(g).find((e) => e.kind === 'chieftain' && !e.aloof),
      text: () =>
        'He’s the horde’s called finisher now, so you can hit him. Take him down and the army routs. The Troll hits back every finisher that damages him (Disable the Troll to skip it, or Taunt it onto the Warrior), and if he falls while the Troll stands, it goes berserk: take the Troll down first, or be ready for it.',
    },
    {
      id: 'rout',
      title: '🏳 The army routs',
      when: (g) => !!g.siege?.routed,
      text: () =>
        'The siege stops and no more goblins come. If the Troll still stands it goes berserk: a Rampage every turn on whoever hit it last, ignoring Armor, until it falls.',
    },
    {
      id: 'wolves',
      title: '🐺 Wolf Riders',
      when: (g) => riders(g).length > 0,
      text: (g) =>
        `Dodge (the first hit on each misses) and ${g.tuning.wolfHp} HP. While the gate stands they torch it; after a breach or a rout they raid the town every turn. They don’t leave in a rout, so the game isn’t won until they’re down.`,
    },
    {
      id: 'hunt',
      title: '🎯 The hunt',
      when: (g) => !!huntStarOf(g),
      text: (g) => {
        const star = huntStarOf(g);
        return `In the second half the horde goes after your top scorer${star ? `, the ${CLASS_INFO[star].name}` : ''}, and a hit on them scores +${g.tuning.huntBonus}. Spread your scoring to move the hunt, or keep more heroes back to stop it.`;
      },
    },
  ],
  scouting: raidScouting,
  Objectives: RaidObjectives,
  help: {
    label: 'The gate',
    text: 'The horde’s objective: battering the gate scores every turn, and your defense can’t stop it. Your offense can: knock goblins off the ram, kill the Sapper or hit its charge, and hit the Shaman when it’s about to strike.',
  },
  turnoverRule: 'When your finisher is evaded (the Sharpshooter has Dodge), the horde scores on the fast break.',
  scoringRules: raidScoringRules,
  callRows: raidCallRows,
  callNotes: (g, call) => {
    const fin = g.enemies.find((e) => e.id === [...call.actors].reverse().find((x) => !!x));
    return fin?.kind === 'chieftain' ? ['No other Champion can strike, so the Chieftain comes in himself: he’s in reach from now on.'] : [];
  },
  outcomeNotes: raidOutcomeNotes,
  chips: raidChips,
  MinionPanel: RaidPanel,
  Plan: RaidPlan,
  boxRows: (g) => [['Pillage', g.stats.horde.pillage]],
  halftimeLead: (g) =>
    g.siege?.routed
      ? `The army has routed: no one else is coming.${troll(g)?.berserk ? ' The berserk Troll Rampages every turn until it falls.' : ''}`
      : undefined,
  halftime: (g) => (gateOf(g).breached ? ' The gate is down.' : ` The gate is at ${gateOf(g).hp}/${gateOf(g).max}.`),
  headline: (_g, won) => (won ? 'The heroes hold the city.' : 'The goblins take the city.'),
  objectiveRow: raidObjectiveRow,
  laterRows: raidLaterRows,
  cardLine: (g, e) =>
    e.kind === 'charge'
      ? `Blows next turn · ${e.gateDmg ?? 0} to the gate`
      : e.sapper
        ? `Sapper · ${tierLabel(e.tier!)}`
        : e.kind === 'brute'
          ? `Taunt · ${tierLabel(e.tier!)}`
          : e.kind === 'firebomber'
            ? `Firepot ${g.tuning.fbSplash} to all · ${tierLabel(e.tier!)}`
            : e.kind === 'wolf'
              ? 'Outrider · Dodge'
              : undefined,
  untargetable: (_g, e) => (e.aloof ? 'Out of reach: he comes in when the horde calls him as its finisher' : undefined),
  noBucketNote: (_g, e) => (e.kind === 'charge' ? 'No bucket for a charge: defusing it scores 1 and saves the gate.' : undefined),
  objectiveProjection: (horde) => {
    const gate = horde.lines.filter((x) => x.target === 'gate');
    const hit = gate.find((x) => x.tag.ev === 'gate' && x.tag.by === 'ram');
    return { d: hit?.tag.ev === 'gate' ? hit.tag.dmg : 0, pts: gate.reduce((s, x) => s + (x.pts ?? 0), 0) };
  },
  // Once the gate is down, a Rally's goblins go to the pillage.
  objectiveLine: (x) => x.tag.ev === 'summon' && !!x.tag.rally && !!x.game.siege?.gate.breached,
  outsideCall: (x) => x.tag.ev === 'summon' || (x.tag.ev === 'hit' && x.tag.how === 'Rampage') || isEvDisabled(x.tag, 'rampage'),
  noPlayNote: (g) =>
    g.enemies.some((e) => e.aloof && e.hp > 0)
      ? ' The Chieftain won’t strike from out of reach: next turn the horde calls him as its finisher, and he comes into reach.'
      : undefined,
  // The whole horde on the floor and four goblins on the ram, so the Troll's toll is in play.
  designer: {
    vs: ['chieftain', 'ogre', 'hexer', 'sharpshooter', 'cutthroat', 'shaman', 'minion'],
    setup: (g) => {
      g.enemies.filter((e) => e.kind === 'minion').forEach((gb, i) => (gb.onObjective = i < 4));
    },
    note: (k) => (k === 'chieftain' || k === 'ogre' ? ' The Troll hits the finisher back (the toll).' : undefined),
  },
  tuning: [
    { k: 'gateHp', label: 'Gate HP', step: 5 },
    { k: 'minionHp', label: 'Goblin HP', step: 1 },
    { k: 'sapperHp', label: 'Sapper HP', step: 1 },
    { k: 'chargeGate', label: 'Charge gate damage', step: 1 },
    { k: 'sapperReplant', label: 'Sapper replants every (turns)', step: 1 },
    { k: 'boltGate', label: 'Earthquake gate damage', step: 1 },
    { k: 'trollHp', label: 'Troll HP ×', step: 0.25 },
    { k: 'tollMult', label: 'Troll toll × its hit', step: 0.1 },
    { k: 'tollEnablers', label: 'Enablers pay the toll (1 = on)', step: 1 },
    { k: 'rampageMult', label: 'Berserk Rampage × its hit', step: 0.1 },
    { k: 'trollSure', label: 'Dodge can’t avoid the Troll (1 = on)', step: 1 },
    { k: 'chiefAloof', label: 'Chieftain out of reach until called (1 = on)', step: 1 },
    { k: 'brute', label: 'Bugbear Brute in Q2 (1 = on)', step: 1 },
    { k: 'bruteEarly', label: 'Brute comes when the hitters fall (1 = on)', step: 1 },
    { k: 'huntStar', label: 'Second half: hunt your top scorer (1 = on)', step: 1 },
    { k: 'firebomber', label: 'Goblin Firebomber in Q2 (1 = on)', step: 1 },
    { k: 'fbSplash', label: 'Firepot damage to every hero', step: 1 },
    { k: 'huntBonus', label: 'Hit on the top scorer: extra points', step: 1 },
    { k: 'breachBonus', label: 'Gate falls: points', step: 1 },
    { k: 'wolfRiders', label: 'Wolf Riders at halftime', step: 1 },
  ],
  rules: {
    armor: 'the Chieftain has 2',
    dodge: 'the Sharpshooter',
    defenses:
      'The toll (the Troll): every finisher that damages the Chieftain or the Troll is hit back once (Dodge can’t avoid it); Disable the Troll to skip it, or Taunt it to send the hit to the Warrior.',
    unstoppable: 'the siege on the gate, the Troll’s toll and Rampage',
    objective: 'the siege on the gate in the Goblin Raid',
  },
};
