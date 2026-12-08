/** The Caravan Run's turn: the wagon rolls on a clear road, then the stall, the Ford, the Torch and the whistle. */
import { countdown, disabledTag, snapshot, splitSince, statSnap, type Frame, type Game } from '../../engine';
import { blocked, captain, firebrand, fordPoints, ogre, raiders, newRaider, rollValue, stallPoints, roadRoom, stepIns, wagonOf } from './rules';

/**
 * Right after the party's play (the start of the enemy turn): if no raider stands in the road and the Ogre isn't holding
 * the bridge, the wagon rolls and the party scores for it (and for reaching the city).
 */
export function wagonRolls(g: Game, frames: Frame[]) {
  if (blocked(g)) return;
  const w = wagonOf(g);
  const { miles, pts, arrives } = rollValue(g);
  if (!miles) return;
  const from = statSnap(g);
  w.miles += miles;
  w.rolls += 1;
  g.score.party += pts;
  g.stats.party.objectives += pts;
  if (arrives) {
    w.inCity = true;
    w.cityAt = g.possession;
  }
  frames.push({
    game: snapshot(g),
    text: arrives
      ? `🏰 The road is clear: the wagon rolls through the City Gates (mile ${w.miles}): +${pts} with the merchant’s bonus. The raiders can’t stall it now.`
      : `🛒 The road is clear: the wagon rolls to mile ${w.miles} of ${w.city}: +${pts}.`,
    side: 'party',
    pts,
    target: 'gate',
    tag: { ev: 'wagon-rolls', miles: w.miles, city: w.city, arrives, split: splitSince(g, from) },
  });
}

/** The horde's objective turn: the raiders stall the wagon, the Ogre holds the bridge, the Torch, the Captain's whistle. */
export function caravanTurn(g: Game, frames: Frame[]) {
  const w = wagonOf(g);
  const held = g.sanctuary > 0;
  // Raiders step into the road: the leg's count, and one more at the Bandit Captain's whistle (every other turn).
  if (!w.inCity) {
    const c = captain(g);
    const blew = !!c && !c.disabled && g.tuning.wagonWhistle > 0 && countdown(c, g.tuning.wagonWhistle);
    // Up to the road's cap: a full road takes no more.
    const room = roadRoom(g);
    const whistled = blew && room > stepIns(g);
    const n = Math.min(room, stepIns(g) + (whistled ? 1 : 0));
    for (let i = 0; i < n; i++) g.enemies.push(newRaider(g));
    if (n)
      frames.push({
        game: snapshot(g),
        text: `${n} raider${n === 1 ? ' steps' : 's step'} into the road${whistled ? `, one at ${c!.name}’s whistle` : ''}.`,
        side: 'horde',
        actor: whistled ? c!.id : undefined,
        target: 'gate',
        tag: { ev: 'step-in', raiders: n, whistled },
      });
  }
  // Stalled: every raider in the road scores. Sanctuary holds them back.
  const n = raiders(g).length;
  const stall = held ? 0 : stallPoints(g, n);
  if (stall) {
    const from = statSnap(g);
    g.score.horde += stall;
    g.stats.horde.objective += stall;
    w.stallPts += stall;
    frames.push({
      game: snapshot(g),
      text: `Stalled: ${n} raider${n === 1 ? '' : 's'} in the road hold up the wagon: +${stall}.`,
      side: 'horde',
      pts: stall,
      target: 'gate',
      tag: { ev: 'stalled', raiders: n, split: splitSince(g, from) },
    });
  }
  // The Ogre holds the bridge.
  const o = ogre(g);
  const ford = held ? 0 : fordPoints(g);
  if (o && ford) {
    const from = statSnap(g);
    g.score.horde += ford;
    g.stats.horde.objective += ford;
    w.fordPts += ford;
    frames.push({
      game: snapshot(g),
      text: `${o.name} holds the bridge: the wagon can’t cross: +${ford}.`,
      side: 'horde',
      actor: o.id,
      pts: ford,
      target: 'gate',
      tag: { ev: 'ford-hold', split: splitSince(g, from) },
    });
  }
  // The Firebrand's Torch: lit one turn, thrown the next.
  const f = firebrand(g);
  if (f && f.disabled)
    frames.push({ game: snapshot(g), text: `${f.name} is Disabled: no torch this turn.`, side: 'party', actor: f.id, tag: disabledTag(f, 'torch') });
  else if (f && !w.inCity) {
    if (!countdown(f, g.tuning.wagonTorchEvery))
      frames.push({
        game: snapshot(g),
        text: `${f.name} lights a torch: he throws it at the wagon next turn unless a hit of ${g.tuning.wagonTorchKnock} or more knocks it away.`,
        side: 'horde',
        actor: f.id,
        target: 'gate',
        tag: { ev: 'torch', who: f.name, step: 'lights' },
      });
    else {
      const from = statSnap(g);
      const back = Math.min(w.miles, g.tuning.wagonTorchBack);
      w.miles -= back;
      w.torches += 1;
      const pts = g.tuning.wagonTorchPoints;
      g.score.horde += pts;
      g.stats.horde.objective += pts;
      w.torchPts += pts;
      frames.push({
        game: snapshot(g),
        text: `🔥 ${f.name} throws the Torch: the wagon burns${back ? ` and rolls back to mile ${w.miles}` : ''}: +${pts}.`,
        side: 'horde',
        actor: f.id,
        pts,
        target: 'gate',
        tag: { ev: 'torch', who: f.name, step: 'throws', miles: w.miles, split: splitSince(g, from) },
      });
    }
  }
}
