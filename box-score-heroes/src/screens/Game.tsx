import { type Play } from '../content';
import { type Game } from '../engine';
import { Rich } from '../terms';
import { encounterUI } from '../encounters/ui';
import { planPreview, playWhy, playWhyShort } from '../build';
import { type Replay } from '../replay';
import { type Modal } from '../nav';
import { type Builder } from '../hooks/useBuilder';
import { type CoachStep } from '../coach';
import { type First } from '../firsts';
import { Board, CallBanner, HeroRow, Objectives, Scoreboard, SummarySheet, WaveBanner } from './Board';
import { BuilderSheet, FastBreakLine, PlayChip } from './Builder';

// The game screen as a whole: the scoreboard and heroes, the wave banner and first-sight card, the objectives, Horde
// calls, the court, and at the bottom the possession summary, the plan bar or the builder.

export function GameScreen(props: {
  game: Game;
  /** The game as the board shows it: during a summary, the possession's end state. */
  shown: Game;
  curFrame: Replay['frames'][number] | null;
  replay: Replay | null;
  lastReplay: Replay | null;
  canTimeout: boolean;
  playbook: Play[];
  builder: Builder;
  simple: boolean;
  practice: boolean;
  coachDone: boolean;
  coachStep: CoachStep | null;
  compactSummary: boolean;
  callsClosed: boolean;
  setCallsClosed: (f: (c: boolean) => boolean) => void;
  simpleCallsOpen: boolean;
  setSimpleCallsOpen: (f: (o: boolean) => boolean) => void;
  planTucked: boolean;
  setPlanTucked: (on: boolean) => void;
  waveUp: boolean;
  setWaveClosed: (possession: number) => void;
  firstCard: First | null;
  setSeen: (f: (x: string[]) => string[]) => void;
  setSeenOff: (on: boolean) => void;
  setModal: (m: Modal) => void;
  setHelpOpen: (f: (o: boolean) => boolean) => void;
  setCoachAck: (f: (a: string[]) => string[]) => void;
  timeout: () => void;
  finishPlayback: () => void;
  runBuild: () => void;
  hold: () => void;
  /** A choice on the board before the play (the Tavern Brawl's item): the game with it made. */
  setGame: (g: Game) => void;
}) {
  const {
    game,
    shown,
    curFrame,
    replay,
    lastReplay,
    playbook,
    simple,
    practice,
    coachDone,
    coachStep,
    compactSummary,
    callsClosed,
    setCallsClosed,
    simpleCallsOpen,
    setSimpleCallsOpen,
    planTucked,
    setPlanTucked,
    waveUp,
    setWaveClosed,
    firstCard,
    setSeen,
    setSeenOff,
    setModal,
    setHelpOpen,
    setCoachAck,
    timeout,
    finishPlayback,
    runBuild,
    hold,
  } = props;
  const {
    slots,
    aimSlot,
    setAimSlot,
    presetName,
    suggesting,
    fromSuggest,
    whyOpen,
    setWhyOpen,
    planOpen,
    setPlanOpen,
    aimPrompt,
    finisher,
    filled,
    inPlay,
    defense,
    sim,
    aim,
    aimMax,
    aimTaunter,
    aimProjections,
    anyTouches,
    chipProj,
    pickChip,
    clearBuild,
    suggest,
    aimAt,
    choose,
    remove,
    aimDone,
    aimCancel,
  } = props.builder;
  const frames = replay?.frames ?? null;
  const preview = planPreview(game, slots, sim);
  return (
    <>
      <Scoreboard
        game={shown}
        onTimeout={timeout}
        canTimeout={props.canTimeout}
        onMenu={() => setModal({ kind: 'menu' })}
        onHelp={() => {
          setHelpOpen((o) => !o);
          // The coach's possession-4 tip points at ?: tapping it counts as Got it.
          if (practice && game.possession >= 3) setCoachAck((a) => [...a, 'help']);
        }}
        onLast={lastReplay && !frames ? () => setModal({ kind: 'recap' }) : undefined}
        onLog={!frames ? () => setModal({ kind: 'log' }) : undefined}
        next={!replay && game.phase === 'party' ? { party: sim.shot.points, horde: sim.horde?.points ?? 0 } : undefined}
        heroes={
          <HeroRow
            game={shown}
            inPlay={replay ? new Set() : inPlay}
            defense={replay ? null : defense}
            frame={curFrame}
            aim={replay ? undefined : aim}
            onTap={(cls) => setModal({ kind: 'hero', cls })}
          />
        }
      />
      <div className="wrap">
        {waveUp && <WaveBanner wave={game.wave!} encounter={game.encounter} onClose={() => setWaveClosed(game.possession)} />}
        {firstCard && (
          <div className="firstcard" role="status">
            <strong>{firstCard.title}</strong>
            <span className="small">
              <Rich>{firstCard.text(game)}</Rich>
            </span>
            <div className="row" style={{ gap: 8, justifyContent: 'space-between' }}>
              <button className="linkish small" onClick={() => setSeenOff(true)}>
                No more of these
              </button>
              <button className="btn small" onClick={() => setSeen((x) => [...x, firstCard.id])}>
                Got it
              </button>
            </div>
          </div>
        )}
        <Objectives game={shown} setGame={!replay && game.phase === 'party' ? props.setGame : undefined} />
        <CallBanner
          key={game.possession}
          game={shown}
          horde={!replay && game.phase === 'party' ? sim.horde : undefined}
          // The Practice game's second call (the coach's "Read the horde" tips, then Suggest and Run) keeps every row in view.
          closed={(practice && !coachDone && game.possession === 1) || coachStep?.id.startsWith('calls') ? false : simple ? !simpleCallsOpen : callsClosed}
          onToggle={() => (simple ? setSimpleCallsOpen((o) => !o) : setCallsClosed((c) => !c))}
          onRules={() => setModal({ kind: 'horde' })}
        />
        <Board
          game={shown}
          simple={simple}
          projections={aimProjections}
          picking={aimSlot !== null && !frames}
          target={aimSlot !== null ? (slots[aimSlot]?.target ?? null) : null}
          picks={aimSlot === 3 && aimMax > 1 ? (finisher?.picks ?? (aimTaunter ? [aimTaunter.id] : [])) : undefined}
          pickRoom={aimSlot === 3 && aimMax > 1 ? (finisher?.picks?.length ?? (aimTaunter ? 1 : 0)) < aimMax : false}
          frame={curFrame}
          onPick={(id) => (aimSlot !== null && !frames ? aimAt(id) : setModal({ kind: 'enemy', id }))}
          projected={!replay && game.phase === 'party' && sim.horde ? encounterUI(game.encounter)?.objectiveProjection?.(sim.horde) : undefined}
          call={!replay && game.phase === 'party' && sim.horde ? sim.horde.call : undefined}
        />
        <div className="spacer" style={{ height: replay || planOpen ? '62vh' : planTucked ? '96px' : '190px' }} />
      </div>
      {replay ? (
        <SummarySheet replay={replay} onDone={finishPlayback} compact={compactSummary} />
      ) : game.phase === 'party' && !planOpen && planTucked ? (
        <button className="planfab" onClick={() => setPlanTucked(false)} aria-label="Show the plan bar">
          PLAN
          {sim.ready && <span className="planfab-pts num">+{sim.shot.points}</span>}
        </button>
      ) : game.phase === 'party' && !planOpen ? (
        <div className="sheet planbar">
          <div className="sheet-inner">
            <button className="planbar-tuck" onClick={() => setPlanTucked(true)} aria-label="Tuck the plan bar into a corner button">
              ▾
            </button>
            <FastBreakLine game={game} />
            {whyOpen && fromSuggest && sim.ready && (
              <div className="whypop" role="status">
                <span className="small">
                  <Rich>{simple ? playWhyShort(game, slots, sim) : playWhy(game, slots, sim)}</Rich>
                </span>
                <button className="x" onClick={() => setWhyOpen(false)} aria-label="Close why">
                  ✕
                </button>
              </div>
            )}
            {filled.length > 0 && (
              <div className="planline-row">
                <button className="small planline" onClick={() => setPlanOpen(true)} aria-label="Open the play in the builder to see its details or change it">
                  <span className="planline-text">
                    <span className="planline-who">{preview.who}</span>
                    {preview.what && <span className="planline-what">{preview.what}</span>}
                  </span>
                  <span className="planline-edit">
                    Edit ✎<span className="planline-sub">details</span>
                  </span>
                </button>
                {fromSuggest && sim.ready && (
                  <button className="small whybtn" aria-expanded={whyOpen} onClick={() => setWhyOpen((o) => !o)}>
                    Why?
                  </button>
                )}
              </div>
            )}
            {!anyTouches ? (
              <button className="btn primary big" onClick={hold}>
                Hold the ball
              </button>
            ) : (
              <div className="planrow">
                <div className="presetrow" aria-label="Coach’s Call or a saved play">
                  <button
                    className="chipbtn suggest playchip"
                    onClick={suggest}
                    disabled={suggesting}
                    aria-label="Coach’s Call: the coach builds the best play from your heroes’ moves"
                  >
                    <span className="pc-name">{suggesting ? '✨ Thinking…' : '✨ Coach’s Call'}</span>
                    {simple && !suggesting && <span className="pc-sub small">the coach picks</span>}
                  </button>
                  {playbook.map((p) => (
                    <PlayChip key={p.id} game={game} play={p} proj={chipProj.get(p.id)} on={presetName === p.name} onPick={() => pickChip(p)} />
                  ))}
                </div>
                {sim.ready ? (
                  <button className="btn primary plantile" onClick={runBuild} aria-label={`Run the play: +${sim.shot.points} for you`}>
                    Run ▸<span className="num plantile-sub">+{sim.shot.points}</span>
                  </button>
                ) : (
                  <button className="btn plantile build" onClick={() => setPlanOpen(true)} aria-label="Open the possession builder">
                    Build<span className="plantile-sub">a play</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      ) : game.phase === 'party' ? (
        <BuilderSheet
          game={game}
          onCollapse={() => setPlanOpen(false)}
          onEnemy={(id) => setModal({ kind: 'enemy', id })}
          onCalls={() => setModal({ kind: 'calls' })}
          slots={slots}
          sim={sim}
          presetName={presetName}
          playbook={playbook}
          aimSlot={aimSlot}
          aimMax={aimMax}
          aimPrompt={aimPrompt}
          defense={defense}
          anyTouches={anyTouches}
          onChoose={choose}
          onRemove={remove}
          onAim={(i) => setAimSlot(i)}
          onAimDone={aimDone}
          onAimCancel={aimCancel}
          onPreset={pickChip}
          chipProj={chipProj}
          onSuggest={suggest}
          suggesting={suggesting}
          onClearAll={clearBuild}
          onRun={runBuild}
          onHold={hold}
        />
      ) : null}
    </>
  );
}
