import { ENCOUNTERS, isEncounter } from '../content';
import { type Difficulty } from '../engine';
import { encounterUI } from '../encounters/ui';
import { FIXED_WEEK } from '../week';
import { CURRENT_SEASON, SAMPLE_SEASON, liveNote, seasonLabel } from '../setup/Setup';
import { Disclaimer, lastName } from './shared';

// The title screen.

export function Intro(props: {
  onRoadTrip: () => void;
  onQuick: () => void;
  onGuide: () => void;
  /** No game played yet: the First Game card is the one to press. */
  firstTime: boolean;
  onPractice: () => void;
}) {
  return (
    <div className="wrap intro">
      <header className="title-hero">
        <svg className="title-court" viewBox="0 0 400 260" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
          <circle cx="200" cy="0" r="70" />
          <circle cx="200" cy="0" r="22" />
          <path d="M120 260 V170 H280 V260" />
          <path d="M150 170 A50 50 0 0 1 250 170" />
          <path d="M40 260 V215 A165 165 0 0 1 360 215 V260" />
        </svg>
        <span className="title-kicker">A Fantasy Basketball RPG</span>
        <h1>
          Box Score <span>Heroes</span>
        </h1>
        <p className="title-pitch">Real NBA box scores power your heroes. Draw up the plays, read the horde, and win the game.</p>
        <div className="title-board" aria-hidden="true">
          <span className="tb-side party">Heroes</span>
          <span className="tb-clock">Q1 · 12 possessions</span>
          <span className="tb-side horde">Horde</span>
        </div>
      </header>

      <ol className="title-steps">
        <li>
          <span className="ts-icon" aria-hidden="true">
            📊
          </span>
          <span>
            <strong>Real games, real power.</strong> Each hero is an NBA player, as strong as their box scores from this week’s games.
          </span>
        </li>
        <li>
          <span className="ts-icon" aria-hidden="true">
            📋
          </span>
          <span>
            <strong>Call the play.</strong> Chain your heroes’ moves into set plays, each passing a bonus to the next, then pick a target and run it.
          </span>
        </li>
        <li>
          <span className="ts-icon" aria-hidden="true">
            🏆
          </span>
          <span>
            <strong>Outscore the horde.</strong> Four quarters against goblins, the undead or a dragon. Read the horde’s call and answer it.
          </span>
        </li>
      </ol>

      <section className={`panel mode firstgame${props.firstTime ? ' recommended' : ''}`}>
        <span className="mode-tag">{props.firstTime ? 'New to the game? Start here' : 'First Game'}</span>
        <h2>First Game</h2>
        <p className="small muted">A guided goblin skirmish with the coach’s tips, on Normal. Five heroes are ready to go: no setup.</p>
        <button className={`btn big ${props.firstTime ? 'primary' : ''}`} onClick={props.onPractice}>
          Begin
        </button>
      </section>

      <section className="panel mode mode-quick">
        <span className="mode-tag">Quick Game</span>
        <h2>Pick a fight</h2>
        <p className="small muted">
          Choose an encounter and a difficulty, then play it with the sample week’s heroes. {seasonLabel(SAMPLE_SEASON)} games, no roster to build.
        </p>
        <button className="btn big" onClick={props.onQuick}>
          Begin
        </button>
      </section>

      <section className="panel mode mode-full">
        <span className="mode-tag">Road Trip</span>
        <h2>Play the real week</h2>
        <p className="small muted">
          The full game. Your heroes are real NBA players from the {seasonLabel(CURRENT_SEASON)} season, as strong as their box scores from the week’s real
          games. Choose an encounter and face the horde those games bring.
        </p>
        {liveNote(CURRENT_SEASON) && <p className="small muted">{liveNote(CURRENT_SEASON)}</p>}
        <button className="btn big" onClick={props.onRoadTrip}>
          Begin
        </button>
      </section>

      <button className="btn quiet" onClick={props.onGuide}>
        How it works
      </button>
      <Disclaimer />
    </div>
  );
}

/** Quick Game: pick the encounter and the difficulty, then play the sample week. */
export function QuickGame(props: {
  difficulty: Difficulty;
  setDifficulty: (d: Difficulty) => void;
  sampleEncounter: string;
  setSampleEncounter: (e: string) => void;
  onPlay: () => void;
  onBack: () => void;
}) {
  const sample = (encounterUI(isEncounter(props.sampleEncounter) ? props.sampleEncounter : ENCOUNTERS[0]) ?? encounterUI(ENCOUNTERS[0])!).tile;
  return (
    <div className="wrap intro">
      <button className="btn quiet" onClick={props.onBack}>
        ← Title screen
      </button>
      <section className="panel mode mode-quick">
        <span className="mode-tag">Quick Game</span>
        <h2>Pick an encounter</h2>
        <p className="small muted">
          No setup: {FIXED_WEEK.heroes.map((h) => lastName(h.player)).join(', ')} and their {seasonLabel(SAMPLE_SEASON)} games are ready. Pick where they play.
        </p>
        <div className="enc-tiles" role="radiogroup" aria-label="Sample week encounter">
          {ENCOUNTERS.map((id) => {
            const e = encounterUI(id)!.tile;
            return (
              <button key={id} className="enc-tile" role="radio" aria-checked={props.sampleEncounter === id} onClick={() => props.setSampleEncounter(id)}>
                <span className="et-icon" aria-hidden="true">
                  {e.icon}
                </span>
                <strong>{e.name}</strong>
                <span className="et-line">{e.line}</span>
              </button>
            );
          })}
        </div>
      </section>
      <div className="difficulty-row">
        <span className="eyebrow">Difficulty</span>
        <div className="opt-group">
          {(['normal', 'hard'] as Difficulty[]).map((d) => (
            <button key={d} className="opt" aria-pressed={props.difficulty === d} onClick={() => props.setDifficulty(d)}>
              {d === 'normal' ? 'Normal' : 'Hard'}
            </button>
          ))}
        </div>
        <details className="more">
          <summary>What Hard changes</summary>
          <span className="small muted">
            A Champion’s hit on a hero scores 3 instead of 2,{' '}
            {ENCOUNTERS.map((id) => encounterUI(id)?.rules?.hard)
              .filter(Boolean)
              .map((t) => `${t}, `)}
            and the horde’s halftime adjustment lasts the whole second half (on Normal, only the third quarter).
          </span>
        </details>
      </div>

      <button className="btn big primary" onClick={props.onPlay}>
        Play {sample.name}
      </button>
      <Disclaimer />
    </div>
  );
}
