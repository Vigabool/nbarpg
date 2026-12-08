// The Goblin Raid's setup: its Champions' sizes and traits, the extra Sappers, the quarter script and the late arrivals.
import { minion, type Enemy } from '../../engine';
import { enemyInfo, tierIndex, type EnemyKind } from '../../content';
import type { EncounterDef } from '../types';

// The Troll is big (trollHp), the Sapper a specialist between a goblin and a Champion; the Sharpshooter is Quick.
export const raidChampion: EncounterDef['champion'] = (e, c, t, mult) => {
  if (e.kind === 'ogre' || e.kind === 'cutthroat') {
    const hp = e.kind === 'ogre' ? c.hp * t.trollHp : t.sapperHp / t.championHp / mult;
    e.maxHp = Math.round(hp * mult * t.championHp);
    e.hp = Math.round(hp * mult * t.championHp);
  }
  if (e.kind === 'cutthroat' && !e.boss) e.points = t.sapperPoints;
  if (e.kind === 'sharpshooter') e.quick = true;
  if (e.kind === 'ogre') e.troll = true;
  if (e.kind === 'chieftain') e.armor = 2;
  if (e.kind === 'cutthroat') {
    e.sapper = true;
    e.fuse = 1;
  }
  if (e.kind === 'shaman') e.fuse = t.boltCharge;
};

// More Sappers, one a quarter (the steals leader's is the first).
export const raidMoreChampions: EncounterDef['moreChampions'] = (champs, t, newId) => {
  const sapper = champs.find((e) => e.sapper);
  if (sapper) for (let i = 1; i < t.sappers; i++) champs.push({ ...sapper, id: newId(), player: undefined, team: undefined, champ: false, quarter: i + 1 });
};

// The Chieftain, his Troll, the Sharpshooter and the first Sapper are there from tip-off (the Sharpshooter at sharpQ).
export const raidQuarters: EncounterDef['quarters'] = (rest, t) => {
  rest.forEach((e) => (e.quarter = e.quarter || (e.kind === 'sharpshooter' ? t.sharpQ : 1)));
};

// The late arrivals: the Bugbear Brute, the Goblin Firebomber and the Wolf Riders. The Chieftain leads from behind.
export const raidAddEnemies: EncounterDef['addEnemies'] = ({ enemies, champs, tuning, enc, newId }) => {
  // The Chieftain leads from behind the lines until he's needed as a finisher.
  if (tuning.chiefAloof) for (const e of champs) if (e.kind === 'chieftain') e.aloof = true;
  // The Bugbear Brute: a Q2 shield with Taunt and Armor, sized from the week's other strikers.
  if (tuning.brute) {
    const base = champs.filter((e) => e.kind === 'hexer' || e.kind === 'sharpshooter' || e.kind === 'shaman');
    if (base.length) {
      const avg = (f: (e: Enemy) => number) => base.reduce((s, e) => s + f(e), 0) / base.length;
      const tierOf = [...base].sort((a, b) => tierIndex(a.tier ?? 'cold') - tierIndex(b.tier ?? 'cold'))[Math.floor(base.length / 2)].tier;
      const hp = Math.round(avg((e) => e.maxHp) * tuning.bruteHp);
      enemies.push({
        ...base[0],
        id: newId(),
        kind: 'brute',
        name: enemyInfo('brute', enc).name,
        player: undefined,
        team: undefined,
        tier: tierOf,
        maxHp: hp,
        hp,
        damage: Math.round(avg((e) => e.damage)),
        armor: tuning.bruteArmor,
        points: tuning.championPoints + (tierOf === 'elite' ? 2 : 0),
        quarter: tuning.bruteQ,
        taunts: true,
        quick: false,
        fuse: undefined,
        wight: undefined,
        necro: undefined,
      });
    }
  }
  // The Goblin Firebomber: arrives with the Brute, a splash setup for the horde's strike.
  if (tuning.firebomber) {
    const base = champs.filter((e) => e.kind === 'hexer' || e.kind === 'sharpshooter' || e.kind === 'shaman');
    if (base.length) {
      const hp = Math.round((base.reduce((s, e) => s + e.maxHp, 0) / base.length) * tuning.fbHp);
      const tierOf = [...base].sort((a, b) => tierIndex(a.tier ?? 'cold') - tierIndex(b.tier ?? 'cold'))[Math.floor(base.length / 2)].tier;
      enemies.push({
        ...base[0],
        id: newId(),
        kind: 'firebomber',
        name: enemyInfo('firebomber', enc).name,
        player: undefined,
        team: undefined,
        tier: tierOf,
        maxHp: hp,
        hp,
        damage: tuning.fbSplash,
        armor: 0,
        points: tuning.championPoints + (tierOf === 'elite' ? 2 : 0),
        quarter: tuning.bruteQ,
        taunts: false,
        quick: false,
        fuse: undefined,
        wight: undefined,
        necro: undefined,
      });
    }
  }
  // The Wolf Riders: outriders at halftime, Dodge.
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
  for (let i = 0; i < tuning.wolfRiders; i++)
    enemies.push({ ...object('wolf', tuning.wolfQ, tuning.wolfHp, 0, tuning.wolfPoints), damage: 3, quick: !!tuning.wolfQuick });
};
