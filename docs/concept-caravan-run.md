# The Caravan Run: get the wagon home

A proposed encounter for the game (`prototypes/play-calling/`), from the Dec 6, 2026 brainstorm. **Not built.** The user asked for it as **an entry-level encounter**: the first full encounter a new player meets, with few rules, one clear objective, and a new idea each quarter. All numbers are placeholders for the simulator to tune.

## The story

A merchant has hired the party to escort a wagon of goods along the King's Road to the city. Bandits work the road. Everything serves that picture:

- **The wagon's cargo** is the objective: one bar both sides fight over.
- **Raiders** reach the wagon and plunder it every turn.
- **The road has four legs**, one a quarter, and each brings one new kind of trouble.
- **At halftime the Bandit Lord** holds up the caravan at the pass.
- **At the final buzzer the wagon reaches the city,** and the merchant pays for what's left.

Every RPG has an escort mission, and most start with bandits on the road. The basketball tie is **beating the press**: getting the ball up the floor while the other team tries to take it from you.

## Why it's the entry-level encounter

- **One objective, one bar.** Cargo goes down when the horde plunders and pays the party at the end. No out-of-reach boss, no ward, no meter that fills from both sides.
- **Few new words:** Cargo, Plunder, Delivery. Everything else is the core loop (plays, buckets, takedowns, defense).
- **A teaching ladder, one idea a quarter** (below), so the Guide and the coach can introduce Quick, a fuse and Taunt one at a time.
- **Every plan works on Normal,** and a cold night stays winnable.

Where it fits (open, the user's call): the **first week of the full game**, the default **Quick game**, or a **second Practice game** after the Goblin Skirmish. Its targets sit above the others: the smart bot near **+20 on Normal and +10 on Hard**.

## The cargo

- **The wagon** is on the board as a card with a **Cargo** bar, 60 (`cargo`). It isn't a target: the party can't hit it, and nothing in the party's plays affects it.
- **Plunder** (the clock): at the end of every enemy turn, **each raider standing scores 1 and takes 2 cargo** (`plunderCargo`). It can't be stopped by defense: only by taking raiders down.
- **Delivery** (the payoff): at the final buzzer the merchant pays **1 point per 6 cargo left** (`deliveryPer`, so a full wagon is worth 10) and **gold** for the full cargo left (the Lair's gold tally, so the season has a second source of gold).
- So every raider is worth points twice: 1 a turn to the horde while it stands, and the cargo it would take off the party's delivery.

## The road (a new idea each quarter)

| Quarter | Leg | Arrives | The idea it teaches |
| --- | --- | --- | --- |
| **Q1** | The Forest Road | Raiders and the **Bandit Captain** | The core loop: plays, buckets, takedowns, plunder |
| **Q2** | The Ford | More raiders and the **Crossbowman** (Quick) | Quick: the first hit on it misses, so lead with a cheap hit |
| **Halftime** | The Pass | **The Bandit Lord** and the **Bruiser** (Taunt) | The halftime turn; Taunt |
| **Q3** | The Pass | The **Firebrand** | A fuse: a telegraphed threat offense can cut short |
| **Q4** | The City Gates | The last raiders | Crunch time: clear the wagon for the delivery |

## The cast (box-score roles)

| Role (box score) | The Caravan Run | Its job |
| --- | --- | --- |
| Minions (opposing points) | **Raiders** (9 HP, worth 1) | Reach the wagon and plunder it every turn |
| Top scorer | **Bandit Captain** (Q1) | Leads the horde's called plays: **Ambush** on the hero with the most HP lost (an easy rule to read) |
| Second scorer | **Crossbowman** (Q2, Quick) | The second striker; the first Quick enemy |
| Assists leader | **Firebrand** (Q3) | **Torch** (a fuse): lights a torch, throws it next turn to burn 10 cargo (scoring 5), unless he takes any damage first. Horde calls shows it |
| Leading rebounder | **Bruiser** (halftime, Taunt, Armor 1) | Single-target hits must go to him unless Guided; never joins the called plays, like the Goblin Raid's Brute |
| Best opposing performance | **The Bandit Lord** (halftime) | The boss (below) |

Left out on purpose, for later variants: a steals role (a Cutpurse who runs off with a crate), wolves, a wagon that can be stopped by a barricade.

## Halftime: stand and deliver

- **The Bandit Lord** blocks the pass. While he stands, his **Toll** takes 4 cargo every enemy turn and scores 2 (can't be stopped): the second-half clock.
- **The Lord falls:** his band breaks. No more raiders arrive, and the Captain and Crossbowman flee if still standing (no points for them). The raiders already at the wagon keep plundering until they're taken down, so his fall slows the horde's offense without ending it.
- The Bruiser stays to the end: his Taunt shields the Lord, so the beheading line goes through the Bruiser, or around him with Guide.

## The horde's scoring

| Kind | Sources | The party's answer |
| --- | --- | --- |
| **The clock** (can't be stopped) | Plunder; from halftime the Lord's Toll | Take the raiders down; take the Lord down |
| **Telegraphed** (fully preventable) | The Firebrand's Torch | **Offense:** hit him before he throws |
| **Called plays** | The Captain's Ambush and the Crossbowman's shot | **Defense** (heroes off the ball "ride guard"), as everywhere |

## Three ways to win

| Plan (`BotPath`) | Goes after | Pays in | Risk |
| --- | --- | --- | --- |
| **Guard the cargo** (`guard`) | Raiders first (area damage), the Firebrand on sight | The delivery and gold; little plunder | Fewer buckets on the Champions |
| **Take out the Lord** (`lord`) | The Captain, then the Lord through the Bruiser | Champion takedowns; the band breaks early | The cargo bleeds in the first half |
| **Run and gun** (`gun`) | Buckets on Champions every possession | The most points from offense | A thin delivery |

All three should win on Normal with the suggested book; **Guard the cargo** is the one the scouting report suggests.

## Lessons carried over

- **Every cancellation needs a visible reason.** The Torch, the Toll and the plunder each show in Horde calls with their cargo cost ("Plunder: 4 raiders, −8 cargo, +4").
- **Simple first.** The user's rule ("simpler is better"): if a rule here needs a paragraph in the Guide, cut it.
- **The coach.** If it becomes a Practice game, its dice are fixed (as `PRACTICE_SALT` is for the Goblin Skirmish) and its tips go in the Practice coach text doc first, never in code.

## Simulator and bots

- Bot paths for the three plans. A new report: cargo delivered and gold per plan.
- Targets above the others (about +20 / +10), 20–45% close games on Hard, and a cold-Wizard night that still wins on Normal.
- Check the delivery is worth chasing: if Guard the cargo doesn't beat Run and gun on some rosters, raise `deliveryPer`'s value.

## Tuning knobs (new, placeholders)

`cargo` (60), `plunderPoints` (1), `plunderCargo` (2), `deliveryPer` (6), `torchCargo` (10), `torchPoints` (5), `tollCargo` (4), `tollPoints` (2), `raidersPerQ`, `bruiserArmor` (1), `hardPlunder` (+1 point a turn per 3 raiders).

## Open questions

1. **Where it lives:** the first week of the full game, the Quick game's default, or a second Practice game? Or replace the Goblin Skirmish (Practice), which today is a trimmed Goblin Raid?
2. **Should the wagon move?** A progress track (one leg a quarter) is flavor today. A barricade that stops the wagon until it's broken would add a Break objective; keep it for a harder variant.
3. **Gold:** the delivery pays gold, like the Lair's chests. That's the second gold source; worth deciding what gold buys before both ship.

## Teaching material to update when it's built

The title screen's encounter tiles and the Quick game picker, the Guide (a Caravan Run section), term pop-ups (Cargo, Plunder, Delivery, Toll, Torch), the scouting report, the Encounter screen card, the Powers List doc, and the Practice coach text doc if it becomes a Practice game.
