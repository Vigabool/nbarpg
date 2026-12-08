import { useMemo, useState } from 'react';
import {
  CLASS_INFO,
  DEFAULT_ENCOUNTER,
  minionWord,
  encounterHorde,
  type EnemyKind,
  enemyInfo,
  type Encounter,
  MOVE,
  TEMPLATES,
  isFinisher,
  type Play,
  type PlayStep,
  moveEnabler,
  isEncounter,
} from '../content';
import { newGame, passHelps, project, validatePlay, type Difficulty, type Tuning } from '../engine';
import { Rich } from '../terms';
import { ModalShell } from '../modal';
import { encounterUI } from '../encounters/ui';
import type { WeekData } from '../week';
import { chainText } from './shared';
import { MovePicker, type PickerHeroes, PlayStrip } from './Builder';

// The Play designer and the library of saved plays.

export function Library(props: {
  library: Play[];
  active: string[];
  slot: number;
  onPick: (id: string) => void;
  onNew: () => void;
  onEdit: (p: Play) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <ModalShell title="Your library" onClose={props.onClose}>
      <p className="small muted">Pick a play for slot {props.slot + 1}. Plays already in the playbook are marked.</p>
      <button className="btn primary" onClick={props.onNew}>
        Draw up a new play
      </button>
      {props.library.map((p) => {
        const inBook = props.active.includes(p.id);
        const isCustom = !TEMPLATES.some((t) => t.id === p.id);
        return (
          <div className="panel" key={p.id}>
            <div className="slot">
              <div className="stack" style={{ gap: 3, minWidth: 0 }}>
                <h3>
                  {p.name} {isCustom && <span className="chip">yours</span>}
                </h3>
                <span className="small">{chainText(p)}</span>
                {p.blurb && <span className="small muted">{p.blurb}</span>}
              </div>
              <div className="stack">
                <button className="btn" disabled={inBook} onClick={() => props.onPick(p.id)}>
                  {inBook ? 'In playbook' : 'Use'}
                </button>
                <button className="btn quiet" onClick={() => props.onEdit(p)}>
                  {isCustom ? 'Edit' : 'Copy'}
                </button>
                {isCustom && !inBook && (
                  <button className="btn quiet" onClick={() => props.onDelete(p.id)}>
                    Delete
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </ModalShell>
  );
}

export function Designer(props: { week: WeekData; tuning: Tuning; difficulty: Difficulty; initial?: Play; onSave: (p: Play) => void; onClose: () => void }) {
  const isCustom = props.initial && !TEMPLATES.some((t) => t.id === props.initial!.id);
  const [name, setName] = useState(props.initial ? (isCustom ? props.initial.name : `${props.initial.name} (mine)`) : 'New play');
  // The same layout as the possession builder: enablers in run order (slots 0–2), then the finisher (slot 3).
  const [slots, setSlots] = useState<(PlayStep | null)[]>(() => {
    const out: (PlayStep | null)[] = [null, null, null, null];
    const st = props.initial?.steps;
    if (st?.length) {
      st.slice(0, -1).forEach((x, k) => (out[k] = x));
      out[3] = st[st.length - 1];
    }
    return out;
  });
  const [stage, setStage] = useState<'enablers' | 'finisher'>('enablers');
  const week = props.week;
  const designEnc: Encounter = isEncounter(week.encounter ?? '') ? (week.encounter as Encounter) : DEFAULT_ENCOUNTER;
  const designer = encounterUI(designEnc)?.designer;
  // The enemies to preview against: the encounter's own list, or its boss, the five roles and its minions.
  const vsKinds: EnemyKind[] = designer?.vs ?? [encounterHorde(designEnc).boss.kind, 'ogre', 'hexer', 'sharpshooter', 'cutthroat', 'shaman', 'minion'];
  const [vs, setVs] = useState<string>(vsKinds[0]);
  const steps = slots.filter((x): x is PlayStep => !!x);
  const finisher = slots[3];
  const errors = !finisher ? ['Add a finisher.'] : steps.length < 2 ? ['Add at least one helper before the finisher.'] : validatePlay(steps);
  const heroLines = Object.fromEntries(week.heroes.map((h) => [h.cls, h]));
  // Before a game every hero can play; specials follow the week's lines.
  const designHeroes: PickerHeroes = {
    encounter: week.encounter,
    out: () => '',
    unlocked: (c, m) =>
      (m.kind !== 'signature' || !!heroLines[c]?.doubleDouble || !!heroLines[c]?.tripleDouble) && (m.kind !== 'legendary' || !!heroLines[c]?.tripleDouble),
    spent: () => false,
  };
  const remove = (i: number) =>
    setSlots((x) => {
      if (i === 3) return x.map((y, j) => (j === 3 ? null : y));
      const en = x.slice(0, 3).filter((y, j) => y && j !== i);
      return [en[0] ?? null, en[1] ?? null, en[2] ?? null, x[3]];
    });
  const finMove = finisher ? MOVE[finisher.move] : undefined;

  // Preview against one enemy, with the whole horde on the floor (and the encounter's setup: the Raid's ram crew, so the Troll's toll is in play).
  const preview = useMemo(() => {
    if (errors.length) return null;
    const play: Play = { id: 'preview', name, steps, tags: [] };
    const base = newGame(week, props.tuning, props.difficulty);
    for (const e of base.enemies) {
      e.arrived = true;
      e.onObjective = false;
    }
    designer?.setup?.(base);
    const target = base.enemies.find((e) => e.kind === vs) ?? base.enemies[0];
    const open = project(base, play, target.id);
    return { target, open };
  }, [slots, vs, errors.length, name, props.tuning, props.difficulty]); // eslint-disable-line

  return (
    <ModalShell
      title="Play designer"
      onClose={props.onClose}
      actions={
        <>
          <button
            className="btn primary"
            disabled={errors.length > 0}
            onClick={() =>
              props.onSave({
                id: isCustom ? props.initial!.id : `mine-${Date.now().toString(36)}`,
                name: name.trim() || 'My play',
                steps,
                tags: ['yours'],
                blurb: undefined,
              })
            }
          >
            Save
          </button>
          <button className="btn quiet" onClick={() => setSlots([null, null, null, null])}>
            Clear
          </button>
        </>
      }
    >
      <label className="stack" htmlFor="play-name">
        <span className="eyebrow">Name</span>
        <input
          id="play-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          style={{ padding: 8, borderRadius: 8, border: '1px solid var(--line)', background: 'var(--surface)' }}
        />
      </label>
      <PlayStrip slots={slots} onRemove={remove} onFinisher={() => setStage('finisher')} />
      <div className="tabs qtabs" role="tablist">
        <button role="tab" aria-selected={stage === 'enablers'} onClick={() => setStage('enablers')}>
          1 · Enablers
        </button>
        <button role="tab" aria-selected={stage === 'finisher'} onClick={() => setStage('finisher')}>
          2 · Finisher
        </button>
      </div>
      <MovePicker
        heroes={designHeroes}
        slots={slots}
        stage={stage}
        onChoose={(i, st) => setSlots((x) => x.map((y, j) => (j === i ? { cls: st.cls, move: st.move } : y)))}
        onRemove={remove}
        onNext={() => setStage('finisher')}
      />
      {steps.some((x, k) => k < steps.length - 1 || !isFinisher(MOVE[x.move])) && (
        <div className="panel stack">
          <span className="eyebrow">Buffs for the finisher</span>
          {slots.slice(0, 3).map((st, i) => {
            if (!st) return null;
            const m = MOVE[st.move];
            const helps = passHelps(m, finMove);
            return (
              <span key={i} className="small">
                {CLASS_INFO[st.cls].icon} {m.name}: <Rich>{moveEnabler(m, week.encounter) ?? 'no buff'}</Rich>{' '}
                {!finMove ? (
                  <span className="muted">(add a finisher)</span>
                ) : helps ? (
                  <span className="ok">✓ boosts {finMove.name}</span>
                ) : (
                  <span className="err">– wasted on {finMove.name}</span>
                )}
              </span>
            );
          })}
        </div>
      )}
      {errors.map((e) => (
        <p className="err" key={e}>
          {e}
        </p>
      ))}
      <div className="panel">
        <div className="row">
          <span className="eyebrow">Preview vs</span>
          <select id="preview-vs" value={vs} onChange={(e) => setVs(e.target.value)} style={{ padding: 4, borderRadius: 6 }}>
            {vsKinds.map((k) => (
              <option key={k} value={k}>
                {enemyInfo(k, designEnc).name}
              </option>
            ))}
          </select>
        </div>
        {preview ? (
          <>
            <p>
              With this week’s numbers: {preview.open.damage} damage
              {preview.open.kills ? `, ${preview.open.kills} takedown${preview.open.kills > 1 ? 's' : ''}` : ''}, +{preview.open.points} points.
            </p>
            <p className="small">
              {preview.open.open
                ? '✓ The finisher gets through and scores a bucket.'
                : preview.target.kind === 'minion'
                  ? `${minionWord(designEnc, 2, true)} make no bucket: only their takedowns score.`
                  : 'No bucket: the defenses stop the finisher (Armor, or the Sharpshooter’s Dodge).'}
              {designer?.note?.(preview.target.kind) ?? ''}
            </p>
          </>
        ) : (
          <p className="small muted">Add at least one enabler and a finisher to see a preview.</p>
        )}
      </div>
    </ModalShell>
  );
}
