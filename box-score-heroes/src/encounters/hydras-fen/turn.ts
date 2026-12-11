/** The Hydra's Fen's enemy turn, after Hydra Strike: the venom, Tail Sweep, the stumps regrowing, and the Lizardfolk tearing a seared stump open. */
import { countdown, disabledTag, snapshot, splitSince, statSnap, type Frame, type Game } from '../../engine';
import { bodyGrows, heads, hydraOf, lizardCount, lizardfolk, newStump, regrow, stumps, syncScales, tail, tailSweep, tears, venomOf } from './rules';

/** The horde's own turn after its called play. */
export function hydraTurn(g: Game, frames: Frame[]) {
  const st = hydraOf(g);
  const t = g.tuning;
  // Venom: every head standing drips, unless Sanctuary holds it back.
  const n = heads(g).length;
  st.headsMax = Math.max(st.headsMax, n);
  if (n && g.sanctuary <= 0) {
    const from = statSnap(g);
    const pts = venomOf(g, n);
    g.score.horde += pts;
    g.stats.horde.objective += pts;
    st.venomPts += pts;
    frames.push({
      game: snapshot(g),
      text: `🐍 Venom: ${n} head${n === 1 ? '' : 's'} drip${n === 1 ? 's' : ''} into the fen: +${pts}.`,
      side: 'horde',
      pts,
      tag: { ev: 'venom', heads: n, split: splitSince(g, from) },
    });
  }
  // Tail Sweep: every other turn, or every turn while no head stands (it thrashes).
  const tl = tail(g);
  if (tl && tl.disabled)
    frames.push({ game: snapshot(g), text: `${tl.name} is Disabled: no Tail Sweep this turn.`, side: 'party', actor: tl.id, tag: disabledTag(tl, 'sweep') });
  else if (tl) {
    const thrash = n === 0;
    if (countdown(tl, t.hydraSweepEvery) || thrash) tailSweep(g, tl, frames, thrash);
  }
  // The stumps: each one festers a turn, then regrows its heads.
  for (const s of stumps(g)) {
    s.fuse = (s.fuse ?? 1) - 1;
    if (s.fuse <= 0) regrow(g, s, frames);
    else
      frames.push({
        game: snapshot(g),
        text: `🩸 A stump festers: ${t.hydraRegrow} heads grow from it at the end of the next enemy turn unless it’s seared.`,
        side: 'horde',
        tag: { ev: 'stump', step: 'festers' },
      });
  }
  // Enough Lizardfolk standing tear a seared stump open: a fresh stump, regrowing at the end of the next enemy turn unless it's seared again.
  const nt = tears(g);
  if (nt > 0) {
    const n = lizardCount(g);
    st.seared -= nt;
    st.torn += nt;
    syncScales(g);
    for (let i = 0; i < nt; i++) g.enemies.push({ ...newStump(g, Math.max(1, t.hydraStumpFuse - 1)), points: t.hydraTornPoints });
    frames.push({
      game: snapshot(g),
      text: `🦎 ${n} Lizardfolk tear ${nt === 1 ? 'a seared stump' : `${nt} seared stumps`} open (one for every ${t.hydraLizardTear}): ${t.hydraRegrow} heads grow from ${nt === 1 ? 'it' : 'each'} at the end of the next enemy turn unless ${nt === 1 ? 'it’s' : 'they’re'} seared again (the Heart gets ${nt === 1 ? 'a scale' : `${nt} scales`} back).`,
      side: 'horde',
      actor: lizardfolk(g).find((e) => !e.disabled)?.id,
      tag: { ev: 'stump', step: 'torn' },
    });
  }
  // The body grows a new head every turn.
  bodyGrows(g, frames);
}

/** Halftime: the Hydra rises, and every stump left unseared regrows at once. */
export function hydraHalftime(g: Game) {
  const st = hydraOf(g);
  const before = st.grown;
  for (const s of stumps(g)) regrow(g, s, null);
  st.halftimeRegrew = st.grown - before;
}
