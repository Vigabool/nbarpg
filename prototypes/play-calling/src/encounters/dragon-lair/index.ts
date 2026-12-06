// The Dragon's Lair: a heist on a sleeping dragon's hoard (see docs/play-calling-handoff.md).
import { enemyInfo } from '../../content';
import { goblin, type Enemy } from '../../engine';
import type { EncounterDef } from '../types';
import { lairValue } from './bot';
import { gorgerSize, makeNoise, noiseFrame, wakesNow } from './rules';
import { chantTurn, lairTurn, settleLoot, wake } from './turn';

export const dragonLair: EncounterDef = {
  id: 'dragon-lair',
  seedSalt: 130363,
  champion(e, c, t, mult) {
    // The dragon is big and worth the most; the Magma Drake wears Armor; the Wyrmling has Dodge.
    if (e.kind === 'dragon') e.maxHp = e.hp = Math.round(c.hp * t.dragonHp * mult * t.championHp);
    if (e.kind === 'ogre') e.armor = 1;
    if (c.boss) e.points = t.dragonPoints;
    if (e.kind === 'cutthroat') e.quick = true;
    // The Scale Priest's chant, the Trapper's snares, and the dragon asleep on its hoard.
    if (e.kind === 'shaman') e.fuse = t.chantCharge;
    if (e.kind === 'sharpshooter') e.fuse = 1;
    if (e.kind === 'dragon') e.asleep = true;
  },
  // The guardians are home from tip-off; the Kobold Trapper comes in Q2 to set its snares.
  quarters: (rest) => rest.forEach((e) => (e.quarter = e.kind === 'sharpshooter' ? 2 : 1)),
  // The chests: two in Q1, then one a quarter; one of them is a Mimic. Each quarter's kobolds guard its chests.
  addEnemies({ enemies, seed, tuning, enc, newId }) {
    const mimicAt = seed % Math.max(1, tuning.chests);
    const chests: Enemy[] = [];
    for (let i = 0; i < tuning.chests; i++) {
      const c = goblin(newId(), tuning, i < 2 ? 1 : i === 2 ? 2 : 3, enc);
      chests.push({
        ...c,
        kind: 'chest',
        name: enemyInfo('chest', enc).name,
        maxHp: tuning.chestHp,
        hp: tuning.chestHp,
        damage: 0,
        points: tuning.chestPoints,
        ...(i === mimicAt ? { mimic: true } : {}),
      });
    }
    const kobolds = enemies.filter((e) => e.kind === 'goblin');
    for (const q of [1, 2, 3]) {
      const cs = chests.filter((c) => c.quarter === q);
      if (!cs.length) continue;
      // At most chestGuards per chest; the rest are loose on the floor.
      kobolds
        .filter((k) => k.quarter === q)
        .slice(0, cs.length * tuning.chestGuards)
        .forEach((k, i) => (k.guardOf = cs[i % cs.length].id));
    }
    enemies.push(...chests);
    // The fire vents: built into the lair, each erupting every ventEvery turns, staggered.
    for (let i = 0; i < tuning.vents; i++)
      enemies.push({
        ...goblin(newId(), tuning, 1, enc),
        kind: 'vent',
        name: enemyInfo('vent', enc).name,
        maxHp: tuning.ventHp,
        hp: tuning.ventHp,
        damage: 0,
        points: 1,
        fuse: Math.min(tuning.ventEvery, 2 + i),
        trapDmg: tuning.ventDamage,
      });
    // The Gorger: rises at halftime, sized by the first half's bodies (set when it arrives).
    enemies.push({
      ...goblin(newId(), tuning, 3, enc),
      kind: 'gorger',
      name: enemyInfo('gorger', enc).name,
      maxHp: tuning.gorgerHp,
      hp: tuning.gorgerHp,
      damage: tuning.gorgerDmg,
      points: tuning.gorgerPoints,
    });
  },
  initialState: (t) => ({ lair: { meter: 0, max: t.sleepMax, awake: false, ambushed: false, loot: 0, stolen: 0, opened: 0, fury: 0, slain: false } }),
  onArrive(g, e) {
    // The Gorger rises at halftime, sized by the first half's bodies, and its rising makes noise.
    if (e.kind !== 'gorger' || !g.lair) return;
    const meals = g.lair.meals ?? 0;
    e.maxHp = e.hp = gorgerSize(g.tuning, meals);
    g.lair.gorger = { size: e.maxHp, swallows: 0, breaks: 0, cuts: 0 };
    e.damage = g.tuning.gorgerDmg + Math.floor(meals / g.tuning.gorgerDmgStep);
    makeNoise(g, g.tuning.gorgerNoise, 'the Gorger rising');
  },
  // Slaying the dragon wins.
  wonOutright: (g) => (g.lair?.slain ? 'Dragonslayers: the lair is yours' : undefined),
  turnStart(g, frames) {
    // A slain dragon ends the game before the horde can answer.
    if (g.lair?.slain) return true;
    // What the party's play added to the sleep meter.
    noiseFrame(g, frames);
  },
  setups(g, frames) {
    // The Scale Priest's chant, then the dragon wakes if the meter is full or a hit stirred it.
    chantTurn(g, frames);
    if (wakesNow(g)) wake(g, frames);
  },
  // Snares and vents, the Trapper, the Gorger, the kobolds and the Wyrmling, and the dragon's breath.
  objective: (g, t) => lairTurn(g, t.frames),
  objectiveValue: lairValue,
  final: settleLoot,
};
