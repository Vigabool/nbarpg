// The Crypt: the Necromancer's ritual to halftime, then the Lich or the Wraith (see docs/play-calling-handoff.md).
// Its helpers are in rules.ts and its enemy turn in turn.ts; the rest of its rules move here slice by slice.
import { minion, type Enemy } from '../../engine';
import { enemyInfo, type EnemyKind } from '../../content';
import type { EncounterDef } from '../types';
import { cryptAfterStrike, cryptDamageTo, cryptGuarded, cryptOnTakedown, cryptStrikeMult, cryptTakedownOf, restlessDead } from './play';
import { warded } from './rules';
import { cryptAfterCall, cryptHalftime, cryptObjective, pilesRise, raiseDead, reknit, wraithReturns } from './turn';
import { cryptValue } from './bot';

export const crypt: EncounterDef = {
  id: 'crypt',
  seedSalt: 104729,
  // The Wight, the Necromancer, and the Shambling Mass (the rebounder's role), which starts small and grows by absorbing skeletons.
  openers: ['shaman', 'hexer'],
  champion(e, c, t, mult) {
    if (e.kind === 'ogre') e.damage = Math.round(c.damage * mult * t.hordeDamage * t.massStart);
    if (e.kind === 'shaman') e.wight = true;
    if (e.kind === 'hexer') e.necro = true;
    if (e.kind === 'ogre') e.absorbed = 0;
  },
  // The Shambling Mass is there from the start (it eats the guard), the Ghoul comes in Q2, and the Death Knight (the
  // second scorer's role) arrives at halftime as the Lich's lieutenant, on either path.
  quarters(rest) {
    rest.forEach((e) => (e.quarter = e.kind === 'ogre' ? 1 : e.kind === 'sharpshooter' ? 3 : 2));
  },
  // The Lich only comes from the Necromancer's transformation at halftime.
  bossQuarter: 99,
  // Fewer, tougher dead: 1 per skeletonPer opposing points. They all stand guard from the start, and the open graves add more each turn.
  minionCount: (teams, t) => teams.reduce((s, x) => s + Math.floor(x.pts / t.skeletonPer), 0),
  minionsAtTipOff: true,
  minionHp: (t) => t.skeletonHp,
  minionFields: { undead: 99 },
  minionOnObjective: () => true,
  // The open graves (tuning.graves) raise a skeleton each enemy turn while the ritual lasts, until consecrated; the phylactery holds his soul.
  addEnemies({ enemies, tuning, enc, newId }) {
    const object = (kind: EnemyKind, quarter: number, hp: number, armor: number, points: number): Enemy => ({
      ...minion(newId(), tuning, quarter, enc),
      kind,
      name: enemyInfo(kind, enc).name,
      maxHp: hp,
      hp,
      damage: 0,
      armor,
      points,
      undead: undefined,
    });
    for (let i = 0; i < tuning.graves; i++) enemies.push(object('grave', 1, 6, 0, 3));
    enemies.push(object('phylactery', 1, tuning.phylacteryHp, 0, tuning.phylacteryPoints));
  },
  // The ritual, and the Wight's bounty, open to the end of Q1.
  initialState: () => ({ crypt: { ritual: { phase: 'ritual', scored: 0 }, bounty: 'open' } }),
  holy: true,
  guarded: cryptGuarded,
  // Graves and the phylactery are only hit on purpose, and the Necromancer not at all while warded.
  splitSkips: (g, e) => e.kind === 'grave' || e.kind === 'phylactery' || (!!e.necro && warded(g)),
  downInstead: restlessDead,
  strikeMult: cryptStrikeMult,
  damageTo: cryptDamageTo,
  afterStrike: cryptAfterStrike,
  takedownOf: cryptTakedownOf,
  onTakedown: cryptOnTakedown,
  setups: raiseDead,
  afterCall: cryptAfterCall,
  objective: cryptObjective,
  commandName: 'Dark Command',
  enervateName: 'Paralyzing Claws',
  endOfPossession(g, frames) {
    reknit(g, frames);
    for (const e of g.enemies) if (e.intangible) e.solid = false;
    // The Wight's bounty runs out at the end of Q1.
    if (g.crypt!.bounty === 'open' && g.possession === 2) {
      g.crypt!.bounty = 'lost';
      g.log.push({ t: 'The Wight bounty expires.', side: 'info' });
    }
    return pilesRise(g, frames);
  },
  returns: wraithReturns,
  atHalftime: cryptHalftime,
  objectiveValue: cryptValue,
};
