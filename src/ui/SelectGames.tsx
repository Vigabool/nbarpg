import { useMemo, useRef, useState } from 'react';
import type { SeasonData } from '../data/types';
import { bestGames } from '../app/autoAssign';
import { smartGames } from '../app/smartPick';
import { chapterOf, currentWeek, readyPicks, startBattle, type SaveGame } from '../app/game';
import { buildHorde, opponentOf, playerLine, type MonsterSpec } from '../engine/horde';
import { computePool } from '../engine/rating';
import { difficultyHorde, playerGamesInWeek, scaleHorde } from '../engine/week';
import { CLASSES, rules, type HeroClass } from '../rules';
import { encounterOf, monsterIcon, monsterName } from '../engine/encounter';
import { DifficultyChip } from './DifficultyPicker';
import { SetupBanner } from './SetupBanner';
import { SetupFooter } from './SetupSteps';
import { setWalkthrough, walkthroughOn } from '../app/coach';
import { BATTLE_TIPS, RESULT_TIPS } from './coachTips';

const TIP_IDS = [...BATTLE_TIPS, ...RESULT_TIPS].map((t) => t.id);
import { ClassName, TierChip, formatDate, statLine } from './common';

function mirrorFor(c: HeroClass, playerId: number, gameId: string, data: SeasonData, encounter?: string): MonsterSpec | undefined {
  const h = buildHorde([{ heroClass: c, playerId, gameId }], data, undefined, encounter);
  return [...h.waves.flat()].find((m) => m.source?.mirrorOf === c);
}

export function SelectGames({ data, game, onChange }: { data: SeasonData; game: SaveGame; onChange: (g: SaveGame) => void }) {
  const [walkthrough, setWalkthroughState] = useState(() => walkthroughOn(TIP_IDS));
  const [open, setOpen] = useState<Partial<Record<HeroClass, boolean>>>({});
  const hordeRef = useRef<HTMLElement>(null);
  const week = currentWeek(game, data)!;
  const heroes = CLASSES.filter((c) => game.assignments[c] !== undefined);
  const picks = readyPicks(game, data);
  const playing = heroes.filter((c) => playerGamesInWeek(data, week, game.assignments[c]!).length > 0);
  const chapter = chapterOf(game);
  const horde = picks.length
    ? difficultyHorde(scaleHorde(buildHorde(picks, data, undefined, game.encounter), chapter), game.encounter ?? rules.encounters.default, game.difficulty)
    : null;
  const enc = encounterOf(game.encounter);
  const allPicked = playing.every((c) => game.gamePicks[c]);
  const smartKey = `${game.weekIndex}|${game.encounter}|${JSON.stringify(game.assignments)}`;
  // smartKey covers what Smart pick reads (the week, encounter and heroes).
  const smart = useMemo(() => smartGames(game, data), [smartKey, data]);
  const isSmart = playing.length > 0 && playing.every((c) => game.gamePicks[c] === smart[c]);

  const pick = (c: HeroClass, gameId: string) => onChange({ ...game, gamePicks: { ...game.gamePicks, [c]: gameId } });
  const pickBest = () => onChange({ ...game, gamePicks: { ...game.gamePicks, ...bestGames(game, data) } });

  const boss = horde?.waves.flat().find((m) => m.isWarlord);
  const hordeHp = horde ? horde.waves.flat().reduce((s, m) => s + m.hp, 0) : 0;

  return (
    <div className="stack">
      <div className="stack" style={{ gap: 4 }}>
        <h1>Choose this week's games</h1>
        <p className="muted small" style={{ margin: 0 }}>
          Each game sets a hero's starting energy, and sends the player they faced into the horde, as strong as that player's night.
        </p>
        <details className="intro-more">
          <summary>How games work ▾</summary>
          <p className="muted small" style={{ margin: 0 }}>
            Every game sends that night's opposing player into the horde as a mirrored Champion; a big night gives it a trait (✋ Swat for 4+ blocks, 📣 Floor
            General for 10+ assists…). The best opposing line by anyone else becomes the boss. Sloppy opponents help: every {rules.horde.turnoversPerFumble}{' '}
            turnovers give you a 💫 Fumble to cancel that Champion's action in battle.
          </p>
        </details>
      </div>

      <div className="row" style={{ gap: 6 }}>
        <button
          className="btn small"
          onClick={() => onChange({ ...game, gamePicks: { ...game.gamePicks, ...smart } })}
          disabled={isSmart}
          title="Weighs energy, double-doubles and triple-doubles against the Champions, traits, Fumbles and boss each game brings, tuned to this week's encounter"
        >
          🧠 Smart pick all
        </button>
        <button className="btn ghost small" onClick={pickBest}>
          Most energy for each
        </button>
      </div>
      {isSmart && (
        <p className="small muted" style={{ margin: 0 }}>
          🧠 Smart pick chose a game for each hero. Tap another game to change it.
        </p>
      )}

      <SetupBanner id="banner-games">
        <strong>Each game cuts both ways.</strong> It sets your hero's starting energy, and it brings the player they faced into the horde. A ✓ marks each
        hero's pick.
      </SetupBanner>

      <label className="row small muted walkthrough-toggle">
        <input
          type="checkbox"
          checked={walkthrough}
          onChange={(e) => {
            setWalkthrough(e.target.checked, TIP_IDS);
            setWalkthroughState(e.target.checked);
          }}
        />
        🎓 Walkthrough tips in battle
      </label>

      {heroes.map((c) => {
        const pid = game.assignments[c]!;
        const player = data.players[pid];
        const games = playerGamesInWeek(data, week, pid);
        const details = !!open[c];
        return (
          <section key={c} className="card stack" style={{ gap: 8 }}>
            <div className="spread" style={{ flexWrap: 'nowrap' }}>
              <h2 style={{ minWidth: 0 }}>
                <ClassName c={c} /> <span className="muted small">· {player.name}</span>
              </h2>
              {games.length > 0 && (
                <button className="btn ghost small" style={{ flexShrink: 0 }} aria-expanded={details} onClick={() => setOpen({ ...open, [c]: !details })}>
                  {details ? 'Less ▴' : 'Box scores ▾'}
                </button>
              )}
            </div>
            {games.length === 0 && <p className="warn small">No games this week. This hero sits out the battle.</p>}
            <div className="grid" style={{ gap: 6 }}>
              {games.map((gid) => {
                const g = data.games[gid];
                const line = playerLine(data, gid, pid)!;
                const pool = computePool(c, line);
                const opp = opponentOf(line.team, g);
                const mirror = mirrorFor(c, pid, gid, data, game.encounter);
                const selected = game.gamePicks[c] === gid;
                return (
                  <button
                    key={gid}
                    className={`card flat selectable game-option stack${selected ? ' selected' : ''}`}
                    style={{ gap: 4, padding: '8px 10px' }}
                    aria-pressed={selected}
                    onClick={() => pick(c, gid)}
                  >
                    <div className="spread small" style={{ flexWrap: 'nowrap' }}>
                      <span className="row" style={{ gap: 6, flexWrap: 'nowrap', minWidth: 0 }}>
                        <span className="pick-mark" aria-hidden>
                          {selected ? '✓' : ''}
                        </span>
                        <strong>
                          {formatDate(g.date)} · {g.home === line.team ? 'vs' : '@'} {opp}
                        </strong>
                      </span>
                      <span className="num" style={{ fontWeight: 700, color: 'var(--info)', whiteSpace: 'nowrap' }}>
                        {pool.pool} energy
                      </span>
                    </div>
                    {details && <div className="tiny muted num">{statLine(line)}</div>}
                    <div className="row" style={{ gap: 4 }}>
                      <TierChip tier={pool.tier} />
                      {pool.tripleDouble ? (
                        <span className="chip status-taunt">Triple-double: Legendary</span>
                      ) : pool.doubleDouble ? (
                        <span className="chip status-taunt">Double-double: Signature</span>
                      ) : null}
                      {details &&
                        pool.modifiers
                          .filter((m) => !/double/i.test(m.label))
                          .map((m) => (
                            <span key={m.label} className={`chip ${m.amount < 0 ? 'warn' : 'status-good'}`}>
                              {m.label} {m.amount > 0 ? '+' : ''}
                              {m.amount}
                            </span>
                          ))}
                    </div>
                    {mirror && (
                      <div className="mirror tiny">
                        Brings {monsterIcon(mirror.kind, game.encounter)} <strong>{mirror.name}</strong> <TierChip tier={mirror.tier!} /> {mirror.hp} HP ·{' '}
                        {mirror.damage} dmg
                        {!details && mirror.fumbles > 0 && ` · 💫 ${mirror.fumbles}`}
                        {!details && (mirror.traits ?? []).map((id) => ` · ${rules.traits[id].icon} ${rules.traits[id].name}`).join('')}
                        {details && (
                          <>
                            <br />
                            <span className="muted">{statLine(mirror.source!.line)}</span>
                            <FumbleNote m={mirror} />
                            <TraitNote m={mirror} />
                          </>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}

      {horde && (
        <section className="card stack" ref={hordeRef} style={{ scrollMarginTop: 64 }}>
          <div className="stack" style={{ gap: 2 }}>
            <div className="spread">
              <span className="section-label">This week's horde</span>
              <button className="btn ghost small" onClick={() => onChange({ ...game, phase: 'encounter' })}>
                Change encounter
              </button>
            </div>
            <div className="row" style={{ gap: 8 }}>
              <h2>{enc.name}</h2>
              <DifficultyChip difficulty={game.difficulty} />
            </div>
            {chapter > 1 && (
              <span className="small warn">
                Chapter {chapter}: Champions and bosses have +{Math.round(rules.progression.chapterScaling * (chapter - 1) * 100)}% HP and damage
              </span>
            )}
            <span className="small muted">{enc.tagline}</span>
          </div>
          {horde.waves.map((wave, i) => {
            const goblins = wave.filter((m) => m.kind === 'goblin');
            const named = wave.filter((m) => m.kind !== 'goblin');
            return (
              <div key={i} className="stack" style={{ gap: 4 }}>
                <h3 className="small muted">
                  Wave {i + 1} · {wave.filter((m) => !m.sleeps).reduce((s, m) => s + m.hp, 0)} total HP
                </h3>
                <div className="row">
                  {goblins.length > 0 && (
                    <span className="chip">
                      {monsterIcon('goblin', game.encounter)} {goblins.length} × {monsterName('goblin', game.encounter)} (
                      {[...new Set(goblins.map((g) => g.damage))].join('/')} dmg)
                    </span>
                  )}
                  {named.map((m) => (
                    <span key={m.id} className={`chip horde-chip ${m.isWarlord ? 'warn' : ''}`}>
                      {monsterIcon(m.kind, game.encounter)} {m.name} · {m.hp} HP · {m.damage} dmg{m.isWarlord ? ' ×2 actions' : ''}
                      {m.sleeps ? ' · 💤 asleep until the final wave' : ''}
                      {m.fumbles > 0 ? ` · 💫${m.fumbles}` : ''}
                      {(m.traits ?? []).map((id) => ` · ${rules.traits[id].icon} ${rules.traits[id].name}`).join('')}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </section>
      )}

      <SetupFooter
        status={allPicked ? `${picks.length} heroes ready${isSmart ? ' · 🧠 Smart picks' : ''}` : 'Pick a game for each hero'}
        extra={
          horde && (
            <button className="btn ghost horde-line" onClick={() => hordeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
              <span className="nowrap-ellipsis">
                👁 Horde: {horde.waves.length} waves · {hordeHp} HP
                {boss ? ` · Boss ${monsterIcon(boss.kind, game.encounter)} ${monsterName(boss.kind, game.encounter)}` : ''}
              </span>
            </button>
          )
        }
      >
        <button className="btn primary" disabled={!allPicked || picks.length === 0} onClick={() => onChange(startBattle(game, data))}>
          To battle ⚔️
        </button>
      </SetupFooter>
    </div>
  );
}

/** The Fumbles a Champion brings: one per few turnovers by its player. */
function FumbleNote({ m }: { m: MonsterSpec }) {
  if (m.fumbles === 0) return null;
  return (
    <span className="fumble-note on">
      {' '}
      · 💫 {m.fumbles} Fumble{m.fumbles > 1 ? 's' : ''} ({m.source?.line.tov ?? 0} TOV)
    </span>
  );
}

/** The trait a big night gives this Champion, and what it does. */
function TraitNote({ m }: { m: MonsterSpec }) {
  if (!m.traits?.length) return null;
  return (
    <>
      {m.traits.map((id) => (
        <span key={id} className="trait-note" style={{ display: 'block' }}>
          {rules.traits[id].icon} <strong>{rules.traits[id].name}:</strong> {rules.traits[id].description}
        </span>
      ))}
    </>
  );
}
