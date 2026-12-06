/** The Goblin Raid on screen: the gate's objectives, the scouting report, the ? help and "How the horde scores". */
import { onField, type Game, type Tuning } from '../../engine';
import { Rich } from '../../terms';
import { DestroyLine } from '../../blocks';
import type { EncounterUI } from '../ui';
import { charges, siegeOn, troll } from './rules';

function SiegeLine(props: { game: Game }) {
  const g = props.game;
  const chief = onField(g).find((e) => e.kind === 'chieftain');
  const tr = troll(g);
  const out: string[] = [];
  if (siegeOn(g)) {
    const live = charges(g);
    if (live.length) out.push(`💣 ${live.length === 1 ? 'A charge blows' : `${live.length} charges blow`} next turn`);
    const planting = onField(g).filter((e) => e.sapper && (e.fuse ?? 1) <= 1).length;
    if (planting) out.push(`🧨 ${planting === 1 ? 'A Sapper plants' : `${planting} Sappers plant`} this turn`);
    const sh = onField(g).find((e) => e.kind === 'shaman' && e.fuse !== undefined);
    if (sh) out.push(sh.fuse === 1 ? '🌋 Earthquake next turn' : '🌋 Shaman charging');
  }
  const coming = g.enemies.filter((e) => e.kind === 'wolf' && !e.arrived && e.hp > 0).length;
  if (coming) out.push(`🐺 ${coming} Wolf Riders at halftime`);
  if (g.siege?.routed) out.push(tr?.berserk ? '🏳 Routed · 🧌 the Troll is berserk' : '🏳 The army routed ✓');
  else if (chief) out.push(`👑 Chieftain ${chief.aloof ? 'out of reach' : `${chief.hp} HP`}${tr ? ' · 🧌 Troll guards him' : ' · unguarded'}`);
  return (
    <>
      {out.map((t) => (
        <span key={t}>
          <Rich>{t}</Rich>
        </span>
      ))}
    </>
  );
}

function RaidObjectives(props: { game: Game }) {
  const g = props.game;
  return (
    <div className="panel objectives">
      <div className="gate">
        <span title="The city gate">🚪 Gate</span>
        <div className={`bar gate`} role="meter" aria-valuenow={g.gate.hp} aria-valuemin={0} aria-valuemax={g.gate.max} aria-label="Gate HP">
          <i style={{ width: `${(g.gate.hp / g.gate.max) * 100}%` }} />
        </div>
        <span className="num small">{g.gate.breached ? 'Broken: pillage!' : `${g.gate.hp}/${g.gate.max}`}</span>
      </div>
      <div className="objline">
        <SiegeLine game={g} />
        <DestroyLine game={g} />
      </div>
    </div>
  );
}

/** The plan screen's scouting report. Keep it in step with the rules. */
function raidScouting(g: Game, practice?: boolean): [string, string][] {
  const t = g.tuning;
  return [
    [
      'How they score',
      `${practice ? 'The ram, a Sapper’s charge' : 'The ram, the Sappers’ charges'} and the Shaman’s Earthquake batter the gate: 1 point for every ${t.ramPer} damage, +${t.breachBonus} if it falls, then the goblins pillage. Their Champions run a called play too: ${g.difficulty === 'hard' && t.hardHitPoints ? t.hardHitPoints : t.hordeHitPoints} for a hit on a hero, 4 for a takedown.`,
    ],
    [
      'How you stop it',
      'Defense (heroes not in your play, and Armor on the hero it’s aimed at) can stop the called play, but only your offense stops the siege: knock goblins off the ram, take down the Sapper or hit its charge, and hit the Shaman when it’s about to strike. Take the Chieftain down and the army routs.',
    ],
    [
      'Watch for',
      practice
        ? 'The Sharpshooter has Dodge: the first hit on it each possession misses, so lead with Spacing. The Chieftain is out of reach until the horde calls him as its finisher; a card says what to do when he steps in.'
        : 'The Chieftain stays out of reach until the horde calls him: clear the Hexer, the Sharpshooter and the Q2 Bugbear Brute first. The Troll hits back every finisher on the Chieftain or itself. Wolf Riders ride in at halftime, and in the second half the horde hunts your top scorer.',
    ],
  ];
}

/** "How the horde scores": the siege's rows. */
function raidScoringRules(tuning: Tuning): [string, string][] {
  return [
    [
      `+1 for every ${tuning.ramPer} gate damage`,
      `Three things hit the gate, and your defense stops none of them: the ram every turn (each goblin pushing adds a quarter of its hit), a Sapper’s charge the turn after it’s planted, and the Shaman’s Earthquake every ${tuning.boltCharge} turns. Kill a Sapper or defuse its charge; hit the Shaman for 6 or more when it’s about to strike.`,
    ],
    [`+${tuning.breachBonus} when the gate falls`, 'Then the goblins pour into the town. The game goes on: the fight moves into the streets.'],
    [
      `+1 per goblin, pillaging${tuning.pillageCap ? ` (at most ${tuning.pillageCap} a turn)` : ''}`,
      'After the gate falls, every goblin on the field scores 1 each turn.',
    ],
    ['The Troll’s toll', 'Every finisher that damages the Chieftain or the Troll is hit back once by the Troll: a hit on a hero, and it can take one down.'],
    [
      'The berserk Troll',
      'If the Chieftain falls while the Troll stands, the army routs (the siege stops) but the Troll Rampages every turn, ignoring Armor, until it falls.',
    ],
    ...(tuning.wolfRiders
      ? [
          [
            `Wolf Riders: +1 per ${tuning.ramPer} gate damage, then +${tuning.wolfRaid} each a turn`,
            `${tuning.wolfRiders} Wolf Riders ride in at halftime, even after a rout. Each torches the gate for ${tuning.wolfGate} a turn; once the gate falls or the army routs, each raids the town for ${tuning.wolfRaid} a turn until it falls.`,
          ],
        ]
      : []),
  ] as [string, string][];
}

export const raidUI: EncounterUI = {
  scouting: raidScouting,
  Objectives: RaidObjectives,
  help: {
    label: 'The gate',
    text: 'The horde’s objective: battering the gate scores every turn, and your defense can’t stop it. Your offense can: knock goblins off the ram, kill the Sapper or hit its charge, and hit the Shaman when it’s about to strike.',
  },
  turnoverRule: 'When your finisher is evaded (the Sharpshooter has Dodge), the horde scores on the fast break.',
  scoringRules: raidScoringRules,
};
