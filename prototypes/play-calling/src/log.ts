// The play log: one entry per possession, written two ways.
// The recap is for people (one line for your play, one for the horde's turn, the score by quarter);
// the detail is every beat, for tuning.
import type { Frame, Game, Stats } from './engine';

export interface LogBeat {
  text: string;
  side: Frame['side'];
  phase?: Frame['phase'];
  kind?: Frame['kind'];
  pts?: number;
}

export interface LogEntry {
  /** The possession, from 1. */
  n: number;
  /** "Hobble → Smite on Open grave", or "held the ball". */
  call: string;
  secs: number;
  beats: LogBeat[];
  score: { party: number; horde: number };
  stats: { party: Stats['party']; horde: Stats['horde'] };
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
    beats: frames.map((f) => ({ text: f.text, side: f.side, phase: f.phase, kind: f.kind, pts: f.pts })),
    score: { ...g.score },
    stats: { party: { ...g.stats.party }, horde: { ...g.stats.horde } },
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
  /** The Practice game (the simpler Goblin Siege), named so in the log's headers. */
  practice?: boolean;
}

const encName = (g: Game) => (g.encounter === 'crypt' ? 'The Crypt' : g.encounter === 'dragon-lair' ? 'The Dragon’s Lair' : 'Goblin Horde');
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
    `Play Calling prototype · ${m.practice ? 'Practice (Goblin Raid)' : g.encounter === 'crypt' ? 'the Crypt' : g.encounter === 'dragon-lair' ? 'the Dragon’s Lair' : 'Goblin Horde'} · ${g.difficulty} · ${status(m)} ${g.score.party}–${g.score.horde}`,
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

/** What a party beat scored, in a few words. */
function partyLabel(b: LogBeat): string {
  if (b.kind === 'step') return 'bucket';
  const t = b.text;
  let m: RegExpMatchArray | null;
  if ((m = t.match(/^(.+?) goes down: \+\d+, and the (.+?) bounty/))) return `${m[1]} down + bounty`;
  if ((m = t.match(/^(.+?) goes down: \+\d+, and the ritual breaks/))) return `${m[1]} down, ritual broken`;
  if (/^The grave is consecrated/.test(t)) return 'grave closed';
  if (/^The phylactery shatters/.test(t)) return 'phylactery shattered';
  if (/^The loot wagon/.test(t)) return 'loot wagon';
  if (/^The charge is defused/.test(t)) return 'charge defused';
  if (/^The chest bursts open/.test(t)) return 'chest opened';
  if (/^The snare is disarmed/.test(t)) return 'snare disarmed';
  if (/^The fire vent is blocked/.test(t)) return 'vent blocked';
  if (/^The Dragon is slain/.test(t)) return 'the Dragon slain';
  if ((m = t.match(/^(.+?) goes down: \+\d+\. The army routs/))) return `${m[1]} down, army routed`;
  if ((m = t.match(/^(Skeleton|Goblin|Kobold) (?:is destroyed for good|goes down)/))) return m[1].toLowerCase();
  if ((m = t.match(/^(.+?) is destroyed for good/))) return `${m[1]} destroyed`;
  if ((m = t.match(/^(.+?) goes down/))) return `${m[1]} down`;
  return t.split(':')[0];
}

/** What a horde beat scored, in a few words. */
function hordeLabel(b: LogBeat): string {
  const t = b.text;
  let m: RegExpMatchArray | null;
  if ((m = t.match(/^(.+?) · (strike|punch|Death Bolt|Wail|toll|Rampage): \d+ to the (\w+)(?: \(([^)]*)\))?/))) {
    const [, actor, verb, hero, note] = m;
    const what =
      verb === 'strike' || verb === 'punch' ? `${actor} hits the ${hero}` : verb === 'toll' ? `Troll’s toll on the ${hero}` : `${verb} on the ${hero}`;
    return note && /goes down/.test(note) ? `${what}, ${hero} down` : what;
  }
  if (/^The ritual/.test(t)) return 'ritual';
  if (/^The ram hits/.test(t)) return 'ram';
  if (/A charge blows/.test(t)) return 'charge';
  if (/Lightning Bolt strikes/.test(t)) return 'lightning';
  if (/Wolf Riders? torch/.test(t)) return 'wolf riders on the gate';
  if (/Wolf Riders? raid/.test(t)) return 'wolf rider raid';
  if ((m = t.match(/^The dead are loose: (\d+) skeletons/))) return `loose dead (${m[1]} standing)`;
  if (/^The dead are loose/.test(t)) return 'loose dead';
  if (/pillage/i.test(t)) return 'pillage';
  if ((m = t.match(/^The Gorger digests the (\w+).*is digested/))) return `Gorger digests the ${m[1]}, ${m[1]} down`;
  if ((m = t.match(/^The Gorger digests the (\w+)/))) return `Gorger digests the ${m[1]}`;
  if (/^Turnover/.test(t)) return 'turnover fast break';
  return t.split(':')[0];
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
  for (const b of beats) {
    let m: RegExpMatchArray | null;
    if ((m = b.text.match(/^(.+?) is Disabled and drops out/))) out.push(`${m[1]} drops out (Disabled)`);
    else if (/rises as a Wraith/.test(b.text)) out.push('the Necromancer rises as a Wraith');
    else if (/^The Wraith re-forms/.test(b.text)) out.push('the Wraith re-forms');
    else if (/^Sanctuary holds/.test(b.text)) out.push('Sanctuary holds');
    else if ((m = b.text.match(/^Noise (\+\d+ \(.+?\)): the sleep meter is at (\d+\/\d+)/))) out.push(`noise ${m[1]} → ${m[2]}`);
    else if (/wakes the Dragon/.test(b.text)) out.push(b.text.replace(/!.*/, '').toLowerCase());
    else if (/^The Dragon joins/.test(b.text)) out.push('the Dragon joins the play');
    else if ((m = b.text.match(/^The Gorger rears at the (\w+)/))) out.push(`the Gorger rears at the ${m[1]}`);
    else if ((m = b.text.match(/^The Gorger swallows the (\w+)/))) out.push(`the Gorger swallows the ${m[1]}`);
    else if (/^The Gorger is Disabled/.test(b.text)) out.push('the Gorger is Disabled');
    else if ((m = b.text.match(/^The skeletons reknit: (\d+)/))) out.push(`${m[1]} skeleton${m[1] === '1' ? '' : 's'} reknit`);
    else if ((m = b.text.match(/^(.+?) · Paralyzing Claws: the (\w+) loses a touch/))) out.push(`${m[1]} takes a touch from the ${m[2]}`);
  }
  return [...new Set(out)];
}

/** The horde's called play this turn: stopped, or landed against what chance. */
function callResult(beats: LogBeat[]): { text: string; chance: number; stopped: boolean } | null {
  for (const b of beats) {
    let m: RegExpMatchArray | null;
    if ((m = b.text.match(/^(\w+) · (Block|Steal): the horde’s (.+?) is stopped, a stop \(\d+ on defense, (\d+)%\)/)))
      return { text: `Stopped: the ${m[1]} ${m[2] === 'Block' ? 'blocks' : 'steals'} ${m[3]} (${m[4]}% chance)`, chance: +m[4] / 100, stopped: true };
    if ((m = b.text.match(/^The defense contests \(\d+ on defense, (\d+)%\), but the horde runs (.+)\.$/)))
      return { text: `${m[2]} lands (${m[1]}% stop chance)`, chance: +m[1] / 100, stopped: false };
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

function sources(stats: LogEntry['stats'], g: Game): [string, string] {
  const join = (xs: [string, number][]) =>
    xs
      .filter(([, v]) => v > 0)
      .map(([k, v]) => `${k} ${v}`)
      .join(' · ') || 'nothing';
  const crypt = g.encounter === 'crypt';
  const lair = g.encounter === 'dragon-lair';
  return [
    join([
      ['shots', stats.party.shots],
      ['takedowns', stats.party.takedowns],
      ['objectives', stats.party.objectives],
    ]),
    join([
      ['hits', stats.horde.hits],
      ['takedowns', stats.horde.takedowns],
      [crypt ? 'ritual' : lair ? 'snore' : 'ram', stats.horde.gate],
      [crypt ? 'loose dead' : 'pillage', stats.horde.pillage],
      ['Fire Breath', stats.horde.breath ?? 0],
      ['snares and vents', stats.horde.traps ?? 0],
      ['Gorger', stats.horde.gorger ?? 0],
      ['wolf riders (in the two above)', stats.horde.wolves ?? 0],
      ['turnovers', stats.horde.turnovers],
    ]),
  ];
}

export function recapText(log: LogEntry[], m: LogMeta): string {
  const g = m.game;
  const out = [
    `${m.practice ? 'Practice (Goblin Raid)' : encName(g)} · ${cap(g.difficulty)} · Heroes ${g.score.party}, Horde ${g.score.horde} · ${status(m)}`,
    `Playbook: ${m.playbook.join(', ')}`,
  ];
  let quarter = 0;
  for (const e of log) {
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
      const [p, h] = sources(e.stats, g);
      out.push('', `HALFTIME  Heroes ${e.score.party}, Horde ${e.score.horde}`, `  Heroes: ${p}`, `  Horde: ${h}`);
    }
  }
  const live = log.filter((e) => !e.undone);
  const calls = live.map((e) => callResult(e.beats)).filter((x): x is NonNullable<typeof x> => !!x);
  const taken = log.filter((e) => e.undone).map((e) => `P${e.n}`);
  const [p, h] = sources({ party: g.stats.party, horde: g.stats.horde }, g);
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
