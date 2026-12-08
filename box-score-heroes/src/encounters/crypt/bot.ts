/** The bot's read of the Crypt: what a play does to the ritual, the graves, the phylactery and the loose dead. */
import { BOT, onField, type Game } from '../../engine';
import type { BotPath } from '../../content';
import { phylactery } from './rules';

/**
 * The ritual's clock until halftime, looking a few turns ahead: dead that stay down stop feeding it (a weapon kill only
 * leaves a bone pile that still feeds it and rises again), closed graves raise no more skeletons, and taking the
 * Necromancer down stops the clock; the phylactery matters after. `game` is the game once the play has run.
 */
export function cryptValue(g: Game, game: Game, path?: BotPath): number {
  // The Crypt: the ritual's clock until halftime. Skeletons destroyed for good open the ward on the Necromancer,
  // closed graves stop raising more, and taking him down stops the clock; the phylactery matters after.
  const left = Math.max(0, 6 - g.possession);
  const openGraves = (x: Game) => onField(x).filter((e) => e.kind === 'grave').length;
  const standing = (x: Game) => onField(x).filter((e) => e.kind === 'minion').length;
  let objective = 0;
  if (path === 'lich') {
    // Preparing for the Lich: the guard and graves don't matter (skeletons are just their takedown points);
    // every point of damage on the phylactery counts toward the 6 its break is worth once the Lich is up.
    const ph = g.enemies.find((e) => e.kind === 'phylactery' && e.hp > 0);
    if (ph) {
      const after = game.enemies.find((e) => e.id === ph.id)?.hp ?? 0;
      objective += (ph.hp - Math.max(0, after)) * (6 / ph.maxHp);
      // When skeletons guard the phylactery after the ritual, every skeleton destroyed opens the way to it.
      if (g.tuning.phylWard > 0) objective += (standing(g) - standing(game)) * 0.6;
    }
    // When open graves feed the ritual, closing one saves its points for the rest of the first half; when the dead
    // get loose after the ritual, each open grave is another skeleton a turn waiting for halftime.
    if (g.crypt!.ritual.phase === 'ritual')
      objective += (openGraves(g) - openGraves(game)) * left * (g.tuning.graveRitual + (g.tuning.deadLoose > 0 ? 0.6 : 0));
  } else if (path === 'takedown') {
    // The takedown race: the ritual and graves don't matter; the phylactery only once the Lich needs it gone.
    if (g.crypt!.ritual.phase !== 'ritual' && phylactery(g) && !phylactery(game)) objective += 6;
  } else {
    if (g.crypt!.ritual.phase === 'ritual') {
      const clock = g.tuning.ritualClock + g.tuning.vigor * 0.5;
      objective += (standing(g) - standing(game)) * 0.6 + (openGraves(g) - openGraves(game)) * left * (0.6 + g.tuning.graveRitual);
      // Shooting the moon only pays once the phylactery is gone: taking him with it standing leaves a Wraith.
      if (game.crypt!.ritual.phase === 'broken') objective += path === 'moon' && phylactery(game) ? 0 : clock * left;
      if (path === 'moon') {
        const ph = g.enemies.find((e) => e.kind === 'phylactery' && e.hp > 0);
        if (ph) objective += (ph.hp - Math.max(0, game.enemies.find((e) => e.id === ph.id)?.hp ?? 0)) * (8 / ph.maxHp);
      }
    }
    if (phylactery(g) && !phylactery(game) && !(path === 'moon' && g.crypt!.ritual.phase === 'ritual')) objective += g.crypt!.ritual.phase === 'ritual' ? 2 : 6;
  }
  // The loose dead: each skeleton cleared (beyond the free ones, up to the cap) saves a point every turn once the
  // ritual is over; before then it's a skeleton that won't be there to score after halftime.
  if (g.tuning.deadLoose > 0) {
    const swarm = (x: Game) => Math.min(g.tuning.deadLoose, Math.max(0, standing(x) - g.tuning.deadLooseFree));
    const turns = g.crypt!.ritual.phase === 'ritual' ? 6 * 0.4 : Math.max(1, 12 - g.possession) * 0.8;
    objective += (swarm(g) - swarm(game)) * turns;
  }
  // The Shambling Mass eats a standing skeleton every enemy turn until halftime: taking it down early gives that up.
  if (BOT.massCredit && g.crypt!.ritual.phase === 'ritual') {
    const mass = g.enemies.find((e) => e.kind === 'ogre' && e.hp > 0 && e.arrived);
    if (mass && (game.enemies.find((e) => e.id === mass.id)?.hp ?? 0) <= 0) objective -= Math.min(left, standing(game)) * 0.6;
  }
  return objective;
}
