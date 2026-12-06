// The Crypt: the Necromancer's ritual to halftime, then the Lich or the Wraith (see docs/play-calling-handoff.md).
// Its helpers are in rules.ts and its enemy turn in turn.ts; the rest of its rules move here slice by slice.
import { goblin, type Enemy } from '../../engine';
import { enemyInfo, type EnemyKind } from '../../content';
import type { EncounterDef } from '../types';
import { cryptAfterStrike, cryptDamageTo, cryptGuarded, cryptOnTakedown, cryptStrikeMult, cryptTakedownOf } from './play';
import { cryptAfterCall, cryptHalftime, cryptObjective, raiseDead, reknit } from './turn';
import { cryptValue } from './bot';

export const crypt: EncounterDef = {
  id: 'crypt',
  seedSalt: 104729,
  // The Wight, the Necromancer, and the Shambling Mass (the rebounder's role), which starts small and grows by absorbing skeletons.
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
      ...goblin(newId(), tuning, quarter, enc),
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
  // The Necromancer's bounty is open until he falls or the ritual ends.
  initialState: () => ({ bounty: 'open' }),
  holy: true,
  guarded: cryptGuarded,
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
  bountyName: 'Wight',
  endOfPossession: reknit,
  atHalftime: cryptHalftime,
  objectiveValue: cryptValue,
};
