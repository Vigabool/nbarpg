/** The Standing Stones' enemy turn: your hold, the chanters step in and chant, then (after Gore) the King's Rite, Moonshot, the ward and the horde's hold. */
import { CLASS_INFO } from '../../content';
import { countdown, disabledTag, hordeHit, snapshot, type Enemy, type Frame, type Game, type HordeCall } from '../../engine';
import { archer, chanters, circle, druid, holdScores, hordeWorks, king, kingRite, newChanter, stepIns, stonesOf, topScorer } from './rules';

/** The start of the enemy turn: the party's hold for its possession, then the chanters step in and chant at once. */
export function stonesTurnStart(g: Game, frames: Frame[]) {
  const s = stonesOf(g);
  s.work = 0;
  s.applied = 0;
  holdScores(g, 'party', frames);
  const n = stepIns(g);
  for (let i = 0; i < n; i++) g.enemies.push(newChanter(g));
  if (n)
    frames.push({
      game: snapshot(g),
      text: `${n} Thornfolk chanter${n === 1 ? ' steps' : 's step'} into the ring.`,
      side: 'horde',
      target: circle(g)?.id,
      tag: { ev: 'chant-in', chanters: n },
    });
  // Sanctuary holds the chanting back.
  const c = chanters(g).length;
  if (c && g.sanctuary <= 0) hordeWorks(g, c * g.tuning.stonesChant, frames, 'chant');
}

/** The Druid's Rite, a step in Gore: the Sway +stonesRiteStep (a stop cancels it with the play). */
export function rite(g: Game, actor: Enemy, frames: Frame[]) {
  if (g.sanctuary > 0) return;
  hordeWorks(g, g.tuning.stonesRiteStep, frames, 'rite', actor);
}

/** The horde's objective turn, after its called play: the King's Rite, Moonshot, the briar ward regrowing, and the horde's hold. */
export function stonesTurn(g: Game, frames: Frame[]) {
  const s = stonesOf(g);
  const t = g.tuning;
  const held = g.sanctuary > 0;
  const k = king(g);
  if (k && !held) hordeWorks(g, kingRite(g), frames, 'king', k);
  // Moonshot: drawn on your top scorer one turn, loosed the next (Sure, ×stonesMoonMult) unless a hit of stonesMoonBreak spoils it.
  const a = archer(g);
  if (a && a.disabled)
    frames.push({ game: snapshot(g), text: `${a.name} is Disabled: no Moonshot this turn.`, side: 'party', actor: a.id, tag: disabledTag(a, 'moonshot') });
  else if (a && t.stonesMoonEvery > 0) {
    if (countdown(a, t.stonesMoonEvery)) {
      const target = s.moonTarget && g.heroes[s.moonTarget].hp > 0 && g.heroes[s.moonTarget].benched === 0 ? s.moonTarget : topScorer(g);
      s.moonTarget = undefined;
      if (target) {
        s.moonshots += 1;
        frames.push({
          game: snapshot(g),
          text: `🌙 ${a.name} looses the Moonshot at the ${CLASS_INFO[target].name}.`,
          side: 'horde',
          actor: a.id,
          target,
          tag: { ev: 'moonshot', who: a.name, step: 'looses', hero: target },
        });
        hordeHit(g, a, target, Math.round(a.damage * (t.stonesMoonMult - 1)), {}, new Set(), frames, 'Moonshot', { sure: true });
      }
    } else {
      s.moonTarget = topScorer(g);
      if (s.moonTarget)
        frames.push({
          game: snapshot(g),
          text: `🌙 ${a.name} draws on the ${CLASS_INFO[s.moonTarget].name}, your top scorer: the Moonshot flies next turn (Sure, ×${t.stonesMoonMult}) unless a hit of ${t.stonesMoonBreak} or more on the Archer spoils it.`,
          side: 'horde',
          actor: a.id,
          target: s.moonTarget,
          tag: { ev: 'moonshot', who: a.name, step: 'draws', hero: s.moonTarget },
        });
    }
  }
  // The briar ward regrows while the Druid stands.
  const d = druid(g);
  if (d && s.ward <= 0 && t.stonesBriarHp > 0) {
    if (d.disabled)
      frames.push({
        game: snapshot(g),
        text: `${d.name} is Disabled: the briar ward doesn’t grow this turn.`,
        side: 'party',
        actor: d.id,
        tag: disabledTag(d, 'ward'),
      });
    else if (countdown(d, t.stonesBriarRegrow)) {
      s.ward = t.stonesBriarHp;
      frames.push({
        game: snapshot(g),
        text: `🌿 ${d.name} regrows the briar ward on the stones (${s.ward} HP): your hits on the Circle tear through it first.`,
        side: 'horde',
        actor: d.id,
        target: circle(g)?.id,
        tag: { ev: 'briar', who: d.name, step: 'regrows' },
      });
    } else
      frames.push({
        game: snapshot(g),
        text: `🌿 ${d.name} tends the briars: the ward regrows next turn.`,
        side: 'horde',
        actor: d.id,
        target: circle(g)?.id,
        tag: { ev: 'briar', who: d.name, step: 'grows' },
      });
  }
  if (!held) holdScores(g, 'horde', frames);
}

/** The Rite step (hordeStep). */
export function stonesHordeStep(g: Game, kind: string, actor: Enemy, _call: HordeCall, frames: Frame[]) {
  if (kind === 'rite') rite(g, actor, frames);
}
