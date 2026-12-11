# The Standing Stones: hold the circle

An encounter of the game (`box-score-heroes/`), **built Dec 9, 2026, redesigned as five stones on Dec 10, merged to `main` and shipped to the friends' link on Dec 11** (`src/encounters/standing-stones/`; "As built" below says what the simulator changed). First written Dec 6, 2026 from the brainstorm; **refined Dec 9** into the next full ("normal") encounter, beside the Goblin Raid, the Crypt and the Dragon's Lair (the user's ask: on par with them in difficulty and complexity, a step past the Caravan Run and the Tavern Brawl). "What changed from the first draft" says what moved and why. All numbers are placeholders for the simulator to tune.

**The pitch in one line:** the **Hold** objective at last (decided in [`concept-play-calling.md`](concept-play-calling.md), never built): one meter both sides fill, **the Sway**, and whoever fills it claims the Circle and scores every turn they keep it. Progress belongs to no one, so **timing** is the skill, as on the glass: the basketball tie is a **rebound battle**.

## Redesign (Dec 10): five stones in a row

**This section supersedes "The Circle and the Sway" below, which describes the first build (one Circle, one meter); the rest still applies unless it says "the Circle".** The user's idea, built as agreed (all stones start neutral, defense is possible, numbers tuned by the simulator):

- **Five stones in a row:** Hearth, Watch, **Great Stone**, Thorn, Antler. Heroes' end on the left, the horde's on the right (as the scoreboard). Each has its own Sway and owner (nobody, Heroes, Horde). A graphic row at the top of the Objectives panel shows all five: owner, points and Sway.
- **The path:** each side claims outward from its own end. Hold both your small stones to fight for the Great Stone; hold the Great Stone to push into the enemy's smalls. You attack your front stone and, when you hold the horde's front stone, defend it. At most two stones are on the board as targets.
- **Points:** a small stone is +1 to claim and +1 a turn held; the Great Stone is +3 and +3 a turn (doubled by the eclipse): bigger and much harder to keep.
- **Defense:** hits on a stone you hold drain the horde's progress at half (`stonesDrain`); the horde's chanters push your front stone the same way.
- **What guards what:** the Guardian halves your Sway on the Great Stone only (Pierce passes); the briar ward guards the Great Stone only (on the small stones it soaked every hit and the bots never started a claim). The King is blessed while the horde holds the Great Stone.
- **As tuned:** small Sway 11, Great Stone Sway 17, 1 Sway per 3 damage, 2 chanters at tip-off (2 step in a turn). Smart bot **+17.8 Normal / +9.8 Hard**, 28% close each; the plans hold/clear/eclipse land at +16.9 / +17.8 / +18.6; a cold star +5.3 Normal / −1.8 Hard (the Hard number is the one to watch in playtests). Early runs with small Sway 4 and 3 chanters had the horde claiming a stone every turn (−37): the Sway sizes and the chant start are the levers.
- **Dec 10 playtest fix (Hard, 150–12):** a Split Crit Shot (Spacing → Empower → Aimed Shot) at a stone did 63–70 damage, so one play claimed a stone and the horde never got a turn. Three changes: **one possession makes at most 60% of a stone's Sway** (`stonesPlayCap`: a claim from nothing takes two possessions, or one when finishing what the chanters began), **more chanters** (4 at tip-off, 3 step in a turn, ring of 7), and **a Split aimed at a stone takes the biggest takedown as its second target** (`splitOrder` hook; players pick their own). The smart bot used to claim 0.6 stones a game and aim Split Crit Shot at a stone 6% of the time, so its margins said nothing about a human: it now values the path through the stones (neutral smalls on its own side, the held stones' pay over the rest of the game) and claims about 2.5 a game. Smart bot +12.9 Normal / +7.3 Hard; the hold and eclipse plans +14.8 / +11.8, clear −8.0; cold star +1.5 / −6.6; the builder and player bots still win by about +55 to +60 on Normal, so a strong human is probably still well ahead. Next lever, not built: let the chanters press stones you already hold.
- **Dec 10 playtests (three Hard games: 104–59, 59–66 loss, 114–39) and the answer:** the race is the Great Stone, decided around P6–P8; ignoring the chanters and rushing it wins, and falling behind was a trap (the ward was only torn by hits on the Great Stone, which isn't a target until you hold both smalls, so the Druid couldn't be hit; the King was half-damage while the horde held it). Three fixes plus a second horde score: **hits on the Druid tear the briar ward first** (it no longer makes him untargetable; the card says so), **the blessing is a quarter off** (`stonesBlessing` 0.75), and **the Host's march**: the horde scores 1 at the end of its turn for every 3 chanters in the ring (2 on Hard; `stonesMarch`, `stonesHardMarch`), so ignoring the chanters costs something. Smart bot **+18.3 Normal / +4.2 Hard**, close 28% / 19%; hold, clear and eclipse plans +19.2 / +16.2 / +19.9 (all viable now); builder +44 / +24, player +37 / +12 (Normal / Hard). **A cold star is −8.2 Normal / −23.1 Hard (81% lost on Hard): the march and the ring punish a night without takedowns. Open; softening the march to 4 / 3 gives +2.3 / −12.8 at +28.9 / +15.0 for the smart bot.**
- **Dec 11 playtests (Hard: 103–99, 76–121 loss, 118–55) and the changes:** whoever holds the Great Stone wins; the loss was the horde taking it on P5 and holding 38 stone-turns. Asked for: **area moves now reach the stones** (`areaHits` hook; a Spacing or Fireball adds a little Sway per play, so you can thin the chanters and keep control), and **chanters a little easier to thin** (`stonesChanterHp` 12 → 10). The march on Hard is now 1 per 3 chanters like Normal (`stonesHardMarch` 3). Smart bot **+8.3 Normal / +1.4 Hard**, close 31% / 22%; plans hold +6.1, clear +2.3, eclipse +10.0; builder +29 Hard, player +11 Hard. Area hits cost the smart bot about 7 points (it flips a few claims on some rosters), so the sims read harder than the first Dec 10 numbers; the human playtests run well ahead of the bots. Not built: a comeback when the horde holds the Great Stone.
- **Watch in playtests:** whether Hard is too easy for the party's smalls (it was +9.8 against a +6 target), how often stones change hands (about 3–4 a game), and whether the stones row reads at a glance on a phone.

## The story

On the longest night of winter, the Antlered Host comes to the old stone circle on the moor. If its Horned King completes the rite inside the ring at the eclipse, winter never ends. The party has come to hold the circle.

- **The Circle** is the objective: a ring of five standing stones with one meter, **the Sway**.
- **Whoever fills the Sway claims the Circle** and scores every turn they hold it.
- **Thornfolk chanters** walk into the ring and push the Sway toward the horde every turn.
- **A stone Guardian and a briar ward** stand in the party's way, so the Circle can't be taken in one swing.
- **At halftime the eclipse** brings the Horned King into the ring, and the Circle pays double.

## Where it sits

It's a full encounter: the targets are the others' (the smart bot near **+16 on Normal and +6 on Hard** on the suggested book, 20–45% close games, every plan viable), and it assumes what the Caravan and the Brawl teach (Dodge, Pierce, Exposed, a fuse cut short by a hit, Armor raising the stop). Its rules count is in line with the other three:

| | Goblin Raid | Crypt | Dragon's Lair | **Standing Stones** | Caravan | Brawl |
| --- | --- | --- | --- | --- | --- | --- |
| The clock | the ram | the ritual | the snore, then Fire Breath | **the chant; the hold** | the stall | the damages |
| Fuses (telegraphed) | charges, Earthquake | | chant, snares, vents, theft | **briar ward, Moonshot** | Torch | Ballad |
| A thing that changes your shots | Taunt (Brute), the toll | the ward, reknit | noise, locked chests | **area passes the stones by; Guardian halves (Pierce passes)** | Taunt | items |
| Halftime | Wolf Riders, the hunt | the Lich or the Wraith | the Gorger | **the eclipse: the King, double pay** | the Ogre | Grog |
| Rules to learn (about) | 10 | 10 | 11 | **9** | 6 | 6 |

What it teaches that no other encounter does: **an objective both sides own** (the claim can be taken back), and **when to act** rather than only what to hit (the snipe).

## The Circle and the Sway

The heart of it, in one rule: **the side that doesn't hold the Circle fills the Sway; the side that holds it drains it.** Before the first claim nobody holds it, so both sides fill: a race.

- **The Circle** is a target on the board, like a chest (it isn't a Champion; a hit on it scores no bucket). **The Sway** runs from 0 to 12 and starts at 0.
- **The party works the Sway with single-target hits on the Circle:** 1 Sway per 3 damage, counted over the play, rounded down. Every hit in the play counts, enablers included (Read's Exposed adds its +3), so an objective play is a real choice for one of the book's four slots. **Area moves pass the stones by** (Spacing, Fireball, Chain Lightning, Volley, Meteor hit the chanters, not the Circle), as they pass the sleeping dragon.
- **The horde works it** with each chanter in the ring (1 each at the start of its turn) and the Druid's **Rite** step in its called play (+2, cancelled by a stop).
- **Whoever's action brings it to 12 claims the Circle:** **3 points at once**, then **2 at the end of each of that side's own turns** while it holds (the party after each possession, the horde after each enemy turn). The Sway drops to 0 and the other side starts filling it to take the Circle back.
- **Horde calls shows the horde's fill in advance**, with its sources: "Sway +5 next turn (3 chanters, Rite +2 if it lands): 8 → 12, **the horde claims**." The builder shows the party's: "Circle: 21 damage → ward 8 → 13 → 4 Sway (8 → 12): **you claim**."

**The snipe** is the expert line the shared meter invites: let the chanters fill it to 9, then put in the last 3 yourself before the horde's turn, and the claim (and the horde's work) is yours. The reverse is the trap: push it to 10 and pass, and the horde claims with your work. So the player either keeps the Sway low or fills it from low to full in one possession: a real reason to save a big finisher.

## What stands in the party's way

The Hold rule from the design history: it "starts contested in more than one way", each opened by a different kind of play.

- **The Stone Guardian** (the rebounder's role, 1.5× HP, Armor 2) stands in the ring and **boxes out**: while it stands, the party's hits on the Circle fill (or drain) **half** as much Sway, **unless the hit Pierces**. It never joins the horde's plays (like the Troll). So: take it down (slow, lasting), or bring Pierce (the Brawl's Arm-Wrestler lesson, given a second job).
- **The briar ward** (the Thorn Druid's, 8 HP): while it stands, damage to the Circle hits the ward first and fills nothing. A splash doesn't touch it (it's on the Circle, which area moves pass by). Taken down, it **regrows in 2 turns** while the Druid stands, shown as a fuse ("Briar ward regrows next turn"). Take down the Druid and it's gone for good.

So the party's opening is a choice between three plays that each pay something else too: chip the ward and Pierce past the Guardian (Sway now), take down the Guardian (Champion points, Sway later), or take down the Druid (Champion points; no more ward and no more Rite).

## The horde's scoring

| Kind | Sources | The party's answer |
| --- | --- | --- |
| **The clock** (can't be stopped) | **Chanters** pushing the Sway; **the hold** (2 a turn, 4 after the eclipse); second half, **the King's Rite** | Clear the ring; take the Circle back, or drain the horde's push |
| **Telegraphed** (fully preventable) | The **briar ward** regrowing; the Archer's **Moonshot** | **Offense:** hit the Druid or the Archer before they act |
| **Called plays** | **Gore** (and its Rite step): hits and takedowns | **Defense**, as everywhere |

### The cast (box-score roles)

| Role (box score) | The Stones | Arrives | Its job |
| --- | --- | --- | --- |
| Minions (opposing points) | **Thornfolk chanters** (9 HP, worth 1) | 3 at tip-off, then 2 every enemy turn | Step into the ring **at the start of the horde's turn and chant at once** (+1 Sway each). **The ring holds five** (one per stone, drawn on the board); the rest wait outside |
| Top scorer | **Antlered Champion** | tip-off | Leads the called play, **Gore** |
| Steals leader | **Fey Trickster** (Dodge) | P2 | The second striker in Gore |
| Assists leader | **Thorn Druid** | tip-off | The briar ward; the **Rite** step (+2 Sway) in Gore |
| Leading rebounder | **Stone Guardian** (Armor 2) | tip-off | Boxes out: halves the party's Sway unless the hit Pierces |
| Second scorer | **Moon Archer** (Quick) | Q2 | **Moonshot**, a fuse (below), and the third striker in Gore |
| Best opposing performance | **The Horned King** | halftime | The boss (below) |

**Gore** (the one called play, led by the Champion, by the King after halftime): an optional **Rite** (the Druid, +2 Sway) and a strike on **the hero who last worked the Sway**, **Sure** (antlers aren't dodged: Spacing's Dodge on the finisher would make it miss every time, the Brawl's Haymaker lesson). A stop cancels both, so **a stop keeps the Sway**: defense has a job on the objective, and Armor on the hero who worked the stones (Screen, Bulwark, Provoke) raises the stop as usual. When no hero has worked the Sway yet, Gore aims at the most hurt hero.

**Moonshot** (Q2, the new idea of the second quarter): the Archer draws on **your top scorer** (shown a turn ahead), then looses next turn: a Sure hit at ×1.5 unless the Archer takes a hit of **4 or more** first (a light splash doesn't spoil it: the Caravan's Torch lesson). It's pressure that scales with your best hero (the user's rule for difficulty), and it taxes the snipe: the possession you spend on the stones is one you don't spend on him.

## Halftime: the eclipse

- **The Horned King** steps into the ring. While he stands, **his Rite pushes the Sway 3 every enemy turn**, and it can't be stopped (the second-half clock). He leads Gore from now on.
- **The Circle pays double:** a claim 6, holding it 4 a turn.
- **The Circle's blessing:** while the horde holds the Circle, **the King takes half damage**. To bring him down you take the Circle first: the Crypt's phylactery shape, which the user likes, with the encounter's own objective as the key. Shown on his card ("🌑 Blessed by the Circle: half damage") and in the builder's note.
- A new wave of 3 chanters arrives.
- **The King falls: the Host breaks.** No more chanters step in and the Rite ends, but **the chanters already in the ring keep chanting** until they're down (the Brawl's brawlers), and **the Circle stays with whoever holds it.** If the horde holds it, it keeps scoring until the party takes it back: the linchpin lesson (the boss's fall must not end the horde's offense) comes from the claim itself. Gore goes back to whichever striker still stands.
- **Destroy the horde** (every enemy down) is the usual ending, in the encounter's words: "The eclipse passes. The stones are quiet, and the circle is yours."

## Three ways to win

| Plan (`BotPath`) | Goes after | Pays in | Risk |
| --- | --- | --- | --- |
| **Hold the Circle** (`hold`, suggested) | The Druid early, then the Sway with Piercing single-target plays | A steady 2 a possession, 4 after the eclipse; the King without his blessing | Possessions on the stones aren't takedowns; Gore aims at whoever works them |
| **Clear the ring** (`clear`) | Chanters (area) and Champions, then the snipe | Takedowns; the horde's push stays small, so its claims come late | The King's Rite fills the Sway anyway; a blessed King |
| **Seize the eclipse** (`eclipse`) | Takedowns in the first half, the Circle just before halftime, then the King | Double pay for the whole second half; the King at full damage | The horde's first-half claim scores the whole time |

All three should win on Normal with the suggested book.

**Suggested book (a starting guess for `books.ts` to search):** Critical Taunt (Champion takedowns), Kick Out (the Fireball split clears the ring), Split Crit Shot (a Piercing Aimed Shot on two targets: the Circle and a Champion), Crack the Shell (Read Exposes, the Slam Pierces: the objective play, the design history's "Screen → Read → Slam").

## Hard

The same rules, two numbers up: **the horde's hold scores +1** (3 a turn, 5 after the eclipse; `stonesHardHold`) and **the King's Rite pushes 4** (`stonesHardRite`). No extra enemies and no new rule. *As built: neither; the game's own Hard is enough here ("As built").*

## What changed from the first draft (Dec 6), and why

The first draft had the right heart (the user singled out the control meter) but **three different rules shrinking the party's Sway** (the ward, the Guardian's halving, the Trickster's Unwind) and a horde whose telegraphed threats scored nothing. The refinements, each from a lesson the other encounters taught:

- **Area moves pass the stones by.** Without it, Fireball and Meteor would fill 3–6 Sway a possession for free while clearing the ring, and Spacing's chip would stack (the Crypt's reknit lesson). Now every play is clearly for the ring (area) or for the stones (single target), or splits (Split Crit Shot): the encounter's central choice, readable from the move card.
- **Chanters step in every turn and chant on arrival** (the Caravan's first run: with waves, one Fireball cleared each wave before it scored, 85–12). So clearing the ring every possession slows the horde's push but never stops it (2 a turn at least), and the party can't hold the Circle forever by Fireballing alone (the draft's own worry: "the party holding it from P2 to the end").
- **The Trickster's Unwind is cut.** A third cancellation of one meter is too many to read ("every cancellation needs a visible reason" is necessary, not sufficient; "simpler is better"). The Trickster is the second striker, arriving **on P2** so one area play on P1 can't take both strikers (the Caravan's Axe Thrower lesson), and its Dodge reviews Spacing.
- **The Guardian lets Pierce through.** A second answer to the box-out that uses a keyword the game already teaches (the Brawl's "items became keywords"), so the Guardian is a choice, not a wall.
- **A fuse that scores: Moonshot.** The draft's telegraphed threats (the ward, Unwind) only cancelled the party's work. The other full encounters each have a fuse that *scores* (the charges, the chant, the snares, the Torch, the Ballad). Moonshot gives Q2 its new idea and taxes the top scorer, not one class.
- **Gore aims at whoever worked the Sway, and it's Sure; its Rite step is stoppable.** It ties defense to the objective (a stop keeps the Sway) the way Throw Out tied it to the Brawl, and it can't be dodged by the Spacing finisher (the Haymaker lesson).
- **The Circle's blessing (the draft's open question 3), on the King only.** It makes the Circle the key to the boss (the phylactery shape) so the second half has a plan, not just a race, and it stops the King being an early free takedown (the Raid's "the boss is too easy to reach"). A party-side blessing (Armor +1 while you hold) was left out: one more rule, and holding already pays.
- **A boss who calls plays** (the Caravan's lesson from the Lair: a boss who doesn't leaves the second half empty). The King leads Gore.
- **One circle, the shared fill** (the draft's open questions 1 and 2): kept. Three stones would be a much harder read; a tug-of-war needle loses the snipe.
- **Hard is two numbers** (the Caravan's and the Brawl's pattern), not new enemies.

## Lessons carried over

- **Every cancellation needs a visible reason.** The builder's note says what happens to a hit on the Circle before it runs ("Circle: 18 damage → ward 8 → Guardian halves → 1 Sway"; "Spacing passes the stones by"), the King's card says he's blessed, Horde calls shows the horde's fill and whether it claims, and the summary says who claimed and why ("You claim the Circle: 9 → 12, +3").
- **Taking out the linchpin must not end the horde's offense.** The claim outlives the King; the chanters in the ring keep chanting; the strikers keep calling Gore.
- **The horde must always have a play to call.** Three strikers on a staggered clock (tip-off, P2, Q2) and the King at halftime, so there's no free window like the Raid's or the Caravan's first draft.
- **Don't fix difficulty with enemy HP.** The levers are the Sway's size, the chant, the hold and the claim; the King is the accepted boss exception.
- **More difficulty must leave an average night recoverable.** The hold is flat pressure and Moonshot scales with your best hero; check that a cold Wizard (the ring's best clearer) and a cold star still win on Normal.
- **The bots must see the horde's fill**, or they'll hand the horde claims; but at half weight on the turns after (the Raid's lesson: at full weight the bots stopped taking down the Shaman, whose value is long-term).

## Simulator and bots

- **The bots' view (`objectiveValue`):** a claim is worth its 3 points plus the hold for the possessions it's likely to last (start at 2, tune); a play that leaves the Sway one horde turn short of a horde claim is penalized by that claim's value (the trap), and one that denies the horde's claim this turn is worth it. Coach's Call uses the same, so it can find the snipe.
- **Bot paths** for the three plans: `hold` weighs Sway and the Druid; `clear` weighs chanters and takes the Circle only when it can claim this possession; `eclipse` ignores the Sway until P5, then values a claim held at halftime at the second half's pay.
- **A new report (`scripts/stones-stats.ts`):** claims per side and on which possession, **times the Circle changed hands**, possessions held per side, snipes (party claims with half or more of the Sway the horde's), Circle points per side, Moonshots called / loosed, the Druid's, the Guardian's and the King's fall, and the horde's points by source.
- **Health checks**, with the targets: **lock-in** (one side holds 9 or more of 12 possessions in most games: shrink the drain, or let the Sway after a claim start at 3 for the challenger), **stalemate** (no claim before P6: lower `stonesSwayMax`), **ping-pong** (the Circle changes hands every turn, so it's noise: raise `stonesSwayMax`). Aim for 2–4 changes of hands a game.
- The rest as usual: the report card, the sample week, the cold Wizard and cold star, the player bot beside the smart bot, every plan in `PLANS` within reach of the targets.

## Tuning knobs (placeholders)

All in its own settings group, prefix `stones…` (`encounters/standing-stones/tuning.ts`, as the Caravan's `wagon…` and the Brawl's `brawl…`): `SwayMax` (12), `SwayPer` (3 damage a Sway), `ClaimPoints` (3), `HoldPoints` (2), `EclipseMult` (2), `ChantStep` (2 chanters a turn; 3 at tip-off, 3 at halftime), `RingCap` (5), `ChanterHp` (9), `RiteStep` (2), `KingRite` (3), `GuardianHalves` (on), `GuardianPierce` (on), `GuardianHp` (1.5), `BriarHp` (8), `BriarRegrow` (2 turns), `MoonshotMult` (1.5), `MoonshotBreak` (4), `KingBlessing` (0.5), `HardHold` (+1), `HardRite` (+1). *As built: see "As built" and `tuning.ts`.*

## Build notes

- **Copy the Dragon's Lair** (the handoff's "How to add an encounter"). Folder `encounters/standing-stones/`, its own enemy kinds (chanter as `minion`, `antlered`, `trickster`, `druid`, `guardian`, `archer`, `hornedKing`, and the objects `circle` and `briar`).
- **Do the Action Items' `isObject` item first** ("Small; do it before an encounter that adds objects"): the Circle and the ward are objects, not Champions, and Destroy the horde skips them.
- **Existing hooks cover most of it:** area passing the stones by (`splitSkips`, and the `dormant` shape the sleeping dragon uses for area moves), the halving and the blessing (`damageTo`; its hit info needs a `pierce` flag), the ward regrowing and Moonshot (the shared `countdown()`), chanters (`defaultWaves()` with a per-turn step, like the Caravan's raiders), Gore's target (`heroTarget`), the Rite step (`hordeStep`, the Brawl's Throw Out precedent), the party's claim and hold points in the horde phase (`EncounterUI.playPoints`, the Caravan's wagon roll).
- **The Sway panel** (objectives panel): the meter, who holds the Circle, the five stones with a chanter on each, and the next turn's projected fill. Like the Lair's sleep meter, tapping it opens "How the Sway works" with this game's tally.

## Decided (Dec 9, the user)

1. **The name:** the Standing Stones.
2. **Pierce past the Guardian:** in.
3. **The Circle's blessing on the King:** in.
4. **Where it sits:** the full encounters are meant to be more or less interchangeable, each with its own focus; the Stones' is timing (the Hold). It's listed after the Dragon's Lair.

## As built (Dec 9)

The design above, with what the simulator moved (smart bot, the suggested book, 32 built rosters × 4 seeds; `scripts/stones-stats.ts` breaks a run down by source):

- **A shorter, costlier Sway:** it runs to **8**, at **1 for every 5 damage** (the draft: 12 at 3). At 12 the second half locked: once the horde held the Circle, a retake cost about 96 damage through the Guardian, so the party never tried; at 3 damage a Sway the party claimed and held for free (+48 on Normal).
- **The holder drains at half** (`stonesDrain` 0.5), for both sides: the holder's hits on the stones make half the Sway, and the chanting drains 1 for every 2 (rounded up). With a full-rate drain the party, once it held, cancelled the whole chant with one hit a turn (21 of 32 games locked).
- **The hold scores 3** (the draft: 2), so the Circle is worth fighting for against takedowns.
- **Chanters have 12 HP** (the draft: 9): Spacing's 10 cleared the whole ring every turn.
- **The Druid stands behind his briar ward** (new): no hit lands on him while it stands (the engine's `guarded`, as the Crypt's warded Necromancer), so the ward is torn on the stones first. Without it the Druid fell on P1 in every game, and the ward and his Rite never mattered. The ward has **6 HP** (the draft: 8).
- **Moonshot is spoiled by a hit of 8** (the draft: 4): at 4 any hit spoiled it, and it never flew.
- **Hard is the game's own Hard:** the Stones add nothing to it (`stonesHardHold` and `stonesHardRite` are 0). With the draft's +1 hold, Hard sat 15 below Normal.
- **The bots** value progress on the Sway by what a claim swings (its points and the holds it moves), not the claim alone; before that they never retook the Circle.

The report card after tuning (Dec 9): smart bot **+15.8 / +7.0**, close 42%, 30% of Hard games lost; the paths hold +16.2 / +7.6, clear +14.9 / +6.5, eclipse +16.0 / +6.9; a cold star +5.8 / −0.6; the player bot +44.9 / +28.4. A game averages about 5 changes of hands on Normal (the party's snipe first, then the horde's chanting and the party's retakes).

What to watch in playtests: the snipe is the smart bot's first claim in nearly every game (the horde has never claimed first in the simulator), so the horde's early claims come only when a player lets the Sway sit high; and the game swings hard on the King's Rite (at 2 instead of 3, Normal goes from +17 to +33).

## Teaching material to update when it's built

The title screen's encounter tiles, the Guide (a Standing Stones section and a **Hold** entry), term pop-ups (the Circle, the Sway, Claim, Hold, the briar ward, Box out, Moonshot, the eclipse, the Rite, the Circle's blessing), first-sight cards (the first horde fill that would claim, the first claim either way, the King's blessing), the scouting report (How they score: chanters push the Sway, then they hold it; How you stop it: take the Circle, or clear the ring; Watch for: the snipe, and Gore on whoever works the stones), the Encounter screen card, and the Powers List doc.
