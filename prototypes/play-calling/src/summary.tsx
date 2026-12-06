// The possession summary: what just happened, on one compact screen (the default) or on two pages (your offense, then
// their turn: Menu → Summary → Detailed).
// Everything here is read from the frames' board snapshots, so numbers match the board exactly.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { CLASS_INFO, CLASSES, MOVE, buffShort, moveEnabler, type Cls, type Move, type Play } from './content';
import type { Enemy, Frame, Game } from './engine';
import { Rich } from './terms';

export interface SummaryReplay {
  frames: Frame[];
  play: Play | null;
  before: Game;
  after: Game;
  possession: number;
}

/** One box: a big value over a caption ("18" / "34/56 HP"), or a caption alone ("Slowed"). */
export type Box = { v?: string; cap: string; c: 'dmg' | 'ko' | 'heal' | 'fx' | 'pts' | 'pass' | 'hit' | 'hitko' | 'stop' | 'note'; n?: number; wide?: boolean };
export interface Row {
  name: string;
  tag?: 'split' | 'arc';
  boxes: Box[];
}
interface StepSum {
  cls: Cls;
  move: string;
  pts: number;
  tags: string[];
  rows: Row[];
}

const isTurnover = (f: Frame) => f.side === 'horde' && /^Turnover/.test(f.text);
const isFastBreak = (f: Frame) => /^Fast break:/.test(f.text);
const isHero = (id: unknown): id is Cls => typeof id === 'string' && (CLASSES as string[]).includes(id);
const short = (name: string) => name.replace('Goblin ', '');

/** The snapshot just before frame `k` (or the possession's start). */
function snapBefore(r: SummaryReplay, k: number): Game {
  return k > 0 ? r.frames[k - 1].game : r.before;
}

/** Points for an enemy that went down: its takedown value, then any bonus on top. */
function koBoxes(e: Enemy, pts: number): Box[] {
  const base = Math.min(pts, e.points);
  const extra = pts - base;
  const label = e.kind === 'grave' ? 'Closed' : e.kind === 'phylactery' ? 'Shattered' : e.kind === 'wagon' ? 'Wagon' : 'Takedown';
  const out: Box[] = [{ v: `+${base}`, cap: label, c: 'pts', n: base }];
  if (extra > 0) out.push({ v: `+${extra}`, cap: e.necro ? 'Ritual broken' : 'Bounty', c: 'pts', n: extra });
  return out;
}

function stepSummary(r: SummaryReplay, si: number): StepSum | null {
  const idx = r.frames.flatMap((f, k) => (f.phase !== 'horde' && f.phase !== 'end' && f.step === si ? [k] : []));
  if (!idx.length) return null;
  const main = r.frames.find((f) => f.step === si && f.kind === 'step');
  const pre = snapBefore(r, idx[0]);
  const post = r.frames[idx[idx.length - 1]].game;
  const st = r.play?.steps[si];
  const cls = (st?.cls ?? main?.actor) as Cls;
  const move = st ? MOVE[st.move].name : '';
  const res = main?.result ?? '';
  const tags: string[] = [];
  const fb = /fast break: (\w+)/.exec(res);
  if (fb) tags.push(`${fb[1]} · fast break`);
  const roles = main?.roles ?? {};

  // Enemies: damage, statuses, points. The main target first, then split and arc targets, then the rest.
  const rank = (e: Enemy) => (e.id === main?.target ? 0 : roles[e.id] === 'split' ? 1 : roles[e.id] === 'arc' ? 2 : 3);
  const order = [...post.enemies].sort((a, b) => rank(a) - rank(b));
  const rows: Row[] = [];
  const keyed: { key: string; row: Row; count: number; pts: Box[] }[] = [];
  for (const e of order) {
    const b = pre.enemies.find((x) => x.id === e.id);
    if (!b || !b.arrived || (b.down && !b.pile)) continue;
    const dealt = Math.max(0, b.hp - Math.max(0, e.hp));
    const boxes: Box[] = [];
    if (dealt > 0) boxes.push(e.down || e.pile ? { v: `${dealt}`, cap: 'Down', c: 'ko' } : { v: `${dealt}`, cap: `${e.hp}/${e.maxHp} HP`, c: 'dmg' });
    if (e.slowed && !b.slowed) boxes.push({ cap: 'Slowed', c: 'fx' });
    if (e.exposed > b.exposed) boxes.push({ cap: e.exposed > 1 ? 'Marked' : 'Exposed', c: 'fx' });
    if (e.disabled && !b.disabled) boxes.push({ cap: 'Disabled', c: 'fx' });
    if (e.taunted && !b.taunted) boxes.push({ cap: 'Taunted', c: 'fx' });
    // A hit that an enemy with Dodge dodges deals nothing, but it uses up the Dodge: say so, so the enemy isn't missing.
    if (b.quick && e.quickUsed && !b.quickUsed) boxes.push({ cap: 'Loses Dodge', c: 'fx' });
    if (e.stripped && !b.stripped) boxes.push({ cap: 'Off the ram', c: 'fx' });
    if (e.pile && !b.pile) boxes.push({ cap: 'Bone pile', c: 'fx' });
    const pts: Box[] = [];
    for (const k of idx) {
      const f = r.frames[k];
      if (f.kind === 'ko' && f.target === e.id && f.side === 'party' && f.pts) pts.push(...koBoxes(e, f.pts));
    }
    if (main?.target === e.id && main.pts) pts.unshift({ v: `+${main.pts}`, cap: /bucket: \+/.test(res) ? 'Bucket' : 'Points', c: 'pts', n: main.pts });
    if (!boxes.length && !pts.length) continue;
    const tag = roles[e.id];
    // Identical minions share one row ("Skeleton ×3").
    const key = `${e.name}|${tag ?? ''}|${boxes.map((x) => `${x.v}${x.cap}`).join(',')}|${pts.map((x) => `${x.v}${x.cap}`).join(',')}`;
    const same = !e.champ && main?.target !== e.id ? keyed.find((x) => x.key === key) : undefined;
    if (same) {
      same.count++;
      continue;
    }
    const row: Row = { name: short(e.name), tag, boxes };
    keyed.push({ key, row, count: 1, pts });
    rows.push(row);
  }
  for (const k of keyed) {
    if (k.count > 1) k.row.name += ` ×${k.count}`;
    for (const p of k.pts) {
      const total = (p.n ?? 0) * k.count;
      k.row.boxes.push({ ...p, v: `+${total}`, n: total });
    }
  }
  if (pre.barrierUp && !post.barrierUp) rows.unshift({ name: 'Barrier', boxes: [{ cap: 'Absorbs it and breaks', c: 'note', wide: true }] });
  else if (main?.target === 'barrier') rows.unshift({ name: 'Barrier', boxes: [{ cap: 'Takes it: no effect', c: 'note', wide: true }] });
  if (/no bucket/.test(res) && !rows.some((x) => x.boxes.some((b) => b.cap === 'Bucket'))) {
    const first = rows[0];
    if (first) first.boxes.push({ cap: 'No bucket', c: 'note' });
    else rows.push({ name: '', boxes: [{ cap: 'No bucket', c: 'note' }] });
  }

  // Heroes: heals, Armor, Dodge, returns.
  for (const c of CLASSES) {
    const b = pre.heroes[c];
    const h = post.heroes[c];
    const boxes: Box[] = [];
    if (b.benched > 0 && h.benched === 0 && !h.out) boxes.push({ v: `${h.hp}`, cap: 'Returns', c: 'heal' });
    else if (h.hp > b.hp) boxes.push({ v: `+${h.hp - b.hp}`, cap: `Heal · ${h.hp}/${h.maxHp}`, c: 'heal' });
    if (h.armor > b.armor) boxes.push({ v: `+${h.armor - b.armor}`, cap: 'Armor', c: 'fx' });
    if (h.quick && !b.quick) boxes.push({ cap: 'Dodge', c: 'fx' });
    if (boxes.length) rows.push({ name: CLASS_INFO[c].name, boxes });
  }

  // The pass to the next hero.
  const next = r.play?.steps[si + 1];
  const en = st && next ? moveEnabler(MOVE[st.move], r.before.encounter) : null;
  if (en && next && st) {
    // One box per keyword ("Armor +3", "Split", "Dodge"): each term's pop-up explains it.
    const armor = /Armor \+\d+/.exec(en)?.[0] ?? 'Armor';
    const keys = buffShort(MOVE[st.move], r.before.encounter)
      .split(' + ')
      .filter(Boolean)
      .map((k) => (k === 'Armor' ? armor : k));
    rows.push({ name: `→ ${CLASS_INFO[next.cls].name}`, boxes: keys.map((k) => ({ cap: k, c: 'pass' as const })) });
  }

  const ptsTotal = idx.reduce((s, k) => s + (r.frames[k].side === 'party' ? (r.frames[k].pts ?? 0) : 0), 0);
  return { cls, move, pts: ptsTotal, tags, rows };
}

export function BoxView(props: { b: Box }) {
  const { b } = props;
  return (
    <span className={`bx ${b.c} ${b.wide ? 'wide' : ''} ${b.v ? 'val' : ''}`}>
      {b.v && <b className="num">{b.v}</b>}
      <span className="bx-cap">
        <Rich>{b.cap}</Rich>
      </span>
    </span>
  );
}

function RowName(props: { row: Row }) {
  return (
    <span className="sum-name">
      {props.row.name}
      {props.row.tag && <span className={`sum-tag ${props.row.tag}`}>{props.row.tag}</span>}
    </span>
  );
}

export function Rows(props: { rows: Row[] }) {
  return (
    <div className="sum-rows">
      {props.rows.map((row, i) => (
        <div key={i} className="sum-row">
          <RowName row={row} />
          <span className="sum-boxes">
            {row.boxes.map((b, j) => (
              <BoxView key={j} b={b} />
            ))}
          </span>
        </div>
      ))}
    </div>
  );
}

function Offense(props: { r: SummaryReplay }) {
  const { r } = props;
  const steps = (r.play?.steps ?? []).map((_, si) => stepSummary(r, si)).filter((x): x is StepSum => !!x);
  const notes = r.frames.filter((f) => f.phase === 'party' && f.step === undefined && f.side === 'info');
  const end = r.frames[r.frames.length - 1];
  const bonus = end?.phase === 'end' && end.side === 'party' ? (end.pts ?? 0) : 0;
  const total = steps.reduce((s, x) => s + x.pts, 0) + bonus;
  return (
    <div className="stack">
      {!r.play && <p className="small muted">You held the ball: no shot this possession.</p>}
      {notes.map((f, i) => (
        <p key={i} className="small muted">
          <Rich>{f.text}</Rich>
        </p>
      ))}
      {steps.map((s, i) => (
        <div key={i} className="sum-step" data-step={i}>
          <div className="sum-stephead">
            <span className="sum-n num">{i + 1}</span>
            <span className="sum-who">
              {CLASS_INFO[s.cls].icon} {CLASS_INFO[s.cls].name}: <strong>{s.move}</strong>
            </span>
            {s.tags.map((t) => (
              <span key={t} className="sum-chip">
                <Rich>{t}</Rich>
              </span>
            ))}
            <span className={`sum-pts num ${s.pts ? '' : 'zero'}`}>{s.pts ? `+${s.pts}` : '0'}</span>
          </div>
          {s.rows.length ? <Rows rows={s.rows} /> : <span className="small muted">No effect.</span>}
        </div>
      ))}
      {bonus > 0 && (
        <div className="sum-step">
          <div className="sum-stephead">
            <span className="sum-who">
              <Rich>{`💥 Destroy the horde: no one left`}</Rich>
            </span>
            <span className="sum-pts num">+{bonus}</span>
          </div>
        </div>
      )}
      <div className="sum-total party">
        <span>Heroes score</span>
        <span className="num">+{total}</span>
      </div>
    </div>
  );
}

/** A horde action as a short label: "Ritual", "Graves raise 4", "Mass absorbs 1 · hit 16". */
export function hordeLabel(text: string): string {
  const m = (re: RegExp) => re.exec(text);
  let x: RegExpExecArray | null;
  if (/^Turnover/.test(text)) return 'Turnover: fast break';
  if ((x = m(/^The ritual: the Necromancer chants(?:, Unholy Vigor \+(\d+))?/))) return x[1] ? `Ritual (Unholy Vigor +${x[1]})` : 'Ritual';
  if ((x = m(/^The open graves? raises? (\d+)/))) return `Graves raise ${x[1]} skeleton${x[1] === '1' ? '' : 's'}`;
  if ((x = m(/^(.+?) absorbs a skeleton: its hit grows to (\d+)/))) return `${short(x[1])} absorbs a skeleton · hit ${x[2]}`;
  if ((x = m(/^The dead are loose: (\d+) skeletons/))) return `Loose dead (${x[1]} skeletons)`;
  if ((x = m(/^The skeletons reknit: (\d+)/))) return `Skeletons reknit (${x[1]})`;
  if ((x = m(/A charge blows at the gate: (\d+)/))) return /The gate falls/.test(text) ? 'Charge breaks the gate' : `Charge blows (${x[1]})`;
  if ((x = m(/Earthquake strikes the gate for (\d+)/))) return /The gate falls/.test(text) ? 'Earthquake breaks the gate' : `Earthquake (${x[1]})`;
  if ((x = m(/Wolf Riders? torch(?:es)? the gate for (\d+)/)))
    return /The gate falls/.test(text) ? 'Wolf Riders break the gate' : `Wolf Riders torch the gate (${x[1]})`;
  if ((x = m(/^🐺 (A|\d+) Wolf Riders? raids?/))) return `Wolf Riders raid (${x[1] === 'A' ? 1 : x[1]})`;
  if (/plants a charge/.test(text)) return 'Sapper plants a charge';
  if (/charges an Earthquake/.test(text)) return 'Shaman charges an Earthquake';
  if ((x = m(/^(.+?) · Rally: (a goblin|\d+)/))) return `${short(x[1])}: Rally (+${x[2] === 'a goblin' ? 1 : x[2]})`;
  if ((x = m(/^(.+?) is Disabled: (no charge|the Earthquake|no Rampage|no toll)/))) return `${short(x[1])} Disabled`;
  if (/The gate falls/.test(text)) return 'Ram breaks the gate';
  if ((x = m(/^The ram hits the gate for (\d+)/))) return `Ram hits the gate (${x[1]})`;
  if (/^The ram stalls/.test(text)) return 'Ram stalls: no crew';
  if ((x = m(/^(\d+) goblins pillage/))) return `Pillage (${x[1]} goblins)`;
  if ((x = m(/^(.+?) raises the Barrier/))) return `${short(x[1])}: Barrier up`;
  if ((x = m(/^(.+?) calls the pack: (\d+)/))) return `${short(x[1])}: Call the Pack (+${x[2]})`;
  if ((x = m(/^(.+?) is Disabled: no cast/))) return `${short(x[1])} Disabled: no cast`;
  if ((x = m(/^(.+?) is Disabled and drops out/))) return `${short(x[1])} Disabled: drops out`;
  if ((x = m(/^(.+?) · Raise Dead: (\d+)/))) return `${short(x[1])}: Raise Dead (${x[2]})`;
  if ((x = m(/^The horde switches to (.+?)\.?$/))) return `New call: ${x[1]}`;
  if ((x = m(/^(.+?) · War Drum/))) return `${short(x[1])}: War Drum (+2)`;
  if ((x = m(/^(.+?) · (Dark )?Command/))) return `${short(x[1])}: ${x[2] ?? ''}Command (+3)`;
  if (/^Sanctuary holds/.test(text))
    return /Death Bolt|Wail/.test(text) ? 'Sanctuary: blocks the bolt' : /loose dead/.test(text) ? 'Sanctuary: holds the dead' : 'Sanctuary: objective frozen';
  if ((x = m(/rises as a Wraith \((\d+) HP\)/))) return `Wraith rises (${x[1]} HP)`;
  if ((x = m(/^The Wraith re-forms with (\d+) HP/))) return `Wraith re-forms (${x[1]} HP)`;
  if ((x = m(/^(.+?) checks back in with (\d+) HP/))) return `${short(x[1])} returns (${x[2]} HP)`;
  if ((x = m(/^(\d+) bone piles? reassembles?/))) return `Bone piles rise (${x[1]})`;
  return text.replace(/:\s*\+\d+\.?$/, '').replace(/\.$/, '');
}

/** A horde action that isn't a hit on a hero, as a row of boxes: "Ritual | +5", "Graves | +4 Skeletons". */
export function hordeRow(text: string, pts: number): Row {
  const m = (re: RegExp) => re.exec(text);
  const P = (cap: string): Box[] => (pts ? [{ v: `+${pts}`, cap, c: 'pts' }] : []);
  let x: RegExpExecArray | null;
  if (/^Turnover/.test(text)) return { name: 'Turnover', boxes: P('Fast break') };
  if ((x = m(/^The ritual: the Necromancer chants(?:, Unholy Vigor \+(\d+))?/)))
    return { name: 'Ritual', boxes: [...P('Ritual'), ...(x[1] ? [{ v: `+${x[1]}`, cap: 'Unholy Vigor', c: 'fx' as const }] : [])] };
  if ((x = m(/^The open graves? raises? (\d+)/))) return { name: 'Graves', boxes: [{ v: `+${x[1]}`, cap: 'Skeletons', c: 'fx' }] };
  if ((x = m(/^(.+?) absorbs a skeleton: its hit grows to (\d+)/)))
    return {
      name: short(x[1]),
      boxes: [
        { v: '1', cap: 'Absorbed', c: 'fx' },
        { v: x[2], cap: 'Hit now', c: 'fx' },
      ],
    };
  if ((x = m(/^The dead are loose: (\d+) skeletons/))) return { name: 'Loose dead', boxes: [{ v: x[1], cap: 'Skeletons', c: 'fx' }, ...P('Loose dead')] };
  if ((x = m(/^The skeletons reknit: (\d+)/))) return { name: 'Skeletons', boxes: [{ v: x[1], cap: 'Reknit', c: 'fx' }] };
  if ((x = m(/A charge blows at the gate: (\d+)/)))
    return {
      name: 'Charge',
      boxes: [{ v: x[1], cap: 'To the gate', c: 'fx' }, ...(/The gate falls/.test(text) ? [{ cap: 'Gate falls', c: 'fx' as const }] : []), ...P('Gate')],
    };
  if ((x = m(/Earthquake strikes the gate for (\d+)/)))
    return {
      name: 'Earthquake',
      boxes: [{ v: x[1], cap: 'To the gate', c: 'fx' }, ...(/The gate falls/.test(text) ? [{ cap: 'Gate falls', c: 'fx' as const }] : []), ...P('Gate')],
    };
  if ((x = m(/Wolf Riders? torch(?:es)? the gate for (\d+)/)))
    return {
      name: 'Wolf Riders',
      boxes: [{ v: x[1], cap: 'To the gate', c: 'fx' }, ...(/The gate falls/.test(text) ? [{ cap: 'Gate falls', c: 'fx' as const }] : []), ...P('Gate')],
    };
  if ((x = m(/^🐺 (A|\d+) Wolf Riders? raids?/)))
    return { name: 'Wolf Riders', boxes: [{ v: x[1] === 'A' ? '1' : x[1], cap: 'Raiding', c: 'fx' }, ...P('Raid')] };
  if (/plants a charge/.test(text)) return { name: 'Sapper', boxes: [{ cap: 'Plants a charge', c: 'fx' }] };
  if (/charges an Earthquake/.test(text)) return { name: 'Shaman', boxes: [{ cap: 'Charging', c: 'fx' }] };
  if ((x = m(/^(.+?) · Rally: (a goblin|\d+)/))) return { name: short(x[1]), boxes: [{ v: `+${x[2] === 'a goblin' ? 1 : x[2]}`, cap: 'Rally', c: 'fx' }] };
  if (/The gate falls/.test(text)) return { name: 'Ram', boxes: [{ cap: 'Gate falls', c: 'fx' }, ...P('Gate')] };
  if ((x = m(/^The ram hits the gate for (\d+)/))) return { name: 'Ram', boxes: [{ v: x[1], cap: 'To the gate', c: 'fx' }, ...P('Ram')] };
  if (/^The ram stalls/.test(text)) return { name: 'Ram', boxes: [{ cap: 'Stalls', c: 'note' }] };
  if ((x = m(/^(\d+) goblins pillage/))) return { name: 'Pillage', boxes: [{ v: x[1], cap: 'Goblins', c: 'fx' }, ...P('Pillage')] };
  if ((x = m(/^(.+?) raises the Barrier/))) return { name: short(x[1]), boxes: [{ cap: 'Barrier', c: 'fx' }] };
  if ((x = m(/^(.+?) calls the pack: (\d+)/))) return { name: short(x[1]), boxes: [{ v: `+${x[2]}`, cap: 'Call the Pack', c: 'fx' }] };
  if ((x = m(/^(.+?) is Disabled: no cast/)))
    return {
      name: short(x[1]),
      boxes: [
        { cap: 'Disabled', c: 'stop' },
        { cap: 'No cast', c: 'note' },
      ],
    };
  if ((x = m(/^(.+?) is Disabled and drops out/)))
    return {
      name: short(x[1]),
      boxes: [
        { cap: 'Disabled', c: 'stop' },
        { cap: 'Drops out', c: 'note' },
      ],
    };
  if ((x = m(/^(.+?) · Raise Dead: (\d+)/))) return { name: short(x[1]), boxes: [{ v: `+${x[2]}`, cap: 'Raise Dead', c: 'fx' }] };
  if ((x = m(/^The horde switches to (.+?)\.?$/))) return { name: 'New call', boxes: [{ cap: x[1], c: 'note' }] };
  if ((x = m(/^(.+?) · War Drum/))) return { name: short(x[1]), boxes: [{ v: '+2', cap: 'War Drum', c: 'fx' }] };
  if ((x = m(/^(.+?) · (Dark )?Command/))) return { name: short(x[1]), boxes: [{ v: '+3', cap: `${x[2] ?? ''}Command`, c: 'fx' }] };
  if (/^Sanctuary holds/.test(text)) return { name: 'Sanctuary', boxes: [{ cap: 'Holds', c: 'stop' }] };
  if ((x = m(/rises as a Wraith \((\d+) HP\)/))) return { name: 'Wraith', boxes: [{ v: x[1], cap: 'Rises · HP', c: 'fx' }] };
  if ((x = m(/^The Wraith re-forms with (\d+) HP/))) return { name: 'Wraith', boxes: [{ v: x[1], cap: 'Re-forms · HP', c: 'fx' }] };
  if ((x = m(/^(.+?) checks back in with (\d+) HP/))) return { name: short(x[1]), boxes: [{ v: x[2], cap: 'Returns · HP', c: 'fx' }] };
  if ((x = m(/^(\d+) bone piles? reassembles?/))) return { name: 'Bone piles', boxes: [{ v: x[1], cap: 'Rise', c: 'fx' }] };
  return { name: '', boxes: [{ cap: hordeLabel(text), c: 'note', wide: true }, ...P('Points')] };
}

function Defense(props: { r: SummaryReplay }) {
  const { r } = props;
  // The Troll's toll lands during your possession, but it's the horde's hit: it goes with the defense.
  const horde = r.frames.map((f, k) => ({ f, k })).filter((x) => x.f.phase === 'horde' || / · toll:/.test(x.f.text));
  const turnovers = r.frames.filter((f) => f.phase === 'party' && isTurnover(f));
  const stop = horde.find((x) => x.f.stop)?.f.stop;
  const fastBreak = horde.find((x) => isFastBreak(x.f));
  // A hero with Dodge (Spacing's pass) dodging the strike is a stop too, even when the defense didn't contest the play away.
  const dodge = horde.find((x) => /Dodges it: a stop/.test(x.f.text))?.f;
  const call = r.before.call?.name;
  const inPlay = new Set(r.play?.steps.map((s) => s.cls) ?? []);
  const offBall = CLASSES.filter((c) => !inPlay.has(c) && r.before.heroes[c].benched === 0 && !r.before.heroes[c].out).length;

  // Hits on heroes: one card per attacker (like a hero's step on offense), one row per hero it reached.
  const cards: { who: string; how: string; pts: number; rows: Row[] }[] = [];
  const other: Row[] = [];
  let otherPts = 0;
  for (const f of turnovers) {
    other.push(hordeRow(f.text, f.pts ?? 0));
    otherPts += f.pts ?? 0;
  }
  for (const { f, k } of horde) {
    if (f.stop || isFastBreak(f) || /^The defense contests/.test(f.text)) continue;
    // The Goblin Firebomber's Firepot reaches every hero: one card, a row per hero it hit.
    if (/ · Firepot:/.test(f.text)) {
      const pre = snapBefore(r, k).heroes;
      const rows: Row[] = [];
      for (const c of CLASSES) {
        const lost = Math.max(0, pre[c].hp - f.game.heroes[c].hp);
        const ko = f.game.heroes[c].benched > 0 && pre[c].benched === 0;
        if (!lost && !ko) continue;
        const boxes: Box[] = [
          ko ? { v: `${lost}`, cap: 'Down', c: 'hitko' } : { v: `${lost}`, cap: `${f.game.heroes[c].hp}/${f.game.heroes[c].maxHp} HP`, c: 'hit' },
        ];
        if (ko) boxes.push({ v: '+4', cap: 'Takedown', c: 'pts' });
        rows.push({ name: `${CLASS_INFO[c].icon} ${CLASS_INFO[c].name}`, boxes });
      }
      if (rows.length) cards.push({ who: 'Firebomber', how: 'Firepot', pts: f.pts ?? 0, rows });
      continue;
    }
    if (!isHero(f.target)) {
      other.push(hordeRow(f.text, f.side === 'horde' ? (f.pts ?? 0) : 0));
      if (f.side === 'horde') otherPts += f.pts ?? 0;
      continue;
    }
    const pre = snapBefore(r, k).heroes[f.target];
    const post = f.game.heroes[f.target];
    const [who, how = 'strike'] = f.text.split(':')[0].split(' · ');
    const boxes: Box[] = [];
    const lost = Math.max(0, pre.hp - post.hp);
    if (f.side === 'party') boxes.push({ cap: 'Dodged', c: 'stop' }, { cap: 'Dodge', c: 'note' });
    else if (lost > 0 || /\bto the\b/.test(f.text)) {
      const ko = post.benched > 0 && pre.benched === 0;
      boxes.push(ko ? { v: `${lost}`, cap: 'Down', c: 'hitko' } : { v: `${lost}`, cap: `${post.hp}/${post.maxHp} HP`, c: 'hit' });
      const hitPts = (f.pts ?? 0) - (ko ? 4 : 0);
      if (hitPts > 0) boxes.push({ v: `+${hitPts}`, cap: 'Hit', c: 'pts' });
      if (ko) boxes.push({ v: '+4', cap: 'Takedown', c: 'pts' });
    } else {
      const what = /Exposed/.test(f.text) ? 'Exposed' : /loses a touch/.test(f.text) ? '−1 touch' : /loses Dodge/.test(f.text) ? 'Loses Dodge' : how;
      boxes.push({ cap: what, c: 'fx' });
      if (/loses Dodge/.test(f.text) && what !== 'Loses Dodge') boxes.push({ cap: 'Loses Dodge', c: 'fx' });
    }
    const row: Row = { name: `${CLASS_INFO[f.target].icon} ${CLASS_INFO[f.target].name}`, boxes };
    const last = cards[cards.length - 1];
    if (last && last.who === who && last.how === how) {
      last.rows.push(row);
      last.pts += f.pts ?? 0;
    } else cards.push({ who: short(who), how, pts: f.side === 'horde' ? (f.pts ?? 0) : 0, rows: [row] });
  }

  // Health now: one box per hero.
  const health: Box[] = CLASSES.filter((c) => !r.after.heroes[c].out).map((c) => {
    const h = r.after.heroes[c];
    const was = r.before.heroes[c];
    const cap = CLASS_INFO[c].name;
    if (h.benched > 0) return { v: 'Out', cap, c: 'hitko' };
    return { v: `${h.hp}/${h.maxHp}`, cap, c: h.hp < was.hp || h.hp <= h.maxHp * 0.35 ? 'hit' : 'dmg' };
  });
  const total = r.after.score.horde - r.before.score.horde;

  return (
    <div className="stack">
      {stop ? (
        <div className={`sum-stop ${stop.stopped || dodge ? 'yes' : 'no'}`}>
          <strong>{stop.stopped || dodge ? 'Stop!' : 'No stop'}</strong>
          <span className="small">
            {stop.stopped
              ? `${stop.call} is stopped (${stop.onDefense} on defense, ${Math.round(stop.chance * 100)}%).`
              : dodge
                ? `The defense didn’t stop ${stop.call} (${stop.onDefense} on defense, ${Math.round(stop.chance * 100)}%), but the ${CLASS_INFO[dodge.target as Cls].name} Dodged the strike.`
                : `${stop.call} lands (${stop.onDefense} on defense, ${Math.round(stop.chance * 100)}% to stop).`}
          </span>
          {fastBreak && (
            <span className="small">
              <Rich>Fast break: your next finisher gets Crit.</Rich>
            </span>
          )}
        </div>
      ) : (
        <div className={`sum-stop ${call && !offBall ? 'no' : 'none'}`}>
          <strong>{call && !offBall ? 'No stop' : 'No called play'}</strong>
          <span className="small">{call && !offBall ? `No one off the ball to contest ${call}.` : 'The horde has no play to run this turn.'}</span>
          {fastBreak && (
            <span className="small">
              <Rich>Fast break: your next finisher gets Crit.</Rich>
            </span>
          )}
        </div>
      )}
      {cards.map((c, i) => (
        <div key={i} className="sum-step horde">
          <div className="sum-stephead">
            <span className="sum-who">
              {c.who}: <strong>{c.how === 'strike' ? 'Strike' : c.how}</strong>
            </span>
            <span className={`sum-pts num ${c.pts ? '' : 'zero'}`}>{c.pts ? `+${c.pts}` : '0'}</span>
          </div>
          <Rows rows={c.rows} />
        </div>
      ))}
      {other.length > 0 && (
        <div className="sum-step horde">
          <div className="sum-stephead">
            <span className="sum-who">
              <strong>The horde</strong>
            </span>
            <span className={`sum-pts num ${otherPts ? '' : 'zero'}`}>{otherPts ? `+${otherPts}` : '0'}</span>
          </div>
          <Rows rows={other} />
        </div>
      )}
      <div className="sum-step">
        <div className="sum-stephead">
          <span className="sum-who">
            <strong>Your heroes</strong>
          </span>
        </div>
        <span className="sum-boxes health">
          {health.map((b, j) => (
            <BoxView key={j} b={b} />
          ))}
        </span>
      </div>
      <div className="sum-total horde">
        <span>Horde scores</span>
        <span className="num">+{total}</span>
      </div>
    </div>
  );
}

// ---------- The compact summary (the default; Menu → Summary → Detailed shows the pages above) ----------

/** A horde action in a few words: `hordeLabel`, or the start of an unlabelled sentence ("The Dragon snores"). */
function shortLabel(text: string): string {
  const l = hordeLabel(text);
  if (l.length <= 40) return l;
  return l.split(/: |\. /)[0].replace(/\.$/, '');
}

/** One scoring line: what scored and how much. */
interface Line {
  label: string;
  pts: number;
}
const OBJECTS = new Set(['charge', 'grave', 'phylactery', 'wagon', 'chest', 'trap']);
const plural = (n: string) => (/s$/.test(n) ? n : `${n}s`);
/** "Sharpshooter, 3 Wolf Riders": names, with repeats counted. */
function names(es: Enemy[]): string {
  const count = new Map<string, number>();
  for (const e of es) count.set(short(e.name), (count.get(short(e.name)) ?? 0) + 1);
  return [...count].map(([n, c]) => (c > 1 ? `${c} ${plural(n)}` : n)).join(', ');
}

/** "Sharpshooter down", "2 Goblins down", "Charge destroyed": a takedown as words. */
function downLabel(e: Enemy, count: number): string {
  const name = count > 1 ? `${count} ${plural(short(e.name))}` : short(e.name);
  if (e.kind === 'charge') return count > 1 ? `${count} charges destroyed` : 'Charge destroyed';
  if (e.kind === 'grave') return count > 1 ? `${count} graves closed` : 'Grave closed';
  if (e.kind === 'phylactery') return 'Phylactery shattered';
  if (e.kind === 'wagon' || e.kind === 'chest' || e.kind === 'trap') return `${name} broken`;
  return `${name} down`;
}

/** Your play: its scoring lines (biggest first), what it set up that doesn't score, and a turnover if there was one. */
function compactOffense(r: SummaryReplay): { lines: Line[]; notes: string[]; turnover?: string } {
  const lines: Line[] = [];
  const downs = new Map<string, { e: Enemy; count: number; pts: number }>();
  let bonusLine: Line | null = null;
  r.frames.forEach((f, k) => {
    if (f.side !== 'party' || !f.pts || f.phase === 'horde') return;
    if (f.phase === 'end') {
      bonusLine = { label: '💥 Destroy the horde', pts: f.pts };
      return;
    }
    if (f.kind === 'ko') {
      const e = snapBefore(r, k).enemies.find((x) => x.id === f.target);
      if (!e) return;
      const key = e.champ || e.boss ? e.id : e.name;
      const d = downs.get(key);
      if (d) {
        d.count++;
        d.pts += f.pts;
      } else downs.set(key, { e, count: 1, pts: f.pts });
      return;
    }
    if (f.kind === 'putback') lines.push({ label: 'Putback', pts: f.pts });
    else if (f.kind === 'step') lines.push({ label: /bucket: \+/.test(f.result ?? '') ? 'Bucket' : 'Points', pts: f.pts });
    else lines.push({ label: shortLabel(f.text), pts: f.pts });
  });
  for (const d of downs.values()) lines.push({ label: downLabel(d.e, d.count), pts: d.pts });
  lines.sort((a, b) => b.pts - a.pts);
  if (bonusLine) lines.push(bonusLine);
  const dp = r.after.score.party - r.before.score.party;
  const rest = dp - lines.reduce((s, l) => s + l.pts, 0);
  if (rest > 0) lines.push({ label: 'Other', pts: rest });

  // What the play set up, read off the board at the end of your play (before the horde's turn).
  const lastParty = [...r.frames].reverse().find((f) => f.phase === 'party');
  const pre = r.before;
  const post = lastParty?.game ?? r.before;
  const notes: string[] = [];
  const standing = post.enemies.filter((e) => e.arrived && !e.down && !e.pile && e.hp > 0);
  const was = (e: Enemy) => pre.enemies.find((x) => x.id === e.id);
  const fx = (key: 'taunted' | 'disabled' | 'slowed', word: string) => {
    const hit = standing.filter((e) => e[key] && !was(e)?.[key]);
    if (!hit.length) return;
    const reach = standing.filter((e) => !e.aloof && !OBJECTS.has(e.kind));
    if (hit.length > 2 && reach.every((e) => e[key])) notes.push(`every enemy ${word}`);
    else notes.push(`${names(hit)} ${word}`);
  };
  fx('taunted', 'Taunted');
  fx('disabled', 'Disabled');
  fx('slowed', 'Slowed');
  const exposed = standing.filter((e) => e.exposed > (was(e)?.exposed ?? 0));
  if (exposed.length) notes.push(`${names(exposed)} ${exposed.some((e) => e.exposed > 1) ? 'Marked' : 'Exposed'}`);
  const dodged = standing.filter((e) => e.quickUsed && was(e)?.quick && !was(e)?.quickUsed);
  if (dodged.length) notes.push(dodged.length === 1 ? `${names(dodged)}’s Dodge used up` : `Dodge used up: ${names(dodged)}`);
  for (const e of standing) {
    const b = was(e);
    // Only a real dent: Spacing's 2 on every Champion isn't worth a line.
    if ((e.champ || e.boss) && b && b.hp - e.hp >= Math.max(6, e.maxHp * 0.2)) notes.push(`${short(e.name)} at ${e.hp}/${e.maxHp} HP`);
  }
  const active = CLASSES.filter((c) => !post.heroes[c].out && post.heroes[c].benched === 0);
  const gains = active.map((c) => post.heroes[c].armor - pre.heroes[c].armor);
  const teamArmor = active.length > 2 && gains.every((x) => x > 0 && x === gains[0]);
  if (teamArmor) notes.push(`every hero Armor +${gains[0]}`);
  for (const c of CLASSES) {
    const b = pre.heroes[c];
    const h = post.heroes[c];
    const name = CLASS_INFO[c].name;
    if (b.benched > 0 && h.benched === 0 && !h.out) notes.push(`${name} returns`);
    else if (h.hp > b.hp) notes.push(`${name} healed to ${h.hp}`);
    if (h.armor > b.armor && !teamArmor) notes.push(`${name} Armor +${h.armor - b.armor}`);
  }
  const to = r.frames.find((f) => f.phase === 'party' && isTurnover(f));
  return { lines, notes, turnover: to ? to.text.replace(/^Turnover:?\s*/, '').replace(/:\s*\+\d+\.?$/, '') : undefined };
}

/** The horde's turn: the stop (or not), its scoring lines, and what it did that doesn't score. */
function compactDefense(r: SummaryReplay): { stop: { yes: boolean; text: string } | null; lines: Line[]; notes: string[]; call?: string } {
  // The horde's turn, plus anything it scores during your play (the Troll's toll, a snare, the Gorger): every point gets a line.
  const horde = r.frames
    .map((f, k) => ({ f, k }))
    .filter((x) => x.f.phase === 'horde' || / · toll:/.test(x.f.text) || (x.f.side === 'horde' && !!x.f.pts && !isTurnover(x.f)));
  const roll = horde.find((x) => x.f.stop)?.f.stop;
  const dodge = horde.find((x) => /Dodges it: a stop/.test(x.f.text))?.f;
  const call = r.before.call?.name;
  const inPlay = new Set(r.play?.steps.map((s) => s.cls) ?? []);
  const offBall = CLASSES.filter((c) => !inPlay.has(c) && r.before.heroes[c].benched === 0 && !r.before.heroes[c].out).length;
  const pct = (x: number) => `${Math.round(x * 100)}%`;
  let stop: { yes: boolean; text: string } | null = null;
  if (roll?.stopped) stop = { yes: true, text: `Stop! ${roll.call} is stopped (${roll.onDefense} on defense, ${pct(roll.chance)}).` };
  else if (dodge) stop = { yes: true, text: `Stop! The ${CLASS_INFO[dodge.target as Cls].name} Dodged the strike.` };
  else if (roll) stop = { yes: false, text: `No stop: ${roll.call} lands (${roll.onDefense} on defense, ${pct(roll.chance)} to stop).` };
  else if (call && !offBall && horde.length) stop = { yes: false, text: `No stop: no one off the ball to contest ${call}.` };

  const lines: Line[] = [];
  const notes: string[] = [];
  for (const f of r.frames.filter((x) => x.phase === 'party' && isTurnover(x))) lines.push({ label: 'Turnover: their fast break', pts: f.pts ?? 0 });
  for (const { f, k } of horde) {
    if (f.stop || isFastBreak(f) || /^The defense contests/.test(f.text) || /Dodges it: a stop/.test(f.text)) continue;
    const pts = f.side === 'horde' ? (f.pts ?? 0) : 0;
    if (/ · Firepot:/.test(f.text)) {
      if (pts) lines.push({ label: 'Firebomber: Firepot on every hero', pts });
      else notes.push('Firebomber: Firepot on every hero');
      continue;
    }
    if (isHero(f.target)) {
      const b = snapBefore(r, k).heroes[f.target];
      const h = f.game.heroes[f.target];
      const hero = CLASS_INFO[f.target].name;
      const who = short(f.text.split(':')[0].split(' · ')[0]);
      if (f.side === 'party') notes.push(`${hero} Dodged the ${who}`);
      else if (h.benched > 0 && b.benched === 0) lines.push({ label: `${who} takes the ${hero} down`, pts });
      else if (h.hp < b.hp) lines.push({ label: `${who} hits the ${hero} (${h.hp}/${h.maxHp})`, pts });
      else {
        const what = /Exposed/.test(f.text) ? 'Exposed' : /loses a touch/.test(f.text) ? 'loses a touch' : /loses Dodge/.test(f.text) ? 'loses Dodge' : '';
        if (pts) lines.push({ label: `${who} on the ${hero}`, pts });
        else notes.push(what ? `${hero} ${what}` : `${who} on the ${hero}`);
      }
      continue;
    }
    const label = shortLabel(f.text);
    if (pts) lines.push({ label, pts });
    else if (!/^New call/.test(label)) notes.push(label);
  }
  lines.sort((a, b) => b.pts - a.pts);
  const dh = r.after.score.horde - r.before.score.horde;
  const rest = dh - lines.reduce((s, l) => s + l.pts, 0);
  if (rest > 0) lines.push({ label: 'Other', pts: rest });
  return { stop, lines, notes, call: roll?.call ?? call };
}

/** What carries into the next possession: a fast break, a hero down, a hero in danger. */
function compactNext(r: SummaryReplay): string[] {
  const out: string[] = [];
  const a = r.after;
  if (a.phase === 'final') return out;
  if (a.fastBreak) out.push('⚡ Fast break: your next finisher gets Crit');
  for (const c of CLASSES) {
    const h = a.heroes[c];
    const b = r.before.heroes[c];
    if (h.out) continue;
    if (h.benched > 0 && b.benched === 0) out.push(`${CLASS_INFO[c].name} is down`);
    else if (h.benched === 0 && h.hp > 0 && h.hp <= h.maxHp * 0.35) out.push(`${CLASS_INFO[c].name} at ${h.hp}/${h.maxHp}`);
  }
  return out;
}

function LineList(props: { lines: Line[] }) {
  return (
    <div className="csum-lines">
      {props.lines.map((l, i) => (
        <div key={i} className="csum-line">
          <span>
            <Rich>{l.label}</Rich>
          </span>
          <b className="num">+{l.pts}</b>
        </div>
      ))}
    </div>
  );
}

function Notes(props: { notes: string[] }) {
  if (!props.notes.length) return null;
  return (
    <p className="csum-notes small">
      <Rich>
        {props.notes
          .slice(0, 6)
          .join(' · ')
          .replace(/^./, (c) => c.toUpperCase())}
      </Rich>
    </p>
  );
}

/** The whole possession on one screen: your play's lines, the horde's turn, and what carries over. */
function Compact(props: { r: SummaryReplay }) {
  const { r } = props;
  const off = compactOffense(r);
  const def = compactDefense(r);
  const next = compactNext(r);
  const dp = r.after.score.party - r.before.score.party;
  const dh = r.after.score.horde - r.before.score.horde;
  const steps = r.play?.steps.map((s) => MOVE[s.move].name).join(' → ') ?? '';
  const playName = !r.play ? 'No shot' : r.play.name !== 'Your play' ? r.play.name : steps;
  const hasDefense = r.frames.some((f) => f.phase === 'horde') || !!off.turnover;
  return (
    <div className="stack csum">
      <div className="csum-half csum-you">
        <div className="csum-head party">
          <span>
            You · <strong>{playName}</strong>
          </span>
          <b className="num">{off.turnover ? 'Turnover' : `+${dp}`}</b>
        </div>
        {off.turnover && (
          <p className="csum-turnover small">
            <Rich>{off.turnover}</Rich>
          </p>
        )}
        {!r.play && <p className="small muted">You held the ball: no shot this possession.</p>}
        <LineList lines={off.lines} />
        {r.play && !off.lines.length && !off.turnover && <p className="small muted">No points.</p>}
        <Notes notes={off.notes} />
      </div>
      {hasDefense && (
        <div className="csum-half csum-them">
          <div className="csum-head horde">
            <span>
              Them
              {def.call ? (
                <>
                  {' '}
                  · <strong>{def.call}</strong>
                </>
              ) : null}
            </span>
            <b className="num">+{dh}</b>
          </div>
          {def.stop && (
            <p className={`csum-stop ${def.stop.yes ? 'yes' : 'no'}`}>
              <Rich>{def.stop.text}</Rich>
            </p>
          )}
          <LineList lines={def.lines} />
          {!def.lines.length && <p className="small muted">No points.</p>}
          <Notes notes={def.notes} />
        </div>
      )}
      {next.length > 0 && (
        <div className="csum-next">
          <span className="eyebrow">Next</span>
          <span>
            <Rich>{next.join(' · ')}</Rich>
          </span>
        </div>
      )}
      <p className="small muted csum-more">Each hero’s step in detail: Menu → Summary → Detailed.</p>
    </div>
  );
}

/** The possession summary: a scoreboard line, then Offense and Defense pages. */
/** `action`: the header's button for the page on screen (the sheet's Next), given a way to turn to Defense. */
/** `onPage`: told which page is on screen (the Practice game's coach has a tip for each). */
export function PossessionSummary(props: {
  replay: SummaryReplay;
  action?: (page: 'offense' | 'defense', toDefense: () => void) => ReactNode;
  onPage?: (page: 'offense' | 'defense') => void;
  /** One screen (the default), or the Offense and Defense pages (Menu → Summary → Detailed). */
  compact?: boolean;
}) {
  const r = props.replay;
  const hasDefense = r.frames.some((f) => f.phase === 'horde') || r.frames.some((f) => isTurnover(f));
  const [page, setPage] = useState<'offense' | 'defense'>('offense');
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => {
    top.current?.closest('.sheet, .modal')?.scrollTo(0, 0);
  }, [page]);
  const shownPage = hasDefense ? page : 'defense';
  const { onPage } = props;
  const compact = !!props.compact;
  useEffect(() => {
    if (!compact) onPage?.(shownPage);
  }, [shownPage, onPage, compact]);
  const dp = r.after.score.party - r.before.score.party;
  const dh = r.after.score.horde - r.before.score.horde;
  return (
    <div className="stack sum" ref={top}>
      <div className="sum-head">
        <span className="sum-team party">
          Heroes <b className="num">+{dp}</b>
        </span>
        <span className="sum-team horde">
          Horde <b className="num">+{dh}</b>
        </span>
        <span className="sum-score num">
          <small>Score</small> {r.after.score.party}–{r.after.score.horde}
        </span>
        {props.action?.(compact || !hasDefense ? 'defense' : page, () => setPage('defense'))}
      </div>
      {compact && <Compact r={r} />}
      {!compact && hasDefense && (
        <div className="tabs sum-tabs" role="tablist">
          <button role="tab" aria-selected={page === 'offense'} onClick={() => setPage('offense')}>
            Offense{r.play && r.play.name !== 'Your play' ? ` · ${r.play.name}` : ''}
          </button>
          <button role="tab" aria-selected={page === 'defense'} onClick={() => setPage('defense')}>
            Defense
          </button>
        </div>
      )}
      {!compact && (page === 'offense' || !hasDefense ? <Offense r={r} /> : <Defense r={r} />)}
    </div>
  );
}

/** What a move does, as boxes: damage, targets, keywords and effects, then its pass to the next hero. */
export function moveRows(m: Move, encounter?: string): Row[] {
  const crypt = encounter === 'crypt';
  const does: Box[] = [];
  if (m.damage) does.push({ v: m.hits ? `${m.hits}×${m.damage}` : `${m.damage}`, cap: m.hits ? 'Hits' : 'Damage', c: 'dmg' });
  if (m.targets === 'primary') does.push({ v: '1', cap: 'Target', c: 'dmg' });
  else if (m.targets === 'multi') does.push({ v: `${m.count ?? 2}`, cap: 'Targets', c: 'dmg' });
  else if (m.targets === 'all') does.push({ v: 'All', cap: 'Enemies', c: 'dmg' });
  if (crypt && m.damage && (m.cls === 'cleric' || m.id === 'fireball' || m.id === 'meteor'))
    does.push({ v: '×1.5', cap: m.cls === 'cleric' ? 'Holy' : 'Fire', c: 'fx' });
  if (m.pierce) does.push({ cap: 'Pierce', c: 'fx' });
  if (m.sure) does.push({ cap: 'Sure', c: 'fx' });
  if (m.doubleVsShaken) does.push({ v: '×2.5', cap: 'Taunted / Disabled', c: 'fx' });
  const a = m.amount ?? 0;
  const fx: Record<string, Box[]> = {
    taunt: [{ cap: 'Taunted', c: 'fx' }],
    expose: [{ cap: 'Exposed', c: 'fx' }],
    mark: [{ cap: 'Marked', c: 'fx' }],
    markAll: [{ cap: 'Marked', c: 'fx' }],
    strip: [{ cap: 'Disabled', c: 'fx' }],
    slow: [{ cap: 'Slowed', c: 'fx' }],
    partyArmor: [{ v: `+${a}`, cap: 'Armor · all', c: 'heal' }],
    healAlly: [{ v: `+${a}`, cap: 'Heal', c: 'heal' }],
    healParty: [{ v: `+${a}`, cap: 'Heal · all', c: 'heal' }],
    tauntAll: [{ v: 'All', cap: 'Taunted', c: 'fx' }],
    lastStand: [{ cap: 'Can’t fall', c: 'heal' }],
    shadow: [{ cap: 'Can’t be targeted', c: 'heal' }],
    revive: [{ cap: 'Revives all', c: 'heal' }],
    assassinate: [{ cap: 'Takedown', c: 'pts' }],
    sanctuary: [
      { v: '+3', cap: 'Armor · all', c: 'heal' },
      { cap: 'Sanctuary', c: 'heal' },
    ],
  };
  if (m.effect) does.push(...(fx[m.effect] ?? []));
  if (crypt && m.id === 'smite') does.push({ v: '3', cap: 'Arc kills', c: 'fx' });
  const rows: Row[] = [];
  if (does.length) rows.push({ name: 'Does', boxes: does });
  const en = moveEnabler(m, encounter);
  if (m.enabler && en) {
    const armor = /Armor \+\d+/.exec(en)?.[0] ?? 'Armor';
    const keys = buffShort(m, encounter)
      .split(' + ')
      .filter(Boolean)
      .map((k) => (k === 'Armor' ? armor : k));
    rows.push({ name: '→ Pass', boxes: keys.map((k) => ({ cap: k, c: 'pass' as const })) });
  }
  return rows;
}
