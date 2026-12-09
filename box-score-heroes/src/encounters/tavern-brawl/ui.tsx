/** The Tavern Brawl on screen: the floor and its items, the board's rows, the plan's objectives, the scouting report and the builder's notes. */
import type { ReactNode } from 'react';
import { CLASS_INFO, CLASSES } from '../../content';
import { DEFAULT_TUNING, type Enemy, type Game, type Tuning } from '../../engine';
import { Rich } from '../../terms';
import { isEvDisabled, isHeld, type CallRow, type HordeLine } from '../../board';
import type { Sim } from '../../build';
import type { EncounterUI } from '../ui';
import { ITEMS, balladDue, brawlOver, brawlers, damagesPoints, eyer, grog, itemDoes, itemFor, itemName, lute, stepIns, throwPoints } from './rules';
import type { ItemId } from './state';

/** The plan screen's scouting report. */
function brawlScouting(g: Game): [string, string][] {
  const t = g.tuning;
  return [
    [
      'How they score',
      `Every brawler standing breaks something: ${t.brawlDamages} a turn each (the damages). Brick swings at your most hurt hero: ${g.difficulty === 'hard' && t.hardHitPoints ? t.hardHitPoints : t.hordeHitPoints} for a hit, 4 for a takedown, +${t.brawlBrickGrab} if he grabbed an item.`,
    ],
    [
      'How you score',
      'Buckets and takedowns, as always. The items on the floor are free: your finisher grabs one with every play, at no touch. Each is a keyword (Crit, Pierce, Armor, Disabled, Exposed), so learn the item and you learn the rule.',
    ],
    [
      'Watch for',
      'The item Brick has his eye on: use it first or he swings with it. The Arm-Wrestler’s Armor in Q2 (bring the Poker). At halftime Grog the Bouncer throws your finisher out the door unless your defense stops it.',
    ],
  ];
}

/** When an item first lies on the floor, in words. */
const when = (p: number) => (p <= 1 ? 'from tip-off' : `P${p}`);

/** The builder's notes: the item your finisher grabs, Brick's eye, the Ballad, Grog. */
function brawlNotes(g: Game, after: Game, _primary: string | undefined, ctx: { fin: boolean }): { t: string; ok: boolean }[] {
  const notes: { t: string; ok: boolean }[] = [];
  const b = g.brawl;
  const a = after.brawl;
  if (!b || !a) return notes;
  const used = b.floor.find((i) => !a.floor.includes(i));
  if (used && ctx.fin)
    notes.push({
      t: `Your finisher grabs the ${itemName(used)}: ${itemDoes(g, used)}.${b.eyed === used && eyer(g) ? ` ${eyer(g)!.name} doesn’t get it.` : ''}`,
      ok: true,
    });
  else if (b.floor.length && !ctx.fin) notes.push({ t: 'No finisher yet: the item waits for the shot.', ok: false });
  const ey = eyer(g);
  if (b.eyed && ey && a.floor.includes(b.eyed) && (after.enemies.find((e) => e.id === ey.id)?.hp ?? 0) > 0)
    notes.push({ t: `${ey.name} grabs the ${itemName(b.eyed)} on his turn: his swing +${g.tuning.brawlBrickGrab}.`, ok: false });
  const l = lute(g);
  const la = l && after.enemies.find((e) => e.id === l.id);
  if (l && balladDue(l))
    notes.push(
      la && (la.hp <= 0 || la.fuse !== 1 || la.disabled)
        ? { t: 'Breaks off Lute’s Ballad.', ok: true }
        : { t: `Lute plays the Ballad this turn (every strike +${g.tuning.brawlBalladBonus}, brawlers break double) unless he’s hit or Disabled.`, ok: false },
    );
  const o = grog(g);
  const oa = o && after.enemies.find((e) => e.id === o.id);
  if (o && oa && oa.hp <= 0) notes.push({ t: 'Takes Grog down: no more brawlers stagger in, and no more throws.', ok: true });
  const left = brawlers(after).length;
  if (left) notes.push({ t: `${left} brawler${left === 1 ? '' : 's'} left standing: +${damagesPoints(after, left)} in damages.`, ok: false });
  return notes;
}

/** The plan's objectives: the floor, the brawlers, Brick, the Ballad, Grog. */
function BrawlPlan(props: { game: Game; open: string | null; toggle: (id: string) => void }) {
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
    items: `Items lie on the floor (at most ${t.brawlFloor}). With every play your finisher grabs one, at no touch: tap an item on the floor to choose which (by default, the one most useful to this shot; take the one Brick has his eye on to keep it from him). Each is one of the game’s keywords: 🪑 Chair, Crit · 🍺 Mug, heals ${t.brawlMugHeal} · 🔩 Poker (${when(t.brawlPokerP)}), Pierce · 🛡️ Pot lid (${when(t.brawlLidP)}), Armor +${t.brawlLidArmor} on the hero the horde aims at · 🍾 Bottle (${when(t.brawlBottleP)}), Disabled · 🧶 Rug (${when(t.brawlRugP)}), every enemy Exposed. The brawl knocks one loose every enemy turn.`,
    brawlers: `${t.brawlStart} drunken brawlers at tip-off, and ${t.brawlStep} more stagger in every enemy turn, up to ${t.brawlCap} at once, ${t.brawlerHp} HP each. Each one standing at the end of the horde’s turn breaks something: ${t.brawlDamages}${g.difficulty === 'hard' ? ` (+1 for every ${t.brawlHardDamages} on Hard)` : ''}. They stop coming when Grog falls.`,
    brick: `Brick, the rival Fighter, leads Haymaker: a swing at your most hurt hero. Each turn he eyes an item on the floor; if it’s still there on his turn, he grabs it and swings with it (+${t.brawlBrickGrab}). The Pickpocket (Dodge) joins on P${t.brawlPickpocketP}; the Arm-Wrestler (Armor ${t.brawlWrestlerArmor}) and Knives in Q2.`,
    ballad: `Lute, the rival Bard, arrives in Q3. He strikes up the Ballad on one turn and plays it the next: every rival’s strike +${t.brawlBalladBonus}, and every brawler breaks ${t.brawlBalladBreaks}. Any damage on him, or a Disable (the Bottle), breaks it off.`,
    grog: `At halftime Grog the Bouncer wades in and leads Throw Out: he grabs the hero who finished your last play and throws them out the door. They sit out your next possession and the horde scores ${throwPoints(g)}. It’s the called play: heroes off the ball can stop it, and Armor on that hero (the Pot lid) adds to the stop. Take him down and no more brawlers come.`,
  };
  return (
    <section className="stack">
      <span className="eyebrow">Objectives</span>
      <div className="mini-grid">
        {item('items', '🪑', 'Grab the items', 'free, every play')}
        {item('brawlers', '🍻', 'The damages', 'more every turn')}
        {item('brick', '🥊', 'Brick', 'eyes an item')}
        {item('ballad', '🎻', 'The Ballad', 'from Q3')}
        {item('grog', '🦍', 'The Bouncer', 'at halftime')}
      </div>
      {props.open && text[props.open] && (
        <p className="small">
          <Rich>{text[props.open]}</Rich>
        </p>
      )}
    </section>
  );
}

/** The floor: the items lying around (tap one to choose what your finisher grabs), the damages and who's outside. */
function BrawlObjectives(props: { game: Game; setGame?: (g: Game) => void }) {
  const g = props.game;
  const b = g.brawl;
  if (!b) return null;
  const grabbing = itemFor(g);
  const choose = (i: ItemId) => {
    if (!props.setGame) return;
    const next = structuredClone(g);
    next.brawl!.pick = grabbing === i ? 'none' : i;
    props.setGame(next);
  };
  const outside = CLASSES.filter((c) => g.heroes[c].outside);
  const l = lute(g);
  return (
    <div className="panel objectives">
      <div className="objline" style={{ flexWrap: 'wrap', gap: 6 }}>
        <span className="small muted">{b.floor.length ? (props.setGame ? 'The floor · tap an item to grab it:' : 'The floor:') : 'The floor is bare.'}</span>
        {b.floor.map((i) => (
          <button
            key={i}
            className={`btn small ${grabbing === i ? 'primary' : ''}`}
            data-item={i}
            disabled={!props.setGame}
            aria-pressed={grabbing === i}
            title={itemDoes(g, i)}
            onClick={() => choose(i)}
          >
            {ITEMS[i].icon} {ITEMS[i].name} · {ITEMS[i].short}
            {b.eyed === i && eyer(g) ? ' 👀' : ''}
          </button>
        ))}
      </div>
      <div className="objline">
        {props.setGame && (
          <span>
            <Rich>
              {grabbing
                ? `✋ Your finisher grabs the ${itemName(grabbing)}: ${itemDoes(g, grabbing)}`
                : b.floor.length
                  ? '✋ Your finisher grabs nothing this time'
                  : ''}
            </Rich>
          </span>
        )}
        {b.eyed && eyer(g) && b.floor.includes(b.eyed) && (
          <span>{`👀 ${eyer(g)!.name} eyes the ${itemName(b.eyed)}: he swings with it (+${g.tuning.brawlBrickGrab}) unless you use it first`}</span>
        )}
        <span>{`🍻 Damages so far: ${b.damagesPts} · ${brawlers(g).length} brawler${brawlers(g).length === 1 ? '' : 's'} standing: +${damagesPoints(g)} a turn`}</span>
        {l && balladDue(l) && <span>🎻 Lute plays the Ballad this turn unless he’s hit or Disabled</span>}
        {outside.map((c) => (
          <span key={c}>{`🚪 The ${CLASS_INFO[c].name} was thrown out: back next possession`}</span>
        ))}
        {brawlOver(g) && <span>🦍 Grog is down: no more brawlers or items</span>}
      </div>
    </div>
  );
}

/** The brawlers' panel. */
function BrawlerPanel(props: { game: Game; field: Enemy[]; stacks: (list: Enemy[]) => Enemy[][]; stack: (members: Enemy[]) => ReactNode }) {
  const { game: g, field, stacks, stack } = props;
  const list = field.filter((e) => e.kind === 'minion');
  return (
    <div className="panel goblins">
      <div className="gob-head">
        <strong>🍻 Brawlers</strong>
        <span className="small muted">each breaks something every turn: +{g.tuning.brawlDamages} to the horde</span>
      </div>
      <div className="gob-row">
        <span className="small" style={{ minWidth: 70 }}>
          Brawling
        </span>
        {list.length ? stacks(list).map(stack) : <span className="small muted">none standing</span>}
      </div>
    </div>
  );
}

/** The board's rows: brawlers staggering in, the damages, the Ballad, the floor. */
function brawlRows(g: Game, horde: Sim['horde'] | undefined, take: (f: (x: HordeLine) => boolean) => HordeLine[]): CallRow[] {
  const rows: CallRow[] = [];
  if (!g.brawl) return rows;
  const pts = (xs: HordeLine[]) => xs.reduce((s2, x) => s2 + (x.pts ?? 0), 0);
  const stepIn = take((x) => x.tag.ev === 'brawl-in');
  const dmg = take((x) => x.tag.ev === 'damages' || isHeld(x.tag, 'objective'));
  const ballad = take((x) => x.tag.ev === 'ballad' || isEvDisabled(x.tag, 'ballad'));
  const floor = take((x) => x.tag.ev === 'item-drop');
  const coming = stepIn[0]?.tag.ev === 'brawl-in' ? stepIn[0].tag.brawlers : stepIns(g);
  if (coming)
    rows.push({
      key: 'brawl-in',
      label: `🍻 ${coming} brawler${coming === 1 ? ' staggers' : 's stagger'} in`,
      value: 'BRAWLERS',
      effect: true,
      detail: [
        ...stepIn.map((x) => x.t),
        `Every enemy turn ${g.tuning.brawlStep} more brawlers join in, up to ${g.tuning.brawlCap} at once, until Grog falls. They break things at once.`,
      ],
    });
  if (dmg.length || (!horde && brawlers(g).length))
    rows.push({
      key: 'damages',
      label: '🍻 Brawlers → the damages',
      value: horde ? `+${pts(dmg)}` : `+${damagesPoints(g)}`,
      detail: [
        ...dmg.map((x) => x.t),
        `Each brawler standing at the end of the horde’s turn breaks something: ${g.tuning.brawlDamages}${g.difficulty === 'hard' ? `, +1 for every ${g.tuning.brawlHardDamages} on Hard` : ''} (twice as much under the Ballad). Your defense can’t stop it; taking them down does.`,
      ],
    });
  const l = lute(g);
  if (ballad.length || (!horde && l)) {
    const plays = horde ? ballad.some((x) => x.tag.ev === 'ballad' && x.tag.step === 'plays') : balladDue(l);
    const off = ballad.some((x) => isEvDisabled(x.tag, 'ballad'));
    rows.push({
      key: 'ballad',
      label: `🎻 Lute → ${off ? 'Disabled' : plays ? 'plays the Ballad' : 'strikes up the Ballad'}`,
      value: off ? '—' : plays ? 'BALLAD' : 'NEXT TURN',
      effect: true,
      detail: [
        ...ballad.map((x) => x.t),
        `When the Ballad plays, every rival’s strike is +${g.tuning.brawlBalladBonus} and every brawler breaks ${g.tuning.brawlBalladBreaks}. Any hit on Lute while he’s about to play, or a Disable, breaks it off.`,
      ],
    });
  }
  const ey = eyer(g);
  const b = g.brawl;
  if (ey && b.eyed && b.floor.includes(b.eyed))
    rows.push({
      key: 'eye',
      label: `👀 ${ey.name} eyes the ${itemName(b.eyed)}`,
      value: `+${g.tuning.brawlBrickGrab}`,
      effect: true,
      detail: [
        `If the ${itemName(b.eyed)} is still on the floor on his turn, ${ey.name} grabs it and swings with it: +${g.tuning.brawlBrickGrab} on his strike. Tap it on the floor so your finisher uses it first, or take him down.`,
      ],
    });
  if (floor.length)
    rows.push({
      key: 'floor',
      label: '🪑 The brawl knocks an item loose',
      value: 'ITEMS',
      effect: true,
      detail: floor.map((x) => x.t),
    });
  return rows;
}

/** The Tavern Brawl's status chips on an enemy card. */
function brawlChips(g: Game, e: Enemy): { t: string; c: string }[] {
  const out: { t: string; c: string }[] = [];
  const b = g.brawl;
  if (b?.eyed && b.eyer === e.id && b.floor.includes(b.eyed) && !e.disabled) out.push({ t: `👀 Eyes the ${ITEMS[b.eyed].name}`, c: 'cont' });
  if (e.kind === 'shaman' && !e.disabled && e.fuse !== undefined)
    out.push(balladDue(e) ? { t: '🎻 Ballad: plays this turn', c: 'cont' } : { t: '🎻 Strikes up the Ballad', c: 'cont' });
  if (e.kind === 'bouncer') out.push({ t: `🚪 Throw Out · +${throwPoints(g)}`, c: 'cont' });
  return out;
}

const brawlScoring = (t: Tuning): [string, string][] => [
  [
    `+${t.brawlDamages} a turn for each brawler standing`,
    'The damages: each brawler breaks something at the end of the horde’s turn. Take them down to stop it.',
  ],
  [`+${t.brawlBrickGrab} on Brick’s swing`, 'When he grabs the item he had his eye on. Use it first and he swings bare-handed.'],
  [
    `+${t.brawlThrowPoints} for a Throw Out`,
    'From halftime Grog throws the hero who finished your last play out the door: they sit out a possession. Your defense can stop it.',
  ],
  [
    `The Ballad`,
    `Every rival’s strike +${t.brawlBalladBonus} and every brawler breaks ${t.brawlBalladBreaks}, unless Lute is hit or Disabled the turn before.`,
  ],
];

export const brawlUI: EncounterUI = {
  tile: { icon: '🍺', name: 'The Tavern Brawl', line: 'Grab a chair' },
  guide: {
    name: 'The Tavern Brawl',
    text: 'An entry encounter after the Caravan Run, and a tour of the game’s keywords. A rival party starts a fight at the Prancing Griffin, and items lie all over the floor: with every play your finisher grabs one for free (tap one on the floor to choose). Each is a keyword: the 🪑 Chair is Crit, the 🍺 Mug heals, the 🍾 Bottle Disables, the 🔩 Poker Pierces (for the Arm-Wrestler’s Armor, Q2), the 🛡️ Pot lid is Armor on the hero the horde aims at (it raises the stop, from halftime), the 🧶 Rug Exposes every enemy (late Q3). Three are on the floor at tip-off, and it holds four. Brick, the rival Fighter, eyes an item each turn and swings with it if you leave it: take the item you need, or the one he wants. Drunken brawlers break the furniture (1 a turn each). At halftime Grog the Bouncer throws your last finisher out the door for a possession, unless your defense stops it; take him down and no more brawlers come.',
  },
  pick: {
    blurb: 'A bar fight: grab the items off the floor (each one a keyword) before the rival Fighter does.',
    boss: () => (
      <>
        Boss: 🦍 <strong>Grog the Bouncer</strong>, who throws heroes out from halftime · brawlers every turn
      </>
    ),
    rules: () => (
      <Rich>
        Your finisher grabs an item off the floor with every play: the Chair is Crit, the Mug heals, the Poker Pierces, the Pot lid is Armor, the Bottle
        Disables, the Rug Exposes. Brick eyes one each turn and swings with it if you leave it. Brawlers break the furniture every turn. From halftime the
        Bouncer throws your last finisher out the door unless your defense stops him.
      </Rich>
    ),
    horde: () => <>🍻 {DEFAULT_TUNING.brawlStart} brawlers at tip-off, more every turn · 🪑 items on the floor</>,
  },
  firsts: [
    {
      id: 'brawl-items',
      title: '🪑 Grab an item',
      when: (g) => !!g.brawl && g.possession === 0,
      text: () =>
        'Your finisher grabs an item off the floor with every play, at no touch. Tap one on the floor to choose. By default it takes the one most useful to this shot. Brick has his eye on one (👀): take it first and he can’t swing with it.',
    },
    {
      id: 'brawl-armor',
      title: '💪 Armor',
      when: (g) => !!g.brawl && g.enemies.some((e) => e.kind === 'ogre' && e.arrived && e.hp > 0),
      text: (g) =>
        `The Arm-Wrestler has Armor ${g.tuning.brawlWrestlerArmor}: every hit on him deals ${g.tuning.brawlWrestlerArmor} less. The 🔩 Poker makes your finisher’s hits Pierce, which ignores Armor.`,
    },
    {
      id: 'brawl-grog',
      title: '🦍 Throw Out',
      when: (g) => !!grog(g),
      text: (g) =>
        `Grog throws the hero who finished your last play out the door: they sit out your next possession (+${throwPoints(g)}). It’s the called play, so heroes off the ball can stop it, and the 🛡️ Pot lid’s Armor on that hero adds to the stop. Or finish with someone else.`,
    },
    {
      id: 'brawl-ballad',
      title: '🎻 The Ballad',
      when: (g) => balladDue(lute(g)),
      text: () => 'Lute plays the Ballad this enemy turn unless he’s hit or Disabled first. The 🍾 Bottle Disables your finisher’s target.',
    },
  ],
  scouting: brawlScouting,
  Plan: BrawlPlan,
  arrives: (g, e) =>
    e.kind === 'cutthroat' && g.tuning.brawlPickpocketP > 1 && g.possession < g.tuning.brawlPickpocketP - 1 ? `P${g.tuning.brawlPickpocketP}` : undefined,
  Objectives: BrawlObjectives,
  builderNotes: brawlNotes,
  playExtras: (g, after) => {
    const grab = after.brawl?.grab;
    if (!grab || g.brawl?.grab) return [];
    return [`${ITEMS[grab.item].icon} the ${CLASS_INFO[grab.cls].name} uses the ${ITEMS[grab.item].name}: ${grab.what}`];
  },
  callRows: brawlRows,
  objectiveRow: () => ({ label: '', detail: [], hidden: true }),
  help: {
    label: 'The floor',
    text: 'The items lying around. Your finisher grabs one with every play (tap one to choose). 👀 marks the one Brick will grab if you leave it.',
  },
  turnoverRule: 'When your finisher is evaded (the Pickpocket has Dodge), the horde scores on the fast break.',
  scoringRules: brawlScoring,
  chips: brawlChips,
  MinionPanel: BrawlerPanel,
  minionCount: (t) => `${t.brawlStart} at tip-off, then ${t.brawlStep} more every turn`,
  objectivesLabel: 'Objectives (the horde: the damages)',
  boxRows: (g) => [
    ['Damages', g.brawl?.damagesPts ?? 0],
    ['Throw Out', g.brawl?.throwPts ?? 0],
  ],
  halftime: (g) =>
    g.brawl &&
    ` Grog the Bouncer wades in: from now on he throws the hero who finished your last play out the door, unless your defense stops it. The 🛡️ Pot lid is on the floor.`,
  headline: (g, won) => (g.brawl && won ? (brawlOver(g) ? 'The heroes win the brawl, and the Bouncer is out cold.' : 'The heroes win the brawl.') : undefined),
  logLines: (g) => {
    const b = g.brawl;
    if (!b) return [];
    const used = (Object.entries(b.used) as [ItemId, number][]).map(([i, n]) => `${ITEMS[i].name} ${n}`).join(', ');
    return [
      `Brawl: items used ${used || 'none'} · Brick grabbed ${b.brickGot} · damages ${b.damagesPts} · thrown out ${b.thrown} of ${b.throws}${b.grogDownAt !== undefined ? ` · Grog down at P${b.grogDownAt + 1}` : ''}`,
    ];
  },
  tuning: [
    { k: 'brawlDamages', label: 'Damages per brawler', step: 1 },
    { k: 'brawlStep', label: 'Brawlers a turn', step: 1 },
    { k: 'brawlCap', label: 'Brawlers at most', step: 1 },
    { k: 'brawlerHp', label: 'Brawler HP', step: 1 },
    { k: 'brawlBrickGrab', label: 'Brick’s item bonus', step: 1 },
    { k: 'brawlHordeGrabs', label: 'Brick grabs items (1/0)', step: 1 },
    { k: 'brawlThrowPoints', label: 'Throw Out points', step: 1 },
    { k: 'brawlMugHeal', label: 'Mug heal', step: 1 },
    { k: 'brawlLidArmor', label: 'Pot lid Armor', step: 1 },
    { k: 'brawlWrestlerArmor', label: 'Arm-Wrestler Armor', step: 1 },
    { k: 'brawlBalladBonus', label: 'Ballad strike bonus', step: 1 },
  ],
  rules: {
    armor: 'the Arm-Wrestler has 3 and Grog 1',
    dodge: 'the Pickpocket',
    defenses: 'In the Tavern Brawl: the Arm-Wrestler’s Armor 3 (the Poker Pierces it).',
    unstoppable: 'the brawlers’ damages',
    objective: 'the damages in the Tavern Brawl',
    hard: 'in the Tavern Brawl, every 3 brawlers break 1 more, and a Throw Out scores 5 instead of 4',
  },
};
