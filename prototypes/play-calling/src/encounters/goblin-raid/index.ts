// The Goblin Raid: the siege on the city gate (see docs/play-calling-handoff.md).
// Its helpers are in rules.ts and its objective turn in turn.ts; the rest of its rules move here slice by slice.
import { raidAfterCall, raidObjective, shamanTurn } from './turn';
import { raidAddEnemies, raidChampion, raidMoreChampions, raidQuarters } from './setup';
import { raidAfterHit, raidAfterStep, raidOnTakedown, raidTakedownOf } from './play';
import { siegeRally } from './rules';
import type { EncounterDef } from '../types';

export const goblinRaid: EncounterDef = {
  id: 'goblin-horde',
  champion: raidChampion,
  moreChampions: raidMoreChampions,
  quarters: raidQuarters,
  addEnemies: raidAddEnemies,
  // The siege: the gate's rout and the tolls paid.
  initialState: () => ({ siege: { routed: false, tolled: [] } }),
  // A helper on an optional pass stands in for a missing attacker (the Chieftain strikes himself).
  standIns: true,
  afterHit: raidAfterHit,
  afterStep: raidAfterStep,
  takedownOf: raidTakedownOf,
  onTakedown: raidOnTakedown,
  setups: shamanTurn,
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
    !g.gate.breached && g.gate.hp > g.gate.max / 2
      ? { id: 'allHands', name: 'All hands on the ram', text: `The second half's goblins push harder: the ram hits for +${mild ? 1 : 2}.` }
      : undefined,
  atHalftime: (g) => {
    if (g.adjustment?.id === 'allHands') g.ramBonus = g.difficulty === 'normal' ? 1 : 2;
  },
};
