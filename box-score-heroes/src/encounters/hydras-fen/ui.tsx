/** The Hydra's Fen on screen: the heads and stumps above the court, the board's rows, the plan's objectives, the scouting report and the builder's notes. */
import type { ReactNode } from 'react';
import { DEFAULT_TUNING, type Enemy, type Game, type Tuning } from '../../engine';
import { Rich } from '../../terms';
import { isEvDisabled, type CallRow, type HordeLine } from '../../board';
import type { Sim } from '../../build';
import type { EncounterUI } from '../ui';
import { heads, heart, isHead, lizardCount, scales, stumps, tail, tears, venomOf } from './rules';

const s = (n: number) => (n === 1 ? '' : 's');

/** The plan screen's scouting report. */
function hydraScouting(g: Game): [string, string][] {
  const t = g.tuning;
  return [
    [
      'How they score',
      `Venom: every head standing scores ${t.hydraVenom} at the end of each enemy turn, and the Hydra grows ${t.hydraGrow === 1 ? 'a new head' : `${t.hydraGrow} new heads`} every turn before halftime (${t.hydraGrowHalf} after)${g.difficulty === 'hard' && t.hydraHardFlat ? ` (on Hard, the venom scores ${t.hydraHardFlat} more each turn while any head stands)` : ''}. Hydra Strike: two heads strike the hero who last cut a head. From halftime, the Tail sweeps every hero every other turn, and nothing stops it.`,
    ],
    [
      'How you stop it',
      `Fewer heads. Cut a head with fire (Fireball, Meteor) or Pierce (Aimed Shot, Smite, Volley, Deadeye, or a finisher Read or Frost passes Pierce to) as the play’s main target and it’s seared at once. Cut it any other way, or with a spread or split hit, and it leaves a stump: ${t.hydraRegrow} heads grow from it at the end of the next enemy turn but one, unless a fire or Piercing hit sears it first.`,
    ],
    [
      'Watch for',
      `For every ${t.hydraLizardTear} Lizardfolk standing, they tear a seared stump open each enemy turn. The Heart has Armor ${t.hydraHeartArmor}, one per scale: each seared stump strips one, and Pierce ignores them. Pierce the Heart and you win on the spot.${noSear(g) ? ' Your playbook has no fire and no Pierce: think about a change.' : ''}`,
    ],
  ];
}

/** True when no play the bots can see in the heroes' moves sears: no Wizard and no Ranger or Cleric to Pierce. (A hint, not a rule.) */
function noSear(g: Game): boolean {
  const on = (c: 'wizard' | 'ranger' | 'cleric') => !g.heroes[c]?.out;
  return !on('wizard') && !on('ranger') && !on('cleric');
}

/** The builder's notes: what the play does to the heads, the stumps and the Heart. */
function hydraNotes(g: Game, after: Game): { t: string; ok: boolean }[] {
  const notes: { t: string; ok: boolean }[] = [];
  const s0 = g.hydra;
  const s1 = after.hydra;
  if (!s0 || !s1) return notes;
  const cut = s1.cuts - s0.cuts;
  const searedCut = s1.searedCuts - s0.searedCuts;
  if (searedCut) notes.push({ t: `Cuts ${searedCut} head${s(searedCut)} with fire or Pierce: seared at once, nothing grows back.`, ok: true });
  const left = cut - searedCut;
  if (left > 0)
    notes.push({
      t: `Cuts ${left} head${s(left)} without fire or Pierce: ${left === 1 ? 'a stump is' : `${left} stumps are`} left, and ${g.tuning.hydraRegrow} heads grow from each unless you sear it by the end of your next possession.`,
      ok: false,
    });
  const seared = s1.stumpsSeared - s0.stumpsSeared;
  if (seared) notes.push({ t: `Sears ${seared} stump${s(seared)} shut: no regrowth, and the Heart loses a scale for each.`, ok: true });
  // A stump hit by something that can't sear it.
  if ((s1.fizzled ?? 0) > (s0.fizzled ?? 0)) notes.push({ t: 'A stump needs fire or Pierce to sear: a hit without them does nothing to it.', ok: false });
  const hb = heart(g);
  const ha = hb && after.enemies.find((e) => e.id === hb.id);
  if (hb && ha && ha.hp < hb.hp && ha.hp > 0)
    notes.push({ t: `The Heart: ${hb.hp - ha.hp} through ${scales(g)} scale${s(scales(g))} (${ha.hp} HP left).`, ok: true });
  const lt = g.tuning.hydraLizardTear;
  const t0 = tears(g);
  const t1 = tears(after);
  if (t1 < t0 && after.hydra && after.hydra.seared > t1)
    notes.push({ t: `Thins the Lizardfolk: ${t1 ? `${t1} stump${s(t1)}` : 'no stump'} torn open this turn instead of ${t0}.`, ok: true });
  if (t1)
    notes.push({
      t: `${lizardCount(after)} Lizardfolk still stand: they tear ${t1 === 1 ? 'a seared stump' : `${t1} seared stumps`} open on the horde’s turn (one for every ${lt}). Thin them, or Disable one.`,
      ok: false,
    });
  const tl = tail(g);
  if (tl && (after.enemies.find((e) => e.id === tl.id)?.hp ?? 0) <= 0) notes.push({ t: 'Takes the Tail down: no more Tail Sweep.', ok: true });
  return notes;
}

/** The plan's objectives. */
function HydraPlan(props: { game: Game; open: string | null; toggle: (id: string) => void }) {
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
    heads: `The Hydra’s heads are the horde’s hitters: the Venom, Mesmer and Snatcher Heads at tip-off, the Fang Head from Q2. Every head standing drips ${t.hydraVenom} venom at the end of each enemy turn: three heads, ${venomOf(g, 3)} a turn; six heads, ${venomOf(g, 6)}. The Hydra grows ${t.hydraGrow} new head${t.hydraGrow === 1 ? '' : 's'} every enemy turn before halftime (${t.hydraGrowHalf} after), so you have to keep cutting just to hold it back. Each head is worth ${t.hydraHeadPoints} when it’s cut. The Hydra holds at most ${t.hydraMaxHeads}.`,
    sear: `Cut a head with fire (Fireball, Meteor) or Pierce (Aimed Shot, Smite, Volley, Deadeye, or any finisher that Read or Frost passes Pierce to) as the play’s main target, and the wound is seared at once. Cut it any other way, or with a spread or split hit (Fireball’s splash, Volley’s second arrow), and it leaves a stump: ${t.hydraRegrow} heads grow from it at the end of the next enemy turn but one, so you have one more possession to sear it with a fire or Piercing hit, main or splash (+${t.hydraSearPoints}; a stump the Lizardfolk tore open scores ${t.hydraTornPoints} when it’s seared again). Any other hit does nothing to a stump. Regrown heads (from a stump) and New heads (grown by the body) are smaller and worth ${t.hydraRegrowPoints}.`,
    tenders: `Lizardfolk wade in each quarter (${t.hydraTenderHp} HP, worth 1). Each enemy turn they tear one seared stump open for every ${t.hydraLizardTear} standing (a Disabled one doesn’t count): a fresh stump that regrows at the end of the next enemy turn unless you sear it again. Keep them below ${t.hydraLizardTear}.`,
    heart: `The Hydra’s Heart is the boss: it never strikes, and it has Armor ${t.hydraHeartArmor}, one point per scale. Every seared stump strips a scale (the Lizardfolk tearing one open puts it back), and Pierce ignores the scales outright. Pierce the Heart and you win on the spot, with at least enough to win.`,
    strike:
      'Hydra Strike, every turn: the Mesmer Head’s Hypnotic Gaze Exposes the hero who last cut a head (+3 from each strike), then two heads strike them. Your defense can stop it.',
    rise: `At halftime the Hydra rises from the water. Every stump left unseared regrows at once, the Hydra slows to ${t.hydraGrowHalf} new head${t.hydraGrowHalf === 1 ? '' : 's'} a turn, more Lizardfolk wade in, and the Tail joins: Tail Sweep, ${Math.round(t.hydraSweep * 100)}% of its hit to every hero every other turn, and nothing stops it (Armor helps). With no head standing it thrashes and sweeps every turn.`,
  };
  return (
    <section className="stack">
      <span className="eyebrow">Objectives</span>
      <div className="mini-grid">
        {item('heads', '🐍', 'The heads', 'venom every turn')}
        {item('sear', '🔥', 'Cut and burn', 'fire or Pierce')}
        {item('tenders', '🦎', 'Lizardfolk', 'tear stumps open')}
        {item('heart', '❤️', 'The Heart', 'under its scales')}
        {item('strike', '👁️', 'Hydra Strike', 'on whoever cuts')}
        {item('rise', '🌊', 'The Hydra rises', 'at halftime')}
      </div>
      {props.open && text[props.open] && (
        <p className="small">
          <Rich>{text[props.open]}</Rich>
        </p>
      )}
    </section>
  );
}

/** Above the court: the heads and their venom, the stumps, the Heart's scales. */
function HydraObjectives(props: { game: Game }) {
  const g = props.game;
  const st = g.hydra;
  if (!st) return null;
  const n = heads(g).length;
  const ss = stumps(g);
  const soon = ss.filter((x) => (x.fuse ?? 1) <= 1).length;
  const sc = scales(g);
  const tr = tears(g);
  return (
    <div className="panel objectives">
      <div className="objline" style={{ justifyContent: 'space-between' }}>
        <strong style={{ color: 'var(--horde)' }}>
          🐍 {n} head{s(n)} · venom +{venomOf(g, n)} a turn
        </strong>
        <strong>
          ❤️ {sc} scale{s(sc)}
        </strong>
      </div>
      <div className="objline" aria-label={`${n} heads, ${ss.length} stumps, ${st.seared} seared`}>
        <span style={{ letterSpacing: 2 }}>
          {'🐍'.repeat(Math.min(n, g.tuning.hydraMaxHeads))}
          {'🩸'.repeat(ss.length)}
          {'🔥'.repeat(Math.min(st.seared, 9))}
        </span>
      </div>
      <div className="objline">
        {ss.length > 0 && (
          <span>
            🩸 {ss.length} stump{s(ss.length)}:{' '}
            {soon ? `${soon} regrow${soon === 1 ? 's' : ''} ${g.tuning.hydraRegrow} heads this turn` : 'regrow after the next enemy turn'} unless seared (fire
            or Pierce)
          </span>
        )}
        {st.seared > 0 && (
          <span>
            🔥 {st.seared} seared stump{s(st.seared)}
            {tr ? `: the Lizardfolk tear ${tr === 1 ? 'one' : tr} open this turn unless you thin them (one for every ${g.tuning.hydraLizardTear})` : ''}
          </span>
        )}
        {tail(g) && <span>🌊 Tail Sweep {(tail(g)!.fuse ?? 1) <= 1 || n === 0 ? 'this turn' : 'next turn'}</span>}
      </div>
    </div>
  );
}

/** The Lizardfolk panel. */
function TenderPanel(props: { game: Game; field: Enemy[]; stacks: (list: Enemy[]) => Enemy[][]; stack: (members: Enemy[]) => ReactNode }) {
  const { game: g, field, stacks, stack } = props;
  const list = field.filter((e) => e.kind === 'minion');
  const lt = g.tuning.hydraLizardTear;
  const n = lizardCount(g);
  return (
    <div className="panel goblins">
      <div className="gob-head">
        <strong>🦎 Lizardfolk</strong>
        <span className="small muted">
          {!lt
            ? 'they tend the Hydra'
            : tears(g)
              ? `${n} standing: they tear ${tears(g) === 1 ? 'a seared stump' : `${tears(g)} seared stumps`} open this turn (one for every ${lt})`
              : n >= lt
                ? `${n} standing: they tear stumps open once one is seared (one for every ${lt})`
                : `${n} of ${lt}: at ${lt} they tear a seared stump open`}
        </span>
      </div>
      <div className="gob-row">
        <span className="small" style={{ minWidth: 70 }}>
          In the fen
        </span>
        {list.length ? stacks(list).map(stack) : <span className="small muted">none</span>}
      </div>
    </div>
  );
}

/** The board's rows: the venom, the stumps, the Lizardfolk tearing one open, Tail Sweep. */
function hydraRows(g: Game, horde: Sim['horde'] | undefined, take: (f: (x: HordeLine) => boolean) => HordeLine[]): CallRow[] {
  const rows: CallRow[] = [];
  if (!g.hydra) return rows;
  const pts = (xs: HordeLine[]) => xs.reduce((n, x) => n + (x.side === 'horde' ? (x.pts ?? 0) : 0), 0);
  const venom = take((x) => x.tag.ev === 'venom');
  const sweep = take((x) => x.tag.ev === 'tail-sweep' || isEvDisabled(x.tag, 'sweep'));
  const grow = take((x) => x.tag.ev === 'regrow' || (x.tag.ev === 'stump' && x.tag.step === 'festers'));
  const torn = take((x) => x.tag.ev === 'stump' && x.tag.step === 'torn');
  const n = heads(g).length;
  rows.push({
    key: 'venom',
    label: `🐍 Venom: ${n} head${s(n)}`,
    value: horde ? `+${pts(venom)}` : `+${venomOf(g, n)}`,
    detail: [
      ...venom.map((x) => x.t),
      'Every head standing drips venom at the end of the horde’s turn. Your defense can’t stop it: cut the heads, and sear them.',
    ],
  });
  if (sweep.length || tail(g))
    rows.push({
      key: 'sweep',
      label: '🌊 Tail Sweep',
      value: horde ? (sweep.length ? `+${pts(sweep)}` : 'NEXT TURN') : 'SWEEP',
      effect: !sweep.some((x) => (x.pts ?? 0) > 0),
      detail: [...sweep.map((x) => x.t), 'Every other turn the Tail hits every hero; with no head standing, every turn. Nothing stops it, but Armor helps.'],
    });
  const isBody = (x: (typeof grow)[number]) => x.tag.ev === 'regrow' && x.tag.body;
  const body = grow.filter(isBody);
  const stumpGrow = grow.filter((x) => !isBody(x));
  const regrows = stumpGrow.filter((x) => x.tag.ev === 'regrow');
  const count = (xs: typeof grow) => xs.reduce((k, x) => k + (x.tag.ev === 'regrow' ? x.tag.heads : 0), 0);
  if (stumpGrow.length || stumps(g).length)
    rows.push({
      key: 'stumps',
      label: regrows.length
        ? `🩸 An unseared stump regrows ${count(regrows)} head${s(count(regrows))}`
        : `🩸 ${stumps(g).length} stump${s(stumps(g).length)} festering`,
      value: regrows.length ? 'REGROW' : 'STUMPS',
      effect: true,
      detail: [...stumpGrow.map((x) => x.t), 'A stump regrows two heads at the end of the next enemy turn but one. A fire or Piercing hit sears it first.'],
    });
  if (body.length)
    rows.push({
      key: 'grow',
      label: `🐍 The Hydra grows ${count(body) === 1 ? 'a New head' : `${count(body)} New heads`}`,
      value: 'GROWS',
      effect: true,
      detail: [
        ...body.map((x) => x.t),
        `The Hydra’s body grows ${g.tuning.hydraGrow === 1 ? 'a New head' : `${g.tuning.hydraGrow} New heads`} at the end of every enemy turn before halftime (${g.tuning.hydraGrowHalf} after), whatever you do. Only stumps you leave unseared add more.`,
      ],
    });
  if (torn.length)
    rows.push({
      key: 'torn',
      label: '🦎 The Lizardfolk tear a stump open',
      value: 'STUMP',
      effect: true,
      detail: [
        ...torn.map((x) => x.t),
        `The Lizardfolk tear one seared stump open on the horde’s turn for every ${g.tuning.hydraLizardTear} standing. Thin them, or Disable one.`,
      ],
    });
  return rows;
}

/** Status chips on an enemy card. */
function hydraChips(g: Game, e: Enemy): { t: string; c: string }[] {
  const out: { t: string; c: string }[] = [];
  if (!g.hydra) return out;
  if (isHead(e)) out.push({ t: `🐍 Venom +${g.tuning.hydraVenom} a turn`, c: 'cont' });
  if (e.kind === 'stump')
    out.push({ t: (e.fuse ?? 1) <= 1 ? '🩸 Regrows this turn: fire or Pierce sears it' : '🩸 Regrows next turn: fire or Pierce sears it', c: 'cont' });
  if (e.kind === 'hydraHeart') out.push({ t: scales(g) ? `${scales(g)} scales: each seared stump strips one` : 'No scales left: full damage', c: 'cont' });
  if (e.kind === 'ogre') out.push({ t: '🌊 Tail Sweep: every hero', c: 'cont' });
  return out;
}

const hydraScoring = (t: Tuning): [string, string][] => [
  [
    `+${t.hydraVenom} a turn for each head standing`,
    `Venom, at the end of the horde’s turn (on Hard, ${t.hydraHardFlat} more while any head stands). The Hydra grows ${t.hydraGrow} head${t.hydraGrow === 1 ? '' : 's'} a turn, ${t.hydraGrowHalf} after halftime.`,
  ],
  ['Tail Sweep', `From halftime, every other turn: half the Tail’s hit to every hero, +${t.hydraSweepPoints} if it lands (and +4 for any hero it takes down).`],
  ['Hydra Strike', 'Two heads strike the hero who last cut a head, after the Mesmer Head’s Gaze Exposes them.'],
];

export const hydraUI: EncounterUI = {
  tile: { icon: '🐍', name: 'The Hydra’s Fen', line: 'Advanced · cut and burn' },
  guide: {
    name: 'The Hydra’s Fen (advanced)',
    text: 'The advanced encounter, about the order of things: cut, then burn. The Hydra’s heads are the horde’s hitters, and every head standing drips 1 venom at the end of each enemy turn, so the board shows the horde’s pace, and the Hydra grows two new heads every turn before halftime (one after). Cut a head with fire (Fireball, Meteor) or Pierce (Aimed Shot, Smite, Volley, Deadeye, or a finisher that Read or Frost passes Pierce to) as the play’s main target and the wound is seared at once. Cut it any other way, or with a spread or split hit, and it leaves a stump that regrows two heads at the end of the next enemy turn but one, unless a fire or Piercing hit sears it first. The Lizardfolk tear one seared stump open each turn for every four standing. The Heart is the boss, under Armor 4: each seared stump strips a scale, and Pierce ignores them. Pierce the Heart and you win on the spot. Hydra Strike goes after whoever last cut a head. At halftime the Hydra rises: unseared stumps regrow at once, and the Tail joins with Tail Sweep, which hits every hero and can’t be stopped.',
  },
  pick: {
    blurb: 'Advanced. Cut, then burn: every head drips venom, and a head cut without fire or Pierce grows back two. Bring fire or Pierce.',
    boss: () => (
      <>
        Boss: ❤️ <strong>the Hydra’s Heart</strong>, under its scales · venom every turn
      </>
    ),
    rules: () => (
      <Rich>
        Every head standing scores venom each turn, and the Hydra grows new ones every turn. Cut a head with fire or Pierce as the main target and it’s seared;
        cut it any other way and the stump regrows two heads unless you sear it next possession. Every four Lizardfolk tear a seared stump open. Each seared
        stump strips a scale from the Heart; Pierce the Heart and you win. At halftime the Tail rises and sweeps every hero.
      </Rich>
    ),
    horde: (minions) => <>🐍 three heads at tip-off, a fourth in Q2 · 🦎 {minions} Lizardfolk</>,
  },
  firsts: [
    {
      id: 'hydra-sear',
      title: '🔥 Cut and burn',
      when: (g) => !!g.hydra && g.possession === 0,
      text: (g) =>
        `Every head standing drips ${g.tuning.hydraVenom} venom a turn, and the Hydra grows a new one every turn. Cut heads with fire (Fireball) or Pierce (Aimed Shot, Smite, or anything Read or Frost passes Pierce to): a head cut any other way leaves a stump that regrows ${g.tuning.hydraRegrow}.`,
    },
    {
      id: 'hydra-stump',
      title: '🩸 A stump',
      when: (g) => !!g.hydra && stumps(g).length > 0,
      text: () =>
        'A stump regrows two heads unless you sear it with a fire or Piercing hit before the end of your next possession. Any other hit does nothing to it.',
    },
    {
      id: 'hydra-rise',
      title: '🌊 The Hydra rises',
      when: (g) => !!g.hydra && !!tail(g),
      text: () =>
        'The Hydra grows two heads a turn now, and the Tail sweeps every hero every other turn: nothing stops it. Take it down, or keep a head or two standing: with no head left, it thrashes every turn.',
    },
  ],
  scouting: hydraScouting,
  Plan: HydraPlan,
  Objectives: HydraObjectives,
  builderNotes: (g, after) => hydraNotes(g, after),
  playExtras: (g, after) => {
    const s0 = g.hydra;
    const s1 = after.hydra;
    if (!s0 || !s1) return [];
    const out: string[] = [];
    const sc = s1.searedCuts - s0.searedCuts + (s1.stumpsSeared - s0.stumpsSeared);
    const st = s1.cuts - s0.cuts - (s1.searedCuts - s0.searedCuts);
    if (sc) out.push(`🔥 ${sc} seared`);
    if (st) out.push(`🩸 ${st} stump${s(st)} left`);
    return out;
  },
  callRows: hydraRows,
  objectiveRow: () => ({ label: '', detail: [], hidden: true }),
  cardLine: (g, e) =>
    e.kind === 'stump'
      ? (e.fuse ?? 1) <= 1
        ? `regrows ${g.tuning.hydraRegrow} this turn`
        : `regrows ${g.tuning.hydraRegrow} next turn`
      : e.kind === 'hydraHead'
        ? e.grownBy === 'body'
          ? 'grown by the Hydra'
          : 'from an unseared stump'
        : undefined,
  objectBar: (e) => e.kind === 'stump',
  noBucketNote: (_g, e) => (e.kind === 'stump' ? 'No bucket for a stump: searing it is the payoff.' : undefined),
  koWords: (e) => (e.kind === 'stump' ? { label: 'Sear' } : {}),
  notChampions: ['stump'],
  help: {
    label: 'The Hydra',
    text: 'The heads standing (each drips venom every turn), the stumps waiting to regrow, the seared stumps, and the Heart’s scales.',
  },
  turnoverRule: 'When your finisher is evaded (the Snatcher Head has Dodge), the horde scores on the fast break.',
  scoringRules: hydraScoring,
  chips: hydraChips,
  MinionPanel: TenderPanel,
  minionCount: () => 'about 1 per 40 opposing points, in three waves',
  objectivesLabel: 'Objectives (venom)',
  boxRows: (g) => [
    ['Venom', g.hydra?.venomPts ?? 0],
    ['Tail Sweep', g.hydra?.sweepPts ?? 0],
  ],
  halftime: (g) =>
    g.hydra &&
    ` The Hydra rises from the water: the Tail joins and sweeps every hero every other turn.${g.hydra.halftimeRegrew ? ` The stumps you left unseared regrew ${g.hydra.halftimeRegrew} heads.` : ''}`,
  headline: (g, won) => (g.hydra && won ? (g.hydra.slain ? 'The heroes pierce the Hydra’s Heart.' : 'The heroes win the fen.') : undefined),
  finalEyebrow: (g) => (g.hydra?.slain ? 'Hydra-slayers' : undefined),
  wonNote: (g) => (g.hydra && heart(g) ? 'Pierces the Hydra’s Heart: you win on the spot.' : undefined),
  logLines: (g) => {
    const st = g.hydra;
    if (!st) return [];
    return [
      `Hydra: heads cut ${st.cuts} (seared at once ${st.searedCuts}) · stumps seared ${st.stumpsSeared}, regrew ${st.regrew} (+${st.grown} heads), torn open ${st.torn} · most heads ${st.headsMax} · venom ${st.venomPts} · Tail Sweep ${st.sweepPts}${st.heartDownAt !== undefined ? ` · Heart pierced at P${st.heartDownAt + 1}` : ''}`,
    ];
  },
  finalStatus: (g) => (g.hydra?.slain ? 'Hydra-slayers' : undefined),
  tuning: [
    { k: 'hydraHeadHp', label: 'Head HP (× Champion)', step: 0.1 },
    { k: 'hydraHeadPoints', label: 'Head points', step: 1 },
    { k: 'hydraRegrow', label: 'Heads from a stump', step: 1 },
    { k: 'hydraStumpFuse', label: 'Stump fuse (enemy turns)', step: 1 },
    { k: 'hydraVenom', label: 'Venom a head', step: 1 },
    { k: 'hydraHardFlat', label: 'Hard: venom +N a turn', step: 1 },
    { k: 'hydraGrow', label: 'Heads grown a turn', step: 1 },
    { k: 'hydraGrowHalf', label: 'Heads grown a turn (2nd half)', step: 1 },
    { k: 'hydraMaxHeads', label: 'Most heads', step: 1 },
    { k: 'hydraHeartHp', label: 'Heart HP (× boss)', step: 0.1 },
    { k: 'hydraHeartArmor', label: 'Heart scales (Armor)', step: 1 },
    { k: 'hydraSweep', label: 'Tail Sweep (× its hit)', step: 0.1 },
    { k: 'hydraSweepPoints', label: 'Tail Sweep points', step: 1 },
    { k: 'hydraLizardTear', label: 'Lizardfolk to tear a stump (0 off)', step: 1 },
  ],
  rules: {
    armor: `the Heart has ${DEFAULT_TUNING.hydraHeartArmor} (one per scale) and the Tail 1`,
    dodge: 'the Snatcher Head',
    defenses: 'In the Hydra’s Fen: a stump takes nothing but fire or Pierce, and a head cut without them leaves one.',
    unstoppable: 'the venom and Tail Sweep',
    objective: 'the heads in the Hydra’s Fen',
  },
};
