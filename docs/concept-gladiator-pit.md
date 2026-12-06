# The Gladiator Pit: win the crowd

A proposed encounter for the game (`prototypes/play-calling/`), from the Dec 6, 2026 brainstorm. **Not built.** The basketball tie is **the road game**: a hostile crowd, momentum, highlight plays that swing the building. All numbers are placeholders for the simulator to tune.

## The story

The party has been thrown into the Emperor's arena to fight his gladiators. The crowd decides who lives, and the crowd loves the house's champions. Win the crowd and they throw you weapons; lose it and the beast gates open. Everything serves that picture:

- **The Crowd** is a needle between the horde and the party. It starts on the horde's side: you're the away team.
- **Highlights** swing the crowd: big takedowns, crits, full plays, key stops.
- **The crowd pays whoever it favors,** every turn.
- **A crowd on your side throws weapons** into the pit; a crowd against you opens the beast gates.
- **At halftime the Emperor** issues a decree that changes one rule.

Its roots are the Colosseum, Final Fantasy's arena battles, Gladiator and Conan.

## The Crowd (the clock)

- **The needle** runs from −10 (the horde's) to +10 (the party's). It starts at −3 (`crowdStart`).
- **The home crowd:** at the end of every enemy turn the needle drifts 1 toward the horde (can't be stopped).
- **The crowd pays:** at the end of each enemy turn, the side the needle favors scores **1 per 3** of the needle (so −6 pays the horde 2). It's the clock, and the party can turn it into its own.
- **What swings it toward the party:** a Champion takedown +2, a takedown with a Crit +1 more, a play with three enablers +1, a stop on defense +1. **Toward the horde:** a hero taken down −3, a turnover −1, a horde called play that lands −1.
- The builder shows a play's swing before it runs ("Crowd +3: a Crit takedown"), and the needle's card lists the last turn's swings.

## What the crowd does

- **Favor +5 or more: weapons rain.** At the end of each enemy turn the crowd throws one **weapon** into the pit (a loose item on the board). The first hero in the party's next play who's in range picks it up: a **trident** (the finisher Pierces), a **net** (Disables the target), a **gladius** (+4 damage). One use each. This uses the parked **Loose ball** type.
- **Favor −5 or worse: the beast gates open.** At the end of each enemy turn a **beast** comes in (a lion or a hound, 12 HP, worth 2) and joins the horde's next play as an extra striker.

## The cast (box-score roles)

| Role (box score) | The Arena | Its job |
| --- | --- | --- |
| Minions (opposing points) | **Arena hounds and novices** (9 HP, worth 1) | Bodies in the pit; while 4 or more stand, the drift is 2 a turn instead of 1 (the crowd cheers the house) |
| Top scorer | **The Murmillo** | Leads the horde's called plays (**Shield Bash** on the hero who swung the crowd most) |
| Second scorer | **The Retiarius** (Q2, Quick) | **Net:** the netted hero can only defend next possession (shown on their chip) |
| Assists leader | **The Lanista** (the arena master) | The setup step: **Play to the Crowd**, +2 to the strike and the crowd −1 if it lands |
| Steals leader | **The Dimachaerus** (twin blades, Quick) | Strikes the hero holding a thrown weapon, and takes the weapon if it lands |
| Leading rebounder | **The Arena Beast** (a manticore, halftime) | Taunt, Armor 1; never joins the plays |
| Best opposing performance | **The Undefeated** (halftime) | The boss: the Emperor's champion |

## Halftime: the Emperor's decree

- **The Undefeated** (the boss) and the **Arena Beast** enter. The Undefeated's takedown swings the crowd +5 and is worth 8.
- **The decree:** one rule change, drawn by the game's seeded dice and shown on the halftime screen for the second half:
  - **No Mercy:** every takedown, either side, scores double.
  - **Release the Beasts:** the beast gates open at −3 instead of −5.
  - **The People's Choice:** the crowd pays 1 per 2 instead of 1 per 3.
- The decree is shown before the halftime playbook changes, so the player can adjust to it.

## The horde's scoring

| Kind | Sources | The party's answer |
| --- | --- | --- |
| **The clock** (can't be stopped) | The crowd's pay while it favors the horde; the drift | Highlights; flip the needle and the clock pays you |
| **Telegraphed** | The beast gates (shown when the needle nears −5) | Swing the crowd back before the gate opens |
| **Called plays** | The gladiators' plays, beasts | **Defense** (and every stop swings the crowd) |

## Three ways to win

| Plan (`BotPath`) | Goes after | Pays in | Risk |
| --- | --- | --- | --- |
| **Win the crowd** (`crowd`) | Champion takedowns with Crit, full plays | The crowd's pay, weapons | Big plays cost touches; a hero down swings it back hard |
| **Beat the champion** (`champ`) | The gladiators in order, then the Undefeated | Champion takedowns and the boss | The crowd pays the horde in the first half |
| **Grind** (`grind`) | Steady buckets and stops, ignoring the needle | Points from offense | The crowd's pay and the beasts add up |

## Lessons carried over

- **Every cancellation needs a visible reason.** The Net's lockout, a stolen weapon and the beast gate each show before they happen.
- **"Obscure rules get cut."** The crowd's swings must be few and listed; if players can't predict the needle, cut sources until they can.
- **A close game is the fantasy.** The crowd is a momentum system: watch that it doesn't snowball (a team ahead keeps getting richer). The drift toward the horde is the brake.

## Tuning knobs (new, placeholders)

`crowdStart` (−3), `crowdDrift` (1), `crowdDriftMob` (2 at 4+ minions), `crowdPayPer` (3), `weaponAt` (5), `beastAt` (−5), `beastHp` (12), `beastPoints` (2), the swings (`swingTakedown` 2, `swingCrit` 1, `swingFullPlay` 1, `swingStop` 1, `swingHeroDown` −3, `swingTurnover` −1, `swingLanded` −1), `undefeatedSwing` (5).

## Open questions

1. Is the decree's randomness fun or unfair? An alternative: the player chooses one of two at halftime.
2. Should the crowd's favor also affect the stop chance (a home crowd on defense)? One more rule; off to start.
3. The Net and the Dread Gaze (the Coven) are the same lockout idea; if both are built, make them one term.

## Teaching material to update when it's built

The title screen's encounter tiles, the Guide (an Arena section), term pop-ups (the Crowd, Drift, Swing, Weapons, the beast gate, the decree), the scouting report, the Encounter screen card, the Powers List doc.
