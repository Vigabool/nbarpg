import { CLASS_INFO, type Cls, type Tier } from '../content';
import { tierLabel } from '../board';
import type { WeekLine } from '../week';
import { OFFENSE_STAT, defenseSum, offenseKeys, offenseSum } from '../statLink';

// A hero's real night as a mini box score: the numbers that set the class's Offense are lit, and two lines say what
// they made (Offense and Defense tiers, the stop chance). The hero's pop-up and the Plan screen's hero card share it.

const COLS: { cap: string; get: (l: WeekLine) => number; keys?: string[] }[] = [
  { cap: 'MIN', get: (l) => l.min },
  { cap: 'PTS', get: (l) => l.pts, keys: ['pts'] },
  { cap: 'REB', get: (l) => l.reb, keys: ['dreb', 'oreb'] },
  { cap: 'AST', get: (l) => l.ast, keys: ['ast'] },
  { cap: 'STL', get: (l) => l.stl, keys: ['stl'] },
  { cap: 'BLK', get: (l) => l.blk, keys: ['blk'] },
  { cap: '3PM', get: (l) => l.fg3m, keys: ['fg3m'] },
  { cap: 'TOV', get: (l) => l.tov },
];

export function MiniBoxScore(props: { cls: Cls; line: WeekLine; opp: string; tier: Tier; defTier: Tier; stopPct: number; chips?: boolean }) {
  const lit = offenseKeys(props.cls);
  const l = props.line;
  return (
    <div className="minibox">
      <table className="bs" aria-label={`Box score vs ${props.opp}`}>
        <thead>
          <tr>
            {COLS.map((c) => (
              <th key={c.cap} scope="col">
                {c.cap}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            {COLS.map((c) => (
              <td key={c.cap} className={c.keys?.some((k) => lit.includes(k)) ? 'lit' : ''}>
                {c.get(l)}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      <span className="small muted">
        vs {props.opp} · shaded numbers set the {CLASS_INFO[props.cls].name}’s Offense
      </span>
      <div className="powers small">
        <span>
          {props.chips === false ? <b>Offense</b> : <span className={`tier ${props.tier}`}>Offense {tierLabel(props.tier)}</span>} from{' '}
          {OFFENSE_STAT[props.cls]}: <span className="num">{offenseSum(props.cls, l)}</span>
        </span>
        <span>
          {props.chips === false ? <b>Defense</b> : <span className={`tier ${props.defTier}`}>Defense {tierLabel(props.defTier)}</span>} +{props.stopPct}% to
          stop their play: <span className="num">{defenseSum(l)}</span>
        </span>
      </div>
    </div>
  );
}
