/**
 * Checks on the party's plays: whether one can be called now, whether its shape is legal, and whether a pass helps.
 */
import { CLASS_INFO, MOVE, isFinisher, type Cls, type Move, type Play } from '../content';
import type { Game } from './state';

export function playAvailable(g: Game, play: Play): { ok: boolean; why?: string } {
  const need: Partial<Record<Cls, number>> = {};
  for (const s of play.steps) need[s.cls] = (need[s.cls] ?? 0) + 1;
  for (const [c, n] of Object.entries(need) as [Cls, number][]) {
    const h = g.heroes[c];
    if (h.benched > 0 || h.hp <= 0) return { ok: false, why: `${CLASS_INFO[c].name} is on the bench` };
    if (h.swallowed) return { ok: false, why: `${CLASS_INFO[c].name} is inside the Gorger` };
    if (h.outside) return { ok: false, why: `${CLASS_INFO[c].name} was thrown out: back next possession` };
    if (h.touches < n) return { ok: false, why: `${CLASS_INFO[c].name} is out of touches` };
  }
  for (const s of play.steps) {
    const m = MOVE[s.move];
    if (m.kind === 'signature' && !g.heroes[s.cls].dd) return { ok: false, why: `${m.name} needs a double-double` };
    if (m.kind === 'legendary' && !g.heroes[s.cls].td) return { ok: false, why: `${m.name} needs a triple-double` };
    if ((m.kind === 'signature' || m.kind === 'legendary') && g.heroes[s.cls].usedSpecial.includes(m.id)) return { ok: false, why: `${m.name} is used` };
  }
  return { ok: true };
}

/** Problems with a play's shape (for the designer). */
export function validatePlay(steps: { cls: Cls; move: string }[]): string[] {
  const out: string[] = [];
  if (steps.length < 2 || steps.length > 4) out.push('A play has 2 to 4 steps.');
  steps.forEach((s, i) => {
    if (MOVE[s.move]?.cls !== s.cls) out.push(`Step ${i + 1}: pick a move for this hero.`);
    const m = MOVE[s.move];
    if (m && isFinisher(m) && i !== steps.length - 1) out.push(`Step ${i + 1}: finishers go last.`);
  });
  const last = steps[steps.length - 1];
  if (last && MOVE[last.move] && !isFinisher(MOVE[last.move])) out.push('The last step must be a finisher.');
  const counts: Record<string, number> = {};
  for (const s of steps) counts[s.cls] = (counts[s.cls] ?? 0) + 1;
  for (const [c, n] of Object.entries(counts)) if (n > 1) out.push(`${CLASS_INFO[c as Cls].name} can only take part once.`);
  return out;
}

/** Whether an enabler helps the step it's passed to. */
export function passHelps(from: Move, to: Move | undefined): boolean {
  const e = from.enabler;
  if (!e || !to) return false;
  const deals = (to.damage ?? 0) > 0;
  if (e.kind === 'armor') return true;
  if (e.kind === 'split') return deals && to.targets !== 'all';
  if (e.kind === 'guided') return deals && to.targets !== 'all';
  return deals;
}
