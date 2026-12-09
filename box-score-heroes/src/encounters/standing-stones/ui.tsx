/** The Standing Stones on screen: the Sway, the board's rows, the plan's objectives, the scouting report and the builder's notes. */
import type { ReactNode } from 'react';
import { CLASS_INFO } from '../../content';
import { DEFAULT_TUNING, type Enemy, type Game, type Tuning } from '../../engine';
import { Rich } from '../../terms';
import { isEvDisabled, isHeld, type CallRow, type HordeLine } from '../../board';
import type { Sim } from '../../build';
import type { EncounterUI } from '../ui';
import { boxesOut, chanters, claimPoints, druid, guardian, holdPoints, hostBroken, king, kingRite, stepIns, stonesOf } from './rules';
import { moonDrawn } from './play';

const holderWord = (g: Game) => {
  const h = g.stones?.holder;
  return h === 'party' ? 'you hold the Circle' : h === 'horde' ? 'the horde holds the Circle' : 'nobody holds the Circle yet';
};

/** What the Sway means right now, in a line: who fills it and who drains it. */
function swayLine(g: Game): string {
  const s = stonesOf(g);
  const max = g.tuning.stonesSwayMax;
  if (s.holder === 'party')
    return `🪨 You hold the Circle (+${holdPoints(g, 'party')} a possession). The horde’s Sway: ${s.sway} of ${max}; your hits on the stones drain it.`;
  if (s.holder === 'horde')
    return `🪨 The horde holds the Circle (+${holdPoints(g, 'horde')} a turn). Your Sway: ${s.sway} of ${max} to take it back; the chanters drain it.`;
  return `🪨 The Sway: ${s.sway} of ${max}. Both sides fill it; whoever brings it to ${max} claims the Circle (+${claimPoints(g)}).`;
}

/** The plan screen's scouting report. */
function stonesScouting(g: Game): [string, string][] {
  const t = g.tuning;
  return [
    [
      'How they score',
      `Chanters push the Sway toward the horde every turn (${t.stonesChant} each); when it fills, the horde claims the Circle (+${t.stonesClaimPoints}) and scores ${t.stonesHoldPoints} every turn it holds it. Gore strikes the hero who last worked the stones (Sure).`,
    ],
    [
      'How you score',
      `Single-target hits on the stones fill the Sway (1 for every ${t.stonesSwayPer} damage over a play; area moves pass the stones by). Fill it and the Circle is yours: +${t.stonesClaimPoints}, then +${t.stonesHoldPoints} a possession. Takedowns and buckets as always.`,
    ],
    [
      'Watch for',
      'The snipe: finish the Sway yourself just before the horde’s turn. The Guardian halves your Sway unless you Pierce; the Druid’s briar ward soaks hits on the stones. At the eclipse (halftime) the Circle pays double and the Horned King arrives, blessed while the horde holds it.',
    ],
  ];
}

/** The builder's notes: what the play does to the Sway, and what the horde does next. */
function stonesNotes(g: Game, after: Game, primary: string | undefined): { t: string; ok: boolean }[] {
  const notes: { t: string; ok: boolean }[] = [];
  const s0 = g.stones;
  const s1 = after.stones;
  if (!s0 || !s1) return notes;
  const max = g.tuning.stonesSwayMax;
  const onStones = g.enemies.find((e) => e.id === primary)?.kind === 'circle';
  if (s1.claims.party > s0.claims.party) notes.push({ t: `You ${s0.holder ? 'take the Circle back' : 'claim the Circle'}: +${claimPoints(g)}.`, ok: true });
  else if (s1.work > 0 || onStones) {
    const made = Math.floor(s1.work / Math.max(1, g.tuning.stonesSwayPer / (s0.holder === 'party' ? Math.max(0.1, g.tuning.stonesDrain) : 1)));
    const why = [s0.ward > 0 ? `the briar ward soaks ${s0.ward - s1.ward} first` : '', boxesOut(g) ? 'the Guardian halves it unless the hit Pierces' : '']
      .filter(Boolean)
      .join('; ');
    notes.push({
      t:
        s0.holder === 'party'
          ? `The stones: ${made} Sway drained (${s0.sway} → ${s1.sway})${why ? `: ${why}` : ''}.`
          : `The stones: ${made} Sway (${s0.sway} → ${s1.sway} of ${max})${why ? `: ${why}` : ''}.`,
      ok: made > 0,
    });
    if (s1.holder !== 'party' && s1.sway > 0 && s1.sway + chanters(after).length * g.tuning.stonesChant >= max && s1.holder === null)
      notes.push({
        t: `Careful: the chanters can finish it on the horde’s turn (${s1.sway} + ${chanters(after).length}), and the claim would be theirs.`,
        ok: false,
      });
  }
  if (s0.ward > 0 && s1.ward === 0)
    notes.push({ t: 'Tears the briar ward away: the Druid can be hit now, and it regrows in 2 turns while he stands.', ok: true });
  const d = druid(g);
  if (d && (after.enemies.find((e) => e.id === d.id)?.hp ?? 0) <= 0)
    notes.push({ t: 'Takes the Druid down: no more Rite, and the briar ward is gone for good.', ok: true });
  const gu = guardian(g);
  if (gu && (after.enemies.find((e) => e.id === gu.id)?.hp ?? 0) <= 0) notes.push({ t: 'Takes the Guardian down: your Sway is no longer halved.', ok: true });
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
    sway: `The Sway runs to ${t.stonesSwayMax}. Single-target hits on the Stone circle fill it: 1 for every ${t.stonesSwayPer} damage over a play (area moves pass the stones by). The chanters fill it too, for the horde. Whoever brings it to ${t.stonesSwayMax} claims the Circle: +${t.stonesClaimPoints} at once, then +${t.stonesHoldPoints} at the end of each of their turns while they hold it. Then only the other side fills it, to take the Circle back, and the holder’s work drains it at half (${t.stonesSwayPer * 2} damage for each 1; the chanters 1 for every 2).`,
    chanters: `${t.stonesChantStart} Thornfolk chanters in the ring at tip-off, and ${t.stonesChantStep} more step in every enemy turn (the ring holds ${t.stonesRingCap}), ${t.stonesChanterHp} HP each. Each one in the ring pushes the Sway ${t.stonesChant} toward the horde at the start of its turn. They stop coming when the Horned King falls.`,
    guard: `The Stone Guardian boxes out: while it stands, your hits on the Circle make half the Sway, unless they Pierce. Armor ${t.stonesGuardianArmor}. The Thorn Druid’s briar ward (${t.stonesBriarHp} HP) soaks hits on the Circle first, and he stands behind it: tear it before you can hit him. He regrows it ${t.stonesBriarRegrow} turns after it’s torn away. In Gore he chants the Rite (+${t.stonesRiteStep} Sway) unless the play is stopped.`,
    gore: `Gore, the horde’s play: a Sure strike on the hero who last worked the Sway (Dodge doesn’t help; your defense can still stop it, and Armor on that hero adds to the stop). From Q2 the Moon Archer draws on your top scorer and looses a Moonshot the next turn (Sure, ×${t.stonesMoonMult}) unless a hit of ${t.stonesMoonBreak} or more spoils it.`,
    eclipse: `At halftime the eclipse: the Circle pays double (claim +${t.stonesClaimPoints * t.stonesEclipseMult}, hold +${t.stonesHoldPoints * t.stonesEclipseMult}), and the Horned King steps into the ring. His Rite pushes the Sway ${t.stonesKingRite} every turn, and while the horde holds the Circle he takes half damage. Take him down and no more chanters come.`,
  };
  return (
    <section className="stack">
      <span className="eyebrow">Objectives</span>
      <div className="mini-grid">
        {item('sway', '🪨', 'The Sway', 'claim the Circle')}
        {item('chanters', '🌿', 'Chanters', 'fill it every turn')}
        {item('guard', '🗿', 'Guardian & ward', 'in your way')}
        {item('gore', '🦌', 'Gore', 'on whoever works it')}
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

/** The Sway meter above the court. */
function StonesObjectives(props: { game: Game }) {
  const g = props.game;
  const s = g.stones;
  if (!s) return null;
  const max = g.tuning.stonesSwayMax;
  const pct = Math.round((s.sway / max) * 100);
  const color = s.holder === 'horde' ? 'var(--party, #3a7)' : s.holder === 'party' ? 'var(--horde, #c44)' : '#888';
  const d = druid(g);
  return (
    <div className="panel objectives">
      <div className="objline">
        <span>
          <Rich>{swayLine(g)}</Rich>
        </span>
      </div>
      <div className="objline" aria-label={`The Sway: ${s.sway} of ${max}`}>
        <div style={{ flex: 1, height: 10, background: 'rgba(127,127,127,.25)', borderRadius: 5, overflow: 'hidden' }}>
          <div style={{ width: `${pct}%`, height: '100%', background: color }} />
        </div>
        <span className="small">
          {s.sway}/{max}
        </span>
      </div>
      <div className="objline">
        {s.ward > 0 && <span>🌿 Briar ward {s.ward} HP: soaks your hits on the stones first</span>}
        {s.ward <= 0 && d && <span>{`🌿 The ward regrows ${d.fuse === 1 ? 'next turn' : `in ${d.fuse ?? g.tuning.stonesBriarRegrow} turns`}`}</span>}
        {boxesOut(g) && <span>🗿 The Guardian boxes out: half Sway unless you Pierce</span>}
        <span>{`🌿 ${chanters(g).length} chanter${chanters(g).length === 1 ? '' : 's'} in the ring: +${chanters(g).length * g.tuning.stonesChant} for the horde next turn`}</span>
        {s.eclipse && <span>🌑 The eclipse: the Circle pays double</span>}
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
          each pushes the Sway {g.tuning.stonesChant} toward the horde every turn · the ring holds {g.tuning.stonesRingCap}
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

/** The board's rows: the chant, the claim and the hold, the King's Rite, Moonshot, the ward. */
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
  const claims = circle.some((x) => x.tag.ev === 'stones-claim' && x.tag.side === 'horde');
  const k = king(g);
  rows.push({
    key: 'circle',
    label: claims
      ? '🪨 The horde claims the Circle'
      : s.holder === 'horde'
        ? '🪨 The horde holds the Circle'
        : `🪨 The Sway → ${horde ? ((circle.filter((x) => x.tag.ev === 'stones-sway').slice(-1)[0]?.tag as { to?: number } | undefined)?.to ?? s.sway) : s.sway} of ${g.tuning.stonesSwayMax}`,
    value: horde ? `+${pts(circle)}` : s.holder === 'horde' ? `+${holdPoints(g, 'horde')}` : undefined,
    detail: [
      ...circle.map((x) => x.t),
      `${holderWord(g)[0].toUpperCase()}${holderWord(g).slice(1)}. Each chanter pushes the Sway ${g.tuning.stonesChant} at the start of the horde’s turn${k ? `, and the Horned King’s Rite ${kingRite(g)}` : ''}; the Druid’s Rite in Gore adds ${g.tuning.stonesRiteStep} unless it’s stopped. Your defense can’t stop the chant.`,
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
        `The ward (${g.tuning.stonesBriarHp} HP) soaks your hits on the stones, and the Druid can’t be hit while it stands. Tear it, then take him down, and it’s gone for good.`,
      ],
    });
  return rows;
}

/** Status chips on an enemy card. */
function stonesChips(g: Game, e: Enemy): { t: string; c: string }[] {
  const out: { t: string; c: string }[] = [];
  const s = g.stones;
  if (!s) return out;
  if (e.kind === 'hornedKing' && s.holder === 'horde') out.push({ t: '🌑 Blessed: half damage', c: 'cont' });
  if (e.kind === 'ogre') out.push({ t: '🗿 Boxes out the stones', c: 'cont' });
  if (e.kind === 'sharpshooter' && e.fuse === 1 && s.moonTarget) out.push({ t: `🌙 Moonshot at the ${CLASS_INFO[s.moonTarget].name}`, c: 'cont' });
  if (e.kind === 'circle' && s.ward > 0) out.push({ t: `🌿 Ward ${s.ward}`, c: 'cont' });
  return out;
}

const stonesScoring = (t: Tuning): [string, string][] => [
  [`+${t.stonesClaimPoints} for a claim`, `When the horde’s chanting and Rites fill the Sway to ${t.stonesSwayMax}. Double after the eclipse.`],
  [`+${t.stonesHoldPoints} a turn while the horde holds the Circle`, 'Fill the Sway yourself to take it back. Double after the eclipse.'],
  ['Gore and Moonshot', 'Gore strikes the hero who last worked the stones; Moonshot your top scorer (from Q2). Both are Sure.'],
];

export const stonesUI: EncounterUI = {
  tile: { icon: '🪨', name: 'The Standing Stones', line: 'Hold the circle' },
  guide: {
    name: 'The Standing Stones',
    text: 'A full encounter about timing: the Hold. One meter, the Sway, that both sides fill. Single-target hits on the Stone circle fill it for you (1 for every 5 damage over a play; area moves pass the stones by); Thornfolk chanters fill it for the horde, 1 each at the start of its turn. Whoever brings it to 8 claims the Circle (+3) and scores 3 at the end of each of their turns while they hold it; then only the other side fills it, and the holder’s work drains it at half. The snipe: let the chanters fill it, then finish it yourself before their turn. The Stone Guardian halves your Sway unless the hit Pierces; the Thorn Druid’s briar ward soaks hits on the stones first and shelters him until it’s torn, then regrows, and his Rite adds 2 in Gore, the horde’s play, a Sure strike on whoever last worked the Sway. From Q2 the Moon Archer’s Moonshot hunts your top scorer unless a hit of 8+ spoils it. At the eclipse (halftime) the Circle pays double and the Horned King arrives: his Rite pushes 3 a turn, and he takes half damage while the horde holds the Circle.',
  },
  pick: {
    blurb: 'Hold the circle: fill the Sway to claim the stones, and time it so the horde’s chanting finishes your claim, not theirs.',
    boss: () => (
      <>
        Boss: 👑 <strong>the Horned King</strong>, at the eclipse · chanters every turn
      </>
    ),
    rules: () => (
      <Rich>
        Single-target hits on the stones fill the Sway; chanters fill it for the horde. Whoever fills it claims the Circle and scores every turn they hold it.
        The Guardian halves your Sway unless you Pierce, and the Druid’s briar ward soaks your hits. At halftime the Circle pays double and the Horned King
        arrives, blessed while the horde holds it.
      </Rich>
    ),
    horde: () => <>🌿 {DEFAULT_TUNING.stonesChantStart} chanters at tip-off, more every turn · 🪨 the Circle</>,
  },
  firsts: [
    {
      id: 'stones-sway',
      title: '🪨 The Sway',
      when: (g) => !!g.stones && g.possession === 0,
      text: (g) =>
        `Hit the Stone circle with single-target moves to fill the Sway (1 for every ${g.tuning.stonesSwayPer} damage). The chanters fill it for the horde every turn. Whoever brings it to ${g.tuning.stonesSwayMax} claims the Circle, so finish it yourself, in one play if you can.`,
    },
    {
      id: 'stones-claimed',
      title: '🪨 The Circle is held',
      when: (g) => !!g.stones?.holder,
      text: (g) =>
        `${g.stones!.holder === 'party' ? 'You hold' : 'The horde holds'} the Circle: +${holdPoints(g, g.stones!.holder!)} at the end of each of ${g.stones!.holder === 'party' ? 'your possessions' : 'its turns'}. Now only the other side fills the Sway, to take it back; the holder’s work drains it at half.`,
    },
    {
      id: 'stones-king',
      title: '🌑 The Circle’s blessing',
      when: (g) => !!king(g),
      text: () => 'While the horde holds the Circle, the Horned King takes half damage. Take the Circle first, then go after him.',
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
    if (s1.claims.party > s0.claims.party) return [`🪨 claims the Circle`];
    if (s1.sway !== s0.sway && s1.work > 0) return [`🪨 Sway ${s0.sway} → ${s1.sway}`];
    return [];
  },
  callRows: stonesRows,
  objectiveRow: () => ({ label: '', detail: [], hidden: true }),
  cardLine: (g, e) =>
    e.kind === 'circle' && g.stones ? (g.stones.holder === 'party' ? 'yours' : g.stones.holder === 'horde' ? 'the horde’s' : 'unclaimed') : undefined,
  objectBar: (e) => e.kind === 'circle',
  cardMeter: (g, e) => (e.kind === 'circle' && g.stones ? { now: g.stones.sway, max: g.tuning.stonesSwayMax, unit: 'Sway' } : undefined),
  noBucketNote: (_g, e) => (e.kind === 'circle' ? 'No bucket for the stones: the Sway is the payoff.' : undefined),
  notChampions: ['circle'],
  help: {
    label: 'The Sway',
    text: 'The meter both sides fill. Whoever fills it claims the Circle and scores every turn they hold it; then only the other side fills it, and the holder’s work drains it at half.',
  },
  turnoverRule: 'When your finisher is evaded (the Fey Trickster has Dodge), the horde scores on the fast break.',
  scoringRules: stonesScoring,
  chips: stonesChips,
  MinionPanel: ChanterPanel,
  minionCount: (t) => `${t.stonesChantStart} at tip-off, then ${t.stonesChantStep} more every turn`,
  objectivesLabel: 'Objectives (the Circle)',
  boxRows: (g) => [
    ['Circle (horde)', g.stones?.pts.horde ?? 0],
    ['Circle (you)', g.stones?.pts.party ?? 0],
  ],
  halftime: (g) =>
    g.stones &&
    ` The eclipse: the Circle pays double, and the Horned King steps into the ring. His Rite pushes the Sway ${kingRite(g)} every turn, and while the horde holds the Circle he takes half damage.`,
  headline: (g, won) =>
    g.stones && won ? (g.stones.holder === 'party' ? 'The heroes hold the circle through the eclipse.' : 'The heroes win at the stones.') : undefined,
  logLines: (g) => {
    const s = g.stones;
    if (!s) return [];
    return [
      `Stones: claims you ${s.claims.party}, horde ${s.claims.horde} · held you ${s.held.party}, horde ${s.held.horde} · Circle points you ${s.pts.party}, horde ${s.pts.horde}${s.snipes ? ` · snipes ${s.snipes}` : ''}${s.kingDownAt !== undefined ? ` · King down at P${s.kingDownAt + 1}` : ''}`,
    ];
  },
  tuning: [
    { k: 'stonesSwayMax', label: 'Sway to claim', step: 1 },
    { k: 'stonesSwayPer', label: 'Damage per Sway', step: 1 },
    { k: 'stonesDrain', label: 'Holder’s drain rate', step: 0.1 },
    { k: 'stonesClaimPoints', label: 'Claim points', step: 1 },
    { k: 'stonesHoldPoints', label: 'Hold points', step: 1 },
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
    defenses: 'In the Standing Stones: the Guardian boxes out (half Sway unless you Pierce) and the briar ward soaks hits on the stones.',
    unstoppable: 'the chanting and the King’s Rite',
    objective: 'the Circle in the Standing Stones',
  },
};
