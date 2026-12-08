import { useEffect, useState } from 'react';
import { CLASS_INFO, CLASSES, MOVE, MOVES, isFinisher, type Cls, type Move, type Play, buffShort, short } from '../content';
import { stopChance, describeCarry, defenders, onField, playAvailable, type Projection, type Defense, type Enemy, type Game } from '../engine';
import { Rich } from '../terms';
import { heroHit } from '../board';
import { type BuildStep, type Sim, needsTarget } from '../build';
import { callRows } from '../callRows';
import { isSpecial } from './shared';

// The possession builder: the sheet under the board where a play is built, its play chips, the strip and the move picker.

/** A stop on the horde's last turn: the next finisher gets Crit (Sure too if the play already gives it Crit). */
export function FastBreakLine(props: { game: Game }) {
  if (!props.game.fastBreak || props.game.phase !== 'party') return null;
  return (
    <span className="fastbreak small" role="status">
      <Rich>🏃 Fast break: your stop gives this possession’s finisher Crit.</Rich>
    </span>
  );
}

/** A saved play as a chip: its name, then what it scores on its best target and what the horde's turn would score. */
export function PlayChip(props: { game: Game; play: Play; proj?: Projection; on: boolean; onPick: () => void }) {
  const { game: g, play: p, proj } = props;
  const avail = playAvailable(g, p).ok;
  const target = proj ? g.enemies.find((e) => e.id === proj.targetId) : undefined;
  return (
    <button
      className={`chipbtn playchip ${props.on ? 'on' : ''}`}
      data-play={p.id}
      disabled={!avail}
      onClick={props.onPick}
      aria-label={proj ? `${p.name}: up to +${proj.points} for you (on the ${target?.name ?? 'best target'}), horde +${proj.horde}` : p.name}
      title={proj && target ? `Best target: the ${target.name}` : undefined}
    >
      <span className="pc-name">{p.name}</span>
      {proj ? (
        <span className="pc-proj num">
          <b>+{proj.points}</b>
          <small>you</small> <span className="pc-horde">+{proj.horde}</span>
          <small>them</small>
        </span>
      ) : (
        !avail && <span className="pc-proj">no touches</span>
      )}
    </button>
  );
}

export function BuilderSheet(props: {
  game: Game;
  slots: (BuildStep | null)[];
  sim: Sim;
  presetName: string | null;
  playbook: Play[];
  aimSlot: number | null;
  aimMax: number;
  aimPrompt: string | null;
  defense: Defense;
  anyTouches: boolean;
  onChoose: (i: number, step: BuildStep) => void;
  onRemove: (i: number) => void;
  onAim: (i: number) => void;
  onAimDone: () => void;
  /** Leave aiming and put the targets back as they were. */
  onAimCancel: () => void;
  onPreset: (p: Play) => void;
  chipProj: Map<string, Projection>;
  onSuggest: () => void;
  /** Suggest is searching for a play. */
  suggesting?: boolean;
  onClearAll: () => void;
  onRun: () => void;
  onHold: () => void;
  onCollapse: () => void;
  onEnemy: (id: string) => void;
  onCalls: () => void;
}) {
  const g = props.game;
  const { slots, sim } = props;
  /** The builder's two steps: tap enablers to add or remove them, then pick the finisher. */
  const [stage, setStage] = useState<'enablers' | 'finisher'>('enablers');
  // Once a finisher is chosen (and aimed), the builder goes back to the Enablers tab.
  const finKey = slots[3] ? `${slots[3].cls}:${slots[3].move}` : '';
  const aiming = props.aimSlot !== null;
  useEffect(() => {
    if (finKey && !aiming) setStage('enablers');
  }, [finKey, aiming]);
  /** The hero the horde's called play hits, if it lands (from the same projection as Horde calls). */
  const hitName = heroHit(sim.horde?.lines ?? []);
  const targetedHero = CLASSES.find((c) => CLASS_INFO[c].name === hitName);
  /** Saved plays and Suggest sit behind a Plays button, closed by default. */
  const [playsOpen, setPlaysOpen] = useState(false);
  const fin = slots[3];
  const primary = fin?.picks?.[0] ?? fin?.target;
  const name = (id?: string) => (id ? (short(g.enemies.find((e) => e.id === id)?.name) ?? '') : '');
  const targetText = (st: BuildStep, i: number) => {
    const m = MOVE[st.move];
    if (!needsTarget(m)) return m.targets === 'all' ? 'every enemy' : '';
    if (i === 3) return st.picks?.length ? `→ ${st.picks.map(name).join(', ')}` : st.target ? `→ ${name(st.target)}` : 'pick a target';
    return st.target ? `→ ${name(st.target)}` : '→ finisher’s target';
  };
  const off = defenders(g, new Set(slots.filter((s): s is BuildStep => !!s).map((s) => s.cls)));

  // Aiming: the board is the picker, so the sheet shrinks to a bar.
  if (props.aimSlot !== null) {
    const st = slots[props.aimSlot];
    const m = st ? MOVE[st.move] : null;
    const multi = props.aimSlot === 3 && props.aimMax > 1;
    const n = st?.picks?.length ?? 0;
    return (
      <div className="sheet builder compact">
        <div className="sheet-inner">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span>
              🎯 <strong>{m?.name}</strong>: {multi ? `tap up to ${props.aimMax} targets (${n} picked)` : 'tap a target on the board'}
            </span>
            <span className="row">
              <button className="btn quiet aimdone" onClick={props.onAimCancel}>
                Cancel
              </button>
              {multi && (
                <button className="btn primary aimdone" disabled={n === 0} onClick={props.onAimDone}>
                  Done
                </button>
              )}
            </span>
          </div>
          {props.aimPrompt && <span className="small ok">✂️ {props.aimPrompt}</span>}
        </div>
      </div>
    );
  }

  // The builder: saved plays, the four slots, the shot, defense and Run.
  return (
    <div className="sheet builder">
      <div className="sheet-inner">
        <div className="row buildbar" style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
          <span className="eyebrow">
            Possession
            <br />
            builder
          </span>
          <span className="row buildbtns">
            {props.anyTouches && (
              <button className={`btn small ${playsOpen ? 'on' : 'quiet'}`} aria-expanded={playsOpen} onClick={() => setPlaysOpen((o) => !o)}>
                Plays {playsOpen ? '▴' : '▾'}
              </button>
            )}
            {props.anyTouches && (
              <button className="btn quiet small" onClick={props.onClearAll}>
                Clear
              </button>
            )}
            <button className="btn quiet small" onClick={props.onCollapse} aria-label="Close the possession builder">
              ✕ Close
            </button>
          </span>
        </div>
        <CallLine game={g} horde={sim.horde} onOpen={props.onCalls} />
        <HordeStrip game={g} target={primary} picks={fin?.picks} onEnemy={props.onEnemy} />
        {playsOpen && (
          <div className="presetrow" aria-label="Saved plays">
            <button className="chipbtn suggest" onClick={props.onSuggest} disabled={props.suggesting}>
              {props.suggesting ? '✨ Thinking…' : '✨ Coach’s Call'}
            </button>
            {props.playbook.map((p) => (
              <PlayChip key={p.id} game={g} play={p} proj={props.chipProj.get(p.id)} on={props.presetName === p.name} onPick={() => props.onPreset(p)} />
            ))}
          </div>
        )}
        <FastBreakLine game={g} />
        <PlayStrip slots={slots} targetText={targetText} onRemove={props.onRemove} onAim={props.onAim} onFinisher={() => setStage('finisher')} />
        <div className="tabs qtabs" role="tablist">
          <button role="tab" aria-selected={stage === 'enablers'} onClick={() => setStage('enablers')}>
            1 · Enablers
          </button>
          <button role="tab" aria-selected={stage === 'finisher'} onClick={() => setStage('finisher')}>
            2 · Finisher
          </button>
        </div>
        <MovePicker
          heroes={gameHeroes(g, targetedHero)}
          slots={slots}
          stage={stage}
          onChoose={props.onChoose}
          onRemove={props.onRemove}
          onNext={() => setStage('finisher')}
        />
        <div className="shotpanel">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span>
              🏁 <strong>{fin ? MOVE[fin.move].name : 'No finisher yet'}</strong>
              {fin && primary ? ` → ${fin.picks?.length ? fin.picks.map(name).join(', ') : name(primary)}` : ''}
            </span>
            {sim.ready && (
              <span className={`num ${sim.bucket ? 'ok' : 'err'}`}>
                {sim.shot.damage} dmg{sim.shot.kills ? ` · ${sim.shot.kills} KO` : ''} · <strong>+{sim.shot.points}</strong>
              </span>
            )}
          </div>
          <div className="chips">
            {g.fastBreak && fin && (
              <span className="chip fastbreak-chip">
                <Rich>{sim.buffs.crit ? '🏃 Fast break: Sure' : '🏃 Fast break: Crit (+50%)'}</Rich>
              </span>
            )}
            {describeCarry(sim.buffs).map((b) => (
              <span key={b} className="chip ball">
                <Rich>{b}</Rich>
              </span>
            ))}
            {!describeCarry(sim.buffs).length && !(g.fastBreak && fin) && (
              <span className="small muted">
                <Rich>Helpers add buffs to the finisher: Crit, Pierce, Sure, Split, Guided, Armor.</Rich>
              </span>
            )}
          </div>
          {sim.notes.map((n) => (
            <span key={n.t} className={`small ${n.ok ? 'ok' : 'warn'}`}>
              {n.ok ? '✓' : '⚠'} <Rich>{n.t}</Rich>
            </span>
          ))}
          {sim.hits.length > 0 && (
            <div className="dmglist" aria-label="Damage by target">
              <span className="eyebrow">Damage by target</span>
              {sim.hits.map((h) => (
                <span key={h.id} className="dmgrow">
                  <span>{h.name}</span>
                  <span className="bar horde dmgbar" aria-hidden="true">
                    <i style={{ width: `${(h.after / h.max) * 100}%` }} />
                  </span>
                  <span className="num">
                    −{h.before - h.after} · {h.ko ? <strong className="ok">KO</strong> : `${h.after} left`}
                  </span>
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="row defline">
          <span className="small">
            <strong>Defense:</strong>{' '}
            {off.length
              ? `${off.map((c) => CLASS_INFO[c].icon).join(' ')} ${off.length} off the ball · ${Math.round((sim.horde?.stop ?? stopChance(g, new Set(slots.filter((s): s is BuildStep => !!s).map((s) => s.cls)))) * 100)}% to stop their play${sim.horde?.armorStop ? ` (🛡 +${Math.round(sim.horde.armorStop * 100)}%)` : ''}`
              : sim.horde?.armorStop
                ? `nobody off the ball · 🛡 Armor: ${Math.round(sim.horde.stop * 100)}% to stop their play`
                : 'nobody off the ball'}
          </span>
        </div>
        {!props.anyTouches && <span className="small muted">No touches left: hold the ball.</span>}
        {/* Run stays in thumb reach, beside what the play scores and what the horde answers with. */}
        <div className="buildfoot">
          {props.anyTouches ? (
            <>
              <span className="buildfoot-proj">
                {sim.ready ? (
                  <>
                    <span className="num">
                      <strong className="party">+{sim.shot.points}</strong> you · <strong className="horde">+{sim.horde?.points ?? 0}</strong> horde
                    </span>
                    <span className="small muted">
                      {Math.round((sim.horde?.stop ?? stopChance(g, new Set(slots.filter((x): x is BuildStep => !!x).map((x) => x.cls)))) * 100)}% to stop their
                      play
                    </span>
                  </>
                ) : (
                  <span className="small muted">{fin ? 'Pick the finisher’s target' : 'Pick a finisher to run the play'}</span>
                )}
              </span>
              <button className="btn primary runfoot" disabled={!sim.ready} onClick={props.onRun}>
                Run ▸
              </button>
            </>
          ) : (
            <button className="btn primary big" onClick={props.onHold}>
              Hold the ball
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** The horde's called play in one line: who hits which hero, what it scores if it lands, and your stop chance. Tap for every call. */
function CallLine(props: { game: Game; horde?: Sim['horde']; onOpen: () => void }) {
  const rows = callRows(props.game, props.horde);
  const call = rows.find((r) => r.key === 'call');
  // The hero it hits first (that's what you're deciding about), then who hits them.
  const g = props.game;
  const hitName = heroHit(props.horde?.lines ?? []);
  const hcall = props.horde ? props.horde.call : g.call;
  const hero = CLASSES.find((c) => CLASS_INFO[c].name === hitName) ?? hcall?.target ?? undefined;
  const lastActor = [...(hcall?.actors ?? [])].reverse().find((a): a is string => !!a);
  const striker = short(g.enemies.find((e) => e.id === lastActor)?.name) ?? '';
  return (
    <button className="callline" onClick={props.onOpen} aria-label="Horde calls: open every call">
      <span className="cl-main">
        {call ? (
          <>
            ⚔ {hero ? `${CLASS_INFO[hero].icon} ${CLASS_INFO[hero].name}` : 'Your heroes'} <span className="muted">← {striker || hcall?.name}</span>
          </>
        ) : (
          <span className="muted">No called play</span>
        )}
      </span>
      {call?.badge && <span className="cbadge">{call.badge}</span>}
      {call?.value && <span className={`cv num ${/^\+0$/.test(call.value) ? 'zero' : ''}`}>{call.value}</span>}
      <span className="cl-total num">Horde +{props.horde?.points ?? 0}</span>
      <span className="chev" aria-hidden="true">
        ▸
      </span>
    </button>
  );
}

/** Every enemy on the floor as a mini card: its name over its HP (your target outlined). Identical minions share a card. Tap for details. */
function HordeStrip(props: { game: Game; target?: string; picks?: string[]; onEnemy: (id: string) => void }) {
  const g = props.game;
  const groups: Enemy[][] = [];
  for (const e of onField(g)) {
    const same =
      e.kind === 'minion' ? groups.find((x) => x[0].kind === 'minion' && x[0].name === e.name && x[0].hp === e.hp && x[0].maxHp === e.maxHp) : undefined;
    if (same) same.push(e);
    else groups.push([e]);
  }
  const aimed = (id: string) => props.target === id || !!props.picks?.includes(id);
  return (
    <div className="hstrip" aria-label="The horde">
      {groups.map((grp) => {
        const e = grp[0];
        return (
          <button key={e.id} className={`hmini ${grp.some((x) => aimed(x.id)) ? 'aimed' : ''}`} onClick={() => props.onEnemy(e.id)}>
            <span className="hm-name">
              {short(e.name)}
              {grp.length > 1 ? ` ×${grp.length}` : ''}
            </span>
            <span className="hm-hp num">
              {e.hp}/{e.maxHp}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** A move in a few words for its card: "3 dmg · Slow", "8 to 3", "9 · Pierce". */
function moveBrief(m: Move): string {
  const out: string[] = [];
  if (m.damage) {
    const d = m.hits ? `${m.hits}×${m.damage}` : `${m.damage}`;
    out.push(m.targets === 'all' ? `${d} to all` : m.targets === 'multi' && !m.hits ? `${d} to ${m.count ?? 2}` : `${d} dmg`);
  }
  const a = m.amount ?? 0;
  const fx: Partial<Record<string, string>> = {
    taunt: 'Taunt',
    expose: 'Expose',
    mark: 'Mark',
    markAll: 'Mark',
    strip: 'Disable',
    slow: 'Slow',
    partyArmor: `Armor +${a} all`,
    healAlly: `Heal ${a}`,
    healParty: `Heal ${a} all`,
    tauntAll: 'Taunt all',
    lastStand: 'Can’t fall',
    shadow: 'Hidden',
    revive: 'Revive',
    assassinate: 'Takedown',
    sanctuary: 'Sanctuary',
  };
  if (m.effect && fx[m.effect]) out.push(fx[m.effect]!);
  if (m.pierce) out.push('Pierce');
  if (m.sure) out.push('Sure');
  if (m.doubleVsShaken) out.push('×2.5 vs Taunt');
  return out.join(' · ');
}

/** Why a hero can't touch the ball this possession, if they can't. */
function heroOut(g: Game, c: Cls): string {
  const h = g.heroes[c];
  if (h.out) return 'out';
  if (h.benched > 0 || h.hp <= 0) return 'on the bench';
  if (h.touches <= 0) return 'no touches';
  return '';
}

/** The play so far, in run order: tap a move to take it out, 🎯 to aim it somewhere else. */
export function PlayStrip(props: {
  slots: (BuildStep | null)[];
  /** In a game: where each move aims, and a 🎯 to re-aim it. The designer has neither. */
  targetText?: (st: BuildStep, i: number) => string;
  onRemove: (i: number) => void;
  onAim?: (i: number) => void;
  onFinisher: () => void;
}) {
  const fin = props.slots[3];
  const chip = (st: BuildStep, i: number, label: string) => {
    const m = MOVE[st.move];
    return (
      <span key={i} className={`qchip ${i === 3 ? 'fin' : ''}`}>
        <button className="qchip-main" onClick={() => props.onRemove(i)} aria-label={`Take ${m.name} out of the play`}>
          <span className="qchip-n">{label}</span>
          <span>
            {CLASS_INFO[st.cls].icon} <strong>{m.name}</strong>
            {props.targetText && <span className="qchip-t">{props.targetText(st, i)}</span>}
          </span>
          <span className="qchip-x">✕</span>
        </button>
        {props.onAim && needsTarget(m) && (
          <button className="qchip-aim" onClick={() => props.onAim!(i)} aria-label={`Aim ${m.name}`}>
            🎯
          </button>
        )}
      </span>
    );
  };
  return (
    <div className="qstrip" aria-label="The play">
      {props.slots.slice(0, 3).map((st, i) => (st ? chip(st, i, `${i + 1}`) : null))}
      {fin ? (
        chip(fin, 3, '🏁')
      ) : (
        <button className="qchip empty" onClick={props.onFinisher}>
          🏁 Finisher
        </button>
      )}
    </div>
  );
}

/** Every available move as a card, one column per hero: tap to add, tap again to take it out. */
/** What the picker needs to know about the heroes: in a game, their touches and specials; in the designer, the week's lines. */
export interface PickerHeroes {
  encounter?: string;
  /** Why a hero can't play ('' if they can; 'out' = not this week, left unlisted). */
  out: (c: Cls) => string;
  /** A special the hero has unlocked this week. */
  unlocked: (c: Cls, m: Move) => boolean;
  /** A special already used this game. */
  spent: (c: Cls, m: Move) => boolean;
  /** In a game: each hero's HP, and the hero the horde's call hits. */
  hp?: (c: Cls) => { hp: number; max: number };
  /** In a game: touches left this game. */
  touches?: (c: Cls) => { left: number; max: number };
  targeted?: Cls;
}

const gameHeroes = (g: Game, targeted?: Cls): PickerHeroes => ({
  encounter: g.encounter,
  hp: (c) => ({ hp: g.heroes[c].hp, max: g.heroes[c].maxHp }),
  touches: (c) => ({ left: g.heroes[c].touches, max: g.heroes[c].touchesMax }),
  targeted,
  out: (c) => heroOut(g, c),
  unlocked: (c, m) => (m.kind !== 'signature' || g.heroes[c].dd) && (m.kind !== 'legendary' || g.heroes[c].td),
  spent: (c, m) => g.heroes[c].usedSpecial.includes(m.id),
});

export function MovePicker(props: {
  heroes: PickerHeroes;
  slots: (BuildStep | null)[];
  stage: 'enablers' | 'finisher';
  onChoose: (i: number, step: BuildStep) => void;
  onRemove: (i: number) => void;
  onNext: () => void;
}) {
  const hs = props.heroes;
  const fin = props.slots[3];
  const helpers = props.slots.slice(0, 3);
  const usedAt = new Map<Cls, number>();
  helpers.forEach((st, i) => st && usedAt.set(st.cls, i));
  const firstEmpty = helpers.findIndex((x) => !x);
  const sidelined = CLASSES.filter((c) => hs.out(c) && hs.out(c) !== 'out');
  const enablers = props.stage === 'enablers';
  // Enablers: no column for the finisher's hero, and a hero already in the play shows only the move they make.
  // Finishers: no column for a hero already passing.
  const cols = CLASSES.filter((c) => !hs.out(c) && (enablers ? c !== fin?.cls : !usedAt.has(c)));
  const movesOf = (c: Cls): Move[] => {
    if (enablers) {
      const at = usedAt.get(c);
      return at !== undefined ? [MOVE[helpers[at]!.move]] : MOVES.filter((m) => m.cls === c && !isFinisher(m));
    }
    return MOVES.filter((m) => m.cls === c && isFinisher(m) && hs.unlocked(c, m));
  };
  const tap = (c: Cls, m: Move) => {
    if (enablers) {
      const at = usedAt.get(c);
      if (at !== undefined) props.onRemove(at);
      else if (firstEmpty >= 0) props.onChoose(firstEmpty, { cls: c, move: m.id });
      return;
    }
    if (fin && fin.cls === c && fin.move === m.id) props.onRemove(3);
    // A new finisher keeps the target already chosen (and its picks, if it aims the same way).
    else props.onChoose(3, { cls: c, move: m.id, target: fin?.target, picks: fin && MOVE[fin.move].targets === m.targets ? fin.picks : undefined });
  };
  return (
    <div className="stack" style={{ gap: 6 }}>
      {cols.length ? (
        <div className="qgrid">
          {cols.map((c) => (
            <div key={c} className="qrow">
              <span className={`qhead ${hs.targeted === c ? 'targeted' : ''}`}>
                <span className="qicon">{CLASS_INFO[c].icon}</span>
                {CLASS_INFO[c].name}
                {hs.hp && (
                  <span className={`qhp num ${hs.hp(c).hp <= hs.hp(c).max * 0.35 ? 'low' : ''}`}>
                    {hs.hp(c).hp}/{hs.hp(c).max}
                    {hs.targeted === c ? ' ⚔' : ''}
                  </span>
                )}
                {hs.touches && (
                  <span className={`qtouch num ${hs.touches(c).left <= 2 ? 'low' : ''}`} aria-label={`${hs.touches(c).left} touches left`}>
                    🏀 {hs.touches(c).left}/{hs.touches(c).max}
                  </span>
                )}
              </span>
              <div className="qcards">
                {movesOf(c).map((m) => {
                  const on = enablers ? usedAt.has(c) : fin?.cls === c && fin.move === m.id;
                  const spent = hs.spent(c, m);
                  const blocked = enablers && !on && firstEmpty < 0;
                  return (
                    <button
                      key={m.id}
                      className={`qcard ${on ? 'on' : ''} ${isSpecial(m) ? 'special' : ''}`}
                      data-move={m.id}
                      aria-pressed={on}
                      disabled={spent || blocked}
                      onClick={() => tap(c, m)}
                    >
                      <strong className={m.name.split(' ').some((w) => w.length > 9) ? 'long' : ''}>{m.name}</strong>
                      {enablers && buffShort(m, hs.encounter) && (
                        <span className="qpass">
                          {buffShort(m, hs.encounter)
                            .split(' + ')
                            .map((k) => (k === 'Armor' && m.enabler?.kind === 'armor' ? `+Armor ${m.enabler.amount}` : `+${k}`))
                            .join(' ')}
                        </span>
                      )}
                      {isSpecial(m) && <span className="qspecial">{m.kind === 'legendary' ? '★★ TD' : '★ DD'}</span>}
                      <span className="qbrief">{spent ? 'used this game' : moveBrief(m)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <span className="small muted">{enablers ? 'No one else can pass: pick the finisher.' : 'Every hero is passing: take one out to free a finisher.'}</span>
      )}
      {sidelined.length > 0 && <span className="small muted">Can’t play: {sidelined.map((c) => `${CLASS_INFO[c].name} (${hs.out(c)})`).join(', ')}</span>}
      {enablers && !fin && (
        <button className="btn small pickfin" onClick={props.onNext}>
          Pick the finisher ▸
        </button>
      )}
    </div>
  );
}
