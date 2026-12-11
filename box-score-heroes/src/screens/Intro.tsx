import { ENCOUNTERS, isEncounter } from '../content';
import { type Difficulty } from '../engine';
import { encounterUI } from '../encounters/ui';
import { FIXED_WEEK } from '../week';
import { CURRENT_SEASON, SAMPLE_SEASON, liveNote, seasonLabel } from '../setup/Setup';
import { Disclaimer, lastName } from './shared';

// The title screen.

export function Intro(props: {
  difficulty: Difficulty;
  setDifficulty: (d: Difficulty) => void;
  onBuild: () => void;
  onSample: () => void;
  sampleEncounter: string;
  setSampleEncounter: (e: string) => void;
  onGuide: () => void;
  /** No game played yet: lead with the Practice game. */
  firstTime: boolean;
  onPractice: () => void;
  /** The Road Trip's Week, when a trip is saved. */
  tripWeek?: number;
  onRoadTrip: () => void;
}) {
  const practicePanel = props.firstTime ? (
    <section className="panel mode firstgame">
      <span className="mode-tag">New here? Start here</span>
      <h2>Play your first game</h2>
      <p className="small muted">
        A small practice game, a goblin skirmish on Normal, with the coach’s tips for the first few possessions. Five heroes are ready to go: no setup.
      </p>
      <button className="btn big primary" onClick={props.onPractice}>
        Play your first game
      </button>
    </section>
  ) : (
    <div className="practice-row">
      <span className="small muted">Want a refresher? A goblin skirmish with the coach’s tips.</span>
      <button className="btn" onClick={props.onPractice}>
        Practice with tips
      </button>
    </div>
  );
  const sample = (encounterUI(isEncounter(props.sampleEncounter) ? props.sampleEncounter : ENCOUNTERS[0]) ?? encounterUI(ENCOUNTERS[0])!).tile;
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

      {props.firstTime && practicePanel}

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

      <section className="panel mode mode-full">
        <span className="mode-tag">The full game</span>
        <h2>Build your team</h2>
        <p className="small">
          Sign your heroes from the {seasonLabel(CURRENT_SEASON)} season, choose where they play, pick this week’s games, and face the horde those games bring.
        </p>
        {liveNote(CURRENT_SEASON) && <p className="small muted">{liveNote(CURRENT_SEASON)}</p>}
        <button className={`btn big ${props.firstTime ? '' : 'primary'}`} onClick={props.onBuild}>
          Build your roster
        </button>
      </section>

      <section className="panel mode mode-trip">
        <span className="mode-tag">New · test</span>
        <h2>Road Trip</h2>
        <p className="small muted">
          A Classic run through the {seasonLabel(SAMPLE_SEASON)} season: 16 Weeks, one Headliner each. Keep your roster week to week, and spend each real game
          once.
        </p>
        <button className="btn big" onClick={props.onRoadTrip}>
          {props.tripWeek ? `Continue the Road Trip · Week ${props.tripWeek}` : 'Start the Classic Road Trip'}
        </button>
      </section>

      <section className="panel mode mode-quick">
        <span className="mode-tag">Quick game</span>
        <h2>Play the sample week</h2>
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
        <button className="btn big" onClick={props.onSample}>
          Play {sample.name}
        </button>
      </section>

      {!props.firstTime && practicePanel}
      <button className="btn quiet" onClick={props.onGuide}>
        How it works
      </button>
      <Disclaimer />
    </div>
  );
}
