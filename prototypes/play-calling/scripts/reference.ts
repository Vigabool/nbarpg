/**
 * The game's reference run: a refactor safety net, like the legacy app's check:golden.
 *   npm run check:game               compare with scripts/reference.json (exits 1 on the first difference)
 *   npm run check:game -- --update   record a new reference (only after a change that is meant to change play)
 *
 * Plays fixed games (no salt, so the dice are the same every run) and records what the player would see:
 * every frame of every possession, the possession summary's two pages, the Recap and Every beat logs, and a
 * checksum of the game state after each possession. A pure refactor must reproduce it exactly.
 *
 * - Sample week (2025-26), each encounter, Normal and Hard: the smart bot on the suggested book, the builder bot
 *   (Coach's Call), and a cold-Wizard night (Hard). Every plan in PLANS on both difficulties, with its bot path.
 * - The Practice game, played the way the coach scripts it (P1–P3), then Coach's Call, with the walkthrough's
 *   numbers checked by name.
 * - Built rosters (8 weeks × 4 drafts) in each encounter on both difficulties: score and checksum per possession.
 *
 * The encounter-specific parts of the game state are read by `encDigest`. When a refactor moves them (step 2 of the
 * encounter refactor), update `encDigest` (and ENC_FIELDS) in a commit of its own so it reads the same values from
 * their new home: the reference must still match.
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MOVE, PLANS, type Cls, TEMPLATES, planPlay, suggestedPlaybook, type BotPath, type Play } from '../src/content';
import {
  DEFAULT_TUNING,
  activeHeroes,
  autoDefense,
  beginLive,
  bestCall,
  buildCall,
  finishLive,
  halftimeAdjustment,
  holdPossession,
  isoPlay,
  liveStep,
  newGame,
  onField,
  playAvailable,
  runPossession,
  startSecondHalf,
  type Difficulty,
  type Frame,
  type Game,
} from '../src/engine';
import { detailText, logEntry, recapText, type LogEntry } from '../src/log';
import { PRACTICE_SALT, PRACTICE_TUNING } from '../src/practice';
import { Defense, Offense, type SummaryReplay } from '../src/summary';
import { setWeek, type WeekData } from '../src/week';
import { splitOf, type Ev, type PointSplit } from '../src/events';
import { buildWeek, sampleWeek } from '../src/setup/buildWeek';
import { callRows, presetSlots, simulateBuild, type BuildStep } from '../src/App';
import { loadSeasonFile } from '../../../scripts/load-season';

const FILE = new URL('./reference.json', import.meta.url);
const UPDATE = process.argv.includes('--update');
const ENCOUNTERS = ['goblin-horde', 'crypt', 'dragon-lair'] as const;
const DIFFS: Difficulty[] = ['normal', 'hard'];
const season = loadSeasonFile('2025-26');

// ---------- What gets recorded ----------

/** Game fields that belong to one encounter. They're read by encDigest, not the core checksum. */
const ENC_FIELDS = ['encounter', 'ramBase', 'ramBonus', 'bounty', 'gold', 'chieftainTurns', 'ritual', 'sanctuary', 'siege', 'lair'] as const;

/**
 * The encounter's own state, readable. When a refactor moves these, keep this returning the same values. The gate
 * moved into the Goblin Raid's siege (step 4d); before that every game had one, unused outside the Raid, so the other
 * encounters still record it at full HP.
 */
function encDigest(g: Game): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const k of ENC_FIELDS) {
    if (k === 'ramBase') out.gate = g.siege?.gate ?? { hp: g.tuning.gateHp, max: g.tuning.gateHp, breached: false, dmg: 0 };
    if (k === 'siege' && g.siege) {
      const { gate, ...rest } = g.siege;
      void gate;
      out.siege = rest;
    } else if (g[k] !== undefined) out[k] = g[k];
  }
  return out;
}

// ---------- Checks on the event tags (src/events.ts) ----------

/** Tag kinds the runs produced, to list the ones the reference never sees. */
const seenEvs = new Set<Ev>();
const tagProblems: string[] = [];
/** The final stats as a point split (the same keys as PointSplit). */
function statsSplit(g: Game): Required<PointSplit> {
  const p = g.stats.party;
  const h = g.stats.horde;
  return {
    shots: p.shots,
    takedowns: p.takedowns,
    objectives: p.objectives,
    hits: h.hits,
    heroTakedowns: h.takedowns,
    gate: h.gate,
    pillage: h.pillage,
    breath: h.breath ?? 0,
    traps: h.traps ?? 0,
    gorger: h.gorger ?? 0,
    turnovers: h.turnovers,
    wolves: h.wolves ?? 0,
  };
}
/** Every frame has a tag, and a game's tags add up to its stats. */
function checkTags(id: string, frames: Frame[][], g: Game) {
  const sum: Record<string, number> = {};
  for (const fs of frames)
    for (const f of fs) {
      seenEvs.add(f.tag.ev);
      for (const [k, v] of Object.entries(splitOf(f.tag) ?? {})) sum[k] = (sum[k] ?? 0) + (v ?? 0);
    }
  for (const [k, v] of Object.entries(statsSplit(g)))
    if ((sum[k] ?? 0) !== v) tagProblems.push(`${id}: the tags' ${k} add up to ${sum[k] ?? 0}, the stats say ${v}`);
}

const sha = (x: unknown) => createHash('sha256').update(JSON.stringify(x)).digest('hex').slice(0, 16);

/** Everything else in the game state (minus tuning, checked once per game), as a checksum. */
function coreDigest(g: Game): string {
  const core: Record<string, unknown> = { ...g };
  for (const k of ENC_FIELDS) delete core[k];
  delete core.tuning;
  return sha(core);
}

/** One line per frame: phase, side, kind, points, actor > target, step, then the text (and any stop, roles, call). */
function frameLine(f: Frame): string {
  const head = [f.phase ?? '-', f.side, f.kind ?? '-', f.pts ?? '-', `${f.actor ?? ''}>${f.target ?? ''}`, f.step ?? '-'].join('|');
  const extra = [
    f.result ? `result=${f.result}` : '',
    f.stop ? `stop=${JSON.stringify(f.stop)}` : '',
    f.roles ? `roles=${JSON.stringify(f.roles)}` : '',
    f.call ? `call=${f.call.playId}` : '',
  ].filter(Boolean);
  return `${head} ${f.text}${extra.length ? ` {${extra.join(' ')}}` : ''}`;
}

/** The summary page as text: one line per block, tags stripped. */
function pageText(html: string): string[] {
  return html
    .replace(/<(div|p)\b/g, '\n<$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

/** What the player aims a play at: the finisher's target, and its picks (Split, multi-target finishers). */
interface Aim {
  play: Play;
  targetId: string;
  picks?: string[];
}

/**
 * The board as the app shows it while the player builds: the builder's notes and Horde calls (the horde's turn that
 * would follow). `aim` loads the play into the builder the way Coach's Call or a play chip does; none is an empty builder.
 */
function board(g: Game, aim?: Aim): string[] {
  const slots: (BuildStep | null)[] = aim ? presetSlots(aim.play, aim.targetId) : [null, null, null, null];
  if (aim?.picks && slots[3]) slots[3] = { ...slots[3], picks: aim.picks };
  const inPlay = new Set(slots.filter((x): x is BuildStep => !!x).map((x) => x.cls));
  const sim = simulateBuild(g, slots, autoDefense(g, inPlay));
  const h = sim.horde;
  const out = [
    `shot +${sim.shot.points}${sim.ready ? '' : ' (not ready)'}`,
    ...sim.notes.map((n) => `${n.ok ? 'note ✓' : 'note ✗'} ${n.t}`),
    h ? `horde +${h.points} stop ${h.stop} armor ${h.armorStop} guard ${h.guard ?? '-'} call ${h.call?.playId ?? '-'}` : 'horde -',
  ];
  for (const r of callRows(g, h)) {
    const label = pageText(renderToStaticMarkup(createElement('span', null, r.label))).join(' ');
    out.push(`row ${r.key} | ${label} | ${r.value ?? ''} | ${r.badge ?? ''}${r.effect ? ' | fx' : ''}${r.detail.length ? ` | ${r.detail.join(' / ')}` : ''}`);
  }
  return out;
}

interface PossRecord {
  n: number;
  call: string;
  score: string;
  /** The board at the possession's start (empty builder), then with the chosen play loaded. */
  start: string[];
  board: string[];
  frames: string[];
  offense: string[];
  defense: string[];
  state: string;
  enc: Record<string, unknown>;
}
interface GameRecord {
  final: string;
  tuning: string;
  halftime?: unknown;
  possessions: PossRecord[];
  recap: string[];
  detail: string[];
}

/** Plays a game, one call at a time, and records it. `choose` returns the possession's frames and the next state. */
function record(
  g0: Game,
  book: Play[],
  choose: (g: Game) => { game: Game; frames: Frame[]; play: Play | null; call: string; aim?: Aim },
  meta: { practice?: boolean } = {},
): GameRecord {
  let g = g0;
  const allFrames: Frame[][] = [];
  const rec: GameRecord = { final: '', tuning: sha(g0.tuning), possessions: [], recap: [], detail: [] };
  const log: LogEntry[] = [];
  while (g.phase !== 'final') {
    if (g.phase === 'halftime') {
      const adj = halftimeAdjustment(g, book);
      rec.halftime = adj;
      g = startSecondHalf(g, adj);
      continue;
    }
    const before = g;
    const start = board(g);
    const r = choose(g);
    g = r.game;
    allFrames.push(r.frames);
    const replay: SummaryReplay = { frames: r.frames, play: r.play, before, after: g, possession: before.possession };
    log.push(logEntry(before.possession + 1, r.call, 0, r.frames, g));
    rec.possessions.push({
      n: before.possession + 1,
      call: r.call,
      score: `${g.score.party}-${g.score.horde}`,
      start,
      board: r.aim ? board(before, r.aim) : [],
      frames: r.frames.map(frameLine),
      offense: pageText(renderToStaticMarkup(createElement(Offense, { r: replay }))),
      defense: pageText(renderToStaticMarkup(createElement(Defense, { r: replay }))),
      state: coreDigest(g),
      enc: encDigest(g),
    });
  }
  checkTags(`${Object.keys(games).length + Object.keys(rosters).length}`, allFrames, g);
  const m = { game: g, final: true, playbook: book.map((p) => p.name), practice: meta.practice };
  rec.final = `${g.score.party}-${g.score.horde}`;
  rec.recap = recapText(log, m).split('\n');
  rec.detail = detailText(log, m).split('\n');
  return rec;
}

const targetName = (g: Game, id: string) => g.enemies.find((e) => e.id === id)?.name ?? id;

/** The smart bot, as books.ts plays it: the book's best call, an Iso when the book runs dry, else hold. */
function smart(book: Play[], path?: BotPath) {
  return (g: Game) => {
    let pool = book.filter((p) => playAvailable(g, p).ok);
    if (!pool.length)
      pool = activeHeroes(g)
        .map((h) => isoPlay(h.cls))
        .filter((p) => playAvailable(g, p).ok);
    const best = pool.length ? bestCall(g, pool, path) : null;
    if (!best) return { ...holdPossession(g, autoDefense(g, new Set())), play: null, call: 'held the ball' };
    const play = pool.find((p) => p.id === best.playId)!;
    const r = runPossession(g, play, best.targetId, autoDefense(g, new Set(play.steps.map((s) => s.cls))));
    return { ...r, play, call: `${play.name} on ${targetName(g, best.targetId)}`, aim: { play, targetId: best.targetId } };
  };
}

/** The builder bot, as books.ts plays it (BUILDER=1): designs each play, seeded with the library. */
function builder(path?: BotPath) {
  return (g: Game) => {
    const b = buildCall(g, TEMPLATES, path);
    if (!b) return { ...holdPossession(g, autoDefense(g, new Set())), play: null, call: 'held the ball' };
    const r = runPossession(g, b.play, b.targetId, autoDefense(g, new Set(b.play.steps.map((s) => s.cls))));
    return {
      ...r,
      play: b.play,
      call: `${b.play.steps.map((s) => MOVE[s.move].name).join(' → ')} on ${targetName(g, b.targetId)}`,
      aim: { play: b.play, targetId: b.targetId },
    };
  };
}

/** A play as the app runs it (runBuild): one live step at a time, then the horde's turn with auto defense. */
function runAsApp(g: Game, book: Play[], play: Play, targetId: string, picks?: string[]) {
  const saved = book.find((p) => p.steps.length === play.steps.length && p.steps.every((x, i) => x.cls === play.steps[i].cls && x.move === play.steps[i].move));
  let l = beginLive(g, saved?.id);
  const primary = picks?.[0] ?? targetId;
  play.steps.forEach((st, i) => {
    const fin = i === play.steps.length - 1;
    l = liveStep(l, { cls: st.cls, move: st.move }, fin ? targetId : primary, fin ? picks : undefined);
  });
  const r = finishLive(l, autoDefense(g, new Set(play.steps.map((s) => s.cls))));
  const shown: Play = { id: saved?.id ?? 'built', name: saved?.name ?? play.name, steps: play.steps, tags: [] };
  return {
    ...r,
    play: shown,
    call: `${play.steps.map((s) => MOVE[s.move].name).join(' → ')} on ${targetName(g, targetId)}`,
    aim: { play, targetId, picks },
  };
}

/** The Practice game: the coach's three scripted calls, then Coach's Call every possession. */
function practice(book: Play[]) {
  const kind = (g: Game, k: string) => {
    const e = onField(g).find((x) => (k === 'sapper' ? !!x.sapper : x.kind === k));
    if (!e) throw new Error(`Practice P${g.possession + 1}: no ${k} on the floor`);
    return e.id;
  };
  return (g: Game) => {
    const p = (id: string) => book.find((x) => x.id === id)!;
    if (g.possession === 0) return runAsApp(g, book, p('split-crit-shot'), kind(g, 'sharpshooter'), [kind(g, 'sharpshooter'), kind(g, 'hexer')]);
    if (g.possession === 1) return runAsApp(g, book, p('lockdown'), kind(g, 'sharpshooter'), [kind(g, 'sharpshooter'), kind(g, 'charge')]);
    if (g.possession === 2) {
      const built: Play = {
        id: 'built',
        name: 'Your play',
        steps: [
          { cls: 'wizard' as Cls, move: 'spacing' },
          { cls: 'ranger' as Cls, move: 'aimed' },
        ],
        tags: [],
      };
      return runAsApp(g, book, built, kind(g, 'sapper'), [kind(g, 'sapper'), kind(g, 'shaman')]);
    }
    const b = buildCall(g, TEMPLATES);
    if (!b) return { ...holdPossession(g, autoDefense(g, new Set())), play: null, call: 'held the ball' };
    return runAsApp(g, book, b.play, b.targetId);
  };
}

// ---------- The runs ----------

const tune = (extra: object = {}) => ({ ...DEFAULT_TUNING, ...extra });
const games: Record<string, GameRecord> = {};
const rosters: Record<string, string[]> = {};
const facts: string[] = [];

function coldWizard(w: WeekData): WeekData {
  const c = structuredClone(w);
  for (const h of c.heroes)
    if (h.cls === 'wizard') {
      h.tier = 'cold';
      h.trueUsage = Math.round(h.trueUsage * 0.6 * 10) / 10;
      h.doubleDouble = false;
      h.tripleDouble = false;
    }
  return c;
}

const started = Date.now();
for (const enc of ENCOUNTERS) {
  const week = sampleWeek(season, enc);
  setWeek(week);
  const book = suggestedPlaybook(enc).map((id) => planPlay(id)!);
  for (const d of DIFFS) {
    games[`${enc}/${d}/smart`] = record(newGame(tune(), d), book, smart(book));
    games[`${enc}/${d}/builder`] = record(newGame(tune(), d), book, builder());
  }
  for (const plan of PLANS.filter((p) => p.encounter === enc)) {
    const pb = plan.playbook.map((id) => planPlay(id)!);
    for (const d of DIFFS) games[`${enc}/${d}/plan:${plan.id}`] = record(newGame(tune(), d), pb, smart(pb, plan.path));
  }
  setWeek(coldWizard(week));
  games[`${enc}/hard/smart/cold-wizard`] = record(newGame(tune(), 'hard'), book, smart(book));
}

// The Practice game.
{
  setWeek(sampleWeek(season, 'goblin-horde'));
  const book = suggestedPlaybook('goblin-horde').map((id) => planPlay(id)!);
  const rec = record(newGame(tune(PRACTICE_TUNING), 'normal', PRACTICE_SALT), book, practice(book), { practice: true });
  games['practice'] = rec;
  // The walkthrough's numbers, as the coach's tips and the handoff describe them.
  const P = (n: number) => rec.possessions[n - 1];
  const want = (ok: boolean, what: string) => facts.push(`${ok ? 'ok  ' : 'FAIL'} Practice: ${what}`);
  want(P(1).score === '2-4', `P1 Split Crit Shot ends 2–4 (got ${P(1).score})`);
  want(!P(1).frames.some((f) => /stopped: true/.test(f) || /Dodges it/.test(f)), 'P1 gets no stop');
  want(P(2).score === '11-10', `P2 Lockdown ends 11–10 (got ${P(2).score})`);
  want(
    P(2).frames.some((f) => /Dodges it: a stop/.test(f)),
    'P2: the Warrior Dodges the strike, a stop',
  );
  want(P(3).score === '25-13', `P3 Spacing → Aimed Shot ends 25–13 (got ${P(3).score})`);
  const chiefStrikes = (n: number) => P(n).frames.some((f) => /^horde\|horde\|.* Goblin Chieftain · strike/.test(f));
  want(!chiefStrikes(1) && !chiefStrikes(2) && !chiefStrikes(3) && chiefStrikes(4), 'the Chieftain first strikes on P4');
}

// Built rosters: the same weeks and drafts as books.ts and sim.ts (8 weeks × balance, offense, defense, flexibility).
{
  const { formView } = await import('../../../src/data/form');
  const { autoDraft } = await import('../../../src/app/autoDraft');
  const { smartPicks, suggestHeroes } = await import('../src/setup/picks');
  for (const enc of ENCOUNTERS) {
    const book = suggestedPlaybook(enc).map((id) => planPlay(id)!);
    for (const w of season.weeks.filter((x) => x.gameIds.length > 0).slice(0, 8))
      for (const mode of ['balance', 'offense', 'defense', 'flexibility'] as const) {
        const view = formView(season, w.index);
        const dr = autoDraft(view, w, mode);
        if (!dr) continue;
        const a = suggestHeroes(view, season, w.index, [...Object.values(dr.slots), ...dr.reserves]);
        setWeek(buildWeek(season, w.index, a, smartPicks(season, w.index, a, undefined, enc), enc));
        for (const d of DIFFS) {
          const rec = record(newGame(tune(), d), book, smart(book));
          rosters[`${enc}/${d}/w${w.index}-${mode}`] = rec.possessions
            .map((p) => `P${p.n} ${p.score} ${p.state} ${sha(p)}`)
            .concat(`final ${rec.final} ${sha(rec.recap)}`);
        }
      }
  }
}

// ---------- Compare or record ----------

const now = { games, rosters };
const secs = ((Date.now() - started) / 1000).toFixed(1);
for (const f of facts) console.log(f);
for (const t of [...new Set(tagProblems)].slice(0, 10)) console.log(`FAIL tags: ${t}`);
if (tagProblems.length) facts.push('FAIL tags');
{
  // Every tag kind (the compiler checks this list is complete).
  const ALL: Record<Ev, true> = {
    step: true,
    takedown: true,
    'bone-pile': true,
    scouted: true,
    'shot-clock': true,
    hold: true,
    turnover: true,
    hit: true,
    firepot: true,
    breath: true,
    switch: true,
    stop: true,
    contest: true,
    'fast-break': true,
    disabled: true,
    command: true,
    enervate: true,
    hex: true,
    summon: true,
    held: true,
    gate: true,
    'ram-stalls': true,
    plant: true,
    'quake-charge': true,
    pillage: true,
    'wolf-raid': true,
    ritual: true,
    graves: true,
    'raise-dead': true,
    absorb: true,
    'loose-dead': true,
    reknit: true,
    wraith: true,
    returns: true,
    'piles-rise': true,
    noise: true,
    chant: true,
    wake: true,
    'dragon-joins': true,
    'snare-set': true,
    'kobold-guard': true,
    hoard: true,
    snatch: true,
    snore: true,
    gorger: true,
    end: true,
  };
  const all = Object.keys(ALL) as Ev[];
  const unseen = all.filter((e) => !seenEvs.has(e));
  if (unseen.length) console.log(`Tags the reference never produces (check those readers by hand): ${unseen.join(', ')}`);
}
const factsOk = facts.every((f) => f.startsWith('ok'));

if (UPDATE || !existsSync(FILE)) {
  writeFileSync(FILE, JSON.stringify(now, null, 1) + '\n');
  console.log(`Recorded ${Object.keys(games).length} games and ${Object.keys(rosters).length} built-roster games to scripts/reference.json (${secs} s).`);
  if (!factsOk) console.log('Note: a Practice walkthrough fact failed: the coach text needs checking.');
  process.exit(factsOk ? 0 : 1);
}

const ref = JSON.parse(readFileSync(FILE, 'utf8')) as typeof now;

/** The first difference, as a path and the two values. */
function firstDiff(a: unknown, b: unknown, path: string): string | null {
  if (JSON.stringify(a) === JSON.stringify(b)) return null;
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])];
    for (const k of keys) {
      const d = firstDiff((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], `${path}.${k}`);
      if (d) return d;
    }
  }
  return `${path}\n  reference: ${JSON.stringify(a)}\n  now:       ${JSON.stringify(b)}`;
}

let bad = 0;
for (const part of ['games', 'rosters'] as const) {
  const keys = [...new Set([...Object.keys(ref[part]), ...Object.keys(now[part])])];
  for (const k of keys) {
    const d = firstDiff(ref[part][k], now[part][k], `${part}["${k}"]`);
    if (d) {
      bad++;
      if (bad <= 5) console.log(`DIFF ${d}`);
    }
  }
}
const total = Object.keys(games).length + Object.keys(rosters).length;
if (bad) console.log(`${bad} of ${total} games differ from the reference (${secs} s). A pure refactor must reproduce it exactly.`);
else console.log(`All ${total} games match the reference (${secs} s).`);
process.exit(bad || !factsOk ? 1 : 0);
