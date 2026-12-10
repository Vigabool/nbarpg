// The Standing Stones: five stones in a row (see docs/concept-standing-stones.md). The Hold objective: a Sway meter on
// each stone that both sides fill; whoever fills one claims it and scores every turn they keep it.
import type { EncounterDef } from '../types';
import { stonesValue } from './bot';
import { stonesAfterHit, stonesAfterStep, stonesDamage } from './play';
import { STONES, newChanter, newStone, ringRoom, stonesOf, workerTarget } from './rules';
import { stonesHordeStep, stonesTurn, stonesTurnStart } from './turn';

export const standingStones: EncounterDef = {
  id: 'standing-stones',
  seedSalt: 640219,
  minionHp: (t) => t.stonesChanterHp,
  minionPoints: (t) => t.stonesChanterPoints,
  // A few chanters in the ring at tip-off; more step in every enemy turn (turn.ts).
  minionCount: (_teams, t) => t.stonesChantStart,
  minionsAtTipOff: true,
  minionOnObjective: () => true,
  // The Antlered Champion, the Druid and the Guardian from tip-off; the Trickster on P2 (held to Q2 and called in early);
  // the Archer in Q2. The Horned King comes at the eclipse.
  openers: ['hexer', 'shaman', 'ogre'],
  champion(e, _c, t) {
    if (e.kind === 'cutthroat') e.quick = true;
    if (e.kind === 'ogre') {
      e.armor = t.stonesGuardianArmor;
      e.maxHp = e.hp = Math.round(e.maxHp * t.stonesGuardianHp);
    }
    if (e.kind === 'sharpshooter') e.fuse = t.stonesMoonEvery;
  },
  quarters: (rest, t) => rest.forEach((e) => (e.quarter = e.quarter || { cutthroat: t.stonesTricksterP > 1 ? 2 : 1, sharpshooter: 2 }[e.kind as string] || 1)),
  beforeArrivals(g, q) {
    if (g.possession >= g.tuning.stonesTricksterP - 1)
      for (const e of g.enemies) if (e.kind === 'cutthroat' && !e.arrived && e.hp > 0 && e.quarter > q) e.quarter = q;
  },
  bossQuarter: 3,
  addEnemies: ({ enemies, newId }) => {
    for (let i = 0; i < STONES; i++) enemies.push(newStone(newId(), i));
  },
  initialState: (t) => ({
    stones: {
      owner: Array(STONES).fill(null),
      sway: Array(STONES).fill(0),
      work: Array(STONES).fill(0),
      applied: Array(STONES).fill(0),
      hordeFill: Array(STONES).fill(0),
      ward: t.stonesBriarHp,
      eclipse: false,
      claims: { party: 0, horde: 0 },
      held: { party: 0, horde: 0 },
      pts: { party: 0, horde: 0 },
      log: [],
      snipes: 0,
      moonshots: 0,
      moonSpoiled: 0,
      wardTorn: 0,
      chantFill: 0,
      riteFill: 0,
      kingFill: 0,
    },
  }),
  // The Druid strikes himself in Gore when no striker is left, so the horde always has a play.
  standIns: true,
  destroyedText: { what: 'the eclipse passes', why: 'the stones are quiet, and the field is yours' },
  sanctuaryText: () =>
    'the chanting and the Rites are held back, the horde scores nothing for the stones, and every hero has Armor +3, this enemy turn and the next',
  // The stones: only hit on purpose (area moves pass it by), in no horde play, and Taunt and Disable don't touch it.
  dormant: (e) => e.kind === 'circle',
  // The Druid stands behind his briar ward: tear it (hit the Great Stone) before he can be hit.
  guarded: (g, e) => (e.kind === 'shaman' && (g.stones?.ward ?? 0) > 0 ? 'the Druid stands behind the briar ward: tear it first' : undefined),
  // Aimed at a stone, a Split's second hit goes to the biggest takedown, not the weakest chanter.
  splitOrder: (_g, primary, a, b) => (primary.kind === 'circle' ? b.points - a.points : 0),
  splitSkips: (g, e) => e.kind === 'circle' || (e.kind === 'shaman' && (g.stones?.ward ?? 0) > 0),
  statusProof: (_g, e) => (e.kind === 'circle' ? 'A standing stone' : undefined),
  damageTo: (g, e, d, hit) => stonesDamage(g, e, d, hit),
  afterHit(g, e, dealt, _by, note) {
    stonesAfterHit(g, e, dealt, note);
  },
  afterStep(g, frames, step) {
    stonesAfterStep(g, frames, step.by);
  },
  heroTarget: (g, rule, heroes) => (rule === 'worker' ? workerTarget(g, heroes) : undefined),
  hordeStep: (g, kind, actor, call, frames) => stonesHordeStep(g, kind, actor, call, frames),
  // Gore: antlers aren't dodged.
  strikeSure: () => true,
  onTakedown(g, e, _by, k) {
    const s = g.stones;
    if (!s) return;
    if (e.kind === 'hornedKing') {
      s.kingDownAt = g.possession;
      k.text += ': the Host breaks, no more chanters step in';
    } else if (e.kind === 'shaman') {
      s.druidDownAt = g.possession;
      if (s.ward > 0) k.text += ': the briar ward withers';
      s.ward = 0;
    } else if (e.kind === 'ogre') {
      s.guardianDownAt = g.possession;
      k.text += ': no more box-out';
    }
  },
  turnStart: (g, frames) => {
    stonesTurnStart(g, frames);
  },
  objective: (g, t) => stonesTurn(g, t.frames),
  // The eclipse: the Great Stone pays double, and a new wave of chanters steps into the ring.
  atHalftime(g) {
    const s = stonesOf(g);
    s.eclipse = true;
    const n = Math.min(ringRoom(g), g.tuning.stonesHalfWave);
    for (let i = 0; i < n; i++) g.enemies.push(newChanter(g));
  },
  objectiveValue: stonesValue,
};
