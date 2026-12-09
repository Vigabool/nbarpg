/**
 * The bots' advice: how a play scores for them (project) and how they pick one from a playbook (bestCall) or build one
 * (buildCall). The game's Suggest and the simulators use the same scores.
 */
import { MOVE, MOVES, hordePlays, isFinisher, type BotPath, type Cls, type Play, type PlayStep } from '../content';
import { encounterDef } from '../encounters';
import { clone, quietly, type Game } from './state';
import { onField } from './queries';
import { playAvailable } from './plays';
import { autoDefense, enemyTurn, stopChance } from './horde';
import { endPossession, runPossession } from './possession';

export interface Projection {
  playId: string;
  targetId: string;
  points: number;
  /** What the horde's turn that follows would score, if its play lands. */
  horde: number;
  damage: number;
  kills: number;
  open: boolean;
  value: number;
}

/**
 * How the bots (and Suggest) score a play. `seeHorde`: play out the horde's turn that follows, as if its play lands
 * (no stop roll), so its hits, hero takedowns, Death Bolt and Wail and the destroy-the-horde bonus count (the ram, the
 * ritual and the loose dead stay with the multi-turn objective terms: one turn ahead, the Chieftain's Rally refills the ram
 * and clearing its crew looked worthless). The horde's points count at `hordeWeight` (half): a called play is stopped
 * 30–60% of the time, and at full weight the one-turn view outweighed long-term targets like the Goblin Shaman. `killCount`: minions count by
 * the kill (a flat value), not by the HP they had. `massCredit`: taking the Shambling Mass down before halftime costs
 * the skeletons it would have eaten. Scripts can turn each off with BOT='{"seeHorde":false}'.
 */
export const BOT = {
  seeHorde: true,
  killCount: true,
  massCredit: true,
  hordeWeight: 0.5,
  heistGold: 0.18,
  guardShare: 0.3,
  swallowCost: 8,
  /** The builder bot (buildCall): how many (play, target) pairs it keeps at each step of its search. */
  builderBeam: 12,
  /** The builder bot: what a touch costs, × possessions left ÷ the hero's touches left (a scarce hero costs more). */
  touchCost: 1,
};

export function project(g: Game, play: Play, targetId: string, path?: BotPath): Projection {
  const { game: partyGame } = runPossession(g, play, targetId, {}, { preview: true });
  let game = partyGame;
  if (BOT.seeHorde) {
    game = clone(partyGame);
    const inPlay = new Set(play.steps.map((s) => s.cls));
    const after = game;
    quietly(() => {
      enemyTurn(after, inPlay, autoDefense(partyGame, inPlay), [], false);
      endPossession(after, []);
    });
  }
  const before = new Map(g.enemies.map((e) => [e.id, e.hp]));
  let damage = 0;
  let kills = 0;
  let minionKills = 0;
  for (const e of partyGame.enemies) {
    const b = before.get(e.id) ?? e.hp;
    if (BOT.killCount && e.kind === 'minion') {
      if (b > 0 && e.hp <= 0) minionKills += 1;
    } else if (b > 0) damage += b - e.hp;
    if (b > 0 && e.hp <= 0) kills += 1;
  }
  const open = partyGame.stats.party.shots > g.stats.party.shots;
  const points = game.score.party - g.score.party;
  // Breaking the horde's call counts: its finisher Disabled or down.
  const callFin = g.call?.actors[g.call.actors.length - 1];
  const fin = callFin ? partyGame.enemies.find((e) => e.id === callFin) : undefined;
  const broke = fin && (fin.hp <= 0 || fin.disabled) ? 1 : 0;
  // Points the horde scores during your possession (off a turnover) count against the play.
  // Seeing the horde's turn counts its hits, hero takedowns, Death Bolt and Wail; the objective (ram, ritual) and the
  // loose dead or pillage stay with the objective terms below, which look several turns ahead.
  const given =
    game.score.horde -
    g.score.horde -
    (BOT.seeHorde ? game.stats.horde.objective - g.stats.horde.objective + (game.stats.horde.pillage - g.stats.horde.pillage) : 0);
  // The objective, as the encounter values it, looking a few turns ahead (the Goblin Raid: the ram's crew, the
  // fuses and the rout; the Crypt: the Ritual; the Dragon's Lair: noise and gold). `game`: after the horde's turn too.
  const objective = encounterDef(g.encounter).objectiveValue?.(g, partyGame, path, game) ?? 0;
  // Defense: heroes left off the ball may stop the horde's play; worth the chance × what the play would score.
  const hitPts = g.difficulty === 'hard' && g.tuning.hardHitPoints ? g.tuning.hardHitPoints : g.tuning.hordeHitPoints;
  const callPlay = g.call ? hordePlays(g.encounter).find((p) => p.id === g.call!.playId) : undefined;
  const swings = callPlay ? callPlay.steps.filter((s, i) => s.kind === 'hit' && g.call!.actors[i]).length : 0;
  // Armor the play leaves on the called hero counts toward the stop (armorStop), so read it after the play.
  const defenseValue = stopChance(g.tuning.armorStop ? partyGame : g, new Set(play.steps.map((s) => s.cls)), g.call) * (swings * (hitPts + 1) + 1.5);
  // Seeing the horde's turn already counts a broken call (its points go missing), so only the takedown race adds to it.
  const brokeValue = BOT.seeHorde ? (path === 'takedown' ? 2 : 0) : path === 'takedown' ? 5 : 3;
  const value = points - given * (BOT.seeHorde ? BOT.hordeWeight : 1) + damage * 0.12 + minionKills * 1 + objective + broke * brokeValue + defenseValue;
  return { playId: play.id, targetId, points, horde: given, damage, kills, open, value };
}

export function bestCall(g: Game, playbook: Play[], path?: BotPath): Projection | null {
  let best: Projection | null = null;
  for (const p of playbook) {
    if (!playAvailable(g, p).ok) continue;
    for (const e of onField(g)) {
      const pr = project(g, p, e.id, path);
      if (!best || pr.value > best.value) best = pr;
    }
  }
  return best;
}

/**
 * The builder bot: designs the possession's play from the heroes' moves instead of picking from a book, as a player
 * building on the fly does. A beam search: every finisher (and every seed play, such as the library) on every target,
 * then one enabler at a time added at any place before the finisher, keeping the best `BOT.builderBeam` at each length.
 * Each step costs touches (`touchCost`), so it saves a scarce hero for later possessions.
 *
 * `style` makes it play like a person rather than the best line (the simulators' player bot, scripts/bots.ts): a
 * narrower `beam` sees fewer combinations, and with a `temperature` it picks among the `choices` best plays at random,
 * weighted by exp(score ÷ temperature), so a play a point or two worse is often called. Coach's Call passes none.
 */
export interface BuildStyle {
  beam?: number;
  temperature?: number;
  choices?: number;
  /** A number in [0, 1): the player bot's own seeded dice, apart from the game's. */
  random?: () => number;
}

export function buildCall(g: Game, seeds: Play[] = [], path?: BotPath, style: BuildStyle = {}): (Projection & { play: Play }) | null {
  const beamWidth = style.beam ?? BOT.builderBeam;
  const left = Math.max(1, 12 - g.possession);
  const ready = (c: Cls) => {
    const h = g.heroes[c];
    return h.hp > 0 && h.benched <= 0 && !h.swallowed && !h.outside && h.touches > 0;
  };
  const touchCost = (p: Play) => p.steps.reduce((t, st) => t + (BOT.touchCost * left) / Math.max(1, g.heroes[st.cls].touches), 0);
  const usable = MOVES.filter((m) => ready(m.cls) && playAvailable(g, { id: 'x', name: 'x', steps: [{ cls: m.cls, move: m.id }], tags: [] }).ok);
  const finishers = usable.filter(isFinisher);
  const enablers = usable.filter((m) => m.kind === 'enabler');
  const make = (steps: PlayStep[]): Play => ({
    id: `built:${steps.map((st) => st.move).join('-')}`,
    name: steps.map((st) => MOVE[st.move].name).join(' → '),
    steps,
    tags: ['built'],
  });
  type Cand = { play: Play; target: string; score: number; pr: Projection };
  const seen = new Set<string>();
  let best: Cand | null = null;
  const all: Cand[] = [];
  const evaluate = (play: Play, target: string): Cand | null => {
    const key = `${play.id}@${target}`;
    if (seen.has(key)) return null;
    seen.add(key);
    const pr = project(g, play, target, path);
    const c = { play, target, score: pr.value - touchCost(play), pr };
    all.push(c);
    if (!best || c.score > best.score) best = c;
    return c;
  };
  const top = (cs: (Cand | null)[]) =>
    cs
      .filter((c): c is Cand => !!c)
      .sort((a, b) => b.score - a.score)
      .slice(0, beamWidth);
  const field = onField(g);
  // Seeds (the library) on every target.
  for (const p of seeds) if (playAvailable(g, p).ok) for (const e of field) evaluate(p, e.id);
  // Lone finishers: keep each finisher's two best targets, so a finisher that only shines with help isn't lost.
  let beam: Cand[] = [];
  for (const m of finishers) {
    const play = make([{ cls: m.cls, move: m.id }]);
    beam.push(...top(field.map((e) => evaluate(play, e.id))).slice(0, 2));
  }
  for (let len = 2; len <= 4 && beam.length; len++) {
    const next: (Cand | null)[] = [];
    for (const c of beam) {
      const used = new Set(c.play.steps.map((st) => st.cls));
      for (const m of enablers) {
        if (used.has(m.cls)) continue;
        for (let at = 0; at < c.play.steps.length; at++) {
          const steps = [...c.play.steps];
          steps.splice(at, 0, { cls: m.cls, move: m.id });
          next.push(evaluate(make(steps), c.target));
        }
      }
    }
    beam = top(next);
  }
  if (!best) return null;
  let b: Cand = best;
  if (style.temperature && style.temperature > 0) {
    // The player bot: one of the best few distinct plays, weighted by how much better each looks.
    const byPlay = new Map<string, Cand>();
    for (const c of all) if (!byPlay.has(c.play.id) || byPlay.get(c.play.id)!.score < c.score) byPlay.set(c.play.id, c);
    const pool = [...byPlay.values()].sort((x, y) => y.score - x.score).slice(0, Math.max(1, style.choices ?? 6));
    const w = pool.map((c) => Math.exp((c.score - pool[0].score) / style.temperature!));
    let r = (style.random ?? Math.random)() * w.reduce((s2, x) => s2 + x, 0);
    b = pool[pool.length - 1];
    for (let i = 0; i < pool.length; i++)
      if ((r -= w[i]) <= 0) {
        b = pool[i];
        break;
      }
  }
  // The chosen play on its best target.
  let pick = b;
  for (const e of field) {
    const pr = project(g, b.play, e.id, path);
    if (pr.value > pick.pr.value) pick = { ...b, target: e.id, pr, score: pr.value - touchCost(b.play) };
  }
  return { ...pick.pr, playId: pick.play.id, targetId: pick.target, play: pick.play };
}

export function bestTargetFor(g: Game, play: Play): Projection | null {
  let best: Projection | null = null;
  for (const e of onField(g)) {
    const pr = project(g, play, e.id);
    if (!best || pr.value > best.value) best = pr;
  }
  return best;
}
