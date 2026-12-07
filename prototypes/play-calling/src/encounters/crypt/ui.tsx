/** The Crypt on screen: the ritual's board row and rows, the objectives, the ritual panel, the plan's objective tiles, the scouting report, the builder's notes and the rest. */
import type { ReactNode } from 'react';
import { DEFAULT_TUNING, onField, type Enemy, type Game, type Tuning } from '../../engine';
import { enemyInfo } from '../../content';
import { onKind } from '../../firsts';
import { Rich } from '../../terms';
import { DestroyLine } from '../../blocks';
import { heroHit, isBolt, isHeld, isWail, type CallRow, type HordeLine } from '../../board';
import type { Sim } from '../../App';
import type { EncounterUI } from '../ui';
import { deadLooseRule, deadPoints, graveForecast, phylactery, piles, ritualPoints, wardCount, warded, wight } from './rules';

const openGraveCount = (g: Game) => g.enemies.filter((e) => e.kind === 'grave' && e.hp > 0).length;

/** The builder's notes: Blessed finishers, and (only with the Restless Dead setting on) which kills leave bone piles. */
function cryptNotes(g: Game, after: Game, primary: string | undefined, ctx: { fin: boolean; guided: boolean }) {
  void primary;
  const notes: { t: string; ok: boolean }[] = [];
  if (ctx.fin && ctx.guided) notes.push({ t: 'Blessed (Guide): the finisher’s damage is holy.', ok: true });
  const crumbled = piles(after).length - piles(g).length;
  const destroyed = after.enemies.filter((e) => e.undead !== undefined && e.down && !e.pile && !g.enemies.find((x) => x.id === e.id)?.down).length;
  if (destroyed > 0 && g.tuning.restless === 1) notes.push({ t: `Destroys ${destroyed} of the dead for good.`, ok: true });
  const wounded = after.enemies.filter((e) => e.kind === 'goblin' && e.arrived && e.hp > 0 && e.hp < e.maxHp).length;
  if (g.tuning.reknit && wounded > 0)
    notes.push({
      t: `${wounded} skeleton${wounded > 1 ? 's' : ''} wounded but standing: ${wounded > 1 ? 'they reknit' : 'it reknits'} to full at the end of the turn.`,
      ok: false,
    });
  if (crumbled > 0)
    notes.push({
      t: `${crumbled} weapon kill${crumbled > 1 ? 's leave bone piles' : ' leaves a bone pile'}: ${crumbled > 1 ? 'they rise' : 'it rises'} next possession. Fire or a Blessed finisher (Guide passed to it) ends them.`,
      ok: false,
    });
  return notes;
}

/** The ritual at a glance: its clock to halftime, the Wight's bounty, the graves, the ward and the phylactery. */
function CryptObjectives(props: { game: Game }) {
  const g = props.game;
  const graves = g.enemies.filter((e) => e.kind === 'grave');
  const open = graves.filter((e) => e.hp > 0).length;
  return (
    <div className="panel objectives">
      <div className="gate">
        <span title="The Necromancer's ritual to become the Lich">🕯 Ritual</span>
        <div
          className="bar ritual"
          role="meter"
          aria-valuenow={Math.min(g.possession, 6)}
          aria-valuemin={0}
          aria-valuemax={6}
          aria-label="Ritual: possessions to halftime"
        >
          <i style={{ width: `${g.crypt!.ritual.phase === 'ritual' ? (Math.min(g.possession, 6) / 6) * 100 : 100}%` }} />
        </div>
        <span className="num small">
          {g.crypt!.ritual.phase === 'ritual' ? `${Math.max(0, 6 - g.possession)} to halftime` : g.crypt!.ritual.phase === 'broken' ? 'broken ✓' : 'the Lich'}
        </span>
      </div>
      <div className="objline">
        <span>
          🎯 Wight bounty:{' '}
          {g.crypt?.bounty === 'open'
            ? g.possession <= 2
              ? `open until Q1 ends (+${g.tuning.bountyPoints})`
              : 'open'
            : g.crypt?.bounty === 'won'
              ? 'won ✓'
              : 'expired'}
        </span>
        <span>🪦 Graves: {open ? `${open} open` : 'all consecrated ✓'}</span>
        {g.crypt!.ritual.phase === 'ritual' && (
          <span>
            <Rich>{`🛡 Necromancer ${warded(g) ? `warded (${wardCount(g)} skeletons)` : 'open: no ward'}`}</Rich>
          </span>
        )}
        {phylactery(g) ? <span>⚱️ Phylactery {phylactery(g)!.hp} HP</span> : <span>⚱️ Phylactery broken ✓</span>}
        <DestroyLine game={g} />
      </div>
    </div>
  );
}

/** The board's Ritual row in place of the ram's: what it scores, the ward, and the clock. It goes once the ritual is over. */
function ritualRow(g: Game, horde: Sim['horde'] | undefined, ramLines: HordeLine[]) {
  const pts = (ls: HordeLine[]) => ls.reduce((s, x) => s + (x.pts ?? 0), 0);
  const detail: string[] = [];
  if (g.crypt!.ritual.phase !== 'ritual')
    detail.push(g.crypt!.ritual.phase === 'broken' ? 'The ritual is broken: it scores nothing more.' : 'The ritual is done: the Lich has risen.');
  else {
    const scored = pts(ramLines.filter((x) => x.tag.ev === 'ritual'));
    detail.push(
      `The ritual scores ${horde ? scored : ritualPoints(g)} this turn (${g.tuning.ritualClock}${g.difficulty === 'hard' && g.tuning.hardClock ? `, ${g.tuning.hardClock} more on Hard` : ''}${wight(g) ? `, and ${g.tuning.vigor} more for the Wight's Unholy Vigor` : ''}), every turn until halftime.`,
    );
    detail.push(
      warded(g)
        ? `The Necromancer is warded: ${wardCount(g)} skeletons stand (he opens below ${g.tuning.wardMin}). Fire clears several at once; the Shambling Mass eats one a turn.`
        : `The Necromancer is open: fewer than ${g.tuning.wardMin} skeletons guard him. Take him down to break the ritual (+${g.tuning.necroBounty}).`,
    );
    detail.push(`${Math.max(0, 6 - g.possession)} possession${6 - g.possession === 1 ? '' : 's'} to halftime, when a standing Necromancer becomes the Lich.`);
  }
  return { label: '🕯 Ritual', detail, hidden: g.crypt!.ritual.phase !== 'ritual' && !ramLines.length };
}

/** The board's rows after the called play: the Wight's Raise Dead, the Shambling Mass, the graves, the loose dead, the Death Bolt and the Wail. */
function cryptLaterRows(g: Game, horde: Sim['horde'] | undefined, take: (f: (x: HordeLine) => boolean) => HordeLine[]): CallRow[] {
  const rows: CallRow[] = [];
  const pts = (ls: HordeLine[]) => ls.reduce((s, x) => s + (x.pts ?? 0), 0);
  const val = (ls: HordeLine[]) => (horde ? `+${pts(ls)}` : undefined);
  const name = (id?: string) => g.enemies.find((e) => e.id === id)?.name.replace('Goblin ', '') ?? 'The horde';
  // The Crypt: the Wight's cast and the Lich's Death Bolt.
  const w = onField(g).find((e) => e.wight);
  if (w) {
    const ls = take((x) => x.actor === w.id && x.tag.ev === 'raise-dead');
    const cast = horde ? (ls.length ? 'raise' : null) : piles(g).length ? 'raise' : null;
    if (w.disabled) rows.push({ key: 'wight', label: `${w.name} is Disabled`, value: '—', detail: ['No cast and no Unholy Vigor this turn.'] });
    else if (cast)
      rows.push({
        key: 'wight',
        label: `${w.name} →`,
        value: 'RAISE DEAD',
        effect: true,
        detail: [
          'Raise Dead: every bone pile rises now, at the HP it had before it crumbled.',
          'Disable the Wight or take it down to stop it; it also adds 1 to the ritual each turn.',
        ],
      });
  }
  // The Shambling Mass absorbs a skeleton: its hit grows and the Necromancer's guard thins.
  const meal = take((x) => x.tag.ev === 'absorb');
  const mass = onField(g).find((e) => e.absorbed !== undefined);
  if (mass && (meal.length || !horde))
    rows.push({
      key: 'mass',
      label: `${mass.name} → absorbs`,
      value: `+${g.tuning.massGrowth} damage`,
      effect: true,
      detail: [
        ...(horde ? meal.map((x) => x.t) : []),
        `Every enemy turn it absorbs a standing skeleton: its hit grows by ${g.tuning.massGrowth}, and the Necromancer has one guard fewer.`,
        'Disable it and it doesn’t feed that turn. Left alone, it grows into the hit that takes heroes down.',
      ],
    });
  else if (mass?.disabled) rows.push({ key: 'mass', label: `${mass.name} is Disabled`, value: '—', detail: ['It doesn’t absorb a skeleton this turn.'] });
  // The open graves' next skeletons.
  const gf = graveForecast(g);
  if (gf && gf.graves > 0)
    rows.push({
      key: 'graves',
      label: '🪦 Graves',
      value: `+${gf.graves} 💀`,
      effect: true,
      detail: [
        `Each open grave raises a skeleton every enemy turn while the ritual lasts: ${gf.graves} more guarding the Necromancer this turn.`,
        'Consecrate a grave with holy damage (a finisher Guide passed to, or a Cleric hit) to close it for good: +3. The open graves sink at halftime.',
      ],
    });
  const hallowed = take((x) => isHeld(x.tag, 'bolt') || isHeld(x.tag, 'wail'));
  if (hallowed.length)
    rows.push({
      key: 'hallowed',
      label: `${name(hallowed[0].actor)} → blocked`,
      value: '+0',
      detail: [...hallowed.map((x) => x.t), 'Sanctuary’s holy ground keeps the Death Bolt and the Wail from the heroes while it lasts.'],
    });
  // The loose dead: once the ritual is over, each skeleton beyond the first 3 scores 1 a turn, up to 8.
  const dead = take((x) => x.tag.ev === 'loose-dead' || isHeld(x.tag, 'dead'));
  if (dead.length || (!horde && deadPoints(g) > 0))
    rows.push({
      key: 'dead',
      label: '💀 The dead are loose',
      value: horde ? val(dead) : `+${deadPoints(g)}`,
      detail: [
        ...dead.map((x) => x.t),
        `Once the ritual is over, the skeletons still standing attack: ${deadLooseRule(g.tuning)}. ${wardCount(g)} stand now. Fire and holy kills thin them out.`,
      ],
    });
  const bolt = take((x) => isBolt(x.tag));
  if (bolt.length)
    rows.push({
      key: 'bolt',
      label: `${name(bolt[0].actor)} → Death Bolt${heroHit(bolt) ? ` ⚔ ${heroHit(bolt)}` : ''}`,
      value: val(bolt),
      detail: [
        ...bolt.map((x) => x.t),
        'Every enemy turn, on top of the horde’s called play: 1.25× the Lich’s hit on the lowest-HP hero, ignoring Armor. Your defense can’t stop it; Sanctuary blocks it.',
      ],
    });
  const wail = take((x) => isWail(x.tag));
  if (wail.length)
    rows.push({
      key: 'wail',
      label: `${name(wail[0].actor)} → Wail${heroHit(wail) ? ` ⚔ ${heroHit(wail)}` : ''}`,
      value: val(wail),
      detail: [...wail.map((x) => x.t), 'The Wraith Wails every turn: its hit on the lowest-HP hero, ignoring Armor. Break the phylactery so it stays down.'],
    });
  return rows;
}

/** The Crypt's status chips on an enemy card. */
function cryptChips(g: Game, e: Enemy): { t: string; c: string }[] {
  const out: { t: string; c: string }[] = [];
  if (e.intangible) out.push(e.solid ? { t: 'Solid', c: 'ball' } : { t: '👻 Intangible', c: 'cont' });
  if (g.tuning.restless === 1 && e.undead !== undefined && e.kind !== 'goblin') out.push({ t: '💀 Restless', c: 'cont' });
  if (e.wight && !e.disabled) out.push({ t: '🧟 Unholy Vigor', c: 'cont' });
  if (e.absorbed !== undefined) out.push({ t: `🦴 ${e.absorbed} absorbed · hits ${e.damage}`, c: 'cont' });
  if (e.kind === 'grave' || e.kind === 'phylactery') out.push({ t: 'Holy only', c: 'cont' });
  if (e.necro && g.crypt!.ritual.phase === 'ritual') out.push(warded(g) ? { t: `🛡 Warded (${wardCount(g)})`, c: 'cont' } : { t: 'Open', c: 'ball' });
  if ((e.kind === 'lich' || (g.encounter === 'crypt' && e.kind === 'sharpshooter')) && phylactery(g)) out.push({ t: '⚱️ Half damage', c: 'cont' });
  if (e.kind === 'wraith' && phylactery(g)) out.push({ t: '⚱️ Re-forms', c: 'cont' });
  return out;
}

/** The ritual panel under the enemy cards: its clock, the loose dead, the ward, the skeletons and the bone piles. */
function RitualPanel(props: {
  game: Game;
  field: Enemy[];
  stacks: (list: Enemy[]) => Enemy[][];
  stack: (members: Enemy[]) => ReactNode;
  projected?: { d: number; pts: number };
}) {
  const { game: g, field, stacks, stack, projected } = props;
  const ram = field.filter((e) => e.kind === 'goblin' && e.onRam);
  return (
    <div className="panel goblins">
      <div className="gob-head">
        <strong>🕯 Ritual</strong>
        <span className="small muted">
          {(() => {
            if (g.crypt!.ritual.phase === 'broken') return 'broken';
            if (g.crypt!.ritual.phase === 'lich') return 'done: the Lich has risen';
            if (g.sanctuary > 0) return 'frozen by Sanctuary';
            const pts = projected ? projected.pts : ritualPoints(g);
            return `+${pts} a turn · ${Math.max(0, 6 - g.possession)} to halftime`;
          })()}
        </span>
      </div>
      {g.crypt!.ritual.phase !== 'ritual' && g.tuning.deadLoose > 0 && (
        <span className="small muted">
          {`💀 The dead are loose: ${wardCount(g)} standing. Each beyond the first ${g.tuning.deadLooseFree} scores 1 a turn, up to ${g.tuning.deadLoose}${deadPoints(g) ? ` (now +${deadPoints(g)})` : ''}.`}
        </span>
      )}
      {g.crypt!.ritual.phase === 'ritual' && (
        <span className="small muted">
          <Rich>
            {warded(g)
              ? `🛡 ${wardCount(g)} skeletons ward the Necromancer (ward drops under ${g.tuning.wardMin})`
              : `The Necromancer is open: fewer than ${g.tuning.wardMin} skeletons guard him.`}
          </Rich>
        </span>
      )}
      {g.tuning.reknit > 0 && (
        <span className="small muted">
          <Rich>🦴 Wounded skeletons reknit at the end of each turn: take them down in one possession.</Rich>
        </span>
      )}
      <div className="gob-row">
        <span className="small" style={{ minWidth: 70 }}>
          Skeletons
        </span>
        {ram.length ? stacks(ram).map(stack) : <span className="small muted">none</span>}
      </div>
      {g.tuning.restless === 1 && (
        <div className="gob-row">
          <span className="small" style={{ minWidth: 70 }}>
            Bone piles
          </span>
          {piles(g).length ? (
            piles(g).map((e) => (
              <span key={e.id} className="gob pile" title="Rises next possession">
                🦴 <span className="num">rises {e.maxHp}</span>
              </span>
            ))
          ) : (
            <span className="small muted">none</span>
          )}
        </div>
      )}
    </div>
  );
}

/** The plan screen's objective tiles: the ritual, the bounty, the graves and the phylactery. */
function CryptPlan(props: { game: Game; open: string | null; toggle: (id: string) => void }) {
  const { game: g, open, toggle } = props;
  return (
    <section className="stack">
      <span className="eyebrow">Objectives</span>
      <div className="mini-grid">
        <button className={`mini ${open === 'ritual' ? 'on' : ''}`} aria-expanded={open === 'ritual'} onClick={() => toggle('ritual')}>
          <span>🕯</span>
          <strong>Stop the ritual</strong>
          <span className="small muted">
            {g.crypt!.ritual.phase === 'ritual'
              ? `theirs · +${ritualPoints(g)} a turn to halftime`
              : g.crypt!.ritual.phase === 'broken'
                ? 'broken'
                : 'the Lich has risen'}
          </span>
        </button>
        <button className={`mini ${open === 'bounty' ? 'on' : ''}`} aria-expanded={open === 'bounty'} onClick={() => toggle('bounty')}>
          <span>🎯</span>
          <strong>Wight bounty</strong>
          <span className="small muted">+{g.tuning.bountyPoints} by end of Q1</span>
        </button>
        <button className={`mini ${open === 'graves' ? 'on' : ''}`} aria-expanded={open === 'graves'} onClick={() => toggle('graves')}>
          <span>🪦</span>
          <strong>Consecrate the graves</strong>
          <span className="small muted">
            {g.tuning.graves} graves · +3 each{g.tuning.graveSink ? ' before halftime' : ''}
          </span>
        </button>
        <button className={`mini ${open === 'phylactery' ? 'on' : ''}`} aria-expanded={open === 'phylactery'} onClick={() => toggle('phylactery')}>
          <span>⚱️</span>
          <strong>Break the phylactery</strong>
          <span className="small muted">{phylactery(g) ? `${phylactery(g)!.hp} HP · +${g.tuning.phylacteryPoints}` : 'broken'}</span>
        </button>
      </div>
      {open === 'ritual' && (
        <div className="panel detail small">
          <span>
            <Rich>
              {`The Necromancer is turning himself into a Lich. Until halftime the ritual scores ${g.tuning.ritualClock + (g.difficulty === 'hard' ? g.tuning.hardClock : 0)} each enemy turn (${g.tuning.vigor} more while the Wight stands). He never attacks, and he can’t be hit while ${g.tuning.wardMin} or more skeletons stand (fire clears them fastest). Take him down before halftime and the ritual breaks: +${g.tuning.necroBounty}, but his soul flees into the phylactery and he rises as a Wraith. Still standing at halftime, he becomes the Lich: a Death Bolt every turn, worth ${g.tuning.lichPoints}.`}
            </Rich>
          </span>
        </div>
      )}
      {open === 'bounty' && (
        <div className="panel detail small">
          Take down the Wight before the end of the first quarter for +{g.tuning.bountyPoints} on top of its takedown. It also stops Unholy Vigor.
        </div>
      )}
      {open === 'graves' && (
        <div className="panel detail small">
          <span>
            <Rich>
              {`${g.tuning.graves} open graves each raise a skeleton every enemy turn while the ritual lasts. Only holy damage (a Cleric hit, or a Blessed finisher) consecrates one, closing it for good: +3 each.${g.tuning.graveSink ? ' At halftime the open graves sink, and closing them scores nothing after that.' : ''} Hitting one without holy damage is a turnover.`}
            </Rich>
          </span>
        </div>
      )}
      {open === 'phylactery' && (
        <div className="panel detail small">
          <span>
            <Rich>
              {`It holds the Necromancer’s soul. Only holy damage touches it (${g.tuning.phylacteryHp} HP, +${g.tuning.phylacteryPoints} when it breaks). While it stands the Lich and the Death Knight take half damage, and the Wraith re-forms ${g.tuning.wraithReform === 1 ? 'the possession' : `${g.tuning.wraithReform} possessions`} after each takedown, worth nothing.`}
            </Rich>
          </span>
        </div>
      )}
    </section>
  );
}

/** What the horde scores in the Crypt, for "How the horde scores". */
const cryptScoring = (tuning: Tuning): [string, string][] => [
  [
    `+${tuning.ritualClock} a turn from the ritual (${tuning.ritualClock + tuning.hardClock} on Hard), until halftime`,
    `The Necromancer chants each enemy turn (${tuning.vigor} more while the Wight stands). Take him down before halftime to break it; he can’t be hit while ${tuning.wardMin} or more skeletons stand.`,
  ],
  [
    `+1 to +${tuning.deadLoose} a turn from the loose dead, after the ritual`,
    `Once the ritual is over (at halftime, or when you break it), the skeletons still standing attack: ${deadLooseRule(tuning)}.`,
  ],
  [
    'The Lich after halftime',
    `If the Necromancer still stands at halftime he becomes the Lich: a Death Bolt every turn (1.25× its hit, ignoring Armor) and worth ${tuning.lichPoints} to take down.`,
  ],
];

export const cryptUI: EncounterUI = {
  tile: { icon: '💀', name: 'The Crypt', line: 'Stop the ritual' },
  guide: {
    name: 'The Crypt',
    text: 'The second encounter. The Necromancer is turning himself into a Lich: his ritual scores every turn until halftime, and his skeletons ward him while 3 or more stand. Break the ward (Fireball, or a Spacing → Flurry, clears several skeletons at once), close the graves that keep raising skeletons, and take him down to break the ritual, though he rises again as a Wraith while his phylactery stands. Or fight his creations and face the Lich after halftime.',
  },
  pick: {
    blurb: "A necromancer's tomb where the dead won't stay down. Fire and holy power end them for good.",
    boss: () => (
      <>
        Boss: {enemyInfo('lich', 'crypt').icon} <strong>the Necromancer</strong>, becoming a Lich · the ritual, {DEFAULT_TUNING.graves} open graves and a
        phylactery
      </>
    ),
    rules: () => (
      <Rich>
        His ritual scores every turn until halftime, and his skeletons ward him. Break the ward and take him down to stop it, or face the Lich after halftime.
        Fire, holy damage and the Shambling Mass thin the skeletons.
      </Rich>
    ),
    horde: (minions) => (
      <>
        💀 {minions} skeletons guard the Necromancer (1 per {DEFAULT_TUNING.skeletonPer} opposing points), plus one a turn from each open grave · 🕯 the ritual
        scores {DEFAULT_TUNING.ritualClock} a turn until halftime, when he becomes the Lich
      </>
    ),
  },
  firsts: [
    {
      id: 'reknit',
      title: '💀 Skeletons reknit',
      when: (g) => g.possession >= 1 && wardCount(g) > 0,
      text: () =>
        'A wounded skeleton heals to full at the end of every possession, so finish each one in the play that hits it. Area moves (Fireball, or Spacing → Flurry) clear several at once.',
    },
    {
      id: 'graves-sink',
      title: '⚰️ Last chance for the graves',
      when: (g) => g.possession === 5 && onField(g).some((e) => e.kind === 'grave'),
      text: () => 'The open graves sink at halftime, so closing one (holy damage: +3) only scores this possession.',
    },
    {
      id: 'wraith',
      title: '👻 The Necromancer rises as a Wraith',
      when: (g) => !!onKind(g, 'wraith'),
      text: () => 'His soul is in the phylactery: while it stands, he keeps coming back. Break the phylactery to finish him for good.',
    },
    {
      id: 'lich',
      title: '☠️ The Lich',
      when: (g) => g.crypt!.ritual.phase === 'lich',
      text: (g) =>
        `The Necromancer finished his ritual. The Lich casts a Death Bolt every turn (it ignores Armor, and defense can’t stop it), and is worth ${g.tuning.lichPoints} to take down.`,
    },
    {
      id: 'loose-dead',
      title: '💀 The dead are loose',
      when: (g) => g.crypt!.ritual.phase !== 'ritual' && wardCount(g) > g.tuning.deadLooseFree,
      text: (g) => `With the ritual over, every skeleton beyond the first ${g.tuning.deadLooseFree} scores 1 for the horde each turn. Clear them as you go.`,
    },
  ],
  minionCount: (t) => `1 per ${t.skeletonPer} opposing points, plus one a quarter from each open grave`,
  scouting: (g) => {
    const t = g.tuning;
    return [
      [
        'How they score',
        'The Necromancer’s ritual scores every turn until halftime, and defense can’t stop it. His Champions run a called play too. Once the ritual is over, skeletons beyond the first 3 score each turn.',
      ],
      [
        'How you stop it',
        `Take the Necromancer down before halftime to break the ritual. While ${t.wardMin} or more skeletons stand they ward him: clear them with area moves (Fireball, or Spacing → Flurry). Close the graves with holy damage before they sink at halftime.`,
      ],
      [
        'Watch for',
        'Wounded skeletons heal at the end of each possession: finish them in one. He rises as a Wraith while his phylactery stands, and if he’s still up at halftime he becomes the Lich.',
      ],
    ];
  },
  Plan: CryptPlan,
  Objectives: CryptObjectives,
  builderNotes: cryptNotes,
  objectiveRow: ritualRow,
  laterRows: cryptLaterRows,
  help: {
    label: 'The ritual',
    text: 'The Necromancer’s ritual scores for the horde every turn until halftime, and your defense can’t stop it. Take him down to break it: his skeletons ward him while 3 or more stand.',
  },
  turnoverRule: 'When your finisher is evaded or passes through the Wraith, the horde scores on the fast break.',
  scoringRules: cryptScoring,
  chips: cryptChips,
  MinionPanel: RitualPanel,
  boxRows: (g) => [['The loose dead', g.stats.horde.pillage]],
  halftime: (g) => (
    <>
      {g.crypt!.ritual.phase === 'ritual'
        ? ' The ritual completes: the Necromancer rises as the Lich (a Death Bolt every turn; half damage while the phylactery stands).'
        : ' The ritual is broken. His Wraith keeps re-forming while the phylactery stands.'}
      {g.tuning.graveSink > 0 && openGraveCount(g) > 0
        ? ` The ${openGraveCount(g) === 1 ? 'open grave sinks' : `${openGraveCount(g)} open graves sink`}: closing them scores nothing now.`
        : ''}
      {g.tuning.deadLoose > 0 ? ` The dead are loose: ${deadLooseRule(g.tuning)} (${wardCount(g)} stand now).` : ''}
    </>
  ),
  headline: (_g, won) => (won ? 'The crypt is sealed.' : 'The dead walk free.'),
  cardLine: (g, e, n) =>
    e.kind === 'grave'
      ? graveForecast(g)
        ? n > 1
          ? 'Each raises a skeleton every turn'
          : 'Raises a skeleton every turn'
        : 'Quiet now'
      : e.kind === 'phylactery'
        ? 'Holds his soul · holy only'
        : undefined,
  // Open graves are identical: one card with a count.
  cardGroup: { kind: 'grave', name: (n) => `${n} open graves` },
  untargetable: (g, e) => (e.necro && warded(g) ? `Warded: ${wardCount(g)} skeletons guard him` : undefined),
  notChampions: ['grave', 'phylactery'],
  noBucketNote: (_g, e) => (e.kind === 'grave' ? 'No bucket for a grave: consecrating it scores 3.' : undefined),
  objectiveProjection: (horde) => {
    const lines = horde.lines.filter((x) => x.target === 'gate');
    return { d: 0, pts: lines.reduce((s, x) => s + (x.pts ?? 0), 0) };
  },
  koWords: (e) => ({
    label: e.kind === 'grave' ? 'Closed' : e.kind === 'phylactery' ? 'Shattered' : undefined,
    bonus: e.necro ? 'Ritual broken' : undefined,
  }),
  outsideCall: (x) => x.tag.ev === 'absorb' || isBolt(x.tag) || isWail(x.tag) || isHeld(x.tag, 'wail'),
  tuning: [{ k: 'skeletonHp', label: 'Skeleton HP (Crypt)', step: 1 }],
  rules: {
    defenses: 'In the Crypt: Taunt (single-target hits must go to the taunter, unless Guided), the ward, and Intangible.',
    unstoppable: 'the ritual, the Death Bolt and the Wail',
    objective: 'the ritual in the Crypt',
    hard: 'the Crypt’s ritual scores 1 more a turn',
  },
};
