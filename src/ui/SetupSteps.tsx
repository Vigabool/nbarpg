import type { ReactNode } from 'react';
import type { SaveGame } from '../app/game';
import { SETUP_STEPS, canRevisit, isSetupPhase } from '../app/setupFlow';

/**
 * Where the player is in the week's setup: Roster · Encounter · Heroes · Games. Sticks to the top
 * of the screen; done steps show a tick and can be tapped to go back.
 */
export function SetupSteps({ game, onChange }: { game: SaveGame; onChange: (g: SaveGame) => void }) {
  if (!isSetupPhase(game.phase)) return null;
  const at = SETUP_STEPS.findIndex((s) => s.phase === game.phase);
  return (
    <nav className="setup-steps" aria-label="Setup steps">
      <ol>
        {SETUP_STEPS.map((s, i) => {
          const state = i < at ? 'done' : i === at ? 'current' : 'todo';
          const open = canRevisit(game, s.phase);
          const locked = state === 'done' && !open;
          return (
            <li key={s.phase}>
              <button
                className={`setup-step ${state}`}
                disabled={!open}
                aria-current={state === 'current' ? 'step' : undefined}
                title={locked ? 'The roster is set until the chapter ends' : open ? `Back to ${s.label}` : undefined}
                onClick={() => onChange({ ...game, phase: s.phase })}
              >
                <span className="dot" aria-hidden>
                  {locked ? '🔒' : state === 'done' ? '✓' : i + 1}
                </span>
                {s.label}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/**
 * The bottom bar of a setup screen: an optional extra line, a one-line status, and the
 * full-width button to the next step. Going back is the step strip's job.
 */
export function SetupFooter({ status, extra, children }: { status: ReactNode; extra?: ReactNode; children: ReactNode }) {
  return (
    <>
      <div className="setup-footer-space" aria-hidden />
      <div className="sticky-bottom setup-footer">
        <div className="stack" style={{ gap: 6 }}>
          {extra}
          <div className="small muted setup-status" role="status">
            {status}
          </div>
          {children}
        </div>
      </div>
    </>
  );
}
