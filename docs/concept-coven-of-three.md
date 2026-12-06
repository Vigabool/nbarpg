# The Coven of Three: break up the trio

A proposed encounter for the game (`prototypes/play-calling/`), from the Dec 6, 2026 brainstorm. **Not built.** The basketball tie is **breaking up a Big Three**: three stars who are much stronger together than apart. All numbers are placeholders for the simulator to tune.

## The story

Three hags keep a cottage on stilts in the bog, and their cauldron is brewing something for the solstice. Their familiars bring the ingredients. As long as the three stand together, their magic is shared, and a sister who falls is pulled back out of the cauldron. Everything serves that picture:

- **The coven:** three hags. While all three stand, they share **coven spells**.
- **A fallen hag rises** from the cauldron after the next enemy turn, unless the coven is broken first.
- **The cauldron** brews all first half. Its brew sets how bad the second half is.
- **At halftime the coven drinks.** If any hag stands, they become **the Crone**; if none do, the cauldron boils over.

Its roots are D&D hag covens, Macbeth's three witches, Baba Yaga's hut, and every fairy-tale cauldron.

## The coven rule

- **Coven spells:** while all three hags stand, each horde called play gains a coven step (**Hex Bolt**, +4 to the strike, and the target is Exposed). Horde calls marks it "Coven: all three stand".
- **The cauldron's pull:** a hag taken down sinks into the cauldron and **rises at the end of the next enemy turn at half HP**, as long as another hag stands. It's a fuse, shown on her card ("Rises next turn").
- **Breaking the coven:** if the last hag standing falls before the first one rises, the coven is broken: no hag rises again. In practice: take one down, then the other two in the next possession (or all three at once with a big area play).
- Each hag takedown scores 4, but only once per hag (a hag who rises is worth nothing the second time), so the cauldron's pull can't be farmed.

## The cauldron (the clock)

- **Familiars** (the minions: toads, crows and rats, 9 HP, worth 1) carry ingredients to the cauldron. **Each enemy turn, each familiar standing adds 1 Brew and scores 1** (can't be stopped; the Goblin Raid's ram, in a bog).
- **The Brew** is a tally on the cauldron's card. It doesn't score on its own: it sets the halftime transformation's strength.
- **The cauldron** is a Break target (30 HP) guarded by the **Scarecrow** (below). Knocking it over **spills the Brew** (back to 0) and scores 4. The hags hang it again after two enemy turns, empty.

## The cast (box-score roles)

| Role (box score) | The Coven | Its job |
| --- | --- | --- |
| Top scorer | **The Night Hag** | Leads the horde's called plays: **Nightmare** on the hero who last took down a hag |
| Second scorer | **The Sea Hag** (Q2) | **Dread Gaze:** the second striker; a hero hit by it can't be in the next play's enablers (shown on the hero's chip) |
| Assists leader | **The Green Hag** | **Illusion:** the setup step; the target's Armor counts for nothing on that strike |
| Steals leader | **The Black Cat** (Quick) | **Pilfer** (a fuse): next turn it takes a touch from the hero with the most left, unless it's hit first |
| Leading rebounder | **The Scarecrow** | Taunt, Armor 1; the cauldron is locked while it stands (the Lair's guard rule) |
| Best opposing performance | **The Crone** (halftime) | The boss (below) |
| Minions (opposing points) | **Familiars** | Carry ingredients: 1 Brew and 1 point a turn each |

The Night, Sea and Green Hags (three of the box score's four Champion roles) are the coven. The Sea Hag arriving in Q2 means the coven isn't complete until then: a window to take one hag down early, when there's no cauldron pull yet (with only two hags, a fallen one still rises while the other stands).

## Halftime: the coven drinks

- **If any hag stands,** the survivors drink the Brew and merge into **the Crone** (the boss): HP from the boss's HP plus 2 per Brew, and her strikes +1 per 5 Brew. The coven spells end (one body, no coven). Her **Curse** hits every hero every other turn for half her hit (can't be stopped): the second-half clock.
- **If the coven was broken,** the cauldron **boils over** into the **Brew-thing**, a lesser horror (half the Crone's HP), sized by the Brew the same way. It has the Curse too. The linchpin lesson: breaking the coven must not end the horde's offense.
- Either way, the familiars keep coming in Q3, but with the cauldron drunk they **swarm** instead: each standing familiar scores 1 a turn.
- **A spilled cauldron at halftime** (0 Brew) makes the weakest possible Crone: spilling it just before the half is the expert line.

## The horde's scoring

| Kind | Sources | The party's answer |
| --- | --- | --- |
| **The clock** (can't be stopped) | Familiars (1 a turn each); from halftime the Curse | Clear familiars; spill the cauldron; take the Crone down |
| **Telegraphed** (fully preventable) | A hag rising; the Black Cat's Pilfer | Break the coven in time; hit the Cat |
| **Called plays** | The hags' plays, with the coven step while all three stand | **Defense** |

## Three ways to win

| Plan (`BotPath`) | Goes after | Pays in | Risk |
| --- | --- | --- | --- |
| **Break the coven** (`coven`) | One hag, then the other two the next possession | Three takedowns, no coven spells, the weaker Brew-thing | Needs two big possessions in a row; one miss and she rises |
| **Spill the cauldron** (`spill`) | The Scarecrow, then the cauldron, late in the half | A weak Crone, familiars' Brew wasted | The hags keep their coven spells all half |
| **Face the Crone** (`crone`) | Familiars and buckets; the Crone in the second half | Steady points and a big boss takedown | A strong Crone if the Brew ran high |

## Lessons carried over

- **Every cancellation needs a visible reason.** A rising hag, the Dread Gaze's lockout and the Pilfer all show on cards and in Horde calls before they happen.
- **Don't fix difficulty with enemy HP.** The Brew's effect on the Crone is the lever, and the player controls it.
- **The bots need the rise in `project()`,** or they'll take one hag down and watch her come back every time.

## Tuning knobs (new, placeholders)

`hagHp` (0.8), `hagPoints` (4), `riseHp` (0.5), `covenBolt` (4), `brewPer` (1), `familiarPoints` (1), `cauldronHp` (30), `spillPoints` (4), `rehang` (2), `croneHp`, `croneBrewHp` (2), `croneBrewHit` (5), `curseMult` (0.5), `curseEvery` (2), `brewThing` (0.5), `pilferTouches` (1).

## Open questions

1. Is the Dread Gaze's lockout one rule too many? An alternative: a plain strike.
2. Should the Crone's form show the Brew she drank (a bigger card, a number), so the player sees what spilling would have saved?
3. Three hags plus the Crone uses all four Champion roles plus the boss; is the Black Cat needed, or could the Scarecrow carry the steals role too?

## Teaching material to update when it's built

The title screen's encounter tiles, the Guide (a Coven section), term pop-ups (Coven, Rise, Brew, Spill, the Crone, the Brew-thing, Curse, Pilfer), the scouting report, the Encounter screen card, the Powers List doc.
