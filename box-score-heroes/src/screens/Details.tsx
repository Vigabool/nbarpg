import { CLASS_INFO, enemyInfo, defenseText, type Encounter, MOVES, TIER_MULT, type Cls, type Move, type Tier, moveAction } from '../content';
import { DEFAULT_TUNING, type Game } from '../engine';
import { Rich } from '../terms';
import { ModalShell } from '../modal';
import { tierLabel } from '../board';
import { BoxView, Rows, moveRows } from '../summary';
import { type WeekLine } from '../week';
import { usageSum } from '../statLink';
import { MiniBoxScore } from './MiniBoxScore';
import { SpecialChip, isSpecial, statusChips } from './shared';

// The hero and enemy detail pop-ups.

type StatLine = WeekLine;

/** The 10+ stats behind a double-double or triple-double, e.g. "21 pts · 13 reb · 10 ast". */
const bigNight = (l: StatLine) =>
  (
    [
      ['pts', l.pts],
      ['reb', l.reb],
      ['ast', l.ast],
      ['stl', l.stl],
      ['blk', l.blk],
    ] as const
  )
    .filter(([, v]) => v >= 10)
    .map(([k, v]) => `${v} ${k}`)
    .join(' · ');

/** What a hero does on the horde's turn when they don't touch the ball. */
function OffBallCard(props: { cls: Cls; defTier: Tier; line: StatLine; encounter: Encounter }) {
  const pct = Math.round(DEFAULT_TUNING.stopBase * TIER_MULT[props.defTier] * 100);
  return (
    <div className="sum-step mv offcard">
      <div className="sum-stephead">
        <span className="sum-who">
          <strong>Off the ball</strong>
        </span>
        <span className="sum-kind defense">Defense</span>
      </div>
      <Rows
        rows={[
          {
            name: 'Adds',
            boxes: [
              { v: `+${pct}%`, cap: 'Stop chance', c: 'pass' },
              { v: tierLabel(props.defTier), cap: 'Defense', c: 'pass' },
            ],
          },
        ]}
      />
      <span className="small num">
        From {props.line.stl} stl, {props.line.blk} blk, {props.line.dreb} dreb
      </span>
      <span className="small muted">
        <Rich>{`${defenseText(props.cls, props.encounter)} Up to ${Math.round(DEFAULT_TUNING.stopCap * 100)}% in all.`}</Rich>
      </span>
    </div>
  );
}

export function EnemyDetail(props: { game: Game; id: string; onClose: () => void }) {
  const e = props.game.enemies.find((x) => x.id === props.id);
  if (!e) return null;
  return (
    <ModalShell title={e.name} onClose={props.onClose}>
      <p>
        <Rich>{enemyInfo(e.kind, props.game.encounter).job}</Rich>
      </p>
      {e.player && (
        <p className="small muted">
          {e.player} ({e.team}) · {tierLabel(e.tier!)} · mirrors your {enemyInfo(e.kind, props.game.encounter).mirrors}
        </p>
      )}
      <p className="num">
        {e.hp}/{e.maxHp} HP · hits for {e.damage} · armor {e.armor} · worth {e.points} pts
      </p>
      {statusChips(props.game, e).length > 0 && (
        <div className="chips">
          {statusChips(props.game, e).map((c) => (
            <span key={c.t} className={`chip ${c.c}`}>
              <Rich>{c.t}</Rich>
            </span>
          ))}
        </div>
      )}
      <p className="small">Pick a play first, then tap an enemy to target it.</p>
    </ModalShell>
  );
}

export function HeroDetail(props: { game: Game; cls: Cls; onClose: () => void }) {
  const h = props.game.heroes[props.cls];
  const l = h.line;
  const enc = props.game.encounter;
  const locked = (m: Move) => (m.kind === 'signature' && !h.dd) || (m.kind === 'legendary' && !h.td);
  return (
    <ModalShell title={`${CLASS_INFO[props.cls].name} · ${h.player}`} onClose={props.onClose}>
      <div className="sum-step">
        <MiniBoxScore
          cls={props.cls}
          line={l}
          opp={h.opp}
          tier={h.tier}
          defTier={h.defTier}
          stopPct={Math.round(DEFAULT_TUNING.stopBase * TIER_MULT[h.defTier] * 100)}
        />
        <span className="sum-boxes four">
          <BoxView b={{ v: tierLabel(h.tier), cap: 'Offense', c: 'pts' }} />
          <BoxView b={{ v: tierLabel(h.defTier), cap: 'Defense', c: 'pass' }} />
          <BoxView b={{ v: `${h.touches}/${h.touchesMax}`, cap: 'Touches', c: 'dmg' }} />
          <BoxView b={{ v: `${h.hp}/${h.maxHp}`, cap: 'HP', c: h.hp < h.maxHp ? 'hit' : 'dmg' }} />
        </span>
        {!h.out && (
          <div className="powers small" aria-label="What powers this hero">
            <span>
              <b>Touches</b> · from how much the player had the ball: <span className="num">{usageSum(l)}</span>
            </span>
          </div>
        )}
      </div>
      {MOVES.filter((m) => m.cls === props.cls).map((m) => (
        <div className={`sum-step mv ${locked(m) ? 'locked' : ''}`} key={m.id}>
          <div className="sum-stephead">
            <span className="sum-who">
              <strong>{m.name}</strong>
            </span>
            {isSpecial(m) ? <SpecialChip m={m} /> : <span className={`sum-kind ${m.kind}`}>{m.kind === 'enabler' ? 'Enabler' : 'Finisher'}</span>}
          </div>
          {isSpecial(m) && (
            <span className="small muted">
              {locked(m)
                ? `Needs a ${m.kind === 'legendary' ? 'triple-double' : 'double-double'}: not this week`
                : `${bigNight(l)} · once per game${h.usedSpecial.includes(m.id) ? ' · used' : ''}`}
            </span>
          )}
          <Rows rows={moveRows(m, enc)} />
          <span className="small muted">
            <Rich>{moveAction(m, enc)}</Rich>
          </span>
        </div>
      ))}
      <OffBallCard cls={props.cls} defTier={h.defTier} line={l} encounter={enc} />
    </ModalShell>
  );
}
