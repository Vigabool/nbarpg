/** The Caravan Run on screen: the wagon's road, the board's rows, the plan's objectives, the scouting report and the builder's notes. */
import type { ReactNode } from 'react';
import { DEFAULT_TUNING, quarterOf, taunter, type Enemy, type Game, type Tuning } from '../../engine';
import { Rich } from '../../terms';
import { isEvDisabled, isHeld, type CallRow, type HordeLine } from '../../board';
import type { Sim } from '../../build';
import type { EncounterUI } from '../ui';
import { blocked, captain, firebrand, fordPoints, ogre, raiders, rollValue, stallPoints, stepIns, torchLit } from './rules';

const LEGS = ['the Open Road', 'the Ridge', 'the Ford', 'the City Gates'];
const legOf = (g: Game) => LEGS[Math.min(3, quarterOf(g.possession) - 1)];

/** The plan screen's scouting report for the Caravan Run. */
function caravanScouting(g: Game): [string, string][] {
  const t = g.tuning;
  return [
    [
      'How they score',
      `Every raider standing in the road scores ${t.wagonStall} a turn (they stall the wagon). The bandits run a called play too: ${g.difficulty === 'hard' && t.hardHitPoints ? t.hardHitPoints : t.hordeHitPoints} for a hit on a hero, 4 for a takedown.`,
    ],
    [
      'How you score',
      `Clear every raider out of the road and the wagon rolls after your play: +${t.wagonMilePoints} a mile, and +${t.wagonArrival} more when it reaches the city (${t.wagonCity} miles). Defense can stop the bandits’ play as usual.`,
    ],
    [
      'Watch for',
      'More raiders step into the road every turn, more on some legs. On the Ridge the Bruiser Taunts (hit him, or Guided goes around). At the Ford the Firebrand throws torches at the wagon, and the Ogre blocks the bridge until he falls.',
    ],
  ];
}

/** The builder's notes: whether the play clears the road (the wagon rolls), and what it does to the Torch and the Ogre. */
function caravanNotes(g: Game, after: Game): { t: string; ok: boolean }[] {
  const notes: { t: string; ok: boolean }[] = [];
  const w = g.wagon;
  if (!w || w.inCity) return notes;
  const gone = (e: Enemy) => (after.enemies.find((x) => x.id === e.id)?.hp ?? 0) <= 0;
  const why = blocked(after);
  if (!why) {
    const r = rollValue(after);
    notes.push({ t: `Clears the road: the wagon rolls${r.arrives ? ' into the city' : ` to mile ${w.miles + r.miles}`}: +${r.pts}.`, ok: true });
  } else if (why === 'ford') {
    const o = ogre(g);
    const o2 = o && after.enemies.find((x) => x.id === o.id);
    notes.push({ t: `The Ogre still holds the bridge${o2 ? ` (${Math.max(0, o2.hp)} HP left)` : ''}: the wagon can’t roll.`, ok: false });
  } else if (why === 'raiders') {
    const left = raiders(after).length;
    const before = raiders(g).length;
    notes.push({
      t: `${left} raider${left === 1 ? '' : 's'} still in the road${before > left ? ` (${before - left} cleared)` : ''}: the wagon doesn’t roll, and they score ${stallPoints(after, left)}.`,
      ok: false,
    });
  }
  const o = ogre(g);
  if (o && gone(o)) notes.push({ t: 'Takes down the Ogre: the bridge is open.', ok: true });
  const f = firebrand(g);
  const f2 = f && after.enemies.find((x) => x.id === f.id);
  if (f && torchLit(f) && f2 && (f2.hp <= 0 || f2.fuse !== 1)) notes.push({ t: 'Knocks the Firebrand’s torch away: the wagon doesn’t burn.', ok: true });
  else if (f && torchLit(f))
    notes.push({
      t: `The Firebrand’s torch is lit: it hits the wagon (+${g.tuning.wagonTorchPoints}) unless a hit of ${g.tuning.wagonTorchKnock}+ lands on him.`,
      ok: false,
    });
  const c = captain(g);
  if (c && gone(c)) notes.push({ t: 'Takes down the Bandit Captain: no more whistling up raiders.', ok: true });
  return notes;
}

/** The plan's objectives: the road, the raiders, the Torch, the Ogre. */
function CaravanPlan(props: { game: Game; open: string | null; toggle: (id: string) => void }) {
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
    wagon: `The merchant’s wagon has ${t.wagonCity} miles to go to the city. After each of your plays, if no raider stands in the road and the Ogre isn’t on the bridge, it rolls ${t.wagonSpeed} mile: +${t.wagonMilePoints}. Reaching the city scores +${t.wagonArrival} more, and from then on the raiders can’t stall it. The road has four legs, one a quarter: the Open Road, the Ridge, the Ford and the City Gates.`,
    raiders: `${t.wagonStart} raiders stand in the road at tip-off, and more step in every enemy turn: ${t.wagonStepQ1}, ${t.wagonStepQ2}, ${t.wagonStepQ3} and ${t.wagonStepQ4} a turn on the four legs, up to ${t.wagonRoadCap} in the road at once, ${t.wagonRaiderHp} HP each. Each one in the road at the end of the horde’s turn scores ${t.wagonStall}${g.difficulty === 'hard' ? ` (+1 for every ${t.wagonHardStall} on Hard)` : ''}. The Bandit Captain whistles up one more every ${t.wagonWhistle} turns: take him down to stop it. On the Ridge the Bruiser Taunts: single-target hits must go to him.`,
    torch: `The Firebrand arrives at the Ford (Q3) with his torch ${t.wagonTorchLit ? 'already lit' : 'unlit'}. A lit torch is thrown at the wagon on the enemy turn: +${t.wagonTorchPoints}, and the wagon rolls back ${t.wagonTorchBack} mile; then he lights another, to throw the turn after. A hit of ${t.wagonTorchKnock} or more on him while it’s lit knocks it away (a light splash doesn’t), and he has to light another.`,
    ogre: `At halftime the Ogre steps onto the bridge at the Ford. While he stands, the wagon can’t roll however clear the road is, and he scores ${g.difficulty === 'hard' ? t.wagonHardFord : t.wagonFord} a turn for holding it. He also hits hard in the bandits’ play. Take him down and the road opens.`,
  };
  return (
    <section className="stack">
      <span className="eyebrow">Objectives</span>
      <div className="mini-grid">
        {item('wagon', '🛒', 'The wagon', g.wagon ? `mile ${g.wagon.miles}/${g.wagon.city}` : '')}
        {item('raiders', '🗡️', 'Clear the road', 'more every turn')}
        {item('torch', '🔥', 'The Torch', 'from the Ford')}
        {item('ogre', '👹', 'The Ogre', quarterOf(g.possession) >= 3 ? 'on the bridge' : 'at halftime')}
      </div>
      {props.open && text[props.open] && (
        <p className="small">
          <Rich>{text[props.open]}</Rich>
        </p>
      )}
    </section>
  );
}

/** The objectives panel: the wagon's miles, why it's stuck, and the Torch. */
function CaravanObjectives(props: { game: Game }) {
  const g = props.game;
  const w = g.wagon;
  if (!w) return null;
  const why = blocked(g);
  const f = firebrand(g);
  return (
    <div className="panel objectives">
      <div className="gate">
        <span title="The wagon's miles to the city">{w.inCity ? '🏰 City' : '🛒 Wagon'}</span>
        <div className="bar gate" role="meter" aria-valuenow={w.miles} aria-valuemin={0} aria-valuemax={w.city} aria-label="The wagon's miles to the city">
          <i style={{ width: `${(w.miles / w.city) * 100}%` }} />
        </div>
        <span className="num small">{w.inCity ? 'arrived ✓' : `mile ${w.miles}/${w.city}`}</span>
      </div>
      <div className="objline">
        <span>
          <Rich>
            {w.inCity
              ? 'The wagon is safe in the city: the raiders can’t stall it now.'
              : why === 'ford'
                ? `👹 The Ogre holds the bridge: the wagon can’t roll (+${fordPoints(g)} a turn for him)`
                : why === 'raiders'
                  ? `🗡️ ${raiders(g).length} raider${raiders(g).length === 1 ? '' : 's'} in the road: +${stallPoints(g)} a turn · clear them all and the wagon rolls`
                  : `The road is clear: the wagon rolls after your play (+${rollValue(g).pts})`}
          </Rich>
        </span>
        {!w.inCity && <span>📍 {legOf(g)[0].toUpperCase() + legOf(g).slice(1)}</span>}
        {f && !w.inCity && !f.disabled && (
          <span>
            {torchLit(f)
              ? `🔥 The torch is lit: a hit of ${g.tuning.wagonTorchKnock}+ on the Firebrand knocks it away`
              : '🔥 The Firebrand lights a torch this turn'}
          </span>
        )}
      </div>
    </div>
  );
}

/** The raiders' panel: those in the road, and the Bruiser's Taunt. */
function RaiderPanel(props: { game: Game; field: Enemy[]; stacks: (list: Enemy[]) => Enemy[][]; stack: (members: Enemy[]) => ReactNode }) {
  const { game: g, field, stacks, stack } = props;
  const list = field.filter((e) => e.kind === 'minion');
  const t = taunter(g);
  return (
    <div className="panel goblins">
      <div className="gob-head">
        <strong>🗡️ Raiders</strong>
        <span className="small muted">stand in the road: each scores {g.tuning.wagonStall} a turn, and the wagon rolls only when they’re all down</span>
      </div>
      <div className="gob-row">
        <span className="small" style={{ minWidth: 70 }}>
          In the road
        </span>
        {list.length ? stacks(list).map(stack) : <span className="small muted">none: the road is clear</span>}
      </div>
      {t && (
        <span className="small muted">
          <Rich>{`The ${t.name} Taunts: single-target hits go to him.`}</Rich>
        </span>
      )}
    </div>
  );
}

/** The board's rows: the raiders stepping in, the stall, the Ford and the Torch. */
function caravanRows(g: Game, horde: Sim['horde'] | undefined, take: (f: (x: HordeLine) => boolean) => HordeLine[]): CallRow[] {
  const rows: CallRow[] = [];
  const w = g.wagon;
  if (!w) return rows;
  const pts = (xs: HordeLine[]) => xs.reduce((s2, x) => s2 + (x.pts ?? 0), 0);
  // The wagon's roll is your points: the builder's notes and the play's projection show it, not the horde's rows.
  take((x) => x.tag.ev === 'wagon-rolls');
  const stall = take((x) => x.tag.ev === 'stalled' || isHeld(x.tag, 'objective'));
  const ford = take((x) => x.tag.ev === 'ford-hold');
  const torch = take((x) => x.tag.ev === 'torch' || isEvDisabled(x.tag, 'torch'));
  const stepIn = take((x) => x.tag.ev === 'step-in');
  if (w.inCity) return rows;
  const coming = stepIn[0]?.tag.ev === 'step-in' ? stepIn[0].tag.raiders : stepIns(g);
  if (coming)
    rows.push({
      key: 'step-in',
      label: `🗡️ ${coming} raider${coming === 1 ? ' steps' : 's step'} into the road`,
      value: 'RAIDERS',
      effect: true,
      detail: [
        ...stepIn.map((x) => x.t),
        `Every enemy turn more raiders step into the road (${g.tuning.wagonStepQ1}, ${g.tuning.wagonStepQ2}, ${g.tuning.wagonStepQ3} and ${g.tuning.wagonStepQ4} a turn on the four legs), and the Bandit Captain whistles up one more every ${g.tuning.wagonWhistle} turns while he stands. They stall the wagon at once.`,
      ],
    });
  if (stall.length || (!horde && raiders(g).length))
    rows.push({
      key: 'stall',
      label: `🗡️ Raiders → stall the wagon`,
      value: horde ? `+${pts(stall)}` : `+${stallPoints(g)}`,
      detail: [
        ...stall.map((x) => x.t),
        `Each raider in the road at the end of the horde’s turn scores ${g.tuning.wagonStall}${g.difficulty === 'hard' ? `, +1 for every ${g.tuning.wagonHardStall} on Hard` : ''}. Your defense can’t stop it; taking them down does. Sanctuary holds them back.`,
      ],
    });
  if (ford.length || (!horde && ogre(g)))
    rows.push({
      key: 'ford',
      label: '👹 Ogre → holds the bridge',
      value: horde ? `+${pts(ford)}` : `+${fordPoints(g)}`,
      detail: [
        ...ford.map((x) => x.t),
        'While the Ogre stands on the bridge the wagon can’t roll, and he scores for holding it. Take him down to open the road.',
      ],
    });
  const f = firebrand(g);
  if (torch.length || (!horde && f && !f.disabled)) {
    const thrown = horde ? torch.some((x) => x.tag.ev === 'torch' && x.tag.step === 'throws') : torchLit(f);
    const off = torch.some((x) => isEvDisabled(x.tag, 'torch'));
    rows.push({
      key: 'torch',
      label: `🔥 Firebrand → ${off ? 'Disabled' : thrown ? 'throws the Torch' : 'lights a torch'}`,
      value: thrown ? (horde ? `+${pts(torch)}` : `+${g.tuning.wagonTorchPoints}`) : off ? '—' : 'LIT',
      effect: !thrown,
      detail: [
        ...torch.map((x) => x.t),
        `The Firebrand lights a torch one turn and throws it at the wagon the next: +${g.tuning.wagonTorchPoints}, and the wagon rolls back ${g.tuning.wagonTorchBack} mile. A hit of ${g.tuning.wagonTorchKnock} or more on him while it’s lit knocks it away (a light splash doesn’t).`,
      ],
    });
  }
  return rows;
}

/** The Caravan Run's status chips on an enemy card. */
function caravanChips(g: Game, e: Enemy): { t: string; c: string }[] {
  const out: { t: string; c: string }[] = [];
  if (e.kind === 'fordOgre') out.push({ t: `🌉 Holds the bridge · +${fordPoints(g)}`, c: 'cont' });
  if (e.kind === 'shaman' && e.fuse !== undefined && !e.disabled)
    out.push(torchLit(e) ? { t: '🔥 Torch lit: throws this turn', c: 'cont' } : { t: '🔥 Lights a torch', c: 'cont' });
  if (e.kind === 'hexer' && e.fuse !== undefined && !e.disabled && g.tuning.wagonWhistle)
    out.push({ t: (e.fuse ?? 1) <= 1 ? '🏴 Whistles this turn' : `🏴 Whistles in ${e.fuse}`, c: 'cont' });
  return out;
}

const caravanScoring = (t: Tuning): [string, string][] => [
  [
    `+${t.wagonStall} a turn for each raider in the road`,
    'Raiders standing in the road at the end of the horde’s turn stall the wagon. Take them all down and the wagon rolls instead.',
  ],
  [`+${t.wagonFord} a turn while the Ogre holds the bridge`, 'From halftime the Ogre blocks the Ford: the wagon can’t roll until he falls.'],
  [
    `+${t.wagonTorchPoints} for the Torch`,
    `The Firebrand lights a torch, then throws it the next turn: the wagon rolls back ${t.wagonTorchBack} mile. A hit of ${t.wagonTorchKnock}+ on him knocks it away.`,
  ],
];

export const caravanUI: EncounterUI = {
  tile: { icon: '🛒', name: 'The Caravan Run', line: 'Get the wagon to the city' },
  guide: {
    name: 'The Caravan Run',
    text: 'The first encounter after Practice: an escort. The merchant’s wagon has a road to travel, and it rolls a mile after each of your plays (+2) if no raider stands in the road; reaching the city scores more. More raiders step into the road every enemy turn, and each in the road scores 1 a turn. The road has four legs: the Open Road (the Bandit Captain whistles up raiders, and his Axe Thrower strikes), the Ridge (the Bruiser Taunts), the Ford (the Firebrand throws torches at the wagon, and the Ogre blocks the bridge until he falls) and the City Gates (the Crossbowman has Dodge).',
  },
  pick: {
    blurb: 'An escort: clear the raiders out of the road and roll the merchant’s wagon to the city.',
    boss: () => (
      <>
        Boss: 👹 <strong>the Ogre at the Ford</strong>, who blocks the bridge from halftime · raiders every turn
      </>
    ),
    rules: () => (
      <Rich>
        After each of your plays, if no raider stands in the road, the wagon rolls a mile and you score. More raiders step in every turn, and each one in the
        road scores for the horde. The Bandit Captain whistles up more; the Bruiser Taunts; the Firebrand throws torches that set the wagon back; and from
        halftime the Ogre holds the bridge, so nothing rolls until he falls.
      </Rich>
    ),
    horde: () => (
      <>
        🗡️ {DEFAULT_TUNING.wagonStart} raiders in the road, more every turn · 🛒 the wagon has {DEFAULT_TUNING.wagonCity} miles to go
      </>
    ),
  },
  firsts: [
    {
      id: 'wagon-rolls',
      title: '🛒 The wagon rolls',
      when: (g) => (g.wagon?.rolls ?? 0) > 0,
      text: (g) => `The road was clear after your play, so the wagon rolled a mile: +${g.tuning.wagonMilePoints}. Keep it clear and it keeps rolling.`,
    },
    {
      id: 'taunt-enemy',
      title: '🪨 The Bruiser Taunts',
      when: (g) => !!taunter(g),
      text: () =>
        'Single-target hits must go to him while he stands. Take him down, or use Guided to aim past him. Splash and area moves reach the raiders anyway.',
    },
    {
      id: 'torch',
      title: '🔥 A lit torch',
      when: (g) => !!firebrand(g) && torchLit(firebrand(g)),
      text: (g) =>
        `The Firebrand throws it at the wagon this enemy turn (+${g.tuning.wagonTorchPoints}, and it rolls back) unless a hit of ${g.tuning.wagonTorchKnock} or more lands on him first.`,
    },
    {
      id: 'ford',
      title: '👹 The Ogre at the Ford',
      when: (g) => !!ogre(g),
      text: () => 'He holds the bridge: the wagon can’t roll while he stands, however clear the road. He has a lot of HP; take him down to open the road.',
    },
  ],
  scouting: caravanScouting,
  Plan: CaravanPlan,
  arrives: (g, e) => (e.kind === 'cutthroat' && g.tuning.wagonAxeP > 1 && g.possession < g.tuning.wagonAxeP - 1 ? `P${g.tuning.wagonAxeP}` : undefined),
  Objectives: CaravanObjectives,
  builderNotes: caravanNotes,
  callRows: caravanRows,
  playPoints: (frames) => frames.reduce((n, f) => n + (f.tag.ev === 'wagon-rolls' ? (f.pts ?? 0) : 0), 0),
  objectiveRow: () => ({ label: '', detail: [], hidden: true }),
  help: {
    label: 'The road',
    text: 'The wagon’s miles to the city. It rolls after your play when no raider stands in the road and the Ogre isn’t on the bridge.',
  },
  turnoverRule: 'When your finisher is evaded (the Crossbowman has Dodge), the horde scores on the fast break.',
  scoringRules: caravanScoring,
  chips: caravanChips,
  MinionPanel: RaiderPanel,
  minionCount: (t) => `${t.wagonStart} at tip-off, then ${t.wagonStepQ1} to ${Math.max(t.wagonStepQ2, t.wagonStepQ3, t.wagonStepQ4)} more every turn`,
  objectivesLabel: 'Objectives (the horde: the stall)',
  boxRows: (g) => [
    ['Stall', g.wagon?.stallPts ?? 0],
    ['Ford', g.wagon?.fordPts ?? 0],
    ['Torch', g.wagon?.torchPts ?? 0],
  ],
  halftime: (g) =>
    g.wagon &&
    (g.wagon.inCity
      ? ' The wagon is already in the city.'
      : ` The wagon is at mile ${g.wagon.miles} of ${g.wagon.city}. The Ogre steps onto the bridge at the Ford: nothing rolls until he falls.`),
  headline: (g, won) =>
    g.wagon?.inCity
      ? won
        ? 'The wagon reaches the city, and the heroes win.'
        : 'The wagon made it, but the bandits won the day.'
      : won
        ? 'The heroes win, but the wagon never made it.'
        : undefined,
  logLines: (g) =>
    g.wagon
      ? [
          `Caravan: mile ${g.wagon.miles}/${g.wagon.city}${g.wagon.inCity ? `, in the city at P${(g.wagon.cityAt ?? 0) + 1}` : ''} · rolls ${g.wagon.rolls} · torches ${g.wagon.torches}${g.wagon.ogreDownAt !== undefined ? ` · Ogre down at P${g.wagon.ogreDownAt + 1}` : ''}`,
        ]
      : [],
  tuning: [
    { k: 'wagonCity', label: 'Miles to the city', step: 1 },
    { k: 'wagonMilePoints', label: 'Points a mile', step: 1 },
    { k: 'wagonArrival', label: 'City bonus', step: 1 },
    { k: 'wagonStall', label: 'Stall per raider', step: 1 },
    { k: 'wagonFord', label: 'Ford hold', step: 1 },
    { k: 'wagonRaiderHp', label: 'Raider HP', step: 1 },
    { k: 'wagonRoadCap', label: 'Raiders the road holds', step: 1 },
    { k: 'wagonTorchPoints', label: 'Torch points', step: 1 },
    { k: 'wagonWhistle', label: 'Whistle every', step: 1 },
    { k: 'wagonAxeP', label: 'Axe Thrower arrives on P', step: 1 },
    { k: 'wagonTorchKnock', label: 'Hit that knocks the torch away', step: 1 },
  ],
  rules: {
    armor: 'the Bruiser has 1',
    dodge: 'the Crossbowman',
    defenses: 'On the Caravan Run: the Bruiser’s Taunt (single-target hits must go to him, unless Guided).',
    unstoppable: 'the raiders’ stall, the Ogre’s hold on the bridge and the Torch',
    objective: 'the stall on the Caravan Run',
    hard: 'on the Caravan Run, every 3 raiders in the road score 1 more, and the Ogre’s hold scores 6 a turn instead of 5',
  },
};
