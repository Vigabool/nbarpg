// How the bots value a play's effect on the Caravan Run: the road, the Ford, the Torch and the whistle.
import type { BotPath } from '../../content';
import type { Game } from '../../engine';
import { blocked, captain, firebrand, fordPoints, ogre, raiders, rollValue, stallPoints, torchLit } from './rules';

/**
 * The Caravan Run's multi-turn terms for the bots (engine/bot.ts `project`). The roll itself is in the play's points
 * (it lands at the start of the horde's turn, which the bots see). On top of that: raiders down save their stall for a
 * few turns, a clear road is worth the rolls still to come, a lit torch knocked away saves its points and a mile, the
 * Captain down stops the whistle, and the Ogre down opens the road. The paths: 'road' (the wagon), 'ford' (the Ogre
 * first), 'gun' (the Champions; the wagon only as it comes).
 */
export function caravanValue(g: Game, after: Game, path?: BotPath): number {
  const w = g.wagon;
  if (!w || w.inCity) return 0;
  const left = Math.max(1, 12 - g.possession);
  const standing = (x: Game, id: string) => (x.enemies.find((e) => e.id === id)?.hp ?? 0) > 0;
  const roadW = path === 'road' ? 1.5 : path === 'gun' ? 0.5 : 1;
  let v = 0;
  // Raiders down: their stall for the next few turns.
  const down = raiders(g).filter((e) => !standing(after, e.id)).length;
  v += down * g.tuning.wagonStall * Math.min(3, left) * 0.5 * roadW;
  // The road left clear: the rolls still to come (a share, since raiders keep coming).
  if (blocked(g) && !blocked(after)) v += rollValue(after).pts * Math.min(3, left) * 0.3 * roadW;
  // The Torch about to be thrown: knocked away or its thrower down.
  const f = firebrand(g);
  if (f && torchLit(f)) {
    const fa = after.enemies.find((e) => e.id === f.id);
    if (fa && (fa.hp <= 0 || fa.fuse !== 1)) v += g.tuning.wagonTorchPoints + g.tuning.wagonMilePoints * roadW;
  }
  if (f && !standing(after, f.id)) v += ((g.tuning.wagonTorchPoints * Math.min(4, left)) / Math.max(1, g.tuning.wagonTorchEvery)) * 0.5;
  // The Captain down: no more whistling.
  const c = captain(g);
  if (c && !standing(after, c.id) && g.tuning.wagonWhistle) v += (stallPoints(g, 1) * Math.min(4, left)) / g.tuning.wagonWhistle;
  // The Ogre: his hold for the turns left, and the road behind him; on the Ford path, every point of damage is progress.
  const o = ogre(g);
  if (o) {
    const hp = Math.max(0, after.enemies.find((e) => e.id === o.id)?.hp ?? 0);
    if (hp <= 0) v += (fordPoints(g) + g.tuning.wagonMilePoints * 0.5 * roadW) * Math.min(4, left);
    if (path === 'ford') v += ((o.hp - hp) * 12) / o.maxHp;
  }
  return v;
}
