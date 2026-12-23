import { useState } from 'react';
import { ENCOUNTERS } from '../content';
import { DEFAULT_TUNING, type Difficulty, type Tuning } from '../engine';
import { ModalShell } from '../modal';
import { encounterUI, type TuningField } from '../encounters/ui';
import { PLAYTEST, SIMPLE_GAMES } from '../save';

// The Menu pop-up: board and summary settings, difficulty and (outside the friends' site) tuning.

export function Menu(props: {
  difficulty: Difficulty;
  setDifficulty: (d: Difficulty) => void;
  /** A Road Trip game: its difficulty is the Week's, so there is nothing to choose. */
  trip?: boolean;
  tuning: Tuning;
  onLog: () => void;
  onApplyTuning: (t: Tuning) => void;
  onRestart: () => void;
  onGuide: () => void;
  onTitle: () => void;
  onClose: () => void;
  /** Turns the first-sight cards back on and shows each again (only when some were seen or they're off). */
  onTipsAgain?: () => void;
  /** The Simple board is on; switching sets the player's choice for good. */
  simple: boolean;
  setSimple: (on: boolean) => void;
  /** The possession summary on two detailed pages, not one screen. */
  detailed: boolean;
  setDetailed: (on: boolean) => void;
}) {
  const [t, setT] = useState<Tuning>(props.tuning);
  // The shared settings, then each encounter's own (its ui.tsx's `tuning`).
  const fields: TuningField[] = [
    { k: 'championHp', label: 'Champion HP ×', step: 0.05 },
    { k: 'hordeDamage', label: 'Horde damage ×', step: 0.05 },
    { k: 'shotPoints', label: 'Shot points', step: 1 },
    { k: 'championPoints', label: 'Champion takedown points', step: 1 },
    { k: 'bossPoints', label: 'Boss takedown points', step: 1 },
    { k: 'bountyPoints', label: 'Bounty points (the Shaman, the Crypt’s Wight)', step: 1 },
    { k: 'hordeHitPoints', label: 'Horde bucket points', step: 1 },
    { k: 'stopBase', label: 'Stop chance per defender', step: 0.01 },
    { k: 'stopCap', label: 'Stop chance cap', step: 0.05 },
    { k: 'armorStop', label: 'Stop chance per Armor on the horde’s target', step: 0.01 },
    { k: 'armorGuard', label: 'Provoke’s Armor goes to the horde’s target (1 = on)', step: 1 },
    { k: 'usagePerTouch', label: 'True usage per touch', step: 0.1 },
    ...ENCOUNTERS.flatMap((id) => encounterUI(id)?.tuning ?? []),
  ];
  return (
    <ModalShell title="Menu" onClose={props.onClose}>
      <div className="panel">
        <span className="eyebrow">{props.trip ? 'Difficulty' : 'Difficulty (next game)'}</span>
        {props.trip ? (
          <span className="small muted">{props.difficulty === 'hard' ? 'Hard' : 'Normal'}, set by the Road Trip.</span>
        ) : (
          <div className="opt-group">
            {(['normal', 'hard'] as Difficulty[]).map((d) => (
              <button key={d} className="opt" aria-pressed={props.difficulty === d} onClick={() => props.setDifficulty(d)}>
                {d === 'normal' ? 'Normal' : 'Hard'}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="row">
        <button className="btn" onClick={props.onGuide}>
          How it works
        </button>
        <button className="btn" onClick={props.onLog}>
          Play log
        </button>
        <div className="panel">
          <span className="eyebrow">Board</span>
          <div className="opt-group" role="radiogroup" aria-label="Board">
            {(
              [
                [true, 'Simple'],
                [false, 'Full'],
              ] as const
            ).map(([v, label]) => (
              <button
                key={label}
                className="opt"
                role="radio"
                aria-checked={props.simple === v}
                aria-pressed={props.simple === v}
                onClick={() => props.setSimple(v)}
              >
                {label}
              </button>
            ))}
          </div>
          <span className="small muted">
            Simple folds Horde calls to the play your defense can stop, and trims the enemy cards (tap one for everything). New players start on Simple for
            their first {SIMPLE_GAMES} games.
          </span>
        </div>
        <div className="panel">
          <span className="eyebrow">Summary</span>
          <div className="opt-group" role="radiogroup" aria-label="Summary">
            {(
              [
                [false, 'Simple'],
                [true, 'Detailed'],
              ] as const
            ).map(([v, label]) => (
              <button
                key={label}
                className="opt"
                role="radio"
                aria-checked={props.detailed === v}
                aria-pressed={props.detailed === v}
                onClick={() => props.setDetailed(v)}
              >
                {label}
              </button>
            ))}
          </div>
          <span className="small muted">
            Simple puts each possession on one screen: what scored on each side, and what carries over. Detailed has a card for each hero’s step and each horde
            action, with every hit and status. The Practice game always uses Simple.
          </span>
        </div>
        <button className="btn" onClick={props.onRestart}>
          Restart the game
        </button>
        {props.onTipsAgain && (
          <button className="btn" onClick={props.onTipsAgain}>
            Show the new-threat cards again
          </button>
        )}
        <button className="btn quiet" onClick={props.onTitle}>
          Title screen
        </button>
      </div>
      {!PLAYTEST && (
        <details className="panel">
          <summary>Tuning</summary>
          <p className="small muted">For testing. Applying restarts the game.</p>
          <div className="tuning">
            {fields.map((f) => (
              <label key={f.k} htmlFor={`tune-${f.k}`} style={{ display: 'contents' }}>
                <span>{f.label}</span>
                <input id={`tune-${f.k}`} type="number" step={f.step} value={Number(t[f.k])} onChange={(e) => setT({ ...t, [f.k]: Number(e.target.value) })} />
              </label>
            ))}
          </div>
          <div className="row">
            <button className="btn primary" onClick={() => props.onApplyTuning(t)}>
              Apply and restart
            </button>
            <button className="btn quiet" onClick={() => setT(DEFAULT_TUNING)}>
              Defaults
            </button>
          </div>
        </details>
      )}
    </ModalShell>
  );
}
