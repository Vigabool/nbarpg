import { useEffect, useState, type ReactNode } from 'react';
import {
  CLASS_INFO,
  CLASSES,
  hordePlays,
  encounterWords,
  minionWord,
  enemyInfo,
  MOVE,
  MOVES,
  TIER_MULT,
  isFinisher,
  tierIndex,
  type Cls,
  type Play,
  type Tier,
  moveAction,
  moveEnabler,
  short,
} from '../content';
import { minionHp, passHelps, type Game } from '../engine';
import { Rich } from '../terms';
import { tierLabel } from '../board';
import { encounterUI } from '../encounters/ui';
import type { WeekData } from '../week';
import { TAG, isSpecial, lastName } from './shared';
import { MiniBoxScore } from './MiniBoxScore';
import { OFFENSE_STAT, usageSum } from '../statLink';

// The plan screen before tip-off: the playbook's slots and the scouting report.

function playForm(p: Play, week: WeekData): string {
  const tiers = p.steps.map((s) => week.heroes.find((h) => h.cls === s.cls)!.tier as Tier);
  if (tiers.some((t) => t === 'cold')) return '❄️ a cold hero';
  if (tiers.every((t) => tierIndex(t) >= tierIndex('great'))) return '🔥 every hero Great or better';
  return '';
}

/** The week's best performer by points, and what their night did for their class: the headline above "Your week". */
function Headline(props: { game: Game }) {
  const g = props.game;
  const best = CLASSES.map((c) => g.heroes[c]).reduce((a, b) => (b.line.pts > a.line.pts ? b : a));
  if (best.line.pts <= 0) return null;
  return (
    <div className="headline">
      <span className="eyebrow">This week’s best night</span>
      <span>
        <strong>{lastName(best.player)}</strong> <b className="num">{best.line.pts} PTS</b> → your {CLASS_INFO[best.cls].name} is <b>{tierLabel(best.tier)}</b>{' '}
        on {OFFENSE_STAT[best.cls]}
      </span>
    </div>
  );
}

/** A Champion card's stat: the opposing player's number that matters to the hero they mirror ("5 3PM · "), or nothing. */
function championStat(e: Game['enemies'][number], week: WeekData): string {
  const same = week.champions.filter((x) => x.player && x.player === e.player);
  const c = same.find((x) => x.kind === e.kind) ?? same[0];
  if (!c) return '';
  const l = c.line;
  const by: Record<string, string> = {
    warrior: `${l.reb} REB`,
    cleric: `${l.ast} AST`,
    rogue: `${l.stl} STL`,
    wizard: `${l.fg3m} 3PM`,
    ranger: `${l.pts} PTS`,
  };
  return `${by[c.mirrorOf ?? 'ranger']} · `;
}

export function PlanScreen(props: {
  game: Game;
  /** The week the game is played from (the heroes' form, the opposing teams' points). */
  week: WeekData;
  live: boolean;
  /** The Practice game: a simpler Goblin Raid. */
  practice?: boolean;
  playbook: Play[];
  /** The playbook is the encounter's suggested one. */
  suggested: boolean;
  onSuggest: () => void;
  onChange: (slot: number) => void;
  onEdit: (slot: number) => void;
  onTipOff: () => void;
  onMenu: () => void;
  /** Told when the player switches tabs (the Practice coach's overview waits for it). */
  onTab?: (t: 'heroes' | 'horde') => void;
}) {
  const g = props.game;
  const [open, setOpen] = useState<string | null>(null);
  const toggle = (id: string) => setOpen((o) => (o === id ? null : id));
  const [tab, setTab] = useState<'heroes' | 'horde'>('heroes');
  const pickTab = (t: 'heroes' | 'horde') => {
    setTab(t);
    props.onTab?.(t);
    setOpen(null);
    window.scrollTo(0, 0);
  };
  const counts: Partial<Record<Cls, number>> = {};
  for (const p of props.playbook) for (const s of p.steps) counts[s.cls] = (counts[s.cls] ?? 0) + 1;
  const warnings = (Object.entries(counts) as [Cls, number][])
    .map(([c, n]) => {
      const h = g.heroes[c];
      const plays = props.playbook.filter((p) => p.steps.some((s) => s.cls === c)).length;
      return plays >= 3 || n > h.touchesMax / 2 ? `${CLASS_INFO[c].name} is in ${plays} of ${props.playbook.length} plays with ${h.touchesMax} touches.` : null;
    })
    .filter(Boolean) as string[];
  // Champions and the boss: everything but the minions and the encounter's objects (the Crypt's graves, the Lair's chests…).
  const notChamps: string[] = ['minion', ...(encounterUI(g.encounter)?.notChampions ?? [])];
  const champs = g.enemies.filter((e) => !notChamps.includes(e.kind)).sort((a, b) => a.quarter - b.quarter);
  const OwnPlan = encounterUI(g.encounter)?.Plan;
  const goblins = g.enemies.filter((e) => e.kind === 'minion');
  const openChamp = champs.find((e) => e.id === open);
  const openHero = CLASSES.find((c) => `hero-${c}` === open);
  const openPlay = hordePlays(g.encounter).find((p) => `hp-${p.id}` === open);

  return (
    <>
      <div className="tabbar">
        <div className="tabbar-inner">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span className="eyebrow">{props.practice ? 'Practice · Goblin Skirmish' : `Game plan · ${encounterWords(g.encounter).name}`}</span>
            <button className="btn quiet small" onClick={props.onMenu}>
              Menu
            </button>
          </div>
          <div className="bigtabs" role="tablist" aria-label="Game plan">
            {(['heroes', 'horde'] as const).map((t) => (
              <button key={t} role="tab" id={`tab-${t}`} aria-selected={tab === t} aria-controls="plan-panel" onClick={() => pickTab(t)}>
                {t === 'heroes' ? 'Heroes' : 'Horde'}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="wrap" id="plan-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {tab === 'heroes' ? <Headline game={g} /> : <p className="small muted">Tap anything for details.</p>}
        {tab === 'heroes' && (
          <button className="scoutlink" onClick={() => pickTab('horde')}>
            <span>🔎</span>
            <span>
              <strong>Scouting report</strong>
              <span className="small muted"> · how this horde scores, and how to stop it</span>
            </span>
            <span aria-hidden>▸</span>
          </button>
        )}
        {tab === 'horde' && (
          <>
            <ScoutingReport game={g} practice={props.practice} />
            <section className="stack">
              <span className="eyebrow">The horde</span>
              <div className="mini-grid">
                {champs.map((e) => (
                  <button key={e.id} className={`mini ${open === e.id ? 'on' : ''}`} aria-expanded={open === e.id} onClick={() => toggle(e.id)}>
                    <span className="mini-top">
                      <span>{enemyInfo(e.kind, g.encounter).icon}</span>
                      {e.tier && <span className={`tier ${e.tier}`}>{tierLabel(e.tier)}</span>}
                    </span>
                    <strong>{short(e.name)}</strong>
                    {e.player && <span className="small muted">{lastName(e.player)}</span>}
                    <span className="small muted num">
                      {championStat(e, props.week)}
                      {encounterUI(g.encounter)?.arrives?.(g, e) ?? (e.quarter > 4 ? 'Halftime' : `Q${e.quarter}`)}
                    </span>
                  </button>
                ))}
                <button className={`mini ${open === 'goblins' ? 'on' : ''}`} aria-expanded={open === 'goblins'} onClick={() => toggle('goblins')}>
                  <span className="mini-top">
                    <span>{enemyInfo('minion', g.encounter).icon}</span>
                    <span className="tier">×{goblins.length}</span>
                  </span>
                  <strong>{minionWord(g.encounter, 2, true)}</strong>
                  <span className="small muted">{encounterWords(g.encounter).minionJob}</span>
                </button>
              </div>
              {openChamp && (
                <div className="panel detail">
                  <strong>
                    {openChamp.name}
                    {openChamp.boss ? ' · boss' : ''}
                  </strong>
                  <span className="small muted">
                    {openChamp.player ? `${openChamp.player} · mirrors your ${enemyInfo(openChamp.kind, g.encounter).mirrors} · ` : ''}
                    {encounterUI(g.encounter)?.arrives?.(g, openChamp)
                      ? `arrives on ${encounterUI(g.encounter)?.arrives?.(g, openChamp)}`
                      : `arrives in Q${openChamp.quarter}`}
                  </span>
                  <span className="small num">
                    {openChamp.maxHp} HP · hits for {openChamp.damage} · worth {openChamp.points} pts
                  </span>
                  <span className="small">
                    <Rich>{enemyInfo(openChamp.kind, g.encounter).job}</Rich>
                  </span>
                </div>
              )}
              {open === 'goblins' && (
                <div className="panel detail">
                  <strong>
                    {goblins.length} {minionWord(g.encounter)}
                  </strong>
                  <span className="small muted">
                    {encounterUI(g.encounter)?.minionCount?.(g.tuning) ?? '1 per 40 opposing points'} ({props.week.teams.map((t) => t.pts).join(', ')}). Q1{' '}
                    {goblins.filter((x) => x.quarter === 1).length}, Q2 {goblins.filter((x) => x.quarter === 2).length}, Q3{' '}
                    {goblins.filter((x) => x.quarter === 3).length}.
                  </span>
                  <span className="small num">{minionHp(g.tuning, g.encounter)} HP · worth 1 pt</span>
                  <span className="small">
                    <Rich>{enemyInfo('minion', g.encounter).job}</Rich>
                  </span>
                </div>
              )}
            </section>

            {/* Practice: the objectives and the horde's playbook fold away, so a first game starts on the scouting report and the cards. */}
            <MaybeFold on={!!props.practice} label="More on this horde: objectives and their playbook">
              {OwnPlan && <OwnPlan game={g} open={open} toggle={toggle} />}
              <section className="stack">
                <span className="eyebrow">Their playbook</span>
                <div className="stack" style={{ gap: 4 }}>
                  {hordePlays(g.encounter).map((p, i) => (
                    <button
                      key={p.id}
                      className={`linerow ${open === `hp-${p.id}` ? 'on' : ''}`}
                      aria-expanded={open === `hp-${p.id}`}
                      onClick={() => toggle(`hp-${p.id}`)}
                    >
                      <span className="num muted">{i + 1}</span>
                      <strong>{p.name}</strong>
                      <span className="small muted">{p.short}</span>
                    </button>
                  ))}
                </div>
                {openPlay && (
                  <div className="panel detail small">
                    Called {openPlay.when === 'otherwise' ? 'when nothing else fits' : `when ${openPlay.when}`}:{' '}
                    {openPlay.steps.map((s) => s.actors.map((a) => short(enemyInfo(a, g.encounter).name)).join(' or ')).join(' → ')}. Only their call shows
                    during the game; if your play breaks it, they switch to the next play that fits, in this order. Horde calls shows the switch as you build
                    the play.
                  </div>
                )}
              </section>
            </MaybeFold>
          </>
        )}
        {tab === 'heroes' && (
          <>
            <section className="stack">
              <span className="eyebrow">Your week</span>
              <div className="hero-grid weektable">
                <div className="weekhead" aria-hidden="true">
                  <span>Hero</span>
                  <span>PTS</span>
                  <span>REB</span>
                  <span>AST</span>
                  <span>TCH</span>
                </div>
                {CLASSES.map((c) => {
                  const h = g.heroes[c];
                  return (
                    <button
                      key={c}
                      className={`weekrow ${open === `hero-${c}` ? 'on' : ''}`}
                      aria-expanded={open === `hero-${c}`}
                      aria-label={`${CLASS_INFO[c].name}: ${h.player}, ${h.line.pts} points, ${h.line.reb} rebounds, ${h.line.ast} assists, ${h.touchesMax} touches`}
                      onClick={() => toggle(`hero-${c}`)}
                    >
                      <span className="who">
                        <span aria-hidden="true">{CLASS_INFO[c].icon}</span>
                        <span className="tag">{TAG[c]}</span>
                        <strong className={lastName(h.player).length > 11 ? 'long' : ''}>{lastName(h.player)}</strong>
                      </span>
                      <span className="num">{h.line.pts}</span>
                      <span className="num">{h.line.reb}</span>
                      <span className="num">{h.line.ast}</span>
                      <span className="num">{h.touchesMax}</span>
                    </button>
                  );
                })}
              </div>
              {openHero &&
                (() => {
                  const h = g.heroes[openHero];
                  const l = h.line;
                  return (
                    <div className="panel detail">
                      <strong>
                        {CLASS_INFO[openHero].name} · {h.player}
                      </strong>
                      <MiniBoxScore
                        cls={openHero}
                        line={l}
                        tier={h.tier}
                        defTier={h.defTier}
                        stopPct={Math.round(g.tuning.stopBase * TIER_MULT[h.defTier as Tier] * 100)}
                      />
                      <span className="small">
                        {h.touchesMax} touches · from {usageSum(l)}
                        {h.td ? ' · triple-double: signature and legendary finishers' : h.dd ? ' · double-double: signature finisher' : ''}
                      </span>
                      <span className="chips">
                        {MOVES.filter((m) => m.cls === openHero && (m.kind !== 'signature' || h.dd) && (m.kind !== 'legendary' || h.td)).map((m) => (
                          <span key={m.id} className={`chip ${isSpecial(m) ? `special ${m.kind === 'legendary' ? 'td' : ''}` : isFinisher(m) ? 'ball' : ''}`}>
                            {m.name}
                            {m.kind === 'signature' ? ' ★ DD' : m.kind === 'legendary' ? ' ★★ TD' : ''}
                          </span>
                        ))}
                      </span>
                    </div>
                  );
                })()}
            </section>

            {props.live ? (
              <div className="panel small">
                <strong>Live offense</strong>
                <span>
                  You build each possession during the game: pick a hero, pick a move, pick a target, then pass to the next hero. Up to 4 actions; the last must
                  be a finisher. Tap a hero above to see their moves.
                </span>
              </div>
            ) : (
              <>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <h2>Your playbook</h2>
                  <button className="btn" onClick={props.onSuggest}>
                    Suggest plays
                  </button>
                </div>
                <p className="small muted">
                  {props.suggested
                    ? 'Suggested for this encounter. Change a play and this encounter keeps your book next time.'
                    : 'Your book for this encounter. Suggest plays goes back to the suggested four.'}
                </p>
                {props.playbook.map((p, i) => (
                  <PlaySlot
                    key={i}
                    week={props.week}
                    play={p}
                    open={open === `slot-${i}`}
                    onToggle={() => toggle(`slot-${i}`)}
                    onChange={() => props.onChange(i)}
                    onEdit={() => props.onEdit(i)}
                  />
                ))}
                {warnings.map((w) => (
                  <p className="warn" key={w}>
                    ⚠ {w}
                  </p>
                ))}
              </>
            )}
          </>
        )}
        <button className="btn primary big tipoff" onClick={props.onTipOff}>
          Tip off
        </button>
      </div>
    </>
  );
}

/** The plan screen's scouting report: three lines on the encounter (Dec 5, teaching phase 2). Keep it in step with the rules. */
function scouting(g: Game, practice?: boolean): [string, string][] {
  return encounterUI(g.encounter)?.scouting?.(g, practice) ?? [];
}

/** Its children, folded under a summary line when `on` (the Practice game's plan screen); otherwise as they are. */
function MaybeFold(props: { on: boolean; label: string; children: ReactNode }) {
  if (!props.on) return <>{props.children}</>;
  return (
    <details className="panel guide-enc fold">
      <summary>
        <strong>{props.label}</strong>
      </summary>
      <div className="stack">{props.children}</div>
    </details>
  );
}

export function ScoutingReport(props: { game: Game; practice?: boolean }) {
  return (
    <section className="panel scout" aria-label="Scouting report">
      <span className="eyebrow">🔎 Scouting report</span>
      {scouting(props.game, props.practice).map(([k, v]) => (
        <div key={k} className="scout-row">
          <strong>{k}</strong>
          <span className="small">
            <Rich>{v}</Rich>
          </span>
        </div>
      ))}
    </section>
  );
}

function PlaySlot(props: { week: WeekData; play: Play; open: boolean; onToggle: () => void; onChange: () => void; onEdit: () => void }) {
  const p = props.play;
  const form = playForm(p, props.week);
  const [step, setStep] = useState<number | null>(null);
  useEffect(() => {
    if (!props.open) setStep(null);
  }, [props.open]);
  const s = step !== null ? p.steps[step] : null;
  const m = s ? MOVE[s.move] : null;
  const next = step !== null && step < p.steps.length - 1 ? p.steps[step + 1] : null;
  const nextMove = next ? MOVE[next.move] : undefined;
  const hero = s ? props.week.heroes.find((h) => h.cls === s.cls)! : null;
  return (
    <div className="panel slotcard">
      <button className="slothead" aria-expanded={props.open} onClick={props.onToggle}>
        <h3>{p.name}</h3>
        <span className="small muted">{p.steps.map((x) => CLASS_INFO[x.cls].icon).join(' → ')}</span>
        {form && <span className="chip ball">{form.split(' ')[0]}</span>}
      </button>
      {props.open && (
        <div className="stack">
          <div className="steprow" style={{ gridTemplateColumns: `repeat(${p.steps.length}, minmax(0, 1fr))` }}>
            {p.steps.map((x, i) => {
              const mv = MOVE[x.move];
              return (
                <button
                  key={i}
                  className={`stepcard ${step === i ? 'on' : ''} ${isFinisher(mv) ? 'fin' : ''}`}
                  aria-expanded={step === i}
                  onClick={() => setStep(step === i ? null : i)}
                >
                  <span className="sc-top">
                    <span>{CLASS_INFO[x.cls].icon}</span>
                    <span className="sc-n num">{i + 1}</span>
                  </span>
                  <strong>{mv.name}</strong>
                  <span className="small muted">{isFinisher(mv) ? 'Finisher' : CLASS_INFO[x.cls].name}</span>
                </button>
              );
            })}
          </div>
          {s && m && hero ? (
            <div className="panel detail small">
              <strong>
                Step {step! + 1} · {CLASS_INFO[s.cls].name} ({lastName(hero.player)}) · {m.name}
              </strong>
              <span>
                <b>Action:</b> <Rich>{moveAction(m, props.week.encounter)}</Rich>.
              </span>
              {isFinisher(m) ? (
                <span>
                  <b>Finisher:</b> ends the play. Scores 2 if it damages a Champion or the boss after their defenses, plus takedown points.
                </span>
              ) : (
                <span>
                  <b>Pass to the {CLASS_INFO[next!.cls].name}:</b> <Rich>{moveEnabler(m, props.week.encounter)}</Rich>.{' '}
                  {passHelps(m, nextMove) ? <span className="ok">✓ boosts {nextMove?.name}</span> : <span className="err">– wasted on {nextMove?.name}</span>}
                </span>
              )}
              {m.note && (
                <span className="muted">
                  <Rich>{m.note}</Rich>
                </span>
              )}
              <span className="muted">
                {lastName(hero.player)} is {hero.tier === 'average' ? 'Average' : tierLabel(hero.tier as Tier)} this week, so numbers are ×
                {TIER_MULT[hero.tier as Tier]}.
              </span>
            </div>
          ) : (
            <span className="small muted">Tap a move for details.</span>
          )}
          <div className="chips">
            {p.tags.map((t) => (
              <span className="chip" key={t}>
                {t}
              </span>
            ))}
            {form && <span className="chip ball">{form}</span>}
          </div>
          {p.blurb && <span className="small muted">{p.blurb}</span>}
          <div className="row">
            <button className="btn" onClick={props.onChange}>
              Change
            </button>
            <button className="btn quiet" onClick={props.onEdit}>
              Edit
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
