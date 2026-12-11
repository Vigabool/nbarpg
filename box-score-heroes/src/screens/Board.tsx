import { useEffect, useRef, useState, type ReactNode } from 'react';
import { CLASS_INFO, CLASSES, encounterWords, minionWord, enemyInfo, type Encounter, type Cls, short } from '../content';
import { defenders, onField, quarterOf, type Defense, type Enemy, type Frame, type Game, type HordeCall, type Wave } from '../engine';
import { Rich } from '../terms';
import { tierLabel, type CallRow } from '../board';
import { encounterUI } from '../encounters/ui';
import { PossessionSummary } from '../summary';
import { type Proj, type Sim } from '../build';
import { callRows } from '../callRows';
import { lastName, statusChips } from './shared';
import { type Replay } from '../replay';

// The game screen: the scoreboard, the objectives, the horde's call banner, the court and the possession summary sheet.

export function Scoreboard(props: {
  game: Game;
  onTimeout: () => void;
  canTimeout: boolean;
  onMenu: () => void;
  /** Opens the ? overlay that labels the screen. */
  onHelp?: () => void;
  onLast?: () => void;
  onLog?: () => void;
  /** What each side scores if the play you're building runs. */ next?: { party: number; horde: number };
  /** The heroes' strip, under the buttons, and kept in view under the score as the page scrolls. */
  heroes?: ReactNode;
}) {
  const g = props.game;
  const q = quarterOf(Math.min(11, g.possession));
  const inQ = Math.min(11, g.possession) % 3;
  // The heroes' strip sticks just under the score, so it needs the score's height.
  const board = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = board.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      document.documentElement.style.setProperty('--board-h', `${el.offsetHeight}px`);
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
    };
  }, []);
  return (
    <>
      <div className="board" ref={board}>
        <div className="board-inner">
          <div className="side">
            <span className="pts">{g.score.party}</span>
            <span className="sidelabel">
              <span className="team">Heroes</span>
              {props.next && (
                <span className="next num" aria-label={`Your play scores ${props.next.party}`}>
                  +{props.next.party} <small>next</small>
                </span>
              )}
            </span>
          </div>
          <div className="clock" aria-label={`Quarter ${q}, possession ${inQ + 1} of 3 in the quarter, ${Math.min(12, g.possession + 1)} of 12 in the game`}>
            <span className="q">Q{q}</span>
            <span className="clock-sub">
              <span className="pips">
                {[0, 1, 2].map((i) => (
                  <span key={i} className={`pip ${i <= inQ ? 'on' : ''}`} />
                ))}
              </span>
              <span className="poss num">{Math.min(12, g.possession + 1)} of 12</span>
            </span>
          </div>
          <div className="side right">
            <span className="sidelabel">
              <span className="team">Horde</span>
              {props.next && (
                <span className="next num" aria-label={`The horde scores ${props.next.horde} on its turn`}>
                  +{props.next.horde} <small>next</small>
                </span>
              )}
            </span>
            <span className="pts">{g.score.horde}</span>
          </div>
        </div>
      </div>
      <div className="board-toolbar">
        <div className="board-tools">
          <button className="timeoutbtn" onClick={props.onTimeout} disabled={!props.canTimeout} title="Take back the last possession">
            Timeouts: {g.timeouts}
          </button>
          <span className="row" style={{ gap: 6 }}>
            {props.onLog && <button onClick={props.onLog}>Log</button>}
            {props.onLast && <button onClick={props.onLast}>Recap</button>}
            {props.onHelp && (
              <button className="helpbtn" onClick={props.onHelp} aria-label="Help: what’s on the screen">
                ?
              </button>
            )}
            <button onClick={props.onMenu}>Menu</button>
          </span>
        </div>
      </div>
      {props.heroes && <div className="board-heroes">{props.heroes}</div>}
    </>
  );
}

/** Advertised once the horde is down to its last couple of enemies: clear them all for the bonus. */

/** The objectives panel above the court: the encounter's own (the Goblin Raid's gate, the Crypt's ritual, the Lair's dragon). */
export function Objectives(props: { game: Game; setGame?: (g: Game) => void }) {
  const Own = encounterUI(props.game.encounter)?.Objectives;
  return Own ? <Own game={props.game} setGame={props.setGame} /> : null;
}

/** A scoring row that isn't the called play: your defense can't stop it (the objective, the toll, the Wail…). */
const unstoppable = (r: CallRow) => !r.badge && !r.effect && !!r.value && /^\+[1-9]/.test(r.value) && r.key !== 'turnover' && r.key !== 'other';

export function CallBanner(props: { game: Game; horde?: Sim['horde']; closed: boolean; onToggle: () => void; onRules: () => void }) {
  const g = props.game;
  const [open, setOpen] = useState<string | null>(null);
  if (g.phase !== 'party') return null;
  const rows = callRows(g, props.horde);
  return (
    <div className="call" aria-live="polite">
      <div className="callhead" onClick={props.onToggle}>
        <button className="callhead-label eyebrow" aria-expanded={!props.closed}>
          Horde calls
        </button>
        {!props.closed && (
          <button
            className="linkish small callrules"
            onClick={(e) => {
              e.stopPropagation();
              props.onRules();
            }}
          >
            How the horde scores
          </button>
        )}
        <span className="callspacer" />
        {props.horde && (
          <span className={`calltotal num ${props.horde.points ? '' : 'zero'}`} aria-label={`The horde will score ${props.horde.points} on its next turn`}>
            +{props.horde.points}
          </span>
        )}
        <span className="chev" aria-hidden="true">
          {props.closed ? '▸' : '▾'}
        </span>
      </div>
      {props.closed &&
        (() => {
          // Folded, the panel still shows the one thing defense can change: the called play and its stop chance.
          const called = rows.find((r) => r.badge);
          return called ? (
            <button className="callsum" onClick={props.onToggle} aria-label="Show every horde call">
              <span className="cl">{called.label}</span>
              <span className="cbadge">{called.badge}</span>
              <span className="small muted callsum-more">{rows.length > 1 ? `${rows.length - 1} more call${rows.length > 2 ? 's' : ''} ▸` : ''}</span>
            </button>
          ) : null;
        })()}
      {!props.closed && !rows.length && <span className="small">The horde has nothing to do this turn.</span>}
      {!props.closed && (
        <div className="callrows">
          {rows.map((r) => (
            <div key={r.key} className="callrowwrap" data-call={r.key}>
              <button className={`callrow ${r.badge ? 'called' : ''}`} aria-expanded={open === r.key} onClick={() => setOpen(open === r.key ? null : r.key)}>
                <span className="cl">{r.label}</span>
                <span className="cvwrap">
                  {r.badge && <span className="cbadge">{r.badge}</span>}
                  {unstoppable(r) && (
                    <span className="cbadge nostop" title="Your defense can’t stop this: only your offense can">
                      unstoppable
                    </span>
                  )}
                  {r.value && <span className={`cv num ${r.effect ? 'effect' : /^\+0$/.test(r.value) ? 'zero' : ''}`}>{r.value}</span>}
                </span>
                <span className="chev" aria-hidden="true">
                  {open === r.key ? '▾' : '▸'}
                </span>
              </button>
              {open === r.key && (
                <div className="calldetail small">
                  {r.detail.map((d, i) => (
                    <span key={i}>
                      <Rich>{d}</Rich>
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function projText(p: Proj | undefined) {
  if (!p) return '';
  const bits = [`${p.damage} dmg`];
  if (p.kills) bits.push(`${p.kills} KO`);
  bits.push(p.points ? `+${p.points}` : '+0');
  return bits.join(' · ');
}

/** The quarter's new arrivals, shown on the possession they land until closed. */
export function WaveBanner({ wave, encounter, onClose }: { wave: Wave; encounter: Encounter; onClose: () => void }) {
  const to = encounterWords(encounter).toObjective;
  const parts = [
    wave.goblins ? `${wave.goblins} ${minionWord(encounter, wave.goblins)}${to && wave.onObjective ? ` (${wave.onObjective} ${to})` : ''}` : '',
    ...wave.others,
  ].filter(Boolean);
  return (
    <div className="wavebanner" role="status">
      <div>
        <strong>
          {enemyInfo('minion', encounter).icon} Q{wave.quarter} wave: the horde reinforces
        </strong>
        <span className="small">{parts.join(', ')} just took the floor.</span>
      </div>
      <button className="x" onClick={onClose} aria-label="Close the wave banner">
        ✕
      </button>
    </div>
  );
}

export function Board(props: {
  game: Game;
  /** The objective's projected hit for the play you're building (none during replays): the encounter's objectiveProjection. */
  projected?: { d: number; pts: number };
  projections: Map<string, Proj>;
  picking: boolean;
  target: string | null;
  /** Targets picked for a multi-target move, in order. */
  picks?: string[];
  /** A multi-target move can take another target. */
  pickRoom?: boolean;
  frame: Frame | null;
  onPick: (id: string) => void;
  /** The play the horde would run after the play you're building (it switches if your play takes out a caller). */
  call?: HordeCall | null;
  /** The Simple board: cards without the player line, and at most two of the enemy's traits as chips (the rest in its details). */
  simple?: boolean;
}) {
  const g = props.game;
  const ui = encounterUI(g.encounter);
  const group = ui?.cardGroup;
  const onObjective = encounterWords(g.encounter).onObjective;
  const pickNo = (id: string) => (props.picks ? props.picks.indexOf(id) + 1 : 0);
  const isPicked = (id: string) => props.target === id || pickNo(id) > 0;
  const field = onField(g);
  const big = field.filter((e) => e.kind !== 'minion');
  const shownCall = props.call !== undefined ? props.call : g.call;
  const callIdx = (id: string) => (shownCall ? shownCall.actors.indexOf(id) : -1);
  const hit = (id: string) => props.frame?.target === id;
  const gob = (e: Enemy) => (
    <button
      key={e.id}
      className={`gob ${e.onObjective ? 'ram' : ''} ${props.picking ? 'target' : ''} ${isPicked(e.id) ? 'picked' : ''} ${hit(e.id) ? 'hit' : ''}`}
      onClick={() => props.onPick(e.id)}
      aria-label={`${e.name}, ${e.hp} HP${e.onObjective && onObjective ? `, ${onObjective}` : ''}`}
    >
      {pickNo(e.id) > 0 && <span className="pickno">{pickNo(e.id)}</span>}
      {enemyInfo('minion', g.encounter).icon} <span className="num">{e.hp} HP</span>
      {e.stripped && <span className="chip ball">Stripped</span>}
      {e.exposed > 0 && <span className="chip ball">Exp</span>}
      {props.picking && !props.picks && <span className="proj">+{props.projections.get(e.id)?.points ?? 0}</span>}
    </button>
  );
  const OwnPanel = encounterUI(g.encounter)?.MinionPanel;
  // Identical minions (same HP and status) share one chip: "💀 9 ×12". A tap picks the next one in the stack;
  // with a multi-target move and no room left, it unpicks the last one picked from it.
  const stackKey = (e: Enemy) => `${e.hp}|${e.maxHp}|${e.onObjective}|${e.stripped}|${e.exposed > 0}|${e.slowed}|${e.disabled}|${e.taunted}`;
  const stacks = (list: Enemy[]) => {
    const out: Enemy[][] = [];
    for (const e of list) {
      const s0 = out.find((x) => stackKey(x[0]) === stackKey(e));
      if (s0) s0.push(e);
      else out.push([e]);
    }
    return out;
  };
  const stack = (members: Enemy[]) => {
    if (members.length === 1) return gob(members[0]);
    const e = members[0];
    const picked = members.filter((x) => pickNo(x.id) > 0 || props.target === x.id);
    const tap = () => {
      if (!props.picks) return props.onPick(e.id);
      const unpicked = members.filter((x) => pickNo(x.id) === 0);
      if (props.pickRoom && unpicked.length) return props.onPick(unpicked[0].id);
      if (picked.length) return props.onPick(picked[picked.length - 1].id);
      return props.onPick(e.id);
    };
    const noun = minionWord(g.encounter);
    return (
      <button
        key={e.id}
        className={`gob gobstack ${e.onObjective ? 'ram' : ''} ${props.picking ? 'target' : ''} ${picked.length ? 'picked' : ''} ${members.some((x) => hit(x.id)) ? 'hit' : ''}`}
        onClick={tap}
        aria-label={`${members.length} ${noun}, ${e.hp} HP each${picked.length ? `, ${picked.length} picked` : ''}`}
      >
        {picked.length > 0 && <span className="pickno">{props.picks ? picked.length : '✓'}</span>}
        {enemyInfo('minion', g.encounter).icon} <span className="num">{e.hp} HP</span>
        <span className="num stackn">×{members.length}</span>
        {e.stripped && <span className="chip ball">Stripped</span>}
        {e.exposed > 0 && <span className="chip ball">Exp</span>}
        {props.picking && !props.picks && <span className="proj">+{props.projections.get(e.id)?.points ?? 0}</span>}
      </button>
    );
  };
  return (
    <div className="stack boardwrap">
      <div className="enemies">
        {(() => {
          // Identical enemies (the Crypt's open graves) share one card with a count. A tap aims at the next one (or unpicks, as with minions).
          const grouped = big.filter((e) => e.kind === group?.kind);
          return big.filter((e) => e.kind !== group?.kind || e === grouped[0]);
        })().map((e) => {
          const ci = callIdx(e.id);
          const graveSet = e.kind === group?.kind ? big.filter((x) => x.kind === group.kind) : [e];
          const meter = ui?.cardMeter?.(g, e);
          const gPicked = graveSet.filter((x) => isPicked(x.id));
          const tapCard = () => {
            if (graveSet.length === 1 || !props.picks) return props.onPick((graveSet.find((x) => !isPicked(x.id)) ?? e).id);
            const unpicked = graveSet.filter((x) => !isPicked(x.id));
            if (props.pickRoom && unpicked.length) return props.onPick(unpicked[0].id);
            if (gPicked.length) return props.onPick(gPicked[gPicked.length - 1].id);
            return props.onPick(e.id);
          };
          return (
            <button
              key={e.id}
              className={`ecard ${props.picking ? 'target' : ''} ${gPicked.length ? 'picked' : ''} ${ci >= 0 ? 'inCall' : ''} ${graveSet.some((x) => hit(x.id)) ? 'hit' : ''}`}
              onClick={tapCard}
              data-kind={e.kind}
              disabled={!!props.picking && !!ui?.untargetable?.(g, e)}
              title={props.picking ? ui?.untargetable?.(g, e) : undefined}
              aria-pressed={props.picks ? pickNo(e.id) > 0 : undefined}
            >
              {graveSet.length > 1
                ? gPicked.length > 0 && <span className="pickno corner">{props.picks ? gPicked.length : '✓'}</span>
                : pickNo(e.id) > 0 && <span className="pickno corner">{pickNo(e.id)}</span>}
              {ci >= 0 && <span className="callstep">{ci + 1}</span>}
              <span className="nm">
                {enemyInfo(e.kind, g.encounter).icon} {graveSet.length > 1 && group ? group.name(graveSet.length) : short(e.name)}
              </span>
              <span className="who">
                {e.player ? `${lastName(e.player)}${e.tier && !props.simple ? ` · ${tierLabel(e.tier)}` : ''}` : (ui?.cardLine?.(g, e, graveSet.length) ?? '')}
              </span>
              <div className={`bar ${ui?.objectBar?.(e) ? 'gate' : 'horde'}`}>
                <i style={{ width: `${meter ? (meter.now / Math.max(1, meter.max)) * 100 : (e.hp / e.maxHp) * 100}%` }} />
              </div>
              <div className="meta num">
                <span>{meter ? `${meter.unit} ${meter.now}/${meter.max}` : `${e.hp}/${e.maxHp}`}</span>
                <span className="pts-val">{e.points} pts</span>
              </div>
              <div className="chips">
                {(() => {
                  const all = statusChips(g, e);
                  // Simple board: the enemy's own traits are capped at two (the first are its defenses); effects you put on it always show.
                  const traits = all.filter((c) => c.c !== 'ball');
                  const shownChips = props.simple && traits.length > 2 ? [...traits.slice(0, 2), ...all.filter((c) => c.c === 'ball')] : all;
                  return (
                    <>
                      {shownChips.map((c) => (
                        <span key={c.t} className={`chip ${c.c}`}>
                          <Rich>{c.t}</Rich>
                        </span>
                      ))}
                      {shownChips.length < all.length && (
                        <span className="chip more" title="Tap the card for all its statuses">
                          +{all.length - shownChips.length}
                        </span>
                      )}
                    </>
                  );
                })()}
              </div>
              {props.picking && !props.picks && <span className="proj">{projText(props.projections.get(e.id))}</span>}
            </button>
          );
        })}
      </div>
      {OwnPanel && <OwnPanel game={g} field={field} stacks={stacks} stack={stack} projected={props.projected} />}
    </div>
  );
}

/** A roster-style tag for each class, shown beside its symbol on the hero strip. */
const TAG: Record<Cls, string> = { warrior: 'WAR', cleric: 'CLR', rogue: 'ROG', wizard: 'WIZ', ranger: 'RNG' };

/** The heroes in the sticky scoreboard: HP, touches, and who is in the play, on defense or the horde's target. Tap for the hero. */
export function HeroRow(props: { game: Game; inPlay: Set<Cls>; defense: Defense | null; frame: Frame | null; aim?: Cls; onTap: (c: Cls) => void }) {
  const g = props.game;
  const d = props.defense;
  const off = d ? new Set(defenders(g, props.inPlay)) : new Set<Cls>();
  return (
    <div className="heroes" aria-label="Your heroes">
      {CLASSES.map((c) => {
        const h = g.heroes[c];
        const benched = h.benched > 0 || h.hp <= 0;
        const acting = props.frame?.actor === c;
        const targeted = props.frame?.target === c || (!props.frame && (props.aim ?? g.call?.target) === c);
        const onBall = props.inPlay.has(c);
        const onD = off.has(c);
        const state = h.swallowed ? 'swallowed' : onBall ? 'in the play' : onD ? 'on defense' : '';
        return (
          <button
            key={c}
            className={`hcard ${onBall ? 'onball' : ''} ${acting ? 'acting' : ''} ${targeted ? 'targeted' : ''} ${benched ? 'benched' : ''}`}
            data-cls={c}
            onClick={() => props.onTap(c)}
            aria-label={`${CLASS_INFO[c].name}: ${benched ? `on the bench for ${h.benched}` : `${h.hp} of ${h.maxHp} HP`}, ${h.touches} touches${h.armor > 0 ? `, Armor ${h.armor}` : ''}${state ? `, ${state}` : ''}${targeted ? ', the horde’s target' : ''}`}
          >
            {targeted && (
              <span className="targetmark" aria-hidden="true">
                🎯
              </span>
            )}
            <span className="hline top" aria-hidden="true">
              <span className="cl">{CLASS_INFO[c].icon}</span>
              <span className="tag">{TAG[c]}</span>
            </span>
            <span className={`hpbig ${benched ? 'benched' : h.hp / h.maxHp < 0.34 ? 'low' : ''}`} aria-hidden="true">
              <b className="num">{benched ? `Bench ${h.benched}` : h.hp}</b>
              <span className="bar">
                <i style={{ width: `${benched ? 0 : (Math.max(0, h.hp) / h.maxHp) * 100}%` }} />
              </span>
            </span>
            <span className="hline sub" aria-hidden="true">
              <span className={`touches num ${h.touches <= 2 ? 'low' : ''}`}>
                {h.touches} <small>TCH</small>
              </span>
              {h.swallowed ? (
                <span className="hmark low">🪱</span>
              ) : onBall ? (
                <span className="hmark ball">Ball</span>
              ) : onD ? (
                <span className="hmark def">D</span>
              ) : null}
              {h.armor > 0 && <span className="hmark armor">+{h.armor}🛡</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function SummarySheet(props: { replay: Replay; onDone: () => void; compact: boolean }) {
  const after = props.replay.after;
  const doneLabel = after.phase === 'halftime' ? 'Halftime ▸' : after.phase === 'final' ? 'Final ▸' : 'Next ▸';
  return (
    <div className="sheet replay">
      <div className="sheet-inner">
        <PossessionSummary
          key={props.replay.possession}
          replay={props.replay}
          compact={props.compact}
          action={(page, toDefense) => (
            <button className="btn primary sum-next" onClick={page === 'offense' ? toDefense : props.onDone}>
              {page === 'offense' ? 'Next ▸' : doneLabel}
            </button>
          )}
        />
      </div>
    </div>
  );
}
