// The Goblin Raid: the siege on the city gate (see docs/play-calling-handoff.md).
// Its helpers are in rules.ts and its objective turn in turn.ts; the rest of its rules move here slice by slice.
import { raidAfterCall, raidObjective } from './turn';
import { raidAddEnemies, raidChampion, raidMoreChampions, raidQuarters } from './setup';
import { raidAfterHit, raidAfterStep, raidOnTakedown, raidTakedownOf } from './play';
import { raidValue } from './bot';
import { crew, gateOf, HITTERS, siegeRally } from './rules';
import { onField, opponentsFg, ramDamageFromFg } from '../../engine';
import type { EncounterDef } from '../types';

export const goblinRaid: EncounterDef = {
  id: 'goblin-raid',
  // Smart pick (Dec 6, 2026): weighing the hero's tier twice as much did best here (+2.0 / +1.6 over the shared weights,
  // smart bot, 64 built rosters × 2 seeds); the Crypt and the Lair gained nothing from it.
  pickWeights: { tier: 3 },
  champion: raidChampion,
  openers: ['shaman', 'hexer'],
  moreChampions: raidMoreChampions,
  quarters: raidQuarters,
  addEnemies: raidAddEnemies,
  // The siege: the gate, the rout and the tolls paid.
  initialState: (t, week) => ({
    siege: {
      routed: false,
      tolled: [],
      gate: { hp: t.gateHp, max: t.gateHp, breached: false, dmg: 0 },
      ramBase: ramDamageFromFg(opponentsFg(week)),
      ramBonus: 0,
      chieftainTurns: 0,
    },
  }),
  // A helper on an optional pass stands in for a missing attacker (the Chieftain strikes himself).
  standIns: true,
  // A Chieftain called as the finisher comes into reach (Horde calls shows it before he strikes).
  onHordeCall(g) {
    const fin = [...(g.call?.actors ?? [])].reverse().find((a): a is string => !!a);
    const chief = g.enemies.find((e) => e.id === fin && e.aloof);
    if (chief) chief.aloof = false;
  },
  outOfReach: (_g, e) => !!e.aloof,
  statusProof: (g, e) => (e.berserk && g.tuning.berserkImmune ? 'Berserk' : undefined),
  splitSkips: (_g, e) => !!e.aloof,
  provokesHunt: (e) => !!e.sapper || e.kind === 'charge',
  // Who can't strike: the Chieftain with chiefStrikes off (a tuning switch for comparisons); out of reach, in a mid-turn
  // switch or while a hitter is still to arrive (the Bugbear Brute in Q2): every hitter has to come and fall before he's called.
  holdsBack(g, midTurn) {
    const hitterDue = g.enemies.some((e) => !e.arrived && e.hp > 0 && e.quarter <= 4 && HITTERS.includes(e.kind));
    return (e) => e.kind === 'chieftain' && (!g.tuning.chiefStrikes || (!!e.aloof && (midTurn || hitterDue)));
  },
  // In the second half the horde hunts the top scorer (huntStar).
  hunts: true,
  // The Bugbear Brute answers the call: with no hitter left on the field, it comes now.
  beforeArrivals(g, q) {
    if (g.siege && g.tuning.bruteEarly && !g.siege.routed && !onField(g).some((e) => HITTERS.includes(e.kind)))
      for (const e of g.enemies) if (e.kind === 'brute' && !e.arrived && e.hp > 0 && e.quarter > q && e.quarter <= 4) e.quarter = q;
  },
  // A goblin joins the ram's crew while the gate stands and the ram has room.
  minionOnObjective: (g) => !gateOf(g).breached && crew(g).length < Math.min(4, g.tuning.ramCap),
  objectiveValue: raidValue,
  afterHit: raidAfterHit,
  afterStep: raidAfterStep,
  takedownOf: raidTakedownOf,
  onTakedown: raidOnTakedown,
  afterCall: raidAfterCall,
  objective: raidObjective,
  // The Chieftain Commands only the horde's play (not the ram), and not on the turns he Rallies.
  commandHitOnly: true,
  commandHeld: (g, actor) => siegeRally(g) && actor.kind === 'chieftain',
  // He strikes only when no other Champion can, and puts his Command behind it.
  strikeBonus: (g, actor) => (actor.kind === 'chieftain' ? g.tuning.chiefBonus : 0),
  // The heroes the Troll hit back this possession can be hit back again.
  endOfPossession: (g) => {
    if (g.siege) g.siege.tolled = [];
  },
  // Behind at halftime with the gate still strong: the second half's goblins push harder.
  adjustment: (g, mild) =>
    !gateOf(g).breached && gateOf(g).hp > gateOf(g).max / 2
      ? { id: 'allHands', name: 'All hands on the ram', text: `The second half's goblins push harder: the ram hits for +${mild ? 1 : 2}.` }
      : undefined,
  atHalftime: (g) => {
    if (g.adjustment?.id === 'allHands') g.siege!.ramBonus = g.difficulty === 'normal' ? 1 : 2;
  },
};
