// The Hydra's Fen's rules: the heads and their venom, stumps that regrow two heads unless seared with fire or Pierce, the
// Lizardfolk who tear seared stumps open, the Heart's scales and the Tail (docs/concept-hydras-fen.md).
import { CLASS_INFO, enemyInfo, type Cls, type EnemyKind } from '../../content';
import { activeHeroes, minion, onField, quarterOf, snapshot, splitSince, statSnap, type Enemy, type Frame, type Game } from '../../engine';
import type { HydraState } from './state';

/** The Hydra (set for every Hydra's Fen game). */
export const hydraOf = (g: Game): HydraState => g.hydra!;
/** The kinds that are heads: the four role heads and the regrown ones. */
export const HEAD_KINDS: EnemyKind[] = ['hexer', 'sharpshooter', 'shaman', 'cutthroat', 'hydraHead'];
export const isHead = (e: Enemy) => HEAD_KINDS.includes(e.kind);
/** The heads standing. */
export const heads = (g: Game) => onField(g).filter(isHead);
/** The stumps waiting to regrow. */
export const stumps = (g: Game) => onField(g).filter((e) => e.kind === 'stump');
/** The Heart, while it stands. */
export const heart = (g: Game) => onField(g).find((e) => e.kind === 'hydraHeart');
/** The Tail (the rebounder, from halftime). */
export const tail = (g: Game) => onField(g).find((e) => e.kind === 'ogre');
/** The Lizardfolk on the floor. */
export const lizardfolk = (g: Game) => onField(g).filter((e) => e.kind === 'minion');
/** The Lizardfolk that count toward tearing a stump open (a Disabled one doesn't). */
export const lizardCount = (g: Game) => lizardfolk(g).filter((e) => !e.disabled).length;
/** How many seared stumps the Lizardfolk tear open this enemy turn: one for every `hydraLizardTear` standing, up to the seared ones. */
export const tears = (g: Game) =>
  !g.hydra || g.tuning.hydraLizardTear <= 0 ? 0 : Math.min(g.hydra.seared, Math.floor(lizardCount(g) / g.tuning.hydraLizardTear));

export const heroWord = (c: Cls) => `the ${CLASS_INFO[c].name}`;

/** Room for more heads (the Hydra has at most hydraMaxHeads). */
export const headRoom = (g: Game) => Math.max(0, g.tuning.hydraMaxHeads - heads(g).length);
/** The venom `n` heads drip at the end of an enemy turn (Hard: hydraHardFlat more while any head stands, and 1 more for every hydraHardVenom heads when that's on). */
export function venomOf(g: Game, n = heads(g).length): number {
  const t = g.tuning;
  const hard = g.difficulty === 'hard';
  return n * t.hydraVenom + (hard && t.hydraHardVenom > 0 ? Math.floor(n / t.hydraHardVenom) : 0) + (hard && n > 0 ? t.hydraHardFlat : 0);
}
/** The Heart's scales left: its Armor at tip-off, less one for each seared stump. */
export const scales = (g: Game) => Math.max(0, g.tuning.hydraHeartArmor - (g.hydra?.seared ?? 0));
/** The Heart's Armor follows its scales. */
export function syncScales(g: Game) {
  const h = g.enemies.find((e) => e.kind === 'hydraHeart');
  if (h) h.armor = scales(g);
}

/** A stump where a head was cut without fire or Pierce: it regrows `hydraRegrow` heads like `from` (or a plain head) after `fuse` enemy turns. */
export function newStump(g: Game, fuse: number, from?: Enemy): Enemy {
  const s = hydraOf(g);
  const hp = Math.max(1, Math.round((from?.maxHp ?? s.base.hp) * (from?.kind === 'hydraHead' ? 1 : g.tuning.hydraRegrowHp)));
  const dmg = Math.max(1, Math.round(from?.kind === 'hydraHead' ? from.damage : (from?.damage ?? s.base.damage) * g.tuning.hydraRegrowDmg));
  return {
    ...minion(`e${g.nextId++}`, g.tuning, quarterOf(g.possession), g.encounter),
    kind: 'stump',
    name: enemyInfo('stump', g.encounter).name,
    tier: from?.tier ?? 'average',
    maxHp: 1,
    hp: 1,
    damage: dmg,
    points: g.tuning.hydraSearPoints,
    arrived: true,
    fuse,
    regrowHp: hp,
  };
}

/** A head grown from stump `s`, or by the Hydra's body. */
function newHead(g: Game, s: Enemy, by: 'body' | 'stump'): Enemy {
  const hp = s.regrowHp ?? Math.round(hydraOf(g).base.hp * g.tuning.hydraRegrowHp);
  return {
    ...minion(`e${g.nextId++}`, g.tuning, quarterOf(g.possession), g.encounter),
    kind: 'hydraHead',
    name: by === 'body' ? 'New head' : enemyInfo('hydraHead', g.encounter).name,
    grownBy: by,
    tier: s.tier,
    maxHp: hp,
    hp,
    damage: s.damage,
    points: g.tuning.hydraRegrowPoints,
    arrived: true,
    summonedThisTurn: true,
  };
}

/** Stump `s` regrows its heads (as many as there's room for), and is gone. */
export function regrow(g: Game, s: Enemy, frames: Frame[] | null) {
  const st = hydraOf(g);
  s.hp = 0;
  s.down = true;
  const n = Math.min(g.tuning.hydraRegrow, headRoom(g));
  for (let i = 0; i < n; i++) g.enemies.push(newHead(g, s, 'stump'));
  st.regrew += 1;
  st.grown += n;
  st.headsMax = Math.max(st.headsMax, heads(g).length);
  frames?.push({
    game: snapshot(g),
    text: n
      ? `🩸 The unseared stump regrows: ${n === 1 ? 'a Regrown head bursts' : `${n} Regrown heads burst`} from it (${heads(g).length} head${heads(g).length === 1 ? '' : 's'} standing).`
      : '🩸 The stump closes over: the Hydra has all the heads it can hold.',
    side: 'horde',
    tag: { ev: 'regrow', heads: n, total: heads(g).length, body: false },
  });
}

/** The heads the body grows this enemy turn: more once the Hydra has risen (halftime). */
export const growth = (g: Game) => (g.possession >= 6 ? g.tuning.hydraGrowHalf : g.tuning.hydraGrow);

/** The Hydra's body grows `hydraGrow` new heads at the end of every enemy turn (as many as there's room for). */
export function bodyGrows(g: Game, frames: Frame[]) {
  const st = hydraOf(g);
  const n = Math.min(growth(g), headRoom(g));
  if (n <= 0) return;
  const seed: Enemy = { ...newStump(g, 0), regrowHp: Math.max(1, Math.round(st.base.hp * g.tuning.hydraRegrowHp)) };
  for (let i = 0; i < n; i++) g.enemies.push(newHead(g, seed, 'body'));
  st.bodyGrown += n;
  st.headsMax = Math.max(st.headsMax, heads(g).length);
  frames.push({
    game: snapshot(g),
    text: `🐍 The Hydra’s body grows ${n === 1 ? 'a New head' : `${n} New heads`}, as it does every turn (${heads(g).length} head${heads(g).length === 1 ? '' : 's'} standing).`,
    side: 'horde',
    tag: { ev: 'regrow', heads: n, total: heads(g).length, body: true },
  });
}

/** Tail Sweep: hydraSweep × the Tail's hit to every hero on the floor (Armor counts; Dodge doesn't avoid it). Scores hydraSweepPoints if it lands, and 4 a hero it takes down. */
export function tailSweep(g: Game, actor: Enemy, frames: Frame[], thrash: boolean) {
  const st = hydraOf(g);
  const from = statSnap(g);
  const hit = Math.round(actor.damage * g.tuning.hydraSweep);
  const downs: Cls[] = [];
  let landed = false;
  for (const h of activeHeroes(g)) {
    if (h.untargetable) continue;
    const d = Math.max(0, hit - h.armor);
    if (d > 0) landed = true;
    h.hp -= d;
    if (h.hp <= 0) {
      if (h.lastStand) h.hp = 1;
      else {
        h.hp = 0;
        h.benched = 3;
        downs.push(h.cls);
      }
    }
  }
  const pts = (landed ? g.tuning.hydraSweepPoints : 0) + downs.length * 4;
  g.score.horde += pts;
  g.stats.horde.hits += landed ? g.tuning.hydraSweepPoints : 0;
  g.stats.horde.takedowns += downs.length * 4;
  st.sweepPts += pts;
  st.sweeps += 1;
  frames.push({
    game: snapshot(g),
    text: `🌊 ${actor.name} · Tail Sweep${thrash ? ' (it thrashes: no head is left)' : ''}: ${hit} to every hero${downs.length ? ` (${downs.map(heroWord).join(' and ')} ${downs.length > 1 ? 'go' : 'goes'} down)` : ''}${pts ? `: +${pts}` : ''}.`,
    side: 'horde',
    actor: actor.id,
    pts: pts || undefined,
    tag: { ev: 'tail-sweep', dmg: hit, downs, thrash, split: splitSince(g, from) },
  });
}
