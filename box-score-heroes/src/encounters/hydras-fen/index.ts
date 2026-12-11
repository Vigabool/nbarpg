// The Hydra's Fen: cut, then burn (see docs/concept-hydras-fen.md). The advanced encounter: every head standing drips
// venom each turn, and a head cut without fire or Pierce leaves a stump that regrows two.
import type { EncounterDef } from '../types';
import { hydraValue } from './bot';
import { hydraDamage, hydraOnTakedown, hydraTakedownOf } from './play';
import { isHead } from './rules';
import { hydraHalftime, hydraTurn, markTearer } from './turn';

export const hydrasFen: EncounterDef = {
  id: 'hydras-fen',
  seedSalt: 771943,
  minionHp: (t) => t.hydraTenderHp,
  hexName: 'Gaze',
  // The Venom, Mesmer and Snatcher Heads from tip-off; the Fang Head grows in Q2; the Tail rises at halftime.
  openers: ['hexer', 'shaman', 'cutthroat'],
  champion(e, c, t, mult) {
    if (isHead(e)) {
      e.maxHp = e.hp = Math.max(1, Math.round(e.maxHp * t.hydraHeadHp));
      e.points = t.hydraHeadPoints + (e.tier === 'elite' ? 2 : 0);
    }
    if (e.kind === 'cutthroat') e.quick = true;
    if (e.kind === 'ogre') {
      e.maxHp = e.hp = Math.round(e.maxHp * t.hydraTailHp);
      e.armor = t.hydraTailArmor;
      e.fuse = 1;
    }
    if (c.boss) {
      e.maxHp = e.hp = Math.round(c.hp * t.hydraHeartHp * mult * t.championHp);
      e.points = t.hydraHeartPoints;
      e.armor = t.hydraHeartArmor;
      e.unkillable = true;
    }
  },
  quarters: (rest) => rest.forEach((e) => (e.quarter = e.quarter || { sharpshooter: 2, ogre: 3 }[e.kind as string] || 1)),
  // A regrown head from a torn-open stump is the size of an average head of this Hydra.
  beforeArrivals(g) {
    const st = g.hydra;
    if (!st || st.base.hp > 0) return;
    const hs = g.enemies.filter((e) => isHead(e) && e.champ);
    if (!hs.length) return;
    st.base = {
      hp: Math.round(hs.reduce((n, e) => n + e.maxHp, 0) / hs.length),
      damage: Math.round(hs.reduce((n, e) => n + e.damage, 0) / hs.length),
    };
  },
  initialState: () => ({
    hydra: {
      seared: 0,
      base: { hp: 0, damage: 0 },
      slain: false,
      halftimeRegrew: 0,
      venomPts: 0,
      sweepPts: 0,
      cuts: 0,
      searedCuts: 0,
      stumpsSeared: 0,
      regrew: 0,
      torn: 0,
      grown: 0,
      bodyGrown: 0,
      headsMax: 3,
      sweeps: 0,
    },
  }),
  // The Mesmer Head strikes itself in Hydra Strike when no other head is left.
  standIns: true,
  destroyedText: { what: 'the Hydra is cut down', why: 'not a head is left in the fen' },
  sanctuaryText: () => 'the venom is held back and every hero has Armor +3, this enemy turn and the next',
  statusProof: (_g, e) => (e.kind === 'stump' ? 'A stump' : undefined),
  damageTo: (g, e, d, hit) => hydraDamage(g, e, d, hit),
  takedownOf: (g, e, by, pts) => hydraTakedownOf(g, e, by, pts),
  onTakedown: (g, e, by, k) => hydraOnTakedown(g, e, by, k),
  // Hydra Strike goes after the hero who last cut a head.
  heroTarget: (g, rule, heroes) => (rule === 'finisher' && g.hydra?.cutter && heroes.some((h) => h.cls === g.hydra!.cutter) ? g.hydra.cutter : undefined),
  onHordeCall: (g) => markTearer(g),
  // A pierced Heart ends the game before the horde can answer.
  turnStart: (g) => !!g.hydra?.slain,
  objective: (g, t) => hydraTurn(g, t.frames),
  atHalftime: (g) => hydraHalftime(g),
  wonOutright: (g) => (g.hydra?.slain ? 'Hydra-slayers: the fen is yours' : undefined),
  objectiveValue: hydraValue,
};
