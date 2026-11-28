import type { SeasonData } from '../data/types';
import type { SaveGame } from '../app/game';
import { encounterIds, encounterOf, monsterIcon, monsterName } from '../engine/encounter';
import { rules, type MonsterKind } from '../rules';
import type { TutorialTopic } from './Tutorial';
import { weekLabel } from './common';
import { DifficultyChip } from './DifficultyPicker';
import { SetupBanner } from './SetupBanner';
import { SetupFooter } from './SetupSteps';
import { afterEncounter, skipsHeroes } from '../app/setupFlow';

const CHALLENGE = ['', 'Gentler', 'Standard', 'Tough'];

/** Twists by name, for the card chips (descriptions show on hover and in How to play). */
function twistInfo(twist: string): { name: string; description: string } {
  const c = (rules.combat as unknown as Record<string, { name?: string; description?: string }>)[twist];
  return { name: c?.name ?? twist, description: c?.description ?? '' };
}

/**
 * The first step of each week: where the party goes. Any encounter can be chosen for now; a
 * proper season structure (weekly offers, a finale) will replace this.
 */
export function ChooseEncounter({
  data,
  game,
  onChange,
  onHelp,
}: {
  data: SeasonData;
  game: SaveGame;
  onChange: (g: SaveGame) => void;
  onHelp: (topic: TutorialTopic) => void;
}) {
  const chosen = game.encounter ?? rules.encounters.default;
  const skip = skipsHeroes(game, data);
  const record = (id: string) => {
    const fought = game.history.filter((h) => (h.encounter ?? rules.encounters.default) === id);
    const won = fought.filter((h) => h.outcome === 'won').length;
    return fought.length ? `${won}–${fought.length - won} here` : null;
  };

  return (
    <div className="stack">
      <div className="stack" style={{ gap: 4 }}>
        <div className="spread">
          <h1>Choose your encounter</h1>
          <DifficultyChip difficulty={game.difficulty} />
        </div>
        <p className="muted small" style={{ margin: 0 }}>
          Where does the party fight in {weekLabel(data, game.weekIndex)}? Each encounter has its own boss, foes and rules; your players' opponents decide how
          strong they are.
        </p>
      </div>

      <SetupBanner id="banner-encounter">
        <strong>Each week starts here.</strong> Pick where the party fights. The dots show how hard an encounter plays; open Foes and rules to preview its
        horde.
      </SetupBanner>

      <div className="grid" role="radiogroup" aria-label="Encounter">
        {encounterIds().map((id) => {
          const enc = encounterOf(id);
          const selected = id === chosen;
          const foes = (Object.keys(enc.monsters) as MonsterKind[]).filter((k) => k !== enc.boss && k !== enc.bossCompanion);
          const rec = record(id);
          return (
            <div
              key={id}
              role="radio"
              aria-checked={selected}
              tabIndex={0}
              className="card stack encounter-card"
              style={{ cursor: 'pointer', borderColor: selected ? 'var(--gold)' : undefined, boxShadow: selected ? '0 0 0 1px var(--gold)' : undefined }}
              onClick={() => onChange({ ...game, encounter: id })}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onChange({ ...game, encounter: id }))}
            >
              <div className="spread">
                <h2 style={{ margin: 0 }}>
                  {enc.boss ? monsterIcon(enc.boss, id) : '⚔️'} {enc.name}
                </h2>
                <span className="row" style={{ gap: 4 }}>
                  {game.history.length === 0 && id === rules.encounters.default && <span className="chip">Recommended first</span>}
                  {selected && <span className="chip status-good">Chosen</span>}
                </span>
              </div>
              <span className="small muted">{enc.tagline}</span>
              <div className="row small" style={{ gap: 6 }}>
                {enc.challenge && (
                  <span className={`chip${enc.challenge >= 3 ? ' warn' : ''}`} title="How hard it plays for a newcomer">
                    {'●'.repeat(enc.challenge)}
                    {'○'.repeat(3 - enc.challenge)} {CHALLENGE[enc.challenge]}
                  </span>
                )}
                {rec && <span className="chip">{rec}</span>}
              </div>
              {enc.boss && (
                <span className="small">
                  Boss: {monsterIcon(enc.boss, id)} <strong>{monsterName(enc.boss, id)}</strong>
                  {enc.bossCompanion && ` with ${monsterIcon(enc.bossCompanion, id)} ${monsterName(enc.bossCompanion, id)}`}
                  {enc.bossSleeps && ' · 💤 asleep from round 1'}
                </span>
              )}
              <details className="intro-more" onClick={(e) => e.stopPropagation()}>
                <summary>Foes and rules ▾</summary>
                <div className="stack" style={{ gap: 6 }}>
                  <span className="small" aria-label="Foes">
                    {foes.map((k) => (
                      <span key={k} style={{ marginRight: 8, whiteSpace: 'nowrap', display: 'inline-block' }}>
                        {monsterIcon(k, id)} {monsterName(k, id)}
                      </span>
                    ))}
                  </span>
                  {enc.twists.map((t) => {
                    const info = twistInfo(t);
                    return (
                      <span key={t} className="small">
                        <strong>{info.name}:</strong> <span className="muted">{info.description}</span>
                      </span>
                    );
                  })}
                  <button className="btn ghost small" style={{ alignSelf: 'flex-start' }} onClick={() => onHelp({ tab: 'enemies', encounter: id })}>
                    Meet the enemies
                  </button>
                </div>
              </details>
            </div>
          );
        })}
      </div>

      <SetupFooter status={`${encounterOf(chosen).name}${skip ? ' · heroes set from your roster ✓' : ''}`}>
        <button className="btn primary" onClick={() => onChange(afterEncounter({ ...game, encounter: chosen }, data))}>
          {skip ? 'Next: Games →' : 'Next: Heroes →'}
        </button>
      </SetupFooter>
    </div>
  );
}
