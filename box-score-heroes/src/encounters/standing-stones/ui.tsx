/** The Standing Stones on screen: the row of five stones, the board's rows, the plan's objectives, the scouting report and the builder's notes. */
import type { ReactNode } from 'react';
import { CLASS_INFO } from '../../content';
import { DEFAULT_TUNING, type Enemy, type Game, type Tuning } from '../../engine';
import { Rich } from '../../terms';
import { isEvDisabled, isHeld, type CallRow, type HordeLine } from '../../board';
import type { Sim } from '../../build';
import type { EncounterUI } from '../ui';
import {
  BIG,
  STONES,
  STONE_NAMES,
  boxesOut,
  chanters,
  claimPoints,
  defending,
  druid,
  guardian,
  heldBy,
  holdPoints,
  hordeFront,
  isBig,
  hostBroken,
  king,
  kingRite,
  partyFront,
  stepIns,
  stonesOf,
  swayMax,
} from './rules';
import { moonDrawn } from './play';

const SHORT = ['Hearth', 'Watch', 'Great', 'Thorn', 'Antler'];
const ownerWord = (g: Game, i: number) => (g.stones?.owner[i] === 'party' ? 'yours' : g.stones?.owner[i] === 'horde' ? 'the horde’s' : 'unclaimed');

/** What a stone is for the two sides right now: attacked by you, defended by you, or a race (both fill it). */
function role(g: Game, i: number): '' | 'attack' | 'defend' | 'race' | 'horde' {
  const s = stonesOf(g);
  const p = partyFront(s) === i;
  const h = hordeFront(s) === i;
  if (p && h) return 'race';
  if (p) return 'attack';
  if (h) return s.owner[i] === 'party' ? 'defend' : 'horde';
  return '';
}

/** The plan screen's scouting report. */
function stonesScouting(g: Game): [string, string][] {
  const t = g.tuning;
  return [
    [
      'How they score',
      `Chanters push the horde’s front stone every turn (${t.stonesChant} each); when its Sway fills, the horde claims it (a small stone +${t.stonesSmallClaim}, the Great Stone +${t.stonesBigClaim}) and scores ${t.stonesSmallHold} a turn for each small stone it holds and ${t.stonesBigHold} for the Great Stone. Gore strikes the hero who last worked the stones (Sure).`,
    ],
    [
      'How you score',
      `Hits on a stone fill its Sway (1 for every ${t.stonesSwayPer} damage over a play; area moves reach the stones too, for a little each): ${t.stonesSmallSway} for a small stone, ${t.stonesBigSway} for the Great Stone. One possession makes at most ${Math.round(t.stonesPlayCap * 100)}% of a stone’s Sway, so a claim from nothing takes two (or one, finishing what the chanters began). Claim your two small stones to reach the Great Stone, then go after theirs. Takedowns and buckets as always.`,
    ],
    [
      'Watch for',
      'The snipe: finish a stone’s Sway yourself just before the horde’s turn. Hits on a stone you hold drain the horde’s progress. The Guardian halves your Sway on the Great Stone unless you Pierce; the Druid’s briar ward soaks your attacks on the Great Stone. At the eclipse (halftime) the Great Stone pays double and the Horned King arrives, blessed while the horde holds it.',
    ],
  ];
}

/** The builder's notes: what the play does to the stones, and what the horde does next. */
function stonesNotes(g: Game, after: Game, _primary: string | undefined): { t: string; ok: boolean }[] {
  const notes: { t: string; ok: boolean }[] = [];
  const s0 = g.stones;
  const s1 = after.stones;
  if (!s0 || !s1) return notes;
  for (let i = 0; i < STONES; i++) {
    const name = STONE_NAMES[i];
    if (s0.owner[i] !== 'party' && s1.owner[i] === 'party') {
      notes.push({ t: `You ${s0.owner[i] ? 'take back' : 'claim'} the ${name}: +${claimPoints(g, i)}.`, ok: true });
      continue;
    }
    if (s1.work[i] <= 0) continue;
    const drained = defending(s0, i);
    const made = s1.applied[i];
    const why = [
      !drained && s0.ward > s1.ward ? `the briar ward soaks ${s0.ward - s1.ward} first` : '',
      boxesOut(g, i) ? 'the Guardian halves it unless the hit Pierces' : '',
      !drained && Math.floor(s1.work[i] / Math.max(1, g.tuning.stonesSwayPer)) > made ? 'one possession makes at most that much' : '',
    ]
      .filter(Boolean)
      .join('; ');
    notes.push({
      t: drained
        ? `The ${name}: ${made} of the horde’s Sway drained (${s0.sway[i]} → ${s1.sway[i]})${why ? `: ${why}` : ''}.`
        : `The ${name}: ${made} Sway (${s0.sway[i]} → ${s1.sway[i]} of ${swayMax(g, i)})${why ? `: ${why}` : ''}.`,
      ok: made > 0,
    });
    const c = chanters(after).length * g.tuning.stonesChant;
    if (!drained && s1.owner[i] === null && hordeFront(s1) === i && s1.sway[i] > 0 && s1.sway[i] + c >= swayMax(g, i))
      notes.push({ t: `Careful: the chanters can finish the ${name} on the horde’s turn (${s1.sway[i]} + ${c}), and the claim would be theirs.`, ok: false });
  }
  if (s0.ward > 0 && s1.ward === 0)
    notes.push({ t: 'Tears the briar ward away: the Druid takes the full hit now, and it regrows in 2 turns while he stands.', ok: true });
  const d = druid(g);
  if (d && (after.enemies.find((e) => e.id === d.id)?.hp ?? 0) <= 0)
    notes.push({ t: 'Takes the Druid down: no more Rite, and the briar ward is gone for good.', ok: true });
  const gu = guardian(g);
  if (gu && (after.enemies.find((e) => e.id === gu.id)?.hp ?? 0) <= 0)
    notes.push({ t: 'Takes the Guardian down: your Sway on the Great Stone is no longer halved.', ok: true });
  const k = king(g);
  if (k && (after.enemies.find((e) => e.id === k.id)?.hp ?? 0) <= 0)
    notes.push({ t: 'Takes the Horned King down: the Host breaks, no more chanters come.', ok: true });
  const a = moonDrawn(g);
  if (a) {
    const aa = after.enemies.find((e) => e.id === a.id);
    notes.push(
      aa && (aa.hp <= 0 || aa.fuse !== 1)
        ? { t: 'Spoils the Moonshot.', ok: true }
        : {
            t: `The Moonshot flies at the ${CLASS_INFO[s0.moonTarget!].name} this turn unless a hit of ${g.tuning.stonesMoonBreak}+ on the Archer spoils it.`,
            ok: false,
          },
    );
  }
  return notes;
}

/** The plan's objectives. */
function StonesPlan(props: { game: Game; open: string | null; toggle: (id: string) => void }) {
  const g = props.game;
  const t = g.tuning;
  const item = (id: string, icon: string, title: string, sub: string) => (
    <button className={`mini ${props.open === id ? 'on' : ''}`} aria-expanded={props.open === id} onClick={() => props.toggle(id)}>
      <span>{icon}</span>
      <strong>{title}</strong>
      <span className="small muted">{sub}</span>
    </button>
  );
  const text: Record<string, string> = {
    stones: `Five standing stones in a row: your end on the left (the Hearth and Watch stones), the horde’s on the right (Thorn and Antler), the Great Stone between. Nobody holds any at first. Claim your two small stones to reach the Great Stone; hold it and you can go after theirs. Hits on a stone fill its Sway (1 for every ${t.stonesSwayPer} damage over a play; area moves reach the stones too, for a little each): ${t.stonesSmallSway} for a small stone, ${t.stonesBigSway} for the Great Stone. One possession makes at most ${Math.round(t.stonesPlayCap * 100)}% of a stone’s Sway, so a claim from nothing takes two (or one, finishing what the chanters began). Fill it and it’s yours: +${t.stonesSmallClaim} for a small stone, +${t.stonesBigClaim} for the Great Stone, then each stone you hold pays at the end of every possession of yours (+${t.stonesSmallHold}, the Great Stone +${t.stonesBigHold}). The Great Stone is the prize, and the hardest to keep.`,
    defend: `The horde attacks your front stone too. Hits on a stone you hold drain the horde’s Sway at half (${t.stonesSwayPer * 2} damage for each 1), and the horde’s chant drains yours the same way. Lose a stone and the horde is one step closer to the rest.`,
    chanters: `${t.stonesChantStart} Thornfolk chanters in the ring at tip-off, and ${t.stonesChantStep} more step in every enemy turn (the ring holds ${t.stonesRingCap}), ${t.stonesChanterHp} HP each. Each one in the ring pushes the horde’s front stone ${t.stonesChant} at the start of its turn. They stop coming when the Horned King falls.`,
    guard: `The Stone Guardian boxes out the Great Stone: while it stands, your hits on it make half the Sway, unless they Pierce. Armor ${t.stonesGuardianArmor}. The Thorn Druid’s briar ward (${t.stonesBriarHp} HP) soaks your attacks on the Great Stone first, and he stands behind it: tear it before you can hit him. He regrows it ${t.stonesBriarRegrow} turns after it’s torn away. In Gore he chants the Rite (+${t.stonesRiteStep} Sway) unless the play is stopped.`,
    gore: `Gore, the horde’s play: a Sure strike on the hero who last worked the stones (Dodge doesn’t help; your defense can still stop it, and Armor on that hero adds to the stop). From Q2 the Moon Archer draws on your top scorer and looses a Moonshot the next turn (Sure, ×${t.stonesMoonMult}) unless a hit of ${t.stonesMoonBreak} or more spoils it.`,
    eclipse: `At halftime the eclipse: the Great Stone pays double (claim +${t.stonesBigClaim * t.stonesEclipseMult}, hold +${t.stonesBigHold * t.stonesEclipseMult}), and the Horned King steps into the ring. His Rite pushes the horde’s front stone ${t.stonesKingRite} every turn, and while the horde holds the Great Stone he takes a quarter less damage. Take him down and no more chanters come.`,
  };
  return (
    <section className="stack">
      <span className="eyebrow">Objectives</span>
      <div className="mini-grid">
        {item('stones', '🪨', 'The stones', 'claim them in a row')}
        {item('defend', '🛡️', 'Attack & defend', 'both fronts')}
        {item('chanters', '🌿', 'Chanters', 'fill the horde’s stone')}
        {item('guard', '🗿', 'Guardian & ward', 'in your way')}
        {item('gore', '🦌', 'Gore', 'on whoever works them')}
        {item('eclipse', '🌑', 'The eclipse', 'at halftime')}
      </div>
      {props.open && text[props.open] && (
        <p className="small">
          <Rich>{text[props.open]}</Rich>
        </p>
      )}
    </section>
  );
}

/** One stone in the row. */
function StoneCell(props: { game: Game; i: number }) {
  const { game: g, i } = props;
  const s = stonesOf(g);
  const o = s.owner[i];
  const big = i === BIG;
  const r = role(g, i);
  const max = swayMax(g, i);
  const color = o === 'party' ? 'var(--party)' : o === 'horde' ? 'var(--horde)' : 'var(--muted)';
  const soft = o === 'party' ? 'var(--party-soft)' : o === 'horde' ? 'var(--horde-soft)' : 'var(--line)';
  // The Sway bar: toward the challenger (the horde's against your stone, yours against theirs, shared on a stone nobody holds).
  const barColor = o === 'party' ? 'var(--horde)' : o === 'horde' ? 'var(--party)' : 'var(--muted)';
  const pts = holdPoints(g, o === 'horde' ? 'horde' : 'party', i);
  const showBar = r !== '' || s.sway[i] > 0;
  const caption = r === 'attack' ? '⚔ you attack' : r === 'defend' ? '🛡 you defend' : r === 'race' ? '⚔ a race' : r === 'horde' ? 'horde’s front' : '';
  return (
    <div style={{ flex: big ? 1.3 : 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, minWidth: 0 }}>
      <span className="small" style={{ fontWeight: 700, color }}>{`+${pts}`}</span>
      <div
        title={`${STONE_NAMES[i]}: ${ownerWord(g, i)}. Pays +${pts} a turn to whoever holds it; a claim is +${claimPoints(g, i)}.`}
        style={{
          width: big ? 54 : 38,
          height: big ? 66 : 48,
          background: o ? color : 'transparent',
          border: `3px ${o ? 'solid' : 'dashed'} ${color}`,
          borderRadius: '48% 48% 10% 10% / 36% 36% 10% 10%',
          boxShadow: r === 'attack' || r === 'defend' || r === 'race' ? '0 0 0 3px var(--surface), 0 0 0 5px var(--ink)' : undefined,
          display: 'grid',
          placeItems: 'center',
          color: o ? '#fff' : color,
          fontSize: big ? 22 : 15,
        }}
      >
        {o === 'party' ? '🛡' : o === 'horde' ? '🦌' : big ? '👑' : ''}
      </div>
      <span className="small" style={{ fontWeight: 700, lineHeight: 1.1 }}>
        {SHORT[i]}
      </span>
      {showBar ? (
        <div aria-label={`${STONE_NAMES[i]} Sway ${s.sway[i]} of ${max}`} style={{ width: '90%', display: 'flex', alignItems: 'center', gap: 4 }}>
          <div style={{ flex: 1, height: 7, background: soft, borderRadius: 4, overflow: 'hidden' }}>
            <div style={{ width: `${(s.sway[i] / max) * 100}%`, height: '100%', background: barColor }} />
          </div>
          <span className="small num">{`${s.sway[i]}/${max}`}</span>
        </div>
      ) : (
        <div style={{ height: 7 }} />
      )}
      <span className="small muted" style={{ fontSize: 11, lineHeight: 1.1, textAlign: 'center', minHeight: 13 }}>
        {caption}
      </span>
    </div>
  );
}

/** The five stones above the court, your end on the left and the horde's on the right (the scoreboard's way round). */
function StonesObjectives(props: { game: Game }) {
  const g = props.game;
  const s = g.stones;
  if (!s) return null;
  const mine = heldBy(s, 'party');
  const theirs = heldBy(s, 'horde');
  const d = druid(g);
  const aria = STONE_NAMES.map((n, i) => `${n}: ${ownerWord(g, i)}`).join('; ');
  return (
    <div className="panel objectives">
      <div className="objline" style={{ justifyContent: 'space-between' }}>
        <strong style={{ color: 'var(--party)' }}>◀ Heroes · {mine.length}</strong>
        <span className="small muted">pays a turn to its holder</span>
        <strong style={{ color: 'var(--horde)' }}>{theirs.length} · Horde ▶</strong>
      </div>
      <div role="img" aria-label={aria} style={{ position: 'relative', display: 'flex', alignItems: 'flex-start', gap: 2, padding: '4px 0' }}>
        <div style={{ position: 'absolute', left: '6%', right: '6%', top: 54, height: 3, background: 'var(--line)', borderRadius: 2 }} />
        {STONE_NAMES.map((_, i) => (
          <StoneCell key={i} game={g} i={i} />
        ))}
      </div>
      <div className="objline">
        {s.ward > 0 && <span>🌿 Briar ward {s.ward} HP: soaks your attacks on the Great Stone first</span>}
        {s.ward <= 0 && d && <span>{`🌿 The ward regrows ${d.fuse === 1 ? 'next turn' : `in ${d.fuse ?? g.tuning.stonesBriarRegrow} turns`}`}</span>}
        {boxesOut(g, BIG) && <span>🗿 The Guardian boxes out the Great Stone: half Sway unless you Pierce</span>}
        <span>{`🌿 ${chanters(g).length} chanter${chanters(g).length === 1 ? '' : 's'} in the ring: +${chanters(g).length * g.tuning.stonesChant} on the horde’s stone next turn`}</span>
        {s.eclipse && <span>🌑 The eclipse: the Great Stone pays double</span>}
        {hostBroken(g) && <span>👑 The Host is broken: no more chanters</span>}
      </div>
    </div>
  );
}

/** The chanters' panel. */
function ChanterPanel(props: { game: Game; field: Enemy[]; stacks: (list: Enemy[]) => Enemy[][]; stack: (members: Enemy[]) => ReactNode }) {
  const { game: g, field, stacks, stack } = props;
  const list = field.filter((e) => e.kind === 'minion');
  return (
    <div className="panel goblins">
      <div className="gob-head">
        <strong>🌿 Chanters</strong>
        <span className="small muted">
          each pushes the horde’s front stone {g.tuning.stonesChant} every turn · the ring holds {g.tuning.stonesRingCap}
        </span>
      </div>
      <div className="gob-row">
        <span className="small" style={{ minWidth: 70 }}>
          In the ring
        </span>
        {list.length ? stacks(list).map(stack) : <span className="small muted">none</span>}
      </div>
    </div>
  );
}

const isStones = (x: HordeLine) => x.tag.ev === 'stones-claim' || x.tag.ev === 'stones-hold' || (x.tag.ev === 'stones-sway' && x.tag.by !== 'rite');

/** The board's rows: the chant, the claims and the holds, the King's Rite, Moonshot, the ward. */
function stonesRows(g: Game, horde: Sim['horde'] | undefined, take: (f: (x: HordeLine) => boolean) => HordeLine[]): CallRow[] {
  const rows: CallRow[] = [];
  const s = g.stones;
  if (!s) return rows;
  const pts = (xs: HordeLine[]) => xs.reduce((n, x) => n + (x.side === 'horde' ? (x.pts ?? 0) : 0), 0);
  const stepIn = take((x) => x.tag.ev === 'chant-in');
  const circle = take((x) => isStones(x) || isHeld(x.tag, 'objective'));
  const moon = take((x) => x.tag.ev === 'moonshot' || isEvDisabled(x.tag, 'moonshot') || (x.tag.ev === 'hit' && x.tag.how === 'Moonshot'));
  const ward = take((x) => x.tag.ev === 'briar' || isEvDisabled(x.tag, 'ward'));
  const coming = stepIn[0]?.tag.ev === 'chant-in' ? stepIn[0].tag.chanters : stepIns(g);
  if (coming)
    rows.push({
      key: 'chant-in',
      label: `🌿 ${coming} chanter${coming === 1 ? ' steps' : 's step'} into the ring`,
      value: 'CHANTERS',
      effect: true,
      detail: [
        ...stepIn.map((x) => x.t),
        `Every enemy turn ${g.tuning.stonesChantStep} more chanters step in, up to ${g.tuning.stonesRingCap}, until the Horned King falls. They chant at once.`,
      ],
    });
  const claimed = circle.find((x) => x.tag.ev === 'stones-claim' && x.tag.side === 'horde');
  const f = hordeFront(s);
  const k = king(g);
  const theirs = heldBy(s, 'horde');
  rows.push({
    key: 'circle',
    label:
      claimed && claimed.tag.ev === 'stones-claim'
        ? `🪨 The horde claims the ${STONE_NAMES[claimed.tag.stone]}`
        : theirs.length
          ? `🪨 The horde holds ${theirs.length} stone${theirs.length === 1 ? '' : 's'}`
          : f >= 0
            ? `🪨 ${STONE_NAMES[f]}: Sway ${s.sway[f]} of ${swayMax(g, f)}`
            : '🪨 The stones',
    value: horde ? `+${pts(circle)}` : theirs.length ? `+${theirs.reduce((n, i) => n + holdPoints(g, 'horde', i), 0)}` : undefined,
    detail: [
      ...circle.map((x) => x.t),
      `Each chanter pushes the horde’s front stone ${g.tuning.stonesChant} at the start of the horde’s turn${k ? `, and the Horned King’s Rite ${kingRite(g)}` : ''}; the Druid’s Rite in Gore adds ${g.tuning.stonesRiteStep} unless it’s stopped. Your defense can’t stop the chant.`,
    ],
  });
  if (moon.length)
    rows.push({
      key: 'moonshot',
      label: moon.some((x) => x.tag.ev === 'moonshot' && x.tag.step === 'looses') ? '🌙 Moonshot' : '🌙 The Archer draws',
      value: horde ? `+${pts(moon)}` : 'NEXT TURN',
      effect: !moon.some((x) => (x.pts ?? 0) > 0),
      detail: [
        ...moon.map((x) => x.t),
        `Sure (Dodge doesn’t help), ×${g.tuning.stonesMoonMult}. A hit of ${g.tuning.stonesMoonBreak} or more on the Archer the turn before spoils it.`,
      ],
    });
  if (ward.length)
    rows.push({
      key: 'ward',
      label: ward.some((x) => x.tag.ev === 'briar' && x.tag.step === 'regrows') ? '🌿 The briar ward regrows' : '🌿 The briars grow back',
      value: 'WARD',
      effect: true,
      detail: [
        ...ward.map((x) => x.t),
        `The ward (${g.tuning.stonesBriarHp} HP) soaks your attacks on the Great Stone, and hits on the Druid tear it before they hurt him. Take him down and it’s gone for good.`,
      ],
    });
  return rows;
}

/** Status chips on an enemy card. */
function stonesChips(g: Game, e: Enemy): { t: string; c: string }[] {
  const out: { t: string; c: string }[] = [];
  const s = g.stones;
  if (!s) return out;
  if (e.kind === 'hornedKing' && s.owner[BIG] === 'horde') out.push({ t: '🌑 Blessed: a quarter less damage', c: 'cont' });
  if (e.kind === 'shaman' && s.ward > 0) out.push({ t: `🌿 Briar ward ${s.ward}: hits on him tear it first`, c: 'cont' });
  if (e.kind === 'ogre') out.push({ t: '🗿 Boxes out the Great Stone', c: 'cont' });
  if (e.kind === 'sharpshooter' && e.fuse === 1 && s.moonTarget) out.push({ t: `🌙 Moonshot at the ${CLASS_INFO[s.moonTarget].name}`, c: 'cont' });
  if (e.kind === 'circle' && e.stone !== undefined) {
    const r = role(g, e.stone);
    out.push({ t: r === 'defend' ? '🛡 Defend: your hits drain the horde’s Sway' : '⚔ Attack: your hits fill the Sway', c: 'cont' });
    if (s.ward > 0 && isBig(e.stone) && !defending(s, e.stone)) out.push({ t: `🌿 Ward ${s.ward}`, c: 'cont' });
  }
  return out;
}

const stonesScoring = (t: Tuning): [string, string][] => [
  [
    `+${t.stonesSmallClaim} for a small stone, +${t.stonesBigClaim} for the Great Stone`,
    `When the horde’s chanting and Rites fill a stone’s Sway (${t.stonesSmallSway} and ${t.stonesBigSway}). The Great Stone’s are double after the eclipse.`,
  ],
  [
    `+${t.stonesSmallHold} a turn for each small stone the horde holds, +${t.stonesBigHold} for the Great Stone`,
    'Fill a held stone’s Sway yourself to take it back.',
  ],
  [
    'The Host’s march',
    `At the end of its turn the horde scores 1 for every ${DEFAULT_TUNING.stonesMarch} chanters in the ring (every ${DEFAULT_TUNING.stonesHardMarch} on Hard). Clear them, or race them.`,
  ],
  ['Gore and Moonshot', 'Gore strikes the hero who last worked the stones; Moonshot your top scorer (from Q2). Both are Sure.'],
];

export const stonesUI: EncounterUI = {
  tile: { icon: '🪨', name: 'The Standing Stones', line: 'Hold the stones' },
  guide: {
    name: 'The Standing Stones',
    text: 'A full encounter about timing: the Hold. Five standing stones in a row, your end on the left and the horde’s on the right, and a Sway meter on each. Nobody holds any at first. Hits on a stone fill its Sway for you (1 for every 5 damage over a play; area moves reach the stones too, for a little each); Thornfolk chanters fill the horde’s, 1 each at the start of its turn. Claim your two small stones to reach the Great Stone in the middle; hold it and you can go after theirs. Each stone you hold pays at the end of every turn of yours: little for a small stone, a lot (and double after the eclipse) for the Great Stone, which is the hardest to keep. The horde attacks your front stone too, so hits on a stone you hold drain its Sway at half. The snipe: let the chanters fill a stone, then finish it yourself before their turn. The Stone Guardian halves your Sway on the Great Stone unless the hit Pierces; the Thorn Druid’s briar ward soaks your attacks on the Great Stone first and shelters him until it’s torn, then regrows, and his Rite adds 2 in Gore, the horde’s play, a Sure strike on whoever last worked the stones. From Q2 the Moon Archer’s Moonshot hunts your top scorer unless a hit of 8+ spoils it. At the eclipse (halftime) the Great Stone pays double and the Horned King arrives: his Rite pushes 3 a turn, and he takes a quarter less damage while the horde holds the Great Stone.',
  },
  pick: {
    blurb: 'Hold the stones: claim your two small stones, then fight for the Great Stone, and time it so the horde’s chanting finishes your claim, not theirs.',
    boss: () => (
      <>
        Boss: 👑 <strong>the Horned King</strong>, at the eclipse · chanters every turn
      </>
    ),
    rules: () => (
      <Rich>
        Five standing stones in a row. Hits on a stone fill its Sway; chanters fill the horde’s. Claim your two small stones, then fight for the Great Stone in
        the middle, and every stone you hold pays each turn. The Guardian halves your Sway on the Great Stone unless you Pierce, and the Druid’s briar ward
        soaks your attacks on it. At halftime the Great Stone pays double and the Horned King arrives, blessed while the horde holds it.
      </Rich>
    ),
    horde: () => <>🌿 {DEFAULT_TUNING.stonesChantStart} chanters at tip-off, more every turn · 🪨 five stones</>,
  },
  firsts: [
    {
      id: 'stones-sway',
      title: '🪨 The stones',
      when: (g) => !!g.stones && g.possession === 0,
      text: (g) =>
        `Five stones, your end on the left. Hit your front stone (the Hearth stone) with your moves (single-target ones fill it fastest; area moves add a little) to fill its Sway (1 for every ${g.tuning.stonesSwayPer} damage): ${g.tuning.stonesSmallSway} claims it. The chanters fill the horde’s stone every turn. Claim your two small stones to reach the Great Stone.`,
    },
    {
      id: 'stones-claimed',
      title: '🪨 A stone is held',
      when: (g) => !!g.stones && g.stones.claims.party + g.stones.claims.horde > 0,
      text: () =>
        'Each stone pays its holder at the end of every turn of theirs. The horde attacks your front stone too: hits on a stone you hold drain its Sway, so spend a possession defending when it’s close to filling.',
    },
    {
      id: 'stones-king',
      title: '🌑 The Great Stone’s blessing',
      when: (g) => !!king(g),
      text: () => 'While the horde holds the Great Stone, the Horned King takes a quarter less damage. Take the Great Stone first, then go after him.',
    },
  ],
  scouting: stonesScouting,
  Plan: StonesPlan,
  arrives: (g, e) =>
    e.kind === 'cutthroat' && g.tuning.stonesTricksterP > 1 && g.possession < g.tuning.stonesTricksterP - 1 ? `P${g.tuning.stonesTricksterP}` : undefined,
  Objectives: StonesObjectives,
  builderNotes: stonesNotes,
  playPoints: (frames) => frames.reduce((n, f) => n + (f.tag.ev === 'stones-hold' && f.tag.side === 'party' ? (f.pts ?? 0) : 0), 0),
  playExtras: (g, after) => {
    const s0 = g.stones;
    const s1 = after.stones;
    if (!s0 || !s1) return [];
    const out: string[] = [];
    for (let i = 0; i < STONES; i++) {
      if (s0.owner[i] !== 'party' && s1.owner[i] === 'party') out.push(`🪨 claims the ${STONE_NAMES[i]}`);
      else if (s1.work[i] > 0 && s1.sway[i] !== s0.sway[i]) out.push(`🪨 ${SHORT[i]} ${s0.sway[i]} → ${s1.sway[i]}`);
    }
    return out;
  },
  callRows: stonesRows,
  objectiveRow: () => ({ label: '', detail: [], hidden: true }),
  cardLine: (g, e) => (e.kind === 'circle' && g.stones && e.stone !== undefined ? ownerWord(g, e.stone) : undefined),
  objectBar: (e) => e.kind === 'circle',
  cardMeter: (g, e) =>
    e.kind === 'circle' && g.stones && e.stone !== undefined
      ? { now: g.stones.sway[e.stone], max: swayMax(g, e.stone), unit: defending(g.stones, e.stone) ? 'Horde’s Sway' : 'Sway' }
      : undefined,
  noBucketNote: (_g, e) => (e.kind === 'circle' ? 'No bucket for the stones: the Sway is the payoff.' : undefined),
  notChampions: ['circle'],
  help: {
    label: 'The stones',
    text: 'Five stones in a row, your end on the left. Hits on your front stone fill its Sway; hits on a stone you hold drain the horde’s. Whoever fills a stone claims it and scores every turn they hold it. The Great Stone in the middle pays the most.',
  },
  turnoverRule: 'When your finisher is evaded (the Fey Trickster has Dodge), the horde scores on the fast break.',
  scoringRules: stonesScoring,
  chips: stonesChips,
  MinionPanel: ChanterPanel,
  minionCount: (t) => `${t.stonesChantStart} at tip-off, then ${t.stonesChantStep} more every turn`,
  objectivesLabel: 'Objectives (the stones)',
  boxRows: (g) => [
    ['Stones (horde)', g.stones?.pts.horde ?? 0],
    ['Stones (you)', g.stones?.pts.party ?? 0],
  ],
  halftime: (g) =>
    g.stones &&
    ` The eclipse: the Great Stone pays double, and the Horned King steps into the ring. His Rite pushes the horde’s front stone ${kingRite(g)} every turn, and while the horde holds the Great Stone he takes a quarter less damage.`,
  headline: (g, won) =>
    g.stones && won ? (g.stones.owner[BIG] === 'party' ? 'The heroes hold the Great Stone through the eclipse.' : 'The heroes win at the stones.') : undefined,
  logLines: (g) => {
    const s = g.stones;
    if (!s) return [];
    return [
      `Stones: claims you ${s.claims.party}, horde ${s.claims.horde} · stone-turns held you ${s.held.party}, horde ${s.held.horde} · stone points you ${s.pts.party}, horde ${s.pts.horde}${s.snipes ? ` · snipes ${s.snipes}` : ''}${s.kingDownAt !== undefined ? ` · King down at P${s.kingDownAt + 1}` : ''}`,
    ];
  },
  tuning: [
    { k: 'stonesSmallSway', label: 'Sway, a small stone', step: 1 },
    { k: 'stonesBigSway', label: 'Sway, the Great Stone', step: 1 },
    { k: 'stonesSwayPer', label: 'Damage per Sway', step: 1 },
    { k: 'stonesPlayCap', label: 'Most Sway one possession makes (share)', step: 0.1 },
    { k: 'stonesDrain', label: 'Defense drain rate', step: 0.1 },
    { k: 'stonesSmallClaim', label: 'Small claim points', step: 1 },
    { k: 'stonesBigClaim', label: 'Great Stone claim points', step: 1 },
    { k: 'stonesSmallHold', label: 'Small hold points', step: 1 },
    { k: 'stonesBigHold', label: 'Great Stone hold points', step: 1 },
    { k: 'stonesChantStep', label: 'Chanters a turn', step: 1 },
    { k: 'stonesRingCap', label: 'Chanters at most', step: 1 },
    { k: 'stonesChanterHp', label: 'Chanter HP', step: 1 },
    { k: 'stonesRiteStep', label: 'Druid’s Rite', step: 1 },
    { k: 'stonesKingRite', label: 'King’s Rite', step: 1 },
    { k: 'stonesBriarHp', label: 'Briar ward HP', step: 1 },
  ],
  rules: {
    armor: 'the Stone Guardian has 2',
    dodge: 'the Fey Trickster',
    defenses:
      'In the Standing Stones: the Guardian boxes out the Great Stone (half Sway unless you Pierce) and the briar ward soaks your attacks on the Great Stone.',
    unstoppable: 'the chanting and the King’s Rite',
    objective: 'the stones in the Standing Stones',
  },
};
