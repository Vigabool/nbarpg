// The Hydra's Fen in the party's play: a head cut by fire or Pierce as a step's main target is seared at once; any other
// cut (a spread or split hit too, unless hydraSplashSears) leaves a stump. Fire
// or a Piercing hit sears a stump; nothing else touches it. The Heart's scales, and the slay.
import type { Cls } from '../../content';
import type { Enemy, Game } from '../../engine';
import type { TakedownNote } from '../types';
import { isHead, newStump, syncScales } from './rules';

/** A hit's damage on a stump (fire or Pierce sears it; nothing else does anything) and on a head (the killing blow remembers whether it sears). */
export function hydraDamage(g: Game, e: Enemy, d: number, hit: { fire: boolean; pierce?: boolean; primary?: boolean; note: (s: string) => void }): number {
  if (!g.hydra) return d;
  const sears = hit.fire || !!hit.pierce;
  if (e.kind === 'stump') {
    if (sears) {
      hit.note(`${hit.fire ? 'fire' : 'Pierce'} sears the stump shut`);
      return Math.max(d, e.hp);
    }
    hit.note('the stump needs fire or Pierce to sear');
    g.hydra.fizzled = (g.hydra.fizzled ?? 0) + 1;
    return 0;
  }
  if (isHead(e)) {
    const kill = e.hp > 0 && Math.round(d) >= e.hp;
    const main = hit.primary !== false || !!g.tuning.hydraSplashSears;
    e.searKill = kill ? sears && main : undefined;
    e.splashCut = kill && sears && !main ? true : undefined;
  }
  return d;
}

/** The Fen's own takedowns: a stump seared, the Heart pierced. Undefined for anything else. */
export function hydraTakedownOf(g: Game, e: Enemy, _by: Cls, pts: number): string | undefined {
  const st = g.hydra;
  if (!st) return undefined;
  if (e.kind === 'stump') {
    st.seared += 1;
    st.stumpsSeared += 1;
    syncScales(g);
    g.stats.party.objectives += pts;
    return `🔥 The stump is seared shut${pts ? `: +${pts}` : ''}. No heads grow back, and a scale falls from the Heart`;
  }
  if (e.kind === 'hydraHeart') {
    st.slain = true;
    st.heartDownAt = g.possession;
    g.stats.party.takedowns += pts;
    return `❤️ The Hydra’s Heart is pierced: +${pts}. The fen is yours, and the heroes win`;
  }
  return undefined;
}

/** A head cut: seared at once by fire or Pierce, or it leaves a stump. The Tail down: no more Tail Sweep. */
export function hydraOnTakedown(g: Game, e: Enemy, by: Cls, k: TakedownNote) {
  const st = g.hydra;
  if (!st) return;
  if (e.kind === 'ogre') {
    st.tailDownAt = g.possession;
    k.text += ': no more Tail Sweep';
    return;
  }
  if (!isHead(e)) return;
  st.cuts += 1;
  st.cutter = by;
  if (e.searKill) {
    st.seared += 1;
    st.searedCuts += 1;
    syncScales(g);
    k.text += ': 🔥 seared as it’s cut, so nothing grows back (a scale falls from the Heart)';
  } else {
    g.enemies.push(newStump(g, g.tuning.hydraStumpFuse, e));
    k.text += `: 🩸 ${e.splashCut ? 'it falls to the spread, not the main hit, so it' : 'it'} leaves a stump. ${g.tuning.hydraRegrow} heads grow from it unless you sear it with fire or Pierce by the end of your next possession`;
  }
  e.searKill = undefined;
  e.splashCut = undefined;
}
