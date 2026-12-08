# The Caravan Run: get the wagon to the city

A proposed encounter for the game (`prototypes/play-calling/`). **Not built.** It's **the first encounter a new player meets after Practice** (the Goblin Skirmish): few rules, one clear objective that pays the party, and one new idea a quarter. First written Dec 6, 2026; rewritten Dec 8 around the user's picks: **the rolling wagon** (a progress track the party fills) and **the Ogre at the Ford** (a halftime boss who blocks the road instead of commanding the horde). All numbers are placeholders for the simulator to tune.

## The story

A merchant has hired the party to get a wagon along the King's Road to the city. Bandits work the road, and at the Ford an Ogre holds the bridge. Everything serves that picture:

- **The wagon rolls when the road is clear.** Clear the raiders and it moves a mile; leave them standing and it's stuck.
- **Raiders in the road** hold the wagon up and score for every turn they do.
- **The road has four legs**, one a quarter, and each brings one new kind of trouble.
- **At halftime the wagon reaches the Ford,** and the Ogre won't let it cross.
- **Reach the city** before the buzzer for the merchant's bonus.

The basketball tie is **beating the press**: getting the ball up the floor while the other team stands in the way.

## Why it's the second game

Practice already teaches plays, building a play, Dodge (the Sharpshooter), timed threats (the Sapper's charge, the Earthquake), a clock defense can't stop (the ram), an out-of-reach boss, the party's own Taunt (Lockdown) and the fast break. The Caravan Run reuses those without the coach and adds what Practice doesn't have:

- **An objective that pays the party.** The Raid's gate and the Crypt's ritual only count against you; the wagon's miles count for you. It's the gate turned around: the party fills the bar.
- **Waves:** new enemies arrive at the start of each leg.
- **An enemy Taunt** (the Bruiser). Practice only shows the party's.
- **A halftime boss who is an obstacle, not a commander.** The Goblin Chieftain holds his army together and his fall routs it; the Ogre commands nobody, and his fall opens the road.

New words: **Miles**, **Stalled**, **the Ford**. Everything else is the core loop.

## The wagon

- **The wagon** is the objective panel (like the Lair's sleep meter), not an enemy card: nothing targets it and nothing in the party's plays hits it. It shows the miles rolled and the road ahead: Forest Road, the Ridge, the Ford, City Gates.
- **The wagon rolls** right after the party's play: if no raider stands in the road (and the Ogre isn't holding the bridge), it moves **1 mile and the party scores 2** (`mileSpeed` 1, `milePoints` 2). The payoff lands on the play that earned it, so the summary can say "the road is clear: the wagon rolls, +2".
- **Only raiders block the road** (and the Ogre from halftime). Champions don't: a Captain or a Bruiser left standing still runs plays, but the wagon rolls past him.
- **Stalled** (the clock): at the end of every enemy turn, **each raider in the road scores 1** (`stallPoints`). Defense can't stop it, only takedowns.
- **The city** is at **mile 8** (`cityMiles`), about the most a good game reaches by P11–P12, with the Ford holding it up for a possession or two. Reaching it scores **+6** (`arrivalBonus`). After that the wagon is inside the walls: raiders no longer stall, and the horde scores only from called plays.
- **A wagon short of the city** keeps its miles' points; there is no delivery count at the buzzer. Every mile is scored when it's rolled.

## The road (a new idea each quarter)

| Leg | Possessions | Arrives | The idea it teaches |
| --- | --- | --- | --- |
| **Forest Road** | Q1 (P1–P3) | 4 raiders and the **Bandit Captain** | **The objective you fill:** clear the road and the wagon rolls; leave raiders and they score |
| **The Ridge** | Q2 (P4–P6) | 3 raiders and the **Bruiser** (Taunt, Armor 1) | **Waves**, and an **enemy Taunt**: single-target hits go to the Bruiser unless Guided, so clear the road with area moves or go through him |
| **The Ford** | Halftime (P7) | **The Ogre** and 2 raiders | **A boss in the way:** the wagon can't cross while he stands |
| **The Ford** | Q3 (P7–P9) | The **Firebrand** | Nothing new: a timed threat, as a review |
| **City Gates** | Q4 (P10–P12) | 4 raiders and the **Crossbowman** (Dodge) | Nothing new: a last push to the city, with a Dodge to review |

Q3 and Q4 add no new rule on purpose: a new player gets the second half to use what they've learned.

## The cast (box-score roles)

| Role (box score) | The Caravan Run | Its job |
| --- | --- | --- |
| Minions (opposing points) | **Raiders** (9 HP, worth 1) | Stand in the road: the wagon stalls and they score |
| Top scorer | **Bandit Captain** (Q1) | Leads the horde's called plays: **Ambush**, a strike on the hero with the most HP lost. Every other enemy turn he **whistles up 1 raider** (`whistle`) while he stands, so taking him down keeps the road clearer. His fall routs nobody |
| Rebounder | **Bruiser** (Q2, Taunt, Armor 1) | Single-target hits must go to him unless Guided; wider ones must include him. Never joins the called plays (like the Raid's Brute) |
| Best opposing performance | **The Ogre** (halftime) | The boss (below) |
| Assists leader | **Firebrand** (Q3) | **Torch** (a timed threat): lights a torch, and next turn throws it at the wagon, **rolling it back 1 mile and scoring 3**, unless he takes any damage first. Horde calls shows it a turn ahead |
| Second scorer | **Crossbowman** (Q4, Dodge) | The second striker in the called plays; the first hit on him misses, so lead with a cheap one |

Left out on purpose, for later variants: a thief who carries off cargo, wolves, a barricade the party has to break, a merchant with HP to protect.

## Halftime: the Ogre at the Ford

- **The Ogre steps onto the bridge** at halftime with 2 raiders. While he stands, **the wagon can't roll** even on a clear road, and he **scores 2 a turn** for holding the bridge (`fordPoints`; can't be stopped). That's the second-half clock.
- **He's in reach from the moment he arrives.** No out-of-reach rule and no Taunt: the decision is when to spend the possessions to take him down, not how to get at him.
- **He leads the horde's called plays** from halftime with **Club** (a strike on the hero with the most HP lost), so defense keeps a job in the second half (the Lair's lesson: a boss who doesn't call plays leaves the second half empty).
- **His fall opens the road.** The wagon can roll again from the next play, and that's all: the raiders, the Firebrand and the Crossbowman keep coming and keep playing. No rout, no fleeing, no change to anyone else.
- **His takedown is worth the boss's points**, as in every encounter.

## The horde's scoring

| Kind | Sources | The party's answer |
| --- | --- | --- |
| **The clock** (can't be stopped) | Stalled raiders; from halftime the Ogre holding the bridge | Take the raiders down; take the Ogre down |
| **Telegraphed** (fully preventable) | The Firebrand's Torch | **Offense:** hit him before he throws |
| **Called plays** | Ambush, the Ogre's Club, the Crossbowman's shot | **Defense** (heroes off the ball), as everywhere |

And the party's: buckets and takedowns as everywhere, plus **2 a mile** and **+6 for reaching the city**.

## Three ways to win

| Plan (`BotPath`) | Goes after | Pays in | Risk |
| --- | --- | --- | --- |
| **Clear the road** (`road`, suggested) | Raiders first with area moves, the Firebrand on sight, the Ogre when the road behind him is clear | Miles and the arrival bonus; little stalling | Fewer buckets on the Champions; the Captain keeps whistling |
| **Break the Ford** (`ford`) | Saves touches for halftime, then the Ogre at once (P7–P8) | A second half of rolling, and the boss's points | The first half stalls more |
| **Run and gun** (`gun`) | Buckets on Champions every possession; the Captain first, which slows the whistle | The most points from offense | Few miles; the wagon may never reach the city |

All three should win on Normal with the suggested book; Clear the road is the one the scouting report suggests.

## Hard

The same rules, two numbers up (for "What Hard changes"): **stalled raiders score +1 for every 3** (`hardStall`), and **the Ogre holds the bridge for 3** (`hardFord`). No extra enemies and no new rule.

## Lessons carried over

- **Every cancellation needs a visible reason.** "Stalled: 3 raiders in the road, +3" and "The Ogre holds the bridge: the wagon can't roll, +2" go in Horde calls and the summary; the builder's preview says whether the play clears the road ("clears the road: the wagon rolls, +2").
- **Simple first** (the user's rule: "simpler is better"). If a rule here needs a paragraph in the Guide, cut it.
- **Don't fix difficulty with enemy HP.** The levers are the miles' value, the stall and the Ogre's hold.
- **More difficulty must leave an average night recoverable.** A cold Wizard (the Spacing hero, and the road's best clearer) must still win on Normal.

## Simulator and bots

- Bot paths for the three plans, and the miles counted in the bots' one-turn view (`project`): a play that clears the road is worth its 2 points now plus a share of the arrival bonus.
- A new report: miles reached, the city reached (how often and on which possession), the Ogre's fall (which possession), torches thrown, and stall points per game.
- **Targets: above the full encounters, below Practice.** Practice is +33 on Normal; the Lair sits on the +16 / +6 targets. Aim for about **+25 on Normal and +12 on Hard** on the suggested book (re-read against where the other encounters are when it's tuned), 20–45% close games on Hard, and a cold-Wizard night that wins on Normal.
- **Check the city is worth chasing:** if Run and gun beats Clear the road on most rosters, raise `milePoints` or `arrivalBonus`. If good play reaches the city before P10, move `cityMiles` up: an early arrival leaves the end of the game with nothing on the board but called plays.

## Tuning knobs (new, placeholders)

All in the encounter's own settings group (`tuning.caravan`, see "Refactor work this lands with"): `mileSpeed` (1), `milePoints` (2), `cityMiles` (8), `arrivalBonus` (6), `stallPoints` (1), `hardStall` (+1 per 3 raiders), `fordPoints` (2), `hardFord` (3), `whistle` (1 raider every 2 turns), `raidersPerLeg` (4 / 3 / 2 / 4), `raiderHp` (9), `bruiserArmor` (1), `torchBack` (1 mile), `torchPoints` (3).

## Refactor work this lands with

From the Action Items doc's first two sections, which wait on the next new encounter:

| Item | In the Caravan Run |
| --- | --- |
| **Step 3: waves and arrivals** (`quarters`, `bossQuarter`, `beforeArrivals`, `addEnemies`) | Each leg is a wave and the Ogre a halftime arrival: the fourth encounter to use them, so pull them out into a shared piece. |
| **Step 3: fuses and countdowns** | The Torch is a fourth timed threat (the Raid's charges and Earthquake, the Lair's chant and lunge): pull out a shared one, with its Horde calls row and summary box. |
| **Step 3: the horde's step kinds** (a `switch` in the engine's called play) | Not needed: Ambush, Club and the Crossbowman's shot are plain strikes, and the Captain's whistle is a turn hook like the Chieftain's Rally. Leave it until an encounter needs a step kind of its own. |
| **Step 4e: its own tuning group and enemy types** | `tuning.caravan.*`, and its own kinds (raider, captain, bruiser, ogre, firebrand, crossbowman) rather than renamed goblins. Avoid "toll" in its words: the Raid's Troll already has one. |
| **`isObject` is a list of kinds** (`engine/queries.ts`) | Not needed as designed: the wagon is a panel, not an enemy card. Do it first if a variant adds a barricade or any other object on the board. |

## As built (first draft, Dec 8, branch `claude/epic-galileo-c43aee`)

The draft is in `prototypes/play-calling/src/encounters/caravan-run/`. Its preview build is https://claude.ai/artifact/6P98FSmFKmHcraC3Q58fyx (a separate artifact; the game's isn't republished from the branch). Where it differs from the design above:

- **Raiders step in every turn instead of coming in waves.** With waves at the quarter starts, one Fireball cleared each wave before it ever scored: the first run ended 85–12 (+66 Normal on the built rosters). Now 3 stand in the road at tip-off, and every enemy turn **2, 2, 2, 2** more step in on the four legs (`wagonStepQ1`–`Q4`), plus one at the Captain's whistle every other turn. They step in **before** the stall, so they score at once; to roll the wagon you clear them on your next play.
- **The road holds at most 4 raiders** (`wagonRoadCap`). Without the cap, raiders a hero couldn't clear piled up and the stall grew every turn, so a cold Wizard was 42 points worse (−12 Normal, −34 Hard). The cap is the Goblin Raid's ram-crew cap in another form.
- **The city is at mile 7** (`wagonCity`): at 8 the smart bot reached it in 4 of 32 games, at 6 in 22 (by P6, and then nothing stalls). At 7: the smart bot reaches it in 6 of 32 games at about P11, the player bot in 24 of 32 at about P11.
- **The Ogre's hold scores 5 a turn** (6 on Hard), up from 2 / 3. The bots take him down in every game, after 2–3 turns.
- **The Axe Thrower** (cutthroat kind, the steals leader) is there from tip-off with the Captain: a plain striker, so the Captain's fall on P2 doesn't leave the first half without a called play (the first playtest's free window). Every role Champion plays every week, so the steals leader needed a part anyway; the first draft had him as a Q2 Cutpurse.
- **One called play, Ambush,** led by the Captain (Command, then a strike by the Ogre, the Crossbowman, the Axe Thrower or the Captain). The Ogre's Club isn't a separate play.
- **The wagon rolls at the start of the horde's turn** (the `turnStart` hook), and your play's projection and summary count it as yours (`EncounterUI.playPoints`; the summary's "You" column now lists any of your points that land in the horde's turn).
- **Settings** are the encounter's own group, flat keys starting with `wagon` (`encounters/caravan-run/tuning.ts`, merged into `Tuning` through `encounters/tuning.ts`; `TUNING_VERSION` 30).
- **Refactor items done here:** a shared `countdown()` (the Raid's Sapper charges and Earthquake, the Lair's chant, vents and snares, the Caravan's Torch and whistle) and `defaultWaves()`; the encounter's own settings group and enemy kind (`fordOgre`). `isObject` wasn't needed.

**The first playtest** (Dec 8, Hard, the first draft) won 92–46: the Captain fell on P2 and he was Q1's only striker, so the horde scored 9 in the first half; and every raider cleared paid +1 for its takedown and +2 for the roll, against the 1 it stalled. Raiders stay worth 1 (as in every encounter; the user's call); the fix was the Axe Thrower in Q1, 2 raiders a turn in Q1 (was 1), and the Ogre's hold at 5 / 6 (was 4 / 5). Measured and not taken: stall 2 a raider (smart +0.5 / −10.5, cold Wizard −35 / −50), 2–3 raiders a turn with the road holding 5 or 6 (+17 to +13 / −4 to −11; cold Wizard −16 to −24 on Normal), raider takedowns worth 0 (rejected: minions score 1 everywhere).

**Numbers after the playtest** (smart bot, suggested book, 32 built rosters × 4 seeds), Normal / Hard: **+27.1 ±0.6 / +12.1 ±0.5**, close games 19%; player bot +42.2 / +26.0; cold Wizard −5.1 / −22.2 (the Goblin Raid's is −14 / −22). Before (the first draft): **+30.0 ±0.6 / +15.9 ±1.5**, close games 11%. By path: Clear the road +32.1 / +19.1, Break the Ford +41.0 / +33.9, Run and gun +26.3 / +11.8. Cold Wizard +7.4 / −7.4. Player bot +45.7 / +34.5. For comparison on the same footing: Goblin Raid +16.0 / +9.7, Crypt +30.9 / +16.4, Dragon's Lair +16.7 / +3.6. In a typical game the horde scores about 29 from the stall, 12 from the Ford and 0 from the Torch (the bots hit the Firebrand the possession he arrives, so he never throws).

## Open questions

1. **Where it goes on the title screen.** Recommended: after a player's first Practice game, the Quick game defaults to the Caravan Run, and Practice's final screen points to it before Build your roster. Also the full game's first week?
2. **The arrival.** After the city the wagon is safe and only called plays score for the horde. If that leaves Q4 empty, either raise `cityMiles`, or keep the raiders scoring at the gates.
3. **The game's length.** It's 12 possessions (hardcoded). A shorter first game would suit a second-game encounter; worth it only if testers stall.
4. **The Torch's target.** Rolling the wagon back is the clearest picture; scoring alone (no roll-back) is simpler. Decide in the first playtest.

## Considered and not picked (Dec 8)

- **Bosses:** a Bandit Lord whose fall scatters his band (too close to the Goblin Chieftain's rout); a Highwayman Queen who steals into her saddlebag and spills it back when she falls (the pick if the objective were cargo); pay-or-fight at halftime (needs a halftime choice screen); a pursuer who can't be killed, only driven back (too close to the Lair's meter); the merchant's sellsword turning on the party (needs an ally on the party's side; a good twist for a later encounter).
- **Objectives:** crates of cargo plundered by raiders and paid out at a delivery (the Raid's gate in reverse, with two rates to track); a refugee column with snatchers who escape the turn after they grab someone (several countdowns at once); a merchant with HP the horde can target (the engine has no allies; one bad roll feels like a loss); a three-wagon convoy (too much to track for a first game); cargo the party can spend mid-game (overlaps the open question of what gold buys).

## Teaching material to update when it's built

The title screen's encounter tiles and the Quick game picker, the Guide (a Caravan Run entry), term pop-ups (Miles, Stalled, the Ford, Torch), first-sight cards (the wagon rolls, stalled, the Ogre at the Ford, the Torch, the city), the scouting report, the Encounter screen's setup card, the objective panel and the ? help, the encounter's tag words (the recap, the Defense page and the compact summary), the Powers List doc, and Practice's final screen if it points here.
