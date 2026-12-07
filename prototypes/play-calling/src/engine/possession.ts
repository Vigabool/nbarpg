/**
 * A whole possession: the party's play (called or built live, step by step), the horde's turn, and the end of the possession
 * (statuses fade, the bench counts down, the game may end).
 */
import { CLASSES, CLASS_INFO, MOVE, isFinisher, type Cls, type Play, type PlayStep } from '../content';
import { encounterDef } from '../encounters';
import { piles } from '../encounters/crypt/rules';
import { clone, snapshot, type Defense, type Frame, type Game } from './state';
import { arrive } from './setup';
import { activeHeroes, isObject, onField } from './queries';
import { callHorde, enemyTurn } from './horde';
import { doStep, emptyCarry, type StepCtx } from './step';

/**
 * Run the party's play on a primary target, then (unless preview) the enemy turn.
 * Returns every frame so the UI can replay the possession.
 */
export function runPossession(g0: Game, play: Play, primaryId: string, defense: Defense, opts: { preview?: boolean } = {}): { game: Game; frames: Frame[] } {
  const g = clone(g0);
  const frames: Frame[] = [];
  const rec = !opts.preview;
  // Saved plays are presets now: no scouting penalty for calling one again.
  const scouted = false;
  g.stats.plays[play.id] ??= { calls: 0, pts: 0 };
  g.stats.plays[play.id].calls += 1;
  g.last = { crewDowns: {}, clericHealed: 0 };
  if (scouted)
    frames.push({
      game: rec ? snapshot(g) : g,
      text: `${play.name} was just run: the defense has it scouted, so its passes count for half.`,
      side: 'info',
      tag: { ev: 'scouted' },
    });
  const startScore = g.score.party;

  const ctx: StepCtx = { g, frames, rec, carry: emptyCarry(), scouted, playId: play.id };
  play.steps.forEach((step, i) => doStep(ctx, step, i, primaryId));

  g.log.push({ t: `${play.name}: +${g.score.party - startScore}`, side: 'party', pts: g.score.party - startScore });
  g.lastPlayId = play.id;
  // Exposed fades at the end of the possession (a Mark lasts one more).
  for (const e of g.enemies) e.exposed = Math.max(0, e.exposed - 1);

  if (opts.preview) return { game: g, frames };

  const inPlay = new Set(play.steps.map((s) => s.cls));
  const partyEnd = frames.length;
  enemyTurn(g, inPlay, defense, frames);
  endPossession(g, frames);
  markPhases(frames, partyEnd);
  return { game: g, frames };
}

export interface Live {
  ctx: StepCtx;
  steps: PlayStep[];
  startScore: number;
}

/** Starts a possession the player builds step by step. `playId` credits the calls and points to a saved play the steps match (halftime's play stats); otherwise they go to 'live'. */
export function beginLive(g0: Game, playId = 'live'): Live {
  const g = clone(g0);
  g.last = { crewDowns: {}, clericHealed: 0 };
  g.stats.plays[playId] ??= { calls: 0, pts: 0 };
  g.stats.plays[playId].calls += 1;
  return { ctx: { g, frames: [], rec: true, carry: emptyCarry(), scouted: false, playId }, steps: [], startScore: g.score.party };
}

export function liveStep(l0: Live, step: PlayStep, targetId?: string, picks?: string[]): Live {
  const l = structuredClone(l0);
  doStep(l.ctx, step, l.steps.length, targetId ?? picks?.[0] ?? onField(l.ctx.g)[0]?.id ?? '', picks);
  l.steps.push(step);
  return l;
}

/** A step without the replay frames, for searching many possessions quickly. */
export function liveStepFast(l: Live, step: PlayStep, targetId?: string, picks?: string[]): Live {
  const ctx: StepCtx = { ...l.ctx, g: clone(l.ctx.g), frames: [], rec: false, carry: { ...l.ctx.carry } };
  doStep(ctx, step, l.steps.length, targetId ?? picks?.[0] ?? onField(ctx.g)[0]?.id ?? '', picks);
  return { ctx, steps: [...l.steps, step], startScore: l.startScore };
}

/** What a step would do, without recording it. */
export function previewLive(l: Live, step: PlayStep, targetId?: string, picks?: string[]): { damage: number; kills: number; points: number; open: boolean } {
  const ctx: StepCtx = { ...l.ctx, g: clone(l.ctx.g), frames: [], rec: false, carry: { ...l.ctx.carry } };
  const before = new Map(ctx.g.enemies.map((e) => [e.id, e.hp]));
  const shots = ctx.g.stats.party.shots;
  doStep(ctx, step, l.steps.length, targetId ?? picks?.[0] ?? onField(ctx.g)[0]?.id ?? '', picks);
  let damage = 0;
  let kills = 0;
  for (const e of ctx.g.enemies) {
    const b = before.get(e.id) ?? 0;
    if (b > 0) damage += b - Math.max(0, e.hp);
    if (b > 0 && e.hp <= 0) kills += 1;
  }
  return { damage, kills, points: ctx.g.score.party - l.ctx.g.score.party, open: ctx.g.stats.party.shots > shots };
}

/** Which heroes can take the next step, and whether the shot clock leaves only finishers. */
export function liveOptions(l: Live): { heroes: Cls[]; finishersOnly: boolean; done: boolean } {
  const g = l.ctx.g;
  const last = l.steps[l.steps.length - 1];
  const finished = !!last && isFinisher(MOVE[last.move]);
  const heroes = activeHeroes(g)
    .filter((h) => h.touches > 0 && !l.steps.some((s) => s.cls === h.cls))
    .map((h) => h.cls);
  return { heroes, finishersOnly: l.steps.length >= 3, done: finished || l.steps.length >= 4 };
}

/** End the party's half (with or without a finisher) and play the horde's turn. */
export function finishLive(l: Live, defense: Defense, opts: { preview?: boolean } = {}): { game: Game; frames: Frame[] } {
  const g = clone(l.ctx.g);
  const frames = [...l.ctx.frames];
  const last = l.steps[l.steps.length - 1];
  if (!last || !isFinisher(MOVE[last.move]))
    frames.push({ game: snapshot(g), text: 'Shot-clock violation: the possession ends without a shot.', side: 'info', tag: { ev: 'shot-clock' } });
  g.log.push({ t: `Live possession: +${g.score.party - l.startScore}`, side: 'party', pts: g.score.party - l.startScore });
  g.lastPlayId = null;
  for (const e of g.enemies) e.exposed = Math.max(0, e.exposed - 1);
  const inPlay = new Set(l.steps.map((s) => s.cls));
  const partyEnd = frames.length;
  enemyTurn(g, inPlay, defense, frames, !opts.preview);
  endPossession(g, frames);
  markPhases(frames, Math.max(1, partyEnd));
  return { game: g, frames };
}

function markPhases(frames: Frame[], partyEnd: number) {
  frames.forEach((f, k) => (f.phase = k < partyEnd ? 'party' : 'horde'));
  frames[frames.length - 1].phase = 'end';
}

/** The always-available fallback: one hero takes a finisher alone. */
export function isoPlay(cls: Cls): Play {
  const fin = { warrior: 'slam', cleric: 'smite', rogue: 'backstab', wizard: 'lightning', ranger: 'aimed' }[cls];
  return { id: `iso-${cls}`, name: `Iso: ${CLASS_INFO[cls].name}`, steps: [{ cls, move: fin }], tags: ['iso'] };
}

/** No one can touch the ball: the horde gets its turn with every hero on defense. */
export function holdPossession(g0: Game, defense: Defense): { game: Game; frames: Frame[] } {
  const g = clone(g0);
  const frames: Frame[] = [{ game: snapshot(g), text: 'Nobody has touches left: the party holds the ball and defends.', side: 'info', tag: { ev: 'hold' } }];
  g.last = { crewDowns: {}, clericHealed: 0 };
  for (const e of g.enemies) e.exposed = Math.max(0, e.exposed - 1);
  enemyTurn(g, new Set(), defense, frames);
  endPossession(g, frames);
  markPhases(frames, 1);
  return { game: g, frames };
}

export function endPossession(g: Game, frames: Frame[]) {
  // The encounter's own end of a possession (the Crypt: wounded skeletons reknit).
  encounterDef(g.encounter).endOfPossession?.(g, frames);
  for (const e of g.enemies) {
    e.taunted = false;
    e.disabled = false;
    e.stripped = false;
    e.slowed = false;
    e.quickUsed = false;
    e.summonedThisTurn = false;
  }
  // Restless Dead: bone piles rise at their halved HP.
  const rising = piles(g);
  for (const e of rising) {
    e.pile = false;
    e.down = false;
    e.hp = e.maxHp;
    e.onObjective = e.kind === 'minion';
  }
  // Champions come back (tuning) at the start of the possession they're due.
  for (const e of g.enemies)
    if (e.returnAt !== undefined && e.returnAt === g.possession + 1) {
      e.returnAt = undefined;
      e.down = false;
      if (e.kind === 'wraith') {
        // The Necromancer's Wraith: rises once he falls, and re-forms at half HP while the phylactery stands.
        const first = !e.arrived;
        e.arrived = true;
        if (!first) {
          e.maxHp = Math.max(4, Math.ceil(e.maxHp / 2));
          // A re-formed Wraith scores nothing: knocking it down buys time; breaking the phylactery ends it.
          e.points = 0;
        }
        e.hp = e.maxHp;
        frames.push({
          game: snapshot(g),
          text: first ? `The Necromancer rises as a Wraith (${e.hp} HP).` : `The Wraith re-forms with ${e.hp} HP.`,
          side: 'horde',
          actor: e.id,
          tag: { ev: 'wraith', hp: e.hp, first },
        });
        continue;
      }
      e.returned = true;
      e.hp = Math.ceil(e.maxHp / 2);
      frames.push({
        game: snapshot(g),
        text: `${e.name} checks back in with ${e.hp} HP.`,
        side: 'horde',
        actor: e.id,
        tag: { ev: 'returns', who: e.name, hp: e.hp },
      });
    }
  if (rising.length)
    frames.push({
      game: snapshot(g),
      text: `${rising.length} bone pile${rising.length > 1 ? 's reassemble' : ' reassembles'}.`,
      side: 'info',
      tag: { ev: 'piles-rise', n: rising.length },
    });
  if (g.sanctuary > 0) g.sanctuary -= 1;
  for (const c of CLASSES) {
    const h = g.heroes[c];
    h.armor = 0;
    h.exposed = false;
    h.untargetable = false;
    h.quick = false;
  }
  g.possession += 1;
  // Benched heroes count down; they return at half HP.
  for (const c of CLASSES) {
    const h = g.heroes[c];
    if (h.benched > 0) {
      h.benched -= 1;
      if (h.benched === 0) h.hp = Math.ceil(h.maxHp / 2);
    }
  }
  let mercy = false;
  let slain = false;
  const won = encounterDef(g.encounter).wonOutright?.(g);
  if (won) {
    // An outright win (the Dragon's Lair: the dragon slain) ends the game here, with the destroy-the-horde bonus or enough to win, whichever is more.
    const bonus = Math.max(destroyBonus(g), g.score.horde - g.score.party + 1);
    g.phase = 'final';
    g.clearBonus = bonus;
    g.score.party += bonus;
    g.stats.party.objectives += bonus;
    slain = true;
  } else if (boardClear(g)) {
    // The horde is destroyed: the heroes cleared the board and nothing more is coming. The game ends here, with a bonus.
    const bonus = destroyBonus(g);
    g.phase = 'final';
    g.mercy = true;
    g.clearBonus = bonus;
    g.score.party += bonus;
    g.stats.party.objectives += bonus;
    mercy = true;
  } else if (g.possession >= 12) g.phase = 'final';
  else if (g.possession === 6) g.phase = 'halftime';
  else {
    arrive(g);
    callHorde(g);
  }
  if (g.phase === 'final') encounterDef(g.encounter).final?.(g);
  frames.push({
    game: snapshot(g),
    text: slain
      ? `${won}: +${g.clearBonus}. Final.`
      : mercy
        ? `The horde is destroyed: no one left and no one coming: +${g.clearBonus}. Final.`
        : g.phase === 'halftime'
          ? 'Halftime.'
          : g.phase === 'final'
            ? 'Final buzzer.'
            : `Possession ${g.possession + 1}.`,
    side: mercy || slain ? 'party' : 'info',
    pts: mercy || slain ? g.clearBonus : undefined,
    tag: {
      ev: 'end',
      phase: g.phase === 'party' ? 'possession' : g.phase,
      ...(slain ? { bonus: 'slain' as const } : mercy ? { bonus: 'destroyed' as const } : {}),
      ...(mercy || slain ? { split: { objectives: g.clearBonus ?? 0 } } : {}),
    },
  });
}

/**
 * Destroying the horde scores `clearBonus` for each possession left (at least one), given after possession `g.possession`
 * (already counted). It's worth more the earlier it comes.
 */
export const destroyBonus = (g: Game, after = g.possession) => g.tuning.clearBonus * Math.max(1, 12 - after);

/** How many enemies stand between the heroes and destroying the horde (standing, or still to come). */
export function enemiesLeft(g: Game): number {
  return g.enemies.filter((e) => {
    if (isObject(e)) return false;
    if (e.arrived && e.pile) return true;
    if (e.returnAt !== undefined) return true;
    if (e.hp <= 0) return false;
    if (e.arrived) return true;
    return e.kind !== 'wraith' && e.quarter <= 4;
  }).length;
}

/**
 * Destroying the horde: no enemy standing, none due to arrive (a later wave, the Death Knight, a Wraith waiting to
 * re-form) and no bone pile waiting to rise. The Lich only comes from a standing Necromancer, so it doesn't count.
 */
export function boardClear(g: Game): boolean {
  // A bone pile rises next possession; a Wraith due to rise or re-form is at 0 HP while it waits; a later wave
  // still counts (the Lich comes only from a standing Necromancer).
  return enemiesLeft(g) === 0;
}
