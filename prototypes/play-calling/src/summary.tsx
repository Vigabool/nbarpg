// The possession summary: what just happened, on two pages (your offense, then their turn).
// Everything here is read from the frames' board snapshots, so numbers match the board exactly.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { CLASS_INFO, CLASSES, MOVE, bonusDamage, buffShort, moveBadge, moveEnabler, type Cls, type Move, type Play } from './content';
import type { Enemy, Frame, Game } from './engine';
import type { Tag } from './events';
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

const isTurnover = (f: Frame) => f.side === 'horde' && f.tag.ev === 'turnover';
const isFastBreak = (f: Frame) => f.tag.ev === 'fast-break';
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
  const step = main?.tag.ev === 'step' ? main.tag : undefined;
  const tags: string[] = [];
  if (step?.fastBreak) tags.push(`${step.fastBreak} · fast break`);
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
    if (main?.target === e.id && main.pts) pts.unshift({ v: `+${main.pts}`, cap: step?.bucket !== undefined ? 'Bucket' : 'Points', c: 'pts', n: main.pts });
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
  if (step?.noBucket && !rows.some((x) => x.boxes.some((b) => b.cap === 'Bucket'))) {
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

export function Offense(props: { r: SummaryReplay }) {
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

/** A horde action that isn't a hit on a hero, as a row of boxes: "Ritual | +5", "Graves | +4 Skeletons". */
export function hordeRow(tag: Tag, text: string, pts: number): Row {
  const P = (cap: string): Box[] => (pts ? [{ v: `+${pts}`, cap, c: 'pts' }] : []);
  const falls: Box[] = tag.ev === 'gate' && tag.gateFalls ? [{ cap: 'Gate falls', c: 'fx' }] : [];
  const t = tag;
  switch (t.ev) {
    case 'turnover':
      return { name: 'Turnover', boxes: P('Fast break') };
    case 'ritual':
      return { name: 'Ritual', boxes: [...P('Ritual'), ...(t.vigor ? [{ v: `+${t.vigor}`, cap: 'Unholy Vigor', c: 'fx' as const }] : [])] };
    case 'graves':
      return { name: 'Graves', boxes: [{ v: `+${t.n}`, cap: 'Skeletons', c: 'fx' }] };
    case 'absorb':
      return {
        name: short(t.who),
        boxes: [
          { v: '1', cap: 'Absorbed', c: 'fx' },
          { v: `${t.hit}`, cap: 'Hit now', c: 'fx' },
        ],
      };
    case 'loose-dead':
      return { name: 'Loose dead', boxes: [{ v: `${t.skeletons}`, cap: 'Skeletons', c: 'fx' }, ...P('Loose dead')] };
    case 'reknit':
      return { name: 'Skeletons', boxes: [{ v: `${t.n}`, cap: 'Reknit', c: 'fx' }] };
    case 'gate':
      if (t.by === 'ram')
        return t.gateFalls
          ? { name: 'Ram', boxes: [...falls, ...P('Gate')] }
          : { name: 'Ram', boxes: [{ v: `${t.dmg}`, cap: 'To the gate', c: 'fx' }, ...P('Ram')] };
      return {
        name: { charge: 'Charge', earthquake: 'Earthquake', wolves: 'Wolf Riders' }[t.by],
        boxes: [{ v: `${t.dmg}`, cap: 'To the gate', c: 'fx' }, ...falls, ...P('Gate')],
      };
    case 'wolf-raid':
      return { name: 'Wolf Riders', boxes: [{ v: `${t.riders}`, cap: 'Raiding', c: 'fx' }, ...P('Raid')] };
    case 'plant':
      return { name: 'Sapper', boxes: [{ cap: 'Plants a charge', c: 'fx' }] };
    case 'quake-charge':
      return { name: 'Shaman', boxes: [{ cap: 'Charging', c: 'fx' }] };
    case 'summon':
      return { name: short(t.who), boxes: [{ v: `+${t.n}`, cap: t.rally ? 'Rally' : 'Call the Pack', c: 'fx' }] };
    case 'ram-stalls':
      return { name: 'Ram', boxes: [{ cap: 'Stalls', c: 'note' }] };
    case 'pillage':
      return { name: 'Pillage', boxes: [{ v: `${t.goblins}`, cap: 'Goblins', c: 'fx' }, ...P('Pillage')] };
    case 'barrier':
      return { name: short(t.who), boxes: [{ cap: 'Barrier', c: 'fx' }] };
    case 'disabled':
      if (t.what === 'cast' || t.what === 'vigor' || t.what === 'drops-out')
        return {
          name: short(t.who),
          boxes: [
            { cap: 'Disabled', c: 'stop' },
            { cap: t.what === 'drops-out' ? 'Drops out' : 'No cast', c: 'note' },
          ],
        };
      if (t.what === 'charge' || t.what === 'earthquake' || t.what === 'rampage' || t.what === 'toll')
        return { name: '', boxes: [{ cap: `${short(t.who)} Disabled`, c: 'note', wide: true }, ...P('Points')] };
      break;
    case 'raise-dead':
      return { name: short(t.who), boxes: [{ v: `+${t.n}`, cap: 'Raise Dead', c: 'fx' }] };
    case 'switch':
      return { name: 'New call', boxes: [{ cap: t.call, c: 'note' }] };
    case 'war-drum':
      return { name: short(t.who), boxes: [{ v: '+2', cap: 'War Drum', c: 'fx' }] };
    case 'command':
      return { name: short(t.who), boxes: [{ v: '+3', cap: `${t.dark ? 'Dark ' : ''}Command`, c: 'fx' }] };
    case 'held':
      return { name: 'Sanctuary', boxes: [{ cap: 'Holds', c: 'stop' }] };
    case 'wraith':
      return { name: 'Wraith', boxes: [{ v: `${t.hp}`, cap: t.first ? 'Rises · HP' : 'Re-forms · HP', c: 'fx' }] };
    case 'returns':
      return { name: short(t.who), boxes: [{ v: `${t.hp}`, cap: 'Returns · HP', c: 'fx' }] };
    case 'piles-rise':
      return { name: 'Bone piles', boxes: [{ v: `${t.n}`, cap: 'Rise', c: 'fx' }] };
  }
  // Anything else shows its own words, without the points on the end (they're in a box).
  return { name: '', boxes: [{ cap: text.replace(/:\s*\+\d+\.?$/, '').replace(/\.$/, ''), c: 'note', wide: true }, ...P('Points')] };
}

export function Defense(props: { r: SummaryReplay }) {
  const { r } = props;
  // The Troll's toll lands during your possession, but it's the horde's hit: it goes with the defense.
  const horde = r.frames.map((f, k) => ({ f, k })).filter((x) => x.f.phase === 'horde' || (x.f.tag.ev === 'hit' && x.f.tag.how === 'toll'));
  const turnovers = r.frames.filter((f) => f.phase === 'party' && isTurnover(f));
  const stop = horde.find((x) => x.f.stop)?.f.stop;
  const fastBreak = horde.find((x) => isFastBreak(x.f));
  // A hero with Dodge (Spacing's pass) dodging the strike is a stop too, even when the defense didn't contest the play away.
  const dodge = horde.find((x) => x.f.tag.ev === 'hit' && x.f.tag.dodged)?.f;
  const call = r.before.call?.name;
  const inPlay = new Set(r.play?.steps.map((s) => s.cls) ?? []);
  const offBall = CLASSES.filter((c) => !inPlay.has(c) && r.before.heroes[c].benched === 0 && !r.before.heroes[c].out).length;

  // Hits on heroes: one card per attacker (like a hero's step on offense), one row per hero it reached.
  const cards: { who: string; how: string; pts: number; rows: Row[] }[] = [];
  const other: Row[] = [];
  let otherPts = 0;
  for (const f of turnovers) {
    other.push(hordeRow(f.tag, f.text, f.pts ?? 0));
    otherPts += f.pts ?? 0;
  }
  for (const { f, k } of horde) {
    if (f.stop || isFastBreak(f) || f.tag.ev === 'contest') continue;
    // The Goblin Firebomber's Firepot reaches every hero: one card, a row per hero it hit.
    if (f.tag.ev === 'firepot') {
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
      other.push(hordeRow(f.tag, f.text, f.side === 'horde' ? (f.pts ?? 0) : 0));
      if (f.side === 'horde') otherPts += f.pts ?? 0;
      continue;
    }
    const pre = snapBefore(r, k).heroes[f.target];
    const post = f.game.heroes[f.target];
    const t = f.tag;
    const [who, how] =
      t.ev === 'hit' || t.ev === 'hex'
        ? [t.who, t.how]
        : t.ev === 'enervate'
          ? [t.who, t.claws ? 'Paralyzing Claws' : 'Enervate']
          : ((([w, h = 'strike']) => [w, h])(f.text.split(':')[0].split(' · ')) as [string, string]);
    const boxes: Box[] = [];
    const lost = Math.max(0, pre.hp - post.hp);
    if (t.ev === 'hit' && t.dodged) boxes.push({ cap: 'Dodged', c: 'stop' }, { cap: 'Dodge', c: 'note' });
    else if (lost > 0 || t.ev === 'hit') {
      const ko = post.benched > 0 && pre.benched === 0;
      boxes.push(ko ? { v: `${lost}`, cap: 'Down', c: 'hitko' } : { v: `${lost}`, cap: `${post.hp}/${post.maxHp} HP`, c: 'hit' });
      const hitPts = (f.pts ?? 0) - (ko ? 4 : 0);
      if (hitPts > 0) boxes.push({ v: `+${hitPts}`, cap: 'Hit', c: 'pts' });
      if (ko) boxes.push({ v: '+4', cap: 'Takedown', c: 'pts' });
    } else {
      const loseDodge = (t.ev === 'hex' || t.ev === 'enervate') && t.loseDodge;
      const what = t.ev === 'hex' ? 'Exposed' : t.ev === 'enervate' && t.drained ? '−1 touch' : loseDodge ? 'Loses Dodge' : how;
      boxes.push({ cap: what, c: 'fx' });
      if (loseDodge && what !== 'Loses Dodge') boxes.push({ cap: 'Loses Dodge', c: 'fx' });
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

/** The possession summary: a scoreboard line, then Offense and Defense pages. */
/** `action`: the header's button for the page on screen (the sheet's Next), given a way to turn to Defense. */
/** `onPage`: told which page is on screen (the Practice game's coach has a tip for each). */
export function PossessionSummary(props: {
  replay: SummaryReplay;
  action?: (page: 'offense' | 'defense', toDefense: () => void) => ReactNode;
  onPage?: (page: 'offense' | 'defense') => void;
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
  useEffect(() => {
    onPage?.(shownPage);
  }, [shownPage, onPage]);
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
        {props.action?.(hasDefense ? page : 'defense', () => setPage('defense'))}
      </div>
      {hasDefense && (
        <div className="tabs sum-tabs" role="tablist">
          <button role="tab" aria-selected={page === 'offense'} onClick={() => setPage('offense')}>
            Offense{r.play && r.play.name !== 'Your play' ? ` · ${r.play.name}` : ''}
          </button>
          <button role="tab" aria-selected={page === 'defense'} onClick={() => setPage('defense')}>
            Defense
          </button>
        </div>
      )}
      {page === 'offense' || !hasDefense ? <Offense r={r} /> : <Defense r={r} />}
    </div>
  );
}

/** What a move does, as boxes: damage, targets, keywords and effects, then its pass to the next hero. */
export function moveRows(m: Move, encounter?: string): Row[] {
  const bonus = bonusDamage(encounter);
  const does: Box[] = [];
  if (m.damage) does.push({ v: m.hits ? `${m.hits}×${m.damage}` : `${m.damage}`, cap: m.hits ? 'Hits' : 'Damage', c: 'dmg' });
  if (m.targets === 'primary') does.push({ v: '1', cap: 'Target', c: 'dmg' });
  else if (m.targets === 'multi') does.push({ v: `${m.count ?? 2}`, cap: 'Targets', c: 'dmg' });
  else if (m.targets === 'all') does.push({ v: 'All', cap: 'Enemies', c: 'dmg' });
  if (bonus && m.damage && (m.cls === bonus.cls || bonus.moves.includes(m.id)))
    does.push({ v: bonus.v, cap: m.cls === bonus.cls ? bonus.clsCap : bonus.movesCap, c: 'fx' });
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
  const own = moveBadge(m.id, encounter);
  if (own) does.push({ ...own, c: 'fx' });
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
