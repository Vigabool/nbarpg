// The play log: one entry per possession, written two ways.
// The recap is for people (one line for your play, one for the horde's turn, the score by quarter);
// the detail is every beat, for tuning.
import { CLASS_INFO } from './content';
import type { Frame, Game } from './engine';
import { splitOf, type PointSplit, type Tag } from './events';

export interface LogBeat {
  text: string;
  side: Frame['side'];
  phase?: Frame['phase'];
  kind?: Frame['kind'];
  pts?: number;
  /** What the beat is (src/events.ts): the recap reads this, not the text. */
  tag: Tag;
}

export interface LogEntry {
  /** The possession, from 1. */
  n: number;
  /** "Hobble → Smite on Open grave", or "held the ball". */
  call: string;
  secs: number;
  beats: LogBeat[];
  score: { party: number; horde: number };
  /** The game's phase once the possession ended. */
  after: Game['phase'];
  /** Taken back by a timeout. */
  undone?: boolean;
}

export function logEntry(n: number, call: string, secs: number, frames: Frame[], g: Game): LogEntry {
  return {
    n,
    call,
    secs,
    beats: frames.map((f) => ({ text: f.text, side: f.side, phase: f.phase, kind: f.kind, pts: f.pts, tag: f.tag })),
    score: { ...g.score },
    after: g.phase,
  };
}

/** A timeout takes back the last possession still standing. */
export function takeBack(log: LogEntry[]): LogEntry[] {
  const i = log.map((e) => !e.undone).lastIndexOf(true);
  return i < 0 ? log : log.map((e, j) => (j === i ? { ...e, undone: true } : e));
}

export interface LogMeta {
  game: Game;
  final: boolean;
  playbook: string[];
  /** The Practice game (the simpler Goblin Raid), named so in the log's headers. */
  practice?: boolean;
}

const encName = (g: Game) => (g.encounter === 'crypt' ? 'The Crypt' : g.encounter === 'dragon-lair' ? 'The Dragon’s Lair' : 'Goblin Raid');
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const avgSecs = (log: LogEntry[]) => {
  const xs = log.map((e) => e.secs);
  return xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0;
};
const status = (m: LogMeta) =>
  m.final
    ? m.game.mercy
      ? `final (the horde is destroyed after ${m.game.possession} of 12)`
      : m.game.lair?.slain
        ? `final (the Dragon is slain after ${m.game.possession} of 12)`
        : 'final'
    : `after ${m.game.possession} of 12`;

// ---------- Detail (every beat) ----------

export function detailText(log: LogEntry[], m: LogMeta): string {
  const g = m.game;
  const out = [
    `Box Score Heroes · ${m.practice ? 'Practice (Goblin Skirmish)' : g.encounter === 'crypt' ? 'the Crypt' : g.encounter === 'dragon-lair' ? 'the Dragon’s Lair' : 'Goblin Raid'} · ${g.difficulty} · ${status(m)} ${g.score.party}–${g.score.horde}`,
    ...(g.lair
      ? [
          `Lair: noise ${g.lair.meter}/${g.lair.max}${g.lair.awake ? `, woke at P${(g.lair.wokeAt ?? 0) + 1}` : ', asleep'} · gold held ${g.lair.loot}, stolen ${g.lair.stolen}${g.lair.kept !== undefined ? `, kept ${g.lair.kept}` : ''}`,
        ]
      : []),
    `Playbook: ${m.playbook.join(', ')}`,
    `Average seconds per possession: ${avgSecs(log).toFixed(1)}`,
  ];
  for (const e of log) {
    out.push(`P${e.n} · ${e.call} (${e.secs.toFixed(1)} s)`, ...e.beats.map((b) => `   ${b.text}`), `   Score ${e.score.party}–${e.score.horde}`);
    if (e.undone) out.push(`Timeout: possession ${e.n} taken back.`);
  }
  return out.join('\n');
}

// ---------- Recap (for people) ----------

/** A hero's name from their class ("Warrior"). */
const hero = (c: keyof typeof CLASS_INFO) => CLASS_INFO[c].name;

/** What a party beat scored, in a few words. */
function partyLabel(b: LogBeat): string {
  if (b.kind === 'step') return 'bucket';
  const t = b.tag;
  if (t.ev === 'takedown') {
    // A kill that's "destroyed for good" (the Restless Dead) is labelled by who, whatever else came with it.
    if (!t.forGood) {
      if (t.bounty) return `${t.who} down + bounty`;
      if (t.ritualBreaks) return `${t.who} down, ritual broken`;
      const objective: Partial<Record<string, string>> = {
        grave: 'grave closed',
        phylactery: 'phylactery shattered',
        wagon: 'loot wagon',
        charge: 'charge defused',
        chest: 'chest opened',
        trap: 'snare disarmed',
        vent: 'vent blocked',
        dragon: 'the Dragon slain',
      };
      if (objective[t.kind]) return objective[t.kind]!;
      if (t.routs) return `${t.who} down, army routed`;
    }
    if (['Skeleton', 'Goblin', 'Kobold'].includes(t.who)) return t.who.toLowerCase();
    return t.forGood ? `${t.who} destroyed` : `${t.who} down`;
  }
  return b.text.split(':')[0];
}

/** What a horde beat scored, in a few words. */
function hordeLabel(b: LogBeat): string {
  const t = b.tag;
  switch (t.ev) {
    case 'hit': {
      const verbs = ['strike', 'punch', 'Death Bolt', 'Wail', 'toll', 'Rampage'];
      if (!verbs.includes(t.how)) return `${t.who} · ${t.how}`;
      const what =
        t.how === 'strike' || t.how === 'punch'
          ? `${t.who} hits the ${hero(t.hero)}`
          : t.how === 'toll'
            ? `Troll’s toll on the ${hero(t.hero)}`
            : `${t.how} on the ${hero(t.hero)}`;
      return t.heroDown ? `${what}, ${hero(t.hero)} down` : what;
    }
    case 'ritual':
      return 'ritual';
    case 'gate':
      return { ram: 'ram', charge: 'charge', earthquake: 'lightning', wolves: 'wolf riders on the gate' }[t.by];
    case 'wolf-raid':
      return 'wolf rider raid';
    case 'loose-dead':
      return `loose dead (${t.skeletons} standing)`;
    case 'pillage':
      return 'pillage';
    case 'gorger':
      if (t.step === 'digests') return t.heroDown ? `Gorger digests the ${hero(t.hero)}, ${hero(t.hero)} down` : `Gorger digests the ${hero(t.hero)}`;
      break;
    case 'turnover':
      return 'turnover fast break';
    case 'firepot':
      return `${t.who} · Firepot`;
    case 'breath':
      return `${t.who} · Fire Breath`;
    case 'snore':
      return 'The Dragon snores';
  }
  return b.text.split(':')[0];
}

/** "skeleton ×3 +3 · bucket +2", grouping repeats in order. */
function items(beats: LogBeat[], label: (b: LogBeat) => string): string {
  const groups: { label: string; n: number; pts: number }[] = [];
  for (const b of beats) {
    const l = label(b);
    const g = groups.find((x) => x.label === l);
    if (g) {
      g.n += 1;
      g.pts += b.pts ?? 0;
    } else groups.push({ label: l, n: 1, pts: b.pts ?? 0 });
  }
  return groups.map((g) => `${g.label}${g.n > 1 ? ` ×${g.n}` : ''} +${g.pts}`).join(' · ');
}

/** Moments on the horde's turn that change the game without scoring. */
function hordeNotes(beats: LogBeat[]): string[] {
  const out: string[] = [];
  for (const { tag: t } of beats) {
    if (t.ev === 'disabled' && t.what === 'drops-out') out.push(`${t.who} drops out (Disabled)`);
    else if (t.ev === 'disabled' && t.what === 'gorger') out.push('the Gorger is Disabled');
    else if (t.ev === 'wraith') out.push(t.first ? 'the Necromancer rises as a Wraith' : 'the Wraith re-forms');
    else if (t.ev === 'held') out.push('Sanctuary holds');
    else if (t.ev === 'noise') out.push(`noise +${t.total} (${t.parts}) → ${t.meter}/${t.max}`);
    else if (t.ev === 'wake') out.push(t.ambush ? 'the ambush wakes the dragon' : 'the noise wakes the dragon');
    else if (t.ev === 'dragon-joins') out.push('the Dragon joins the play');
    else if (t.ev === 'gorger' && t.step === 'rears') out.push(`the Gorger rears at the ${hero(t.hero)}`);
    else if (t.ev === 'gorger' && t.step === 'swallows') out.push(`the Gorger swallows the ${hero(t.hero)}`);
    else if (t.ev === 'reknit') out.push(`${t.n} skeleton${t.n === 1 ? '' : 's'} reknit`);
    else if (t.ev === 'enervate' && t.claws && t.drained && t.hero) out.push(`${t.who} takes a touch from the ${hero(t.hero)}`);
  }
  return [...new Set(out)];
}

/** The horde's called play this turn: stopped, or landed against what chance (as the log shows it, to the percent). */
function callResult(beats: LogBeat[]): { text: string; chance: number; stopped: boolean } | null {
  for (const { tag: t } of beats) {
    if (t.ev === 'stop') {
      const pct = Math.round(t.chance * 100);
      return { text: `Stopped: the ${hero(t.hero)} ${t.how === 'Block' ? 'blocks' : 'steals'} ${t.call} (${pct}% chance)`, chance: pct / 100, stopped: true };
    }
    if (t.ev === 'contest') {
      const pct = Math.round(t.chance * 100);
      return { text: `${t.call} lands (${pct}% stop chance)`, chance: pct / 100, stopped: false };
    }
  }
  return null;
}

function partyLine(e: LogEntry): string {
  const scored = e.beats.filter((b) => b.side === 'party' && b.phase === 'party' && (b.pts ?? 0) > 0);
  return `  ▶ ${e.call}: ${scored.length ? items(scored, partyLabel) : 'no points'}`;
}

function hordeLine(e: LogEntry): string {
  const hb = e.beats.filter((b) => b.side === 'horde' || (b.side === 'info' && b.phase === 'horde') || (b.side === 'party' && b.phase === 'horde'));
  const scored = e.beats.filter((b) => b.side === 'horde' && (b.pts ?? 0) > 0);
  const call = callResult(hb);
  const parts = [call?.text, ...hordeNotes(hb), scored.length ? items(scored, hordeLabel) : ''].filter(Boolean);
  return `  ◀ ${parts.length ? parts.join(' · ') : 'nothing'}`;
}

/** The points so far by source, added up from the tags of the possessions still standing (timeouts take theirs back). */
function splitOfLog(log: LogEntry[]): Required<PointSplit> {
  const sum: Required<PointSplit> = {
    shots: 0,
    takedowns: 0,
    objectives: 0,
    hits: 0,
    heroTakedowns: 0,
    gate: 0,
    pillage: 0,
    breath: 0,
    traps: 0,
    gorger: 0,
    turnovers: 0,
    wolves: 0,
  };
  for (const e of log)
    if (!e.undone) for (const b of e.beats) for (const [k, v] of Object.entries(splitOf(b.tag) ?? {}) as [keyof PointSplit, number][]) sum[k] += v;
  return sum;
}

function sources(s: Required<PointSplit>, g: Game): [string, string] {
  const join = (xs: [string, number][]) =>
    xs
      .filter(([, v]) => v > 0)
      .map(([k, v]) => `${k} ${v}`)
      .join(' · ') || 'nothing';
  const crypt = g.encounter === 'crypt';
  const lair = g.encounter === 'dragon-lair';
  return [
    join([
      ['shots', s.shots],
      ['takedowns', s.takedowns],
      ['objectives', s.objectives],
    ]),
    join([
      ['hits', s.hits],
      ['takedowns', s.heroTakedowns],
      [crypt ? 'ritual' : lair ? 'snore' : 'ram', s.gate],
      [crypt ? 'loose dead' : 'pillage', s.pillage],
      ['Fire Breath', s.breath],
      ['snares and vents', s.traps],
      ['Gorger', s.gorger],
      ['wolf riders (in the two above)', s.wolves],
      ['turnovers', s.turnovers],
    ]),
  ];
}

export function recapText(log: LogEntry[], m: LogMeta): string {
  const g = m.game;
  const out = [
    `${m.practice ? 'Practice (Goblin Skirmish)' : encName(g)} · ${cap(g.difficulty)} · Heroes ${g.score.party}, Horde ${g.score.horde} · ${status(m)}`,
    `Playbook: ${m.playbook.join(', ')}`,
  ];
  let quarter = 0;
  for (const [i, e] of log.entries()) {
    const q = Math.ceil(e.n / 3);
    if (q !== quarter && !e.undone) {
      quarter = q;
      out.push('', `Q${q}`);
    }
    if (e.undone) {
      out.push(`P${e.n}  taken back (timeout): ${e.call}`);
      continue;
    }
    out.push(`P${e.n}  Heroes ${e.score.party}, Horde ${e.score.horde}`, partyLine(e), hordeLine(e));
    if (e.after === 'halftime') {
      const [p, h] = sources(splitOfLog(log.slice(0, i + 1)), g);
      out.push('', `HALFTIME  Heroes ${e.score.party}, Horde ${e.score.horde}`, `  Heroes: ${p}`, `  Horde: ${h}`);
    }
  }
  const live = log.filter((e) => !e.undone);
  const calls = live.map((e) => callResult(e.beats)).filter((x): x is NonNullable<typeof x> => !!x);
  const taken = log.filter((e) => e.undone).map((e) => `P${e.n}`);
  const [p, h] = sources(splitOfLog(log), g);
  out.push(
    '',
    `${m.final ? 'FINAL' : 'SO FAR'}  Heroes ${g.score.party}, Horde ${g.score.horde}${g.mercy ? ` (the horde is destroyed: +${g.clearBonus ?? 0})` : ''}`,
    `  Heroes: ${p}`,
    `  Horde: ${h}`,
    `  Stops: ${calls.filter((c) => c.stopped).length} of ${calls.length} called plays (${calls.reduce((s, c) => s + c.chance, 0).toFixed(1)} expected)`,
    `  ${avgSecs(log).toFixed(1)} seconds a possession${taken.length ? ` · timeouts: ${taken.join(', ')} taken back` : ''}`,
  );
  return out.join('\n');
}
