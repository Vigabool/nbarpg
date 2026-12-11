import { Disclaimer } from './shared';
import { useEffect, useState } from 'react';
import { type Encounter, ENCOUNTERS } from '../content';
import { DEFAULT_TUNING } from '../engine';
import { Rich } from '../terms';
import { ModalShell } from '../modal';
import { encounterUI, type EncounterUI } from '../encounters/ui';

// The Guide pop-up: How to play, the Rules and each encounter's entry.

/** The Guide's encounter entries (each encounter's ui.tsx: `guide`), by encounter id and the row's name. */
const GUIDE_ENCOUNTERS: [Encounter, string][] = ENCOUNTERS.map((id) => [id, encounterUI(id)!.guide.name]);

/** The Guide's How to play cards: the core loop in five short steps (Dec 5, teaching phase 2). The Rules tab has the rest. */
const LEARN: [string, string, string][] = [
  [
    '1',
    'Call a play',
    'Each possession you call one play: up to three enablers pass buffs (Crit, Split, Pierce…) to a finisher, who shoots at one enemy. ✨ Coach’s Call builds a good one for you (use it as often as you like), and Why? says what it’s doing. Then tap Run.',
  ],
  [
    '2',
    'Score',
    'Your finisher scores 2 for damaging a Champion, plus the points (pts) of every enemy it takes down. Clear the whole horde early and you get a bonus for each possession left.',
  ],
  [
    '3',
    'The horde’s turn',
    'Then the horde runs its called play (shown in Horde calls) and works on its objective. Heroes not in your play defend: each one adds to the chance of stopping the called play. The objective can’t be stopped by defense, only by your offense.',
  ],
  [
    '4',
    'Touches',
    'Each hero has 🏀 touches from their real player’s week, and every play they’re in uses one. Out of touches, they can only defend. Fallen heroes sit out a few possessions.',
  ],
  [
    '5',
    'Twelve possessions',
    'Four quarters of three. At halftime: a box score, the horde’s adjustment, and up to two changes to your playbook. Two timeouts take back a possession. Most points at the end wins.',
  ],
];

export function Guide(props: { onClose: () => void; encounter?: Encounter; focus?: string }) {
  // Opened from the ? overlay on one area: the Rules tab, scrolled to that area's rule.
  const [tab, setTab] = useState<'learn' | 'rules'>(props.focus ? 'rules' : 'learn');
  useEffect(() => {
    if (!props.focus) return;
    // Scroll the pop-up's body (not the page), keeping its title and Close in view.
    const el = document.querySelector(`[data-rule="${CSS.escape(props.focus)}"]`);
    const box = el?.closest('.modal');
    if (!el || !box) return;
    const head = box.querySelector('.modal-head')?.getBoundingClientRect().height ?? 0;
    box.scrollTop += el.getBoundingClientRect().top - box.getBoundingClientRect().top - head - 12;
  }, [props.focus]);
  // The shared entries' encounter pieces (each encounter's ui.tsx `rules`), in the encounters' order.
  const encRules = (k: keyof NonNullable<EncounterUI['rules']>) => ENCOUNTERS.map((id) => encounterUI(id)?.rules?.[k]).filter((x): x is string => !!x);
  const inParens = (xs: string[]) => (xs.length ? ` (${xs.join('; ')})` : '');
  const capFirst = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
  const rows: [string, string][] = [
    [
      'Help',
      'Tap ? beside Menu in a game to label everything on the screen, then tap a label to see what it is and open its rule. The ? overlay also opens the scouting report and your last possession. The game plan’s Horde tab has the scouting report too, and a card explains each new threat the first time it appears (No more of these turns them off). Your first games use the Simple board: Horde calls folds to the play your defense can stop, and enemy cards show less (tap one for everything); Menu → Board switches to Full. New to the game? The Practice game on the title screen plays a goblin skirmish with the coach’s tips for your first possessions.',
    ],
    [
      'A possession',
      'The bar at the bottom holds ✨ Coach’s Call, your saved plays and Build. ✨ Coach’s Call builds the best play it can find from your heroes’ moves this possession, counting what each touch is worth later, and names it if it matches a saved play. The bar then shows the play (who does what, at whom) and what it does (its points, its takedowns, the defense left back); Why? says why the coach chose it, and Edit ✎ opens it in the builder with every detail. Then tap Run. A saved play asks for its target on the board. To build your own, tap Build: first the enablers (tap up to three to add them, in the order they run, and tap one again, or its chip in the play, to take it out), then the finisher and its target. Each hero takes part once, and each uses one touch. Run sits at the bottom of the builder, beside what the play scores. Your heroes stay in view under the score: HP, 🏀 touches left, Ball (in the play), D (on defense), 🎯 the horde’s target. After the horde’s turn, a summary shows what scored on each side and what carries into the next possession; Menu → Summary → Detailed gives a card for each hero’s step and each horde action instead.',
    ],
    [
      'Buffs',
      'Every helper adds its buff to the finisher, wherever it sits in the play: Crit, Pierce, Sure, Split, Guided, or Armor (Provoke’s goes to the hero the horde is aiming at). Each buff counts once. Helpers aim at the finisher’s target unless you aim them elsewhere (🎯 on its chip in the play).',
    ],
    [
      'Order',
      'Enablers run in the order you add them, then the finisher. Order matters against Dodge (the first hit on it misses), so a cheap hit early clears the way. The panel under the moves warns when a defense will spoil your play.',
    ],
    [
      'Scoring',
      'Only finishers score: 2 if the finisher damages a Champion or the boss after their defenses (goblins and skeletons make no bucket). Takedowns add each enemy’s value (its pts). Enablers break defenses and set up takedowns.',
    ],
    [
      'Defenses',
      `Armor: each hit deals less${inParens(encRules('armor'))}. Dodge: the first hit on it each possession misses${inParens(encRules('dodge'))}. ${encRules('defenses').join(' ')}`,
    ],
    [
      'Passes',
      'Armor (Provoke’s goes to the hero the horde is aiming at, and adds to the stop chance), Sure (can’t be evaded or Blocked), Crit (+50% damage), Pierce (ignores Armor), Split (+1 target; on Smite, a second hero healed too), Guided (the finisher ignores Taunt).',
    ],
    ['Takedowns', 'Each enemy shows its point value (pts). Taking it down scores it, and stops it scoring.'],
    [
      'Destroy the horde',
      `Take down every enemy, with none left to arrive, and the game ends there: +${DEFAULT_TUNING.clearBonus} for each possession left (at least +${DEFAULT_TUNING.clearBonus}). The objectives panel says when you're down to the last two.`,
    ],
    ['Touches', 'From each player’s true usage this week (shots, free throws, turnovers and assists). Out of touches, a hero can’t be in a play.'],
    [
      'Defense',
      `Heroes not in the play defend. Each one off the ball adds about 12% to the chance of stopping the horde’s play (more with a better defensive night, up to 60%): a steal or a block. Horde calls shows the chance. Armor on the hero the horde’s play is aimed at adds 5% a point (Provoke puts its Armor +3 there; Screen, Bulwark and Sanctuary give everyone Armor). A stop scores them nothing and gives your next finisher Crit (a fast break). Shorter plays leave more heroes back; an Iso leaves four. ${capFirst(encRules('unstoppable').join(', '))} can’t be stopped.`,
    ],
    [
      'The horde',
      `Its Champions run one called play each turn and score 2 for a finisher that damages a hero (3 on Hard) and 4 for a hero they take down; your defense can stop that play. Its objective can’t be stopped: ${encRules('objective').join(', ')}. If your finisher is evaded, that’s a turnover: the horde scores 2 on the fast break.`,
    ],
    [
      'Statuses',
      'Taunted: attacks the Warrior. Exposed: +3 from every hit this possession (Marked: through the next one too). Disabled: out of the horde’s next play, and loses its Taunt or Dodge. Slowed: loses Dodge, and its next hit deals half.',
    ],
    ...ENCOUNTERS.map((id): [string, string] => [encounterUI(id)!.guide.name, encounterUI(id)!.guide.text]),
    [
      'Your playbook',
      'Four saved plays, set before tip-off. Each encounter starts on plays suggested for it; change one and that encounter keeps your book next time. Suggest plays goes back to the suggested four.',
    ],
    ['Timeouts', 'Two per game. A timeout takes back your last possession.'],
    ['Halftime', 'A box score, the horde’s adjustment, and up to two changes to your playbook. Fallen heroes return.'],
  ];
  return (
    <ModalShell title={tab === 'learn' ? 'How to play' : 'Rules'} onClose={props.onClose}>
      <div className="opt-group" role="tablist" aria-label="Guide">
        {(
          [
            ['learn', 'How to play'],
            ['rules', 'Rules'],
          ] as const
        ).map(([id, label]) => (
          <button key={id} className="opt" role="tab" aria-selected={tab === id} aria-pressed={tab === id} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>
      {tab === 'learn' ? (
        <>
          <div className="learn">
            {LEARN.map(([n, k, v]) => (
              <div className="learn-card" key={k}>
                <span className="learn-n num">{n}</span>
                <div>
                  <strong>{k}</strong>
                  <p className="small">
                    <Rich>{v}</Rich>
                  </p>
                </div>
              </div>
            ))}
          </div>
          <p className="small muted">
            <Rich>{rows.find(([k]) => k === 'Help')![1]}</Rich>
          </p>
          <button className="btn" onClick={() => setTab('rules')}>
            All the rules ▸
          </button>
        </>
      ) : (
        <>
          <div className="list">
            {rows
              .filter(([k]) => !GUIDE_ENCOUNTERS.some(([, name]) => name === k) && k !== 'Help')
              .map(([k, v]) => (
                <div className={`li ${k === props.focus ? 'focus' : ''}`} key={k} data-rule={k} style={{ gridTemplateColumns: '1fr' }}>
                  <strong>{k}</strong>
                  <span className="small">
                    <Rich>{v}</Rich>
                  </span>
                </div>
              ))}
          </div>
          <span className="eyebrow">Encounters</span>
          {[...GUIDE_ENCOUNTERS]
            .sort(([a], [b]) => Number(b === props.encounter) - Number(a === props.encounter))
            .map(([id, name]) => (
              <details
                key={id}
                className={`panel guide-enc ${name === props.focus ? 'focus' : ''}`}
                data-rule={name}
                open={id === props.encounter || name === props.focus}
              >
                <summary>
                  <strong>{name}</strong>
                  {id === props.encounter && <span className="small muted"> · this game</span>}
                </summary>
                <p className="small">
                  <Rich>{rows.find(([k]) => k === name)![1]}</Rich>
                </p>
              </details>
            ))}
        </>
      )}
      <Disclaimer />
    </ModalShell>
  );
}
