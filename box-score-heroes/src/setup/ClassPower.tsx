import { useState } from 'react';
import { CLASS_INFO, TIERS, TIER_MULT, tierIndex, type Cls, type Tier } from '../content';
import { tierLabel } from '../board';
import { DEFAULT_TUNING } from '../engine';
import { OFFENSE_STAT, classRating } from '../statLink';
import { FIXED_WEEK } from '../week';
import { rules, type HeroClass } from '../../../src/rules';

// How a class is powered, as a box score: each stat by its full name and abbreviation, what it's worth, and an example
// night added up to a tier (or to touches). The weights, tiers and percentages all come from the rules.

type Stat = 'pts' | 'fg3m' | 'ast' | 'stl' | 'blk' | 'dreb' | 'oreb' | 'ftm' | 'fga' | 'fta' | 'tov';
const STAT: Record<Stat, [name: string, abbr: string]> = {
  pts: ['Points', 'PTS'],
  fg3m: ['Three-pointers made', '3PM'],
  ast: ['Assists', 'AST'],
  stl: ['Steals', 'STL'],
  blk: ['Blocks', 'BLK'],
  dreb: ['Defensive rebounds', 'DREB'],
  oreb: ['Offensive rebounds', 'OREB'],
  ftm: ['Free throws made', 'FTM'],
  fga: ['Shots taken', 'FGA'],
  fta: ['Free throws taken', 'FTA'],
  tov: ['Turnovers', 'TOV'],
};

/** A made-up good night for each class, the same one on all three tabs. */
const EXAMPLE: Record<Cls, Record<Stat, number>> = {
  warrior: { pts: 18, fg3m: 0, ast: 3, stl: 1, blk: 2, dreb: 8, oreb: 3, ftm: 4, fga: 12, fta: 6, tov: 2 },
  cleric: { pts: 17, fg3m: 1, ast: 9, stl: 1, blk: 0, dreb: 4, oreb: 1, ftm: 4, fga: 14, fta: 5, tov: 3 },
  rogue: { pts: 21, fg3m: 1, ast: 5, stl: 2, blk: 0, dreb: 4, oreb: 1, ftm: 6, fga: 15, fta: 7, tov: 2 },
  wizard: { pts: 22, fg3m: 4, ast: 4, stl: 1, blk: 0, dreb: 3, oreb: 0, ftm: 4, fga: 16, fta: 4, tov: 2 },
  ranger: { pts: 24, fg3m: 2, ast: 4, stl: 1, blk: 1, dreb: 5, oreb: 1, ftm: 6, fga: 17, fta: 7, tov: 2 },
};

type Weights = Partial<Record<Stat, number>>;
/** The same weights as defRating and trueUsage in buildWeek.ts (classPower.test.ts checks they agree). */
export const DEFENSE_WEIGHTS: Weights = { stl: 3, blk: 3, dreb: 1 };
export const TOUCH_WEIGHTS: Weights = { fga: 1, ast: 1, tov: 1, fta: 0.44 };

export const total = (w: Weights, line: Record<string, number>) => Object.entries(w).reduce((s, [k, x]) => s + line[k] * x, 0);
const round1 = (x: number) => Math.round(x * 10) / 10;

type Marks = Record<Exclude<Tier, 'cold'>, number>;
const reached = (marks: Marks, score: number): Tier => [...TIERS].reverse().find((t) => t === 'cold' || score >= marks[t]) ?? 'cold';
/** A tier's scores: "6–10", or "21+" for the top one. */
function range(marks: Marks, t: Tier): string {
  const from = t === 'cold' ? 0 : marks[t];
  const next = TIERS[tierIndex(t) + 1];
  if (!next) return `${from}+`;
  const to = marks[next as keyof Marks] - 1;
  return to > from ? `${from}–${to}` : `${from}`;
}

function StatTable(props: { weights: Weights; line: Record<Stat, number>; totalLabel: string }) {
  const rows = Object.entries(props.weights) as [Stat, number][];
  return (
    <div className="tablewrap">
      <table className="powertable">
        <thead>
          <tr>
            <th scope="col">Stat</th>
            <th scope="col">Worth</th>
            <th scope="col">Example</th>
            <th scope="col">Score</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([k, w]) => (
            <tr key={k}>
              <td>
                {STAT[k][0]} <span className="muted">({STAT[k][1]})</span>
              </td>
              <td>×{w}</td>
              <td>{props.line[k]}</td>
              <td>{round1(props.line[k] * w)}</td>
            </tr>
          ))}
          <tr>
            <th scope="row" colSpan={3}>
              {props.totalLabel}
            </th>
            <th>{round1(total(props.weights, props.line))}</th>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/** The five tiers with the scores that reach them and what each gives; the example's is lit. */
function TierTable(props: { marks: Marks; score: number; gives: string; value: (t: Tier) => string }) {
  const at = reached(props.marks, props.score);
  const lit = (t: Tier) => (t === at ? 'lit' : '');
  return (
    <div className="minibox">
      <table className="bs tierscale" aria-label="Tiers">
        <thead>
          <tr>
            <th scope="col">Tier</th>
            {TIERS.map((t) => (
              <th key={t} scope="col">
                {tierLabel(t)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Score</th>
            {TIERS.map((t) => (
              <td key={t} className={lit(t)}>
                {range(props.marks, t)}
              </td>
            ))}
          </tr>
          <tr>
            <th scope="row">{props.gives}</th>
            {TIERS.map((t) => (
              <td key={t} className={lit(t)}>
                {props.value(t)}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

const TABS = ['Offense', 'Defense', 'Touches'] as const;
const percent = (x: number) => `${Math.round(x * 100)}%`;

export function ClassPower(props: { cls: Cls }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Offense');
  const { name } = CLASS_INFO[props.cls];
  const line = EXAMPLE[props.cls];
  const offense = classRating(props.cls) as Weights;
  const usage = total(TOUCH_WEIGHTS, line);
  const per = DEFAULT_TUNING.usagePerTouch;
  return (
    <div className="stack">
      <span className="small">
        The {name} is powered by <strong>{OFFENSE_STAT[props.cls]}</strong>. The real game you pick for your player each week sets three things:
      </span>
      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>
      {tab === 'Offense' && (
        <>
          <span className="small">
            <strong>Offense</strong> is how strong the {name}’s moves are. Average is 100%; at {percent(TIER_MULT.great)}, a 10-damage hit does{' '}
            {Math.round(10 * TIER_MULT.great)}.
          </span>
          <StatTable weights={offense} line={line} totalLabel="Offense score" />
          <TierTable marks={rules.tiers.thresholds[props.cls as HeroClass]} score={total(offense, line)} gives="Power" value={(t) => percent(TIER_MULT[t])} />
        </>
      )}
      {tab === 'Defense' && (
        <>
          <span className="small">
            <strong>Defense</strong> is the {name}’s chance to stop the horde’s play when they aren’t in yours. It’s scored the same way for every hero.
          </span>
          <StatTable weights={DEFENSE_WEIGHTS} line={line} totalLabel="Defense score" />
          <TierTable
            marks={FIXED_WEEK.calibration.defThresholds}
            score={total(DEFENSE_WEIGHTS, line)}
            gives="Stop"
            value={(t) => percent(DEFAULT_TUNING.stopBase * TIER_MULT[t])}
          />
        </>
      )}
      {tab === 'Touches' && (
        <>
          <span className="small">
            <strong>Touches</strong> are how many plays the {name} can be in during a game. The more the player had the ball, the more they get. It’s scored the
            same way for every hero.
          </span>
          <StatTable weights={TOUCH_WEIGHTS} line={line} totalLabel="Plays run" />
          <span className="small">
            One touch for every {per}: {round1(usage)} ÷ {per} = <strong>{Math.max(2, Math.round(usage / per))} touches</strong>. Every hero who plays gets at
            least 2.
          </span>
        </>
      )}
      {tab !== 'Touches' && <span className="small muted">The shaded tier is the example game’s.</span>}
    </div>
  );
}
