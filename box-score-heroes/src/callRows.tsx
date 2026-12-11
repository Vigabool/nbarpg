import { CLASS_INFO, hordePlays, short } from './content';
import { huntStarOf, type Game, type HordeCall } from './engine';
import { heroHit, type CallRow, type HordeLine } from './board';
import { encounterUI } from './encounters/ui';
import { encounterDef } from './encounters';
import { type Sim } from './build';

// The horde's projected turn as rows (Horde calls, the call banner, the reference run) and the called play as a chain.

/** What a horde helper's step adds to the attack that follows. */
const HORDE_BUFF: Partial<Record<string, string>> = {
  hex: 'Hex +3',
  firepot: 'Firepot',
  enervate: 'Enervate +2',
  command: 'Command +3',
  hit: 'swings',
};

/** The called play as helpers (with their buff) passing to the attacker, who hits a hero: "Hexer [Hex +3] → Cutthroat ⚔ Wizard". */
function CallChain(props: { game: Game; call: HordeCall | null; target?: string }) {
  const g = props.game;
  const call = props.call;
  const play = call && hordePlays(g.encounter).find((x) => x.id === call.playId);
  if (!call || !play) return null;
  const name = (id: string) => short(g.enemies.find((e) => e.id === id)?.name) ?? '';
  // A Command the encounter holds back (the Goblin Raid's Chieftain Rallies on alternate turns): no Command in the chain then.
  const steps = play.steps
    .map((st, i) => ({ st, id: call.actors[i] }))
    .filter((x): x is { st: (typeof play.steps)[number]; id: string } => !!x.id)
    .filter(
      (x) =>
        !(
          x.st.kind === 'command' &&
          encounterDef(g.encounter).commandHeld?.(
            g,
            g.enemies.find((e) => e.id === x.id)!,
          )
        ),
    );
  const last = steps[steps.length - 1];
  const helpers = steps.slice(0, -1);
  return (
    <span className="chain">
      {helpers.map(({ st, id }) => (
        <span key={id} className="chelper">
          {name(id)}{' '}
          <span className="cbuff">
            {st.kind === 'command' && encounterDef(g.encounter).commandName
              ? `${encounterDef(g.encounter).commandName} +3`
              : st.kind === 'hex' && encounterDef(g.encounter).hexName
                ? `${encounterDef(g.encounter).hexName} +3`
                : (HORDE_BUFF[st.kind] ?? 'buff')}
          </span>
          <span className="carrow" aria-hidden="true">
            {' '}
            →{' '}
          </span>
        </span>
      ))}
      {last && (
        <span className="cattack">
          {name(last.id)} <span aria-label="attacks">⚔</span> {props.target ?? (call.target ? CLASS_INFO[call.target].name : 'a hero')}
        </span>
      )}
    </span>
  );
}

/** The horde's turn as a short list of actions, from the projection of the play you're building. */
export function callRows(g: Game, horde: Sim['horde'] | undefined): CallRow[] {
  const rows: CallRow[] = [];
  const lines = horde?.lines ?? [];
  const used = new Set<HordeLine>();
  const take = (f: (x: HordeLine) => boolean) => {
    const out = lines.filter((x) => !used.has(x) && f(x));
    out.forEach((x) => used.add(x));
    return out;
  };
  const pts = (ls: HordeLine[]) => ls.reduce((s, x) => s + (x.pts ?? 0), 0);
  const val = (ls: HordeLine[]) => (horde ? `+${pts(ls)}` : undefined);
  const name = (id?: string) => short(g.enemies.find((e) => e.id === id)?.name) ?? 'The horde';
  // The play the horde would run: the called one, or the one it switches to if this play takes out a caller.
  const call = horde ? horde.call : g.call;
  const switched = !!horde && !!call && !!g.call && call.actors.join() !== g.call.actors.join();
  // The called play's actors this play takes out (so the switch can say why).
  const gone = (g.call?.actors ?? []).filter((id): id is string => !!id && !(call?.actors ?? []).includes(id)).map(name);
  const pound = call?.playId === 'pound';

  // The encounter's own lines, taken before the ram's (the Dragon's Lair's snore and the Goblin Raid's fuses and Wolf Riders are gate lines).
  const lairRowsList = encounterUI(g.encounter)?.callRows?.(g, horde, take) ?? [];
  // The objective (the ram, or once the gate is down the pillage), and any lines the encounter adds to it.
  const ui = encounterUI(g.encounter);
  const ramLines = take((x) => x.target === 'gate' || x.tag.ev === 'pillage' || !!ui?.objectiveLine?.(x));
  const ownObj = ui?.objectiveRow?.(g, horde, ramLines);
  const ramRow: CallRow = {
    key: 'ram',
    label: ownObj?.label ?? 'Objective',
    value: val(ramLines),
    detail: [],
  };
  if (ramLines.some((x) => x.tag.ev === 'held')) ramRow.detail.push('Sanctuary holds: the horde’s objective is frozen this turn.');
  else if (ownObj) ramRow.detail.push(...ownObj.detail);

  // The called play.
  let callRow: CallRow | null = null;
  if (g.call) {
    const actors = new Set((call?.actors ?? []).filter((a): a is string => !!a));
    // What the encounter shows in its own rows (the Chieftain's Rally, the Troll's Rampage, the Death Bolt…) isn't the called play.
    const ls = take((x) => !!x.actor && actors.has(x.actor) && !ui?.outsideCall?.(x));
    const stop = horde?.stop ?? 0;
    const who = horde?.defenders ?? [];
    callRow = {
      key: 'call',
      label: call ? <CallChain game={g} call={call} target={heroHit(ls)} /> : <span className="muted">No one left to run {g.call.name}</span>,
      value: val(ls),
      badge: horde && stop > 0 ? `${Math.round(stop * 100)}% stop` : undefined,
      detail: [
        ...(call?.playId === 'pound' && huntStarOf(g) === call.target
          ? [
              `Second half: the horde hunts your top scorer, the ${CLASS_INFO[call.target!].name} (${g.stats.heroes[call.target!].pts} points). A hit on them scores +${g.tuning.huntBonus} more. Spread your scoring around to move the hunt.`,
            ]
          : []),
        ...(call ? (ui?.callNotes?.(g, call) ?? []) : []),
        ...(switched && call ? [`Your play takes out the ${gone.join(' and ') || 'horde’s caller'}, so the horde switches: ${call.name} (${call.text}).`] : []),
        ...(horde
          ? ls.length
            ? ls.map((x) => (x.pts ? `If it lands: ${x.t}` : `Setup: ${x.t}`))
            : [
                call
                  ? 'Its players are out of the play: nothing happens.'
                  : `Your play takes out the players in ${g.call.name}, and no one is left to run a play: nothing happens.${ui?.noPlayNote?.(g) ?? ''}`,
              ]
          : [`${g.call.name}: ${g.call.text}.`]),
        ...(horde
          ? [
              who.length
                ? `Your ${who.length === 1 ? 'one defender' : `${who.length} defenders`} off the ball (${who.map((c) => CLASS_INFO[c].name).join(', ')}) ${who.length === 1 ? 'has' : 'have'} a ${Math.round(stop * 100)}% chance to stop it: a steal or a block. A stop scores the horde nothing and gives your next finisher Crit (a fast break).`
                : horde.armorStop
                  ? `Everyone is in your play, but Armor gives a ${Math.round(stop * 100)}% chance to stop it.`
                  : 'Everyone is in your play: nobody is back on defense to stop it.',
              ...(horde.armorStop && horde.guard
                ? [
                    `Armor on the ${CLASS_INFO[horde.guard].name}, the hero it’s aimed at, adds ${Math.round(horde.armorStop * 100)}% (${Math.round(g.tuning.armorStop! * 100)}% a point).`,
                  ]
                : []),
              `Each hero off the ball adds to the chance (more with a better defensive night)${g.tuning.armorStop ? ', and so does Armor on the hero the play is aimed at' : ''}, up to ` +
                Math.round(g.tuning.stopCap * 100) +
                '%. Shorter plays leave more heroes back.',
            ]
          : []),
      ],
    };
  }
  // The encounter's objective row can go (the Crypt's once the ritual is over, unless Sanctuary has something to say; the Lair has its own rows).
  const objectiveHidden = !!ownObj?.hidden;
  const objective = objectiveHidden ? [] : [ramRow];
  rows.push(...(pound || !callRow ? [...objective, ...(callRow ? [callRow] : [])] : [callRow, ...objective]));
  rows.push(...lairRowsList);

  // The encounter's own rows after the called play (the Crypt: the Wight, the Mass, the graves, the loose dead, the Death Bolt, the Wail).
  rows.push(...(ui?.laterRows?.(g, horde, take) ?? []));

  // A turnover during your possession.
  const to = take((x) => x.tag.ev === 'turnover');
  if (to.length) rows.push({ key: 'turnover', label: 'Fast break (turnover)', value: val(to), detail: to.map((x) => x.t) });

  // Anything else that scores.
  const rest = take((x) => x.side === 'horde' && (x.pts ?? 0) > 0);
  if (rest.length) rows.push({ key: 'other', label: 'Other', value: val(rest), detail: rest.map((x) => x.t) });
  return rows;
}
