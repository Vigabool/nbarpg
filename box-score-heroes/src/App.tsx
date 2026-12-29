import { useEffect, useMemo, useRef, useState } from 'react';
import { suggestedPlaybook, MOVE, type Play } from './content';
import {
  autoDefense,
  beginLive,
  finishLive,
  liveStep,
  halftimeAdjustment,
  holdPossession,
  newGame,
  startSecondHalf,
  type Adjustment,
  type Difficulty,
  type Frame,
  type Game,
} from './engine';
import { Rich, TermLayer } from './terms';
import { ModalShell } from './modal';
import { encounterUI } from './encounters/ui';
import { Coach, HelpLayer } from './coach';
import { PossessionSummary } from './summary';
import { logEntry, takeBack, type LogEntry } from './log';
import { FIXED_WEEK, type WeekData } from './week';
import { AssignScreen, GamesScreen, RosterScreen, SAMPLE_SEASON, TripContext, seasonData, skipsAssign, withSmartPicks, type SetupState } from './setup/Setup';
import { RoadTripScreen, TripResultCard } from './roadTrip/RoadTrip';
import { gameKey, nextWeek, nodeOf, recordResult, rosterLocked, type NodeRef, type Result } from './roadTrip/trip';
import { coverHeroes } from './setup/auto';
import { buildWeek, sampleWeek } from './setup/buildWeek';
import { PRACTICE_SALT, PRACTICE_TUNING } from './practice';
import { freshSalt } from './save';
import { type Replay, beatsOf, currentFrame } from './replay';
import { Intro, QuickGame } from './screens/Intro';
import { PlanScreen, ScoutingReport } from './screens/Plan';
import { CallBanner } from './screens/Board';
import { Final, Halftime, LogView } from './screens/Postgame';
import { Designer, Library } from './screens/Designer';
import { Menu } from './screens/Menu';
import { Guide } from './screens/Guide';
import { EnemyDetail, HeroDetail } from './screens/Details';
import { GameScreen } from './screens/Game';
import { useSaved } from './hooks/useSaved';
import { useRoadTrip } from './hooks/useRoadTrip';
import { useBuilder } from './hooks/useBuilder';
import { helpRegions, useCoach } from './hooks/useCoach';
import { type Modal, type Screen } from './nav';

export function App() {
  const {
    difficulty,
    setDifficulty,
    tuning,
    setTuning,
    setCustom,
    library,
    active,
    setActive,
    playbook,
    setBooks,
    bookFor,
    callsClosed,
    setCallsClosed,
    planTucked,
    setPlanTucked,
    sampleEncounter,
    setSampleEncounter,
    oldSetup,
    played,
    setPlayed,
    coachDone,
    setCoachDone,
    seen,
    setSeen,
    seenOff,
    setSeenOff,
    simple,
    setSimpleSet,
    detailed,
    setDetailed,
  } = useSaved();
  const [screen, setScreen] = useState<Screen>('intro');
  const road = useRoadTrip(oldSetup);
  const trip = road.trip;
  const spent = useMemo(() => new Set(trip.used), [trip.used]);
  const locked = rosterLocked(trip);
  /** The game on the Slate being set up or played: its node, and the (player, game) pairs it spends. */
  const [tripNode, setTripNode] = useState<{ ref: NodeRef; games: string[]; encounter: string; pressure: Difficulty } | null>(null);
  const [tripResult, setTripResult] = useState<Result | null>(null);
  /** Changes to a saved roster or to the usual heroes, until they're saved: leaving the screen drops them. */
  const [rosterEdit, setRosterEdit] = useState<SetupState | null>(null);
  /** The game on screen's difficulty: the Road Trip node's, else the player's own choice. */
  const gameDifficulty: Difficulty = tripNode?.pressure ?? difficulty;
  /** The possession whose wave banner the player closed. */
  const [waveClosed, setWaveClosed] = useState(-1);
  /** The week the game is played from: the fixed week until the player picks the sample week or sets one up. */
  const [week, setWeek] = useState<WeekData>(FIXED_WEEK);
  const [game, setGame] = useState<Game>(() => newGame(FIXED_WEEK, tuning, difficulty, freshSalt()));
  const [history, setHistory] = useState<Game[]>([]);
  const [replay, setReplay] = useState<Replay | null>(null);
  const [lastReplay, setLastReplay] = useState<Replay | null>(null);
  const frames = replay?.frames ?? null;
  const [modal, setModal] = useState<Modal | null>(null);
  const [adjustment, setAdjustment] = useState<Adjustment | null>(null);
  const [changesLeft, setChangesLeft] = useState(2);
  const [log, setLog] = useState<LogEntry[]>([]);
  const startedAt = useRef<number>(0);
  /** This game is the Practice game. */
  const [practice, setPractice] = useState(false);
  const compactSummary = practice || !detailed;
  /** On the Simple board Horde calls starts folded to one line; this opens it for the session. */
  const [simpleCallsOpen, setSimpleCallsOpen] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    // Back on the title, the next game isn't the Road Trip's.
    if (screen === 'intro') setTripNode(null);
    if (screen !== 'roster' && screen !== 'assign') setRosterEdit(null);
  }, [screen]);
  useEffect(() => {
    startedAt.current = performance.now();
  }, [game.possession, screen]);

  const builder = useBuilder({ game, playbook, library, coached: practice && !coachDone, onGameScreen: screen === 'game' });
  const { finisher, filled, primaryId, defense, presetName, clearBuild, setPlanOpen } = builder;
  const { coachStep, setCoachAck, helpOpen, setHelpOpen, firstCard } = useCoach({ practice, coachDone, screen, modal, game, replay, builder, seen, seenOff });

  const beats = useMemo(() => (replay ? beatsOf(replay.frames) : []), [replay]);
  // The board behind the summary shows the possession's end state.
  const curFrame = replay ? currentFrame(replay.frames, beats, beats.length) : null;
  const shown = replay ? (curFrame?.game ?? replay.before) : game;

  function finishPlayback() {
    if (!replay) return;
    const g = replay.after;
    setLastReplay(replay);
    setReplay(null);
    setGame(g);
    if (g.phase === 'halftime') {
      setAdjustment(halftimeAdjustment(g, playbook));
      setChangesLeft(2);
      setHistory([]);
      setScreen('halftime');
    } else if (g.phase === 'final') {
      setPlayed((n) => n + 1);
      if (practice) setCoachDone(true);
      else if (tripNode) {
        const margin = g.score.party - g.score.horde;
        const next = recordResult(trip, tripNode.ref, { won: margin > 0, margin, clean: g.stats.horde.takedowns === 0 }, tripNode.games);
        road.update(() => next);
        setTripResult(next.results[next.results.length - 1]);
      }
      setScreen('final');
    }
  }

  /**
   * Clears what belongs to the game being left: a possession summary still up (Restart and Title screen are in the
   * Menu while it plays, and closing it would bring the old game back), the last possession's recap and the closed
   * wave banner.
   */
  function leaveGame() {
    setReplay(null);
    setLastReplay(null);
    setWaveClosed(-1);
  }
  /** Starts a game of `w` (the week set up); `asPractice` makes it the Practice game (Normal, the simpler siege). */
  function startGame(asPractice = practice, w = week) {
    leaveGame();
    setTripResult(null);
    setWeek(w);
    setPractice(asPractice);
    setCoachAck([]);
    setHelpOpen(false);
    // The coach points at the play bar, so it starts in view.
    if (asPractice) setPlanTucked(false);
    const g = asPractice ? newGame(w, { ...tuning, ...PRACTICE_TUNING }, 'normal', PRACTICE_SALT) : newGame(w, tuning, gameDifficulty, freshSalt());
    setGame(g);
    // The Practice game always starts on the suggested book (the coach's first call is in it).
    setActive(asPractice ? suggestedPlaybook(g.encounter) : bookFor(g.encounter));
    setHistory([]);
    setLog([]);
    clearBuild();
    setPlanOpen(false);
    setAdjustment(null);
    setScreen('plan');
  }
  function runBuild() {
    if (!finisher) return;
    const s = (performance.now() - startedAt.current) / 1000;
    const steps = filled.map(({ s: st }) => ({ cls: st.cls, move: st.move }));
    // A built play with a saved play's steps counts as that play in the halftime stats.
    const saved = playbook.find((p) => p.steps.length === steps.length && p.steps.every((x, i) => x.cls === steps[i].cls && x.move === steps[i].move));
    let l = beginLive(game, saved?.id);
    for (const { s: st } of filled) {
      const isFin = st === finisher;
      l = liveStep(l, { cls: st.cls, move: st.move }, st.target ?? primaryId, isFin ? st.picks : undefined);
    }
    const res = finishLive(l, defense);
    const play: Play = { id: saved?.id ?? 'built', name: saved?.name ?? presetName ?? 'Your play', steps, tags: [] };
    const tname = game.enemies.find((e) => e.id === primaryId)?.name ?? '';
    begin(res.game, res.frames, play, `${play.steps.map((x) => MOVE[x.move].name).join(' → ')} on ${tname}`, s);
  }
  function hold() {
    const s = (performance.now() - startedAt.current) / 1000;
    const res = holdPossession(game, autoDefense(game, new Set()));
    begin(res.game, res.frames, null, 'held the ball', s);
  }

  function begin(g: Game, fr: Frame[], play: Play | null, call: string, s: number) {
    setHistory((h) => [...h, game]);
    setReplay({ frames: fr, play, before: game, after: g, possession: game.possession });
    clearBuild();
    setPlanOpen(false);
    setLog((l) => [...l, logEntry(game.possession + 1, call, s, fr, g)]);
  }
  function timeout() {
    if (!history.length || game.timeouts <= 0 || frames) return;
    const prev = structuredClone(history[history.length - 1]);
    prev.timeouts = game.timeouts - 1;
    setHistory((h) => h.slice(0, -1));
    setGame(prev);
    // The recap would show the possession just taken back.
    setLastReplay(null);
    clearBuild();
    setPlanOpen(false);
    setLog((l) => takeBack(l));
  }

  function setSlot(slot: number, id: string) {
    const next = active.map((x, i) => (i === slot ? id : x));
    setActive(next);
    // A change on the plan screen becomes this encounter's book; a halftime swap lasts for this game only.
    if (screen === 'plan') setBooks((b) => ({ ...b, [game.encounter]: next }));
  }
  /** Back to the encounter's suggested plays, forgetting the player's own book for it. */
  function resetToSuggested() {
    setActive(suggestedPlaybook(game.encounter));
    setBooks((b) => Object.fromEntries(Object.entries(b).filter(([k]) => k !== game.encounter)));
  }
  function savePlay(p: Play, slot?: number) {
    setCustom((c) => (c.some((x) => x.id === p.id) ? c.map((x) => (x.id === p.id ? p : x)) : [...c, p]));
    if (slot !== undefined) setSlot(slot, p.id);
  }

  // ---------- The Road Trip ----------
  /** The setup screens' state: the trip's, for the game being set up. */
  const setup: SetupState = tripNode ? { ...road.setup, encounter: tripNode.encounter } : road.setup;
  function openTrip() {
    setTripNode(null);
    setScreen(trip.rosterSet ? 'trip' : 'roster');
  }
  function openSeason(season: string) {
    road.openSeason(season);
    setTripNode(null);
    setScreen(road.rosterSetIn(season) ? 'trip' : 'roster');
  }
  /** On to Pick games with Smart picks applied, or to Heroes first if a hero has no game left. */
  function setUpHeroes(state: SetupState) {
    if (skipsAssign(state, spent)) {
      road.setSetup(withSmartPicks(state, spent));
      setScreen('games');
    } else setScreen('assign');
  }
  function playNode(ref: NodeRef) {
    const { encounter, pressure } = nodeOf(trip, ref);
    setTripNode({ ref, games: [], encounter, pressure });
    const state: SetupState = { ...road.setup, encounter, gamePicks: {} };
    // Someone has no game left this Week: the reserves cover, and the Heroes screen shows who.
    const gap = !skipsAssign(state, spent);
    if (gap) Object.assign(state, coverHeroes(road.full, state.weekIndex, state.slots, state.reserves, spent));
    road.setSetup(state);
    if (gap) setScreen('assign');
    else setUpHeroes(state);
  }
  function saveRoster() {
    const state = rosterEdit ? { ...rosterEdit, encounter: setup.encounter } : setup;
    road.setRoster(state);
    road.update((t) => ({ ...t, rosterSet: true }));
    setRosterEdit(null);
    if (tripNode) setUpHeroes(state);
    else setScreen('trip');
  }
  /** Saves the usual heroes: the same roster, in other jobs. */
  function saveHeroes() {
    if (rosterEdit) road.setRoster(rosterEdit);
    setScreen('trip');
  }
  function startTripGame() {
    if (!tripNode) return;
    const games = Object.entries(trip.picks)
      .filter(([c]) => trip.slots[c] !== undefined)
      .map(([c, gid]) => gameKey(trip.slots[c], gid));
    setTripNode({ ...tripNode, games });
    startGame(false, buildWeek(road.full, setup.weekIndex, setup.slots, setup.gamePicks, setup.encounter));
  }

  const waveUp = !replay && game.phase === 'party' && !!game.wave && waveClosed !== game.possession;

  return (
    <>
      <TermLayer />
      {screen === 'intro' && (
        <Intro
          onRoadTrip={openTrip}
          tripWeek={trip.rosterSet && !trip.done ? trip.week : undefined}
          onQuick={() => setScreen('quick')}
          firstTime={played === 0}
          onPractice={() => {
            setCoachDone(false);
            startGame(true, sampleWeek(seasonData(SAMPLE_SEASON), 'goblin-raid'));
          }}
          onGuide={() => setModal({ kind: 'guide' })}
        />
      )}
      {screen === 'quick' && (
        <QuickGame
          difficulty={difficulty}
          setDifficulty={setDifficulty}
          sampleEncounter={sampleEncounter}
          setSampleEncounter={setSampleEncounter}
          onPlay={() => startGame(false, sampleWeek(seasonData(SAMPLE_SEASON), sampleEncounter))}
          onBack={() => setScreen('intro')}
        />
      )}
      {screen === 'trip' && (
        <RoadTripScreen
          key={trip.season}
          trip={trip}
          full={road.full}
          weeks={road.weeks}
          week={road.week}
          gamesOf={road.gamesOf}
          onPlay={playNode}
          onRoster={() => setScreen(locked ? 'assign' : 'roster')}
          onNextWeek={() => {
            road.update((t) => nextWeek(t, road.weeks));
            window.scrollTo(0, 0);
          }}
          onSeason={openSeason}
          onRestart={() => {
            road.restart();
            setScreen('roster');
          }}
          onTitle={() => setScreen('intro')}
        />
      )}
      <TripContext.Provider value={{ spent, week: trip.week, node: !!tripNode, saved: trip.rosterSet, locked, usual: trip.usual?.slots, onSeason: openSeason }}>
        {screen === 'roster' && (
          <RosterScreen
            key={trip.season}
            state={rosterEdit ?? setup}
            onChange={trip.rosterSet ? setRosterEdit : road.setRoster}
            onGo={setScreen}
            onBack={() => {
              setTripNode(null);
              setScreen(trip.rosterSet ? 'trip' : 'intro');
            }}
            onNext={saveRoster}
          />
        )}
        {screen === 'assign' && (
          <AssignScreen
            state={tripNode ? setup : (rosterEdit ?? road.usualSetup)}
            onChange={tripNode ? road.setSetup : setRosterEdit}
            onGo={setScreen}
            onBack={() => {
              if (locked) openTrip();
              else setScreen('roster');
            }}
            onNext={() => (tripNode ? setScreen('games') : saveHeroes())}
          />
        )}
        {screen === 'games' && (
          <GamesScreen
            state={setup}
            onChange={road.setSetup}
            onGo={setScreen}
            onBack={() => setScreen(!locked && skipsAssign(setup, spent) ? 'roster' : 'assign')}
            onNext={startTripGame}
          />
        )}
      </TripContext.Provider>
      {screen === 'plan' && (
        <PlanScreen
          game={game}
          week={week}
          live={false}
          practice={practice}
          playbook={playbook}
          suggested={suggestedPlaybook(game.encounter).join() === active.join()}
          onSuggest={resetToSuggested}
          onChange={(slot) => setModal({ kind: 'library', slot })}
          onEdit={(slot) => setModal({ kind: 'designer', play: playbook[slot], slot })}
          onTipOff={() => setScreen('game')}
          onMenu={() => setModal({ kind: 'menu' })}
          onTab={(t) => {
            // The overview's tab steps move on when the player taps the tab they point at.
            if (coachStep?.id === 'overview-horde-tab' && t === 'horde') setCoachAck((a) => [...a, 'overview-horde-tab']);
            if (coachStep?.id === 'overview-game' && t === 'heroes') setCoachAck((a) => [...a, 'overview-game']);
          }}
        />
      )}
      {screen === 'game' && (
        <GameScreen
          game={game}
          shown={shown}
          curFrame={curFrame}
          replay={replay}
          lastReplay={lastReplay}
          canTimeout={!!history.length && game.timeouts > 0 && !frames}
          playbook={playbook}
          builder={builder}
          simple={simple}
          practice={practice}
          coachDone={coachDone}
          coachStep={coachStep}
          compactSummary={compactSummary}
          callsClosed={callsClosed}
          setCallsClosed={setCallsClosed}
          simpleCallsOpen={simpleCallsOpen}
          setSimpleCallsOpen={setSimpleCallsOpen}
          planTucked={planTucked}
          setPlanTucked={setPlanTucked}
          waveUp={waveUp}
          setWaveClosed={setWaveClosed}
          firstCard={firstCard}
          setSeen={setSeen}
          setSeenOff={setSeenOff}
          setModal={setModal}
          setHelpOpen={setHelpOpen}
          setCoachAck={setCoachAck}
          timeout={timeout}
          finishPlayback={finishPlayback}
          runBuild={runBuild}
          hold={hold}
          setGame={setGame}
        />
      )}
      {screen === 'halftime' && adjustment && (
        <Halftime
          game={game}
          log={log}
          live={false}
          adjustment={adjustment}
          playbook={playbook}
          library={library}
          changesLeft={changesLeft}
          onSwap={(slot, id) => {
            if (changesLeft <= 0 || playbook[slot].id === id) return;
            setSlot(slot, id);
            setChangesLeft((c) => c - 1);
          }}
          onEdit={(slot) => changesLeft > 0 && setModal({ kind: 'designer', play: playbook[slot], slot })}
          onStart={() => {
            setGame(startSecondHalf(game, adjustment));
            setScreen('game');
          }}
        />
      )}
      {screen === 'final' && (
        <Final
          game={game}
          log={log}
          playbook={playbook.map((p) => p.name)}
          names={{ ...Object.fromEntries(library.map((p) => [p.id, p.name])), built: 'Built plays' }}
          onAgain={() => startGame()}
          practice={practice}
          onBuild={openTrip}
          onTitle={() => setScreen('intro')}
          tripCard={
            tripResult && (
              <TripResultCard
                result={tripResult}
                onBack={() => {
                  setTripNode(null);
                  setScreen('trip');
                }}
              />
            )
          }
        />
      )}

      {modal?.kind === 'designer' && (
        <Designer
          week={week}
          tuning={tuning}
          difficulty={gameDifficulty}
          initial={modal.play}
          onClose={() => setModal(null)}
          onSave={(p) => {
            const slot = modal.slot;
            savePlay(p, slot);
            if (screen === 'halftime' && slot !== undefined) setChangesLeft((c) => c - 1);
            setModal(null);
          }}
        />
      )}
      {modal?.kind === 'library' && (
        <Library
          library={library}
          active={active}
          slot={modal.slot}
          onPick={(id) => {
            setSlot(modal.slot, id);
            setModal(null);
          }}
          onNew={() => setModal({ kind: 'designer', slot: modal.slot })}
          onEdit={(p) => setModal({ kind: 'designer', play: p, slot: modal.slot })}
          onDelete={(id) => setCustom((c) => c.filter((p) => p.id !== id))}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.kind === 'menu' && (
        <Menu
          difficulty={gameDifficulty}
          setDifficulty={setDifficulty}
          trip={!!tripNode}
          tuning={tuning}
          onLog={() => setModal({ kind: 'log' })}
          onApplyTuning={(t) => {
            setTuning(t);
            setModal(null);
            const g = newGame(week, t, gameDifficulty, freshSalt());
            leaveGame();
            setGame(g);
            setHistory([]);
            setLog([]);
            setScreen('plan');
          }}
          onRestart={() => {
            setModal(null);
            startGame();
          }}
          onGuide={() => setModal({ kind: 'guide' })}
          detailed={detailed}
          setDetailed={setDetailed}
          simple={simple}
          setSimple={(on) => {
            setSimpleSet(on);
            setSimpleCallsOpen(false);
          }}
          onTipsAgain={
            seen.length || seenOff
              ? () => {
                  setSeen([]);
                  setSeenOff(false);
                  setModal(null);
                }
              : undefined
          }
          onTitle={() => {
            setModal(null);
            setScreen('intro');
          }}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.kind === 'guide' && <Guide onClose={() => setModal(null)} encounter={screen === 'intro' ? undefined : game.encounter} focus={modal.focus} />}
      {modal?.kind === 'scout' && (
        <ModalShell title="Scouting report" onClose={() => setModal(null)}>
          <ScoutingReport game={game} practice={practice} />
        </ModalShell>
      )}
      {modal?.kind === 'calls' && (
        <ModalShell title="Horde calls" onClose={() => setModal(null)}>
          <CallBanner game={game} horde={builder.sim.horde} closed={false} onToggle={() => undefined} onRules={() => setModal({ kind: 'horde' })} />
        </ModalShell>
      )}
      {modal?.kind === 'horde' && (
        <ModalShell title="How the horde scores" onClose={() => setModal(null)}>
          <div className="list">
            {(
              [
                [
                  `+${game.difficulty === 'hard' && tuning.hardHitPoints ? tuning.hardHitPoints : tuning.hordeHitPoints} for a hit on a hero`,
                  `When the horde’s finisher damages a hero${tuning.hardHitPoints && tuning.hardHitPoints !== tuning.hordeHitPoints ? ` (${tuning.hordeHitPoints} on Normal, ${tuning.hardHitPoints} on Hard)` : ''}. A stopped hit (Armor at least as big as the hit, a Dodge or a Steal) scores nothing.`,
                ],
                ['+4 for a takedown', 'When the horde takes a hero down.'],
                ['+2 on a turnover', encounterUI(game.encounter)?.turnoverRule ?? 'When your finisher is stopped, the horde scores on the fast break.'],
                ...(encounterUI(game.encounter)?.scoringRules?.(tuning) ?? []),
              ] as [string, string][]
            ).map(([k, v]) => (
              <div className="li" key={k} style={{ gridTemplateColumns: '1fr' }}>
                <strong>{k}</strong>
                <span className="small">
                  <Rich>{v}</Rich>
                </span>
              </div>
            ))}
          </div>
          <p className="small muted">
            <Rich>
              {`Heroes who aren’t in your play defend. Each one off the ball adds about 12% (more with a better defensive night, up to ${Math.round(tuning.stopCap * 100)}%) to the chance of stopping the horde’s play: a steal or a block. A stop scores them nothing and gives your next finisher Crit. The objective and the bosses’ own attacks can’t be stopped.`}
            </Rich>
          </p>
        </ModalShell>
      )}
      {modal?.kind === 'log' && (
        <ModalShell title={`Play log · ${game.score.party}–${game.score.horde}`} onClose={() => setModal(null)}>
          <LogView log={log} meta={{ game, final: game.phase === 'final', playbook: playbook.map((p) => p.name), practice }} />
        </ModalShell>
      )}
      {modal?.kind === 'recap' && lastReplay && (
        <ModalShell title={`Possession ${lastReplay.possession + 1}`} onClose={() => setModal(null)}>
          <PossessionSummary replay={lastReplay} compact={compactSummary} />
        </ModalShell>
      )}
      {modal?.kind === 'enemy' && <EnemyDetail game={shown} id={modal.id} onClose={() => setModal(null)} />}
      {modal?.kind === 'hero' && <HeroDetail game={shown} cls={modal.cls} onClose={() => setModal(null)} />}
      {coachStep && (
        <Coach
          step={coachStep}
          onOk={() => {
            setCoachAck((a) => [...a, coachStep.id]);
            // The card tour's hero details close with the tip.
            if (coachStep.id === 'tour-detail') setModal(null);
          }}
          onSkip={() => setCoachDone(true)}
        />
      )}
      {helpOpen && screen === 'game' && !modal && (
        <HelpLayer
          regions={helpRegions(game)}
          onClose={() => setHelpOpen(false)}
          onGuide={(focus) => {
            setHelpOpen(false);
            setModal({ kind: 'guide', focus });
          }}
          links={[
            {
              label: '🔎 Scouting report',
              run: () => {
                setHelpOpen(false);
                setModal({ kind: 'scout' });
              },
            },
            ...(lastReplay
              ? [
                  {
                    label: '↺ Last possession',
                    run: () => {
                      setHelpOpen(false);
                      setModal({ kind: 'recap' });
                    },
                  },
                ]
              : []),
          ]}
          footer={simple ? <span className="small muted">You’re on the Simple board: Menu → Board → Full shows every detail.</span> : undefined}
        />
      )}
    </>
  );
}
