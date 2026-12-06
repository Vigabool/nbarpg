/** The Goblin Raid on screen: the gate's objectives, the board's siege rows, the scouting report, the ? help and "How the horde scores". */
import type { ReactNode } from 'react';
import { blockUp, freeGoblins, onField, opponentsFg, taunter, type Enemy, type Frame, type Game, type Tuning } from '../../engine';
import { heroHit, isEvDisabled, isGate, isHeld, isToll, type CallRow, type HordeLine } from '../../board';
import type { Sim } from '../../App';
import { Rich } from '../../terms';
import { DestroyLine } from '../../blocks';
import type { EncounterUI } from '../ui';
import { boltDamage, chargeDamage, charges, gatePoints, pushing, ramHit, riders, shamanCast, siegeOn, siegeRally, troll, warDrum, wolfRaiding } from './rules';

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
        <div className={`bar gate`} role="meter" aria-valuenow={g.gate.hp} aria-valuemin={0} aria-valuemax={g.gate.max} aria-label="Gate HP">
          <i style={{ width: `${(g.gate.hp / g.gate.max) * 100}%` }} />
        </div>
        <span className="num small">{g.gate.breached ? 'Broken: pillage!' : `${g.gate.hp}/${g.gate.max}`}</span>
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
  if (g.gate.breached) detail.push('The gate is down: every goblin on the field pillages for 1 a turn.', ...ramLines.map((x) => x.t));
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
      if (warDrum(g)) detail.push('The Shaman’s War Drum adds 2 to the full hit while it stands.');
      detail.push('Knock goblins off the ram to slow it: each one pushing adds a quarter of its hit. Your defense can’t stop the siege.');
      if (isGate(hitLine.tag, 'ram') && hitLine.tag.gateFalls) detail.push(`The gate falls: +${g.tuning.breachBonus}, and the goblins start pillaging.`);
    }
  }
  return { label: g.gate.breached ? '🔥 Pillage' : g.siege?.routed ? '🪵 Ram (abandoned)' : '🪵 Ram → Gate', detail, hidden: false };
}

/** The board's rows after the called play: the Shaman's cast and the Chieftain's call. */
function raidLaterRows(g: Game, horde: Sim['horde'] | undefined, take: (f: (x: HordeLine) => boolean) => HordeLine[]): CallRow[] {
  const rows: CallRow[] = [];
  const name = (id?: string) => g.enemies.find((e) => e.id === id)?.name.replace('Goblin ', '') ?? 'The horde';
  // The Shaman's cast and the Chieftain's call.
  const shaman = onField(g).find((e) => e.barrier);
  if (shaman) {
    const ls = take((x) => x.actor === shaman.id && (x.tag.ev === 'barrier' || (x.tag.ev === 'summon' && !x.tag.rally)));
    const cast = horde ? (ls.some((x) => x.tag.ev === 'barrier') ? 'barrier' : ls.length ? 'pack' : null) : shamanCast(g);
    if (cast)
      rows.push({
        key: 'shaman',
        label: `${name(shaman.id)} →`,
        value: cast === 'barrier' ? 'BARRIER' : 'PACK',
        effect: true,
        detail: [
          cast === 'barrier'
            ? 'The Barrier stands in front of the horde for your next possession: the first damaging move breaks it. If your play leaves fewer than 4 goblins on the ram, the Shaman Calls the Pack instead.'
            : 'Fewer than 4 goblins are on the ram, so the Shaman calls more.',
          'Disable the Shaman or take it down to stop it.',
        ],
      });
    else if (shaman.disabled) rows.push({ key: 'shaman', label: `${name(shaman.id)} is Disabled`, value: '—', detail: ['No cast and no War Drum this turn.'] });
  }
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
      t: g.gate.breached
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
  const ram = field.filter((e) => e.kind === 'goblin' && e.onRam);
  const free = freeGoblins(g);
  return (
    <div className="panel goblins">
      <div className="gob-head">
        <strong>{g.gate.breached ? '🔥 Pillage' : '🪵 Ram'}</strong>
        {!g.gate.breached && (
          <span className="small muted">
            {(() => {
              // The projection for your play and defense; in a replay, the ram as the board stands.
              if (g.sanctuary > 0) return 'frozen by Sanctuary';
              const d = projected ? projected.d : Math.min(ramHit(g, pushing(g).length), g.gate.hp);
              if (d <= 0) return 'stalled';
              const pts = projected
                ? projected.pts
                : Math.floor((g.gate.dmg + d) / g.tuning.ramPer) - Math.floor(g.gate.dmg / g.tuning.ramPer) + g.tuning.pushPoints + (d >= g.gate.hp ? 10 : 0);
              return `hits the gate for ${d} (${pts} point${pts === 1 ? '' : 's'})`;
            })()}
          </span>
        )}
      </div>
      {!g.gate.breached && (
        <div className="gob-row">
          <span className="small" style={{ minWidth: 70 }}>
            On the ram
          </span>
          {ram.length ? stacks(ram).map(stack) : <span className="small muted">none</span>}
        </div>
      )}
      <div className="gob-row">
        <span className="small" style={{ minWidth: 70 }}>
          {g.gate.breached ? 'Pillaging' : 'Off the ram'}
        </span>
        {free.length ? stacks(free).map(stack) : <span className="small muted">none</span>}
      </div>
      {(() => {
        const t = taunter(g);
        const b = blockUp(g);
        const bits = [
          t ? `The ${t.name.replace('Goblin ', '')} Taunts: single-target hits go to it.` : '',
          b ? 'The Chieftain’s Block cancels the first hit this possession.' : '',
        ].filter(Boolean);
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
          <span className="small muted">theirs · {g.gate.max} HP</span>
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
              {`The goblins attack the ${g.gate.max}-HP gate three ways: the ram, the Sappers’ charges and the Shaman’s Earthquake${g.tuning.wolfRiders ? `, and from halftime ${g.tuning.wolfRiders} Wolf Riders torch it too (${g.tuning.wolfGate} each a turn)` : ''}. The horde scores 1 per ${g.tuning.ramPer} gate damage and +${g.tuning.breachBonus} when it falls; after that, every goblin on the field pillages for 1 a turn. Each goblin pushing the ram adds a quarter of its hit: with 4 pushing it hits for ${g.ramBase} each enemy turn, +1 per extra goblin (the ram holds ${g.tuning.ramCap} crew; the opponents shot ${(opponentsFg() * 100).toFixed(1)}% this week).`}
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
  halftime: (g) => (g.gate.breached ? ' The gate is down.' : ` The gate is at ${g.gate.hp}/${g.gate.max}.`),
  headline: (_g, won) => (won ? 'The heroes hold the city.' : 'The goblins take the city.'),
  objectiveRow: raidObjectiveRow,
  laterRows: raidLaterRows,
};
