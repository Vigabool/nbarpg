# The Stolen Relic: a second ball

A proposed encounter for the game (`prototypes/play-calling/`), from the Dec 6, 2026 brainstorm. **Not built.** It builds the **Carry** objective type, parked in [`concept-play-calling.md`](concept-play-calling.md): an item passed along a play like an enabler and turned in with a finisher. It's literally **a second ball**: possession, turnovers, steals and scoring trips. All numbers are placeholders for the simulator to tune.

## The story

The Serpent Cult has stolen the Sunstone and set it on the altar of their sunken temple. The party has to take it and carry it out through the temple door; the cult wants it back in the Serpent's Maw. Neither side can hold it for long: the temple's curse pulls it back to the altar every time it's delivered. Everything serves that picture:

- **The Sunstone** is a ball both sides carry. Each delivery scores.
- **The bearer** is whoever holds it, and the horde hunts them.
- **Steals knock it loose,** and the loose stone goes to whoever picks it up first.
- **From halftime the temple collapses,** and the falling stone finds the bearer: the relic becomes a hot potato.

Its roots are capture the flag, Indiana Jones' idol and boulder, and every temple escape.

## The Sunstone

- **It starts on the altar,** guarded by two cultists. A finisher on the altar with no guard standing **takes** it (the finisher becomes the bearer). As with the Lair's chests, a finisher on a guarded altar is a turnover.
- **The bearer** is marked on the hero bar (☀️). The bearer can still play and defend.
- **Passing:** in a play, the stone moves along the play to the finisher, as a buff does. Any play that includes the bearer ends with the finisher holding it.
- **Delivering:** a finisher may **Deliver** instead of hitting: it targets the temple door, deals no damage and scores **5** (`deliverPoints`). The finisher must hold the stone by then (the bearer, or anyone in a play with the bearer).
- **The door is guarded:** while the Serpent Guard (below) stands, a Deliver needs a **Guided** finisher (Guide, or any Guided buff) or it's turned over. The builder says so before the play runs.
- **After a delivery** the curse pulls the stone back to the altar, and two new cultists come to guard it. Then it starts again: take, carry, deliver.

## Loose stone

- **The horde strips it:** when a horde called play's strike lands on the bearer, the stone is knocked **loose** (on the floor). A stop keeps it safe: defense is ball security.
- **Picking it up:** the party picks up a loose stone with the first hero in its next play. The horde picks it up at the end of its turn if 2 or more cultists stand; one of them becomes the **horde's bearer**.
- **The horde's run:** the horde's bearer carries it to the Serpent's Maw over two enemy turns (a fuse, shown in Horde calls), scoring **5** on arrival. Take the carrier down first and the stone drops loose again.

## The clock

- **The Serpent's hunger** (can't be stopped): every enemy turn the party **doesn't** hold the stone, the horde scores 2. Holding it stops the clock: possession matters.
- So the party has a real choice: deliver (5 points, but the stone returns to the guarded altar and the clock runs until it's taken again), or **keep it** (no clock, but the bearer is hunted).

## The cast (box-score roles)

| Role (box score) | The Temple | Its job |
| --- | --- | --- |
| Minions (opposing points) | **Cultists** (9 HP, worth 1) | Guard the altar; pick up a loose stone; carry it to the Maw |
| Top scorer | **Serpent Priest** | Leads the horde's called plays: **Hunt the Bearer** (the strike goes at the bearer whenever the party holds the stone) |
| Second scorer | **Serpent Archer** (Q2) | The second striker |
| Assists leader | **Charmer** | The setup step: **Hypnosis** Exposes the target |
| Steals leader | **Viper Thief** (Quick) | **Strip:** in the called plays, its strike knocks the stone loose from the bearer even if the play's last strike misses |
| Leading rebounder | **Serpent Guard** | Stands at the door: Deliver needs Guided while it stands. Armor 2; never joins the plays |
| Best opposing performance | **The Serpent Avatar** (halftime) | The boss (below) |

## Halftime: the temple collapses

- **Falling stone** (can't be stopped): every enemy turn from Q3, a block falls on the bearer for half a Champion's hit (Armor counts). The relic is a hot potato: pass it to the Warrior, or deliver it fast.
- **The Serpent Avatar** (the boss) rises from the Maw. Its called plays always hunt the bearer, and a horde delivery while it stands scores 8.
- Taking the Avatar down stops the falling stone and the 8-point deliveries; the cult keeps carrying.

## Three ways to win

| Plan (`BotPath`) | Goes after | Pays in | Risk |
| --- | --- | --- | --- |
| **Run the relic** (`relic`) | The altar guards, then deliveries with a Guided finisher | 5 a trip, two or three trips a game | The clock runs between trips |
| **Keep it** (`keep`) | Take the stone and never deliver; buckets and takedowns while the clock is stopped | No hunger points; steady offense | The bearer is hunted; from Q3 the falling stone |
| **Fight the cult** (`cult`) | Cultists and Champions, ignoring the stone | Takedowns; no cultists left to carry it | The hunger scores 2 a turn all game |

## Lessons carried over

- **Every cancellation needs a visible reason.** A turned-over Deliver, a strip and a horde pickup each get a line in the builder or Horde calls.
- **Offense is the fun part; defense stays simple.** Ball security is the existing stop roll, nothing new.
- **The bots need the stone in `project()`:** who holds it, who will strip it, and the hunger.

## Tuning knobs (new, placeholders)

`altarGuards` (2), `deliverPoints` (5), `hordeDeliver` (5), `avatarDeliver` (8), `hungerPoints` (2), `carryTurns` (2), `pickupCultists` (2), `fallingStone` (0.5), `doorGuided` (1).

## Open questions

1. Should passing the stone cost anything (a touch)? No, to start: it rides the play.
2. Can a hero Deliver without a play (a lone finisher)? Yes: a play can be just a finisher.
3. A **Snake Swarm** that slows the bearer (they can't pass the stone next possession) is a candidate for a harder variant.

## Teaching material to update when it's built

The title screen's encounter tiles, the Guide (a Stolen Relic section and a Carry entry), term pop-ups (Sunstone, Bearer, Deliver, Loose, Strip, Hunger, Falling stone), the scouting report, the Encounter screen card, the Powers List doc.
