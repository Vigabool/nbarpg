// The Caravan Run: get the wagon to the city (see docs/concept-caravan-run.md). The first encounter after Practice.
import type { EncounterDef } from '../types';
import { caravanValue } from './bot';
import { torchLit } from './rules';
import { caravanTurn, wagonRolls } from './turn';

export const caravanRun: EncounterDef = {
  id: 'caravan-run',
  seedSalt: 270431,
  minionHp: (t) => t.wagonRaiderHp,
  minionPoints: (t) => t.wagonRaiderPoints,
  // A fixed band in the road at tip-off (not the week's goblins); more step in every enemy turn (turn.ts).
  minionCount: (_teams, t) => t.wagonStart,
  minionsAtTipOff: true,
  // Raiders stand in the road as they arrive.
  minionOnObjective: () => true,
  openers: ['hexer'],
  champion(e, _c, t) {
    // The Bruiser shields the band; the Crossbowman Dodges; the Firebrand's torch and the Captain's whistle count down.
    if (e.kind === 'ogre') {
      e.taunts = true;
      e.armor = t.wagonBruiserArmor;
    }
    if (e.kind === 'sharpshooter') e.quick = true;
    if (e.kind === 'shaman') e.fuse = t.wagonTorchLit ? 1 : t.wagonTorchEvery;
    if (e.kind === 'hexer') e.fuse = t.wagonWhistle || undefined;
  },
  // The road's legs: the Captain and the Axe Thrower from tip-off, the Bruiser on the Ridge, the Firebrand at the Ford,
  // the Crossbowman at the City Gates. The Ogre steps onto the bridge at halftime.
  // The Axe Thrower is held to Q2 and called in on his possession (beforeArrivals), so one play can't take both strikers.
  quarters: (rest, t) =>
    rest.forEach((e) => (e.quarter = e.quarter || { ogre: 2, cutthroat: t.wagonAxeP > 1 ? 2 : 1, shaman: 3, sharpshooter: 4 }[e.kind as string] || 1)),
  beforeArrivals(g, q) {
    if (g.possession >= g.tuning.wagonAxeP - 1) for (const e of g.enemies) if (e.kind === 'cutthroat' && !e.arrived && e.hp > 0 && e.quarter > q) e.quarter = q;
  },
  bossQuarter: 3,
  initialState: (t) => ({ wagon: { miles: 0, city: t.wagonCity, inCity: false, rolls: 0, torches: 0, stallPts: 0, fordPts: 0, torchPts: 0 } }),
  // A helper on an optional pass stands in for a missing attacker (the Captain strikes himself).
  standIns: true,
  // The board clears only once the wagon is in the city (until then raiders keep stepping in).
  destroyedText: { what: 'the bandits are routed', why: 'the wagon is safe in the city and no one is left on the road' },
  commandHitOnly: true,
  sanctuaryText: () => 'the raiders, the Ogre and the Torch are held back and every hero has Armor +3, this enemy turn and the next',
  // Any damage on the Firebrand knocks his lit torch away: he lights another.
  afterHit(g, e, dealt, _by, note) {
    if (g.wagon && dealt >= Math.max(1, g.tuning.wagonTorchKnock) && torchLit(e)) {
      e.fuse = g.tuning.wagonTorchEvery;
      note(`the ${e.name}’s torch is knocked away`);
    }
  },
  onTakedown(g, e, _by, k) {
    if (e.kind === 'fordOgre' && g.wagon) {
      g.wagon.ogreDownAt = g.possession;
      k.text += ': the road opens';
    }
  },
  // The wagon rolls right after your play, if the road is clear.
  turnStart: (g, frames) => {
    wagonRolls(g, frames);
  },
  objective: (g, t) => caravanTurn(g, t.frames),
  objectiveValue: caravanValue,
};
