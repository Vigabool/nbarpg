// How the bots value a play's effect on the Hydra's Fen: the heads and the venom they'll drip, the stumps that will
// regrow, the seared stumps (the Heart's scales), the Heart and the Tail.
import type { BotPath } from '../../content';
import type { Game } from '../../engine';
import { heads, stumps, venomOf } from './rules';

const env = (k: string, d: number) => Number((typeof process !== 'undefined' && process.env?.[k]) || d);
const HEAD_W = env('HYDRA_HEAD_W', 0.6);
const STUMP_W = env('HYDRA_STUMP_W', 0.8);
const HEART_W = env('HYDRA_HEART_W', 1);

/**
 * The Hydra's Fen's terms for the bots (engine/bot.ts `project`). The venom is objective points, which `project` leaves
 * out, so the venom of the horde's turn the bots see (`seen`) counts here. Looking a few turns ahead: the heads standing
 * after that turn (each drips every turn to come), the stumps that will regrow (each is `hydraRegrow` heads more), the
 * seared stumps (the Heart's scales) and the Heart's HP. The paths: 'sear' (heads and stumps weigh more), 'heart' (the
 * Heart weighs most, the heads less), 'grow' (the heads' venom weighs less: takedowns are the point).
 */
export function hydraValue(g: Game, after: Game, path: BotPath | undefined, seen: Game): number {
  const s0 = g.hydra;
  const s1 = seen.hydra;
  if (!s0 || !s1) return 0;
  const t = g.tuning;
  const left = Math.max(1, 12 - g.possession);
  const turns = Math.min(5, left - 1) * HEAD_W * (path === 'grow' ? 0.5 : path === 'sear' ? 1.25 : path === 'heart' ? 0.7 : 1);
  let v = 0;
  // The venom on the horde's turn.
  v -= (seen.stats.horde.objective - g.stats.horde.objective) * 0.9;
  // The heads after the horde's turn, and the stumps still waiting to regrow.
  const future = (x: Game) => {
    const h = heads(x).length;
    const grow = Math.min(Math.max(0, t.hydraMaxHeads - h), stumps(x).length * t.hydraRegrow);
    return venomOf(x, h) + (venomOf(x, h + grow) - venomOf(x, h)) * STUMP_W;
  };
  v -= (future(seen) - future(g)) * turns;
  // Seared stumps strip the Heart's scales: worth more on the way to the Heart.
  v += (s1.seared - s0.seared) * (path === 'heart' ? 1.5 : 1);
  // The Heart's HP: the slay, a share of its worth per point.
  const hp = (x: Game) => x.enemies.find((e) => e.kind === 'hydraHeart')?.hp ?? 0;
  const max = g.enemies.find((e) => e.kind === 'hydraHeart')?.maxHp ?? 1;
  const dmg = hp(g) - hp(after);
  if (dmg > 0) v += ((dmg * (t.hydraHeartPoints + 2 * left)) / max) * HEART_W * (path === 'heart' ? 1.6 : 0.6);
  // The Tail down: no more Tail Sweep.
  const tl = g.enemies.find((e) => e.kind === 'ogre' && e.arrived && e.hp > 0);
  if (tl && (after.enemies.find((e) => e.id === tl.id)?.hp ?? 0) <= 0) v += t.hydraSweepPoints * 0.5 * Math.min(3, left / 2);
  return v;
}
