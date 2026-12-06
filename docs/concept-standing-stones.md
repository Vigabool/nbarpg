# The Standing Stones: hold the circle

A proposed encounter for the game (`prototypes/play-calling/`), from the Dec 6, 2026 brainstorm. **Not built.** It builds the **Hold** objective type from [`concept-play-calling.md`](concept-play-calling.md) (decided early, never built): a spot both sides fight over with **a shared control meter**. The user singled the control meter out as the idea they like. All numbers are placeholders for the simulator to tune.

## The story

On the longest night of winter, the Antlered Host comes to the old stone circle on the moor. If its Horned King completes the rite inside the ring at the eclipse, winter never ends. The party has come to hold the circle. Everything serves that picture:

- **The Circle** is the objective: a ring of standing stones with one meter, **the Sway**, that both sides fill.
- **Whoever fills the Sway claims the Circle** and scores every turn they hold it.
- **Thornfolk chanters** walk into the ring and fill the Sway for the horde every turn.
- **A stone Guardian and a briar ward** contest the ring, so the party can't take it in one possession.
- **At halftime the eclipse** brings the Horned King into the ring, and the Circle pays double.

## The basketball tie: a rebound battle

The Sway is a loose ball both teams crash for. Progress belongs to no one: whoever's action fills the meter gets the claim, wherever the rest of the fill came from. That makes **timing** the skill, as on the glass:

- The horde's fill is automatic and shown in advance (Horde calls: "Sway +4 next turn: 9 → 13, the horde claims"). Push the meter to 10 of 12 before the horde's turn and the horde claims it with your work.
- So the player either keeps the Sway low or fills it from low to full in one possession: a burst play, a real reason to save a big finisher.

## The Circle and the Sway

- **The Circle** is a target on the board, like the gate or a chest. It isn't a Champion: hits on it score no bucket.
- **The Sway** runs from 0 to 12 (`swayMax`). It starts at 0.
- **The party fills it** by damage to the Circle: 1 Sway per 3 damage (`swayPer`, like `ramPer`), counted per play. Every hit in the play counts, enablers included, so an objective play like Screen → Read → Slam is a real choice for one of the book's four slots.
- **The horde fills it** with each chanter in the ring (1 each per enemy turn) and the **Rite** step in its called plays (+2).
- **Whoever's action fills it claims the Circle.** A claim scores **3 at once** (`claimPoints`), and the holder scores **2 at the end of each of its own turns** while it holds (`holdPoints`): the party after each possession, the horde after each enemy turn. The Sway then drops to 0.
- **After a claim, the Sway is a tug of war.** Only the challenger fills it; the holder's damage to the Circle **drains** it instead, at the same rate. To take the Circle back, the challenger fills it to 12 again.
- **Before the first claim** it's a pure race: both sides fill the same meter.

Unopposed, the chanters should claim around P3 (three or four chanters, 3–4 Sway a turn).

## Contesting the ring

The concept doc's rule: a Hold "starts contested in more than one way", each opened by a different kind of play.

- **The Stone Guardian** (the rebounder's role, 1.5× HP, Armor 2) stands in the ring. While it stands, the party's damage to the Circle fills (or drains) **half** as much Sway. Slow to take down, and it never joins the horde's plays; it just stands there, like the Troll.
- **The briar ward** (raised by the Thorn Druid, 8 HP, `briarHp`): while it stands, damage to the Circle hits the ward first and fills nothing. The Druid raises it again every 2 turns while he stands (a fuse in Horde calls: "Briar ward next turn").
- So the party's opening is a choice: chip the ward and push through the Guardian's halving, take down the Guardian (slow, lasting), or take down the Druid (stops the ward for good).

## The horde's scoring

| Kind | Sources | The party's answer |
| --- | --- | --- |
| **The clock** (can't be stopped) | **Chanters** filling the Sway; once the horde holds the Circle, **2 a turn**. Second half: the **Rite** | Kill chanters; hold the Circle yourself, or drain the horde's claim |
| **Telegraphed** (fully preventable) | The briar ward; the Trickster's **Unwind** | **Offense:** hit the Druid or the Trickster before they act |
| **Called plays** | Hits on heroes and takedowns | **Defense**, as everywhere |

### The cast (box-score roles)

| Role (box score) | The Stones | Its job |
| --- | --- | --- |
| Minions (opposing points) | **Thornfolk chanters** (9 HP, worth 1) | Walk into the ring: each fills the Sway by 1 a turn. **The ring holds five;** the rest wait outside and step in as places open |
| Top scorer | **Antlered Champion** | Leads the horde's called plays (Gore on the hero who last filled the Sway) |
| Second scorer | **Moon Archer** (Q2, Quick) | The second striker |
| Assists leader | **Thorn Druid** | The briar ward (above); the **Rite** step (+2 Sway) in a called play |
| Steals leader | **Fey Trickster** (Quick) | **Unwind** (a fuse): next turn it takes back the party's last fill, up to 3 Sway, unless it's hit first |
| Leading rebounder | **Stone Guardian** | Halves the party's Sway while it stands |
| Best opposing performance | **The Horned King** (halftime) | The boss (below) |

## Halftime: the eclipse

- **The Horned King** (the boss) steps into the ring. While he stands there, his **Rite** fills the Sway by 3 every enemy turn and can't be stopped (the second-half clock).
- **The Circle pays double:** a claim 5, holding 4 a turn (`eclipseMult`).
- A new wave of chanters arrives.
- **The Horned King falls:** the Host breaks. The chanters scatter (no more arrive), the Rite ends, and the Circle stays with whoever holds it. **If the horde holds it, it keeps scoring** until the party takes it back: the linchpin lesson (his fall must not end the horde's offense) comes free, because the claim outlives him.

## Three ways to win

| Plan (`BotPath`) | Goes after | Pays in | Risk |
| --- | --- | --- | --- |
| **Hold the Circle** (`hold`) | The ward and the Guardian, then the Sway | A steady 2 a possession, then 4 after the eclipse | Possessions spent on the stones aren't takedowns |
| **Clear the ring** (`clear`) | Chanters (area damage) and Champions | Takedowns; the horde never claims | The eclipse's Rite fills it anyway |
| **Steal it late** (`late`) | Takedowns in the first half, the Circle after the eclipse | The double payout for the second half | The horde's first-half claim scores the whole time |

Plus the expert line the meter invites: **the sniped claim** (let the horde do the work, then fill the last few Sway yourself just before its turn).

## Lessons carried over

- **Every cancellation needs a visible reason.** The ward soaking a hit, the Guardian's halving and the Trickster's Unwind each get a line in the builder's note ("Circle: 9 damage → 1 Sway (briar ward 6, Guardian halves)") before the play runs.
- **The bots must see the horde's fill.** `project()` has to count the chanters and the Rite, or the bots will hand the horde claims.
- **Don't fix difficulty with enemy HP.** The Sway's size, the chanters' rate and the payout are the levers.

## Simulator and bots

- Bot paths for the three plans. A new report: claims per side, possessions held per side, and the horde's points from the Circle.
- Targets as usual: the smart bot near +16 on Normal and +6 on Hard on the suggested book, 20–45% close games, every plan viable.
- Watch for a stalemate: if neither side ever claims, the Circle is just noise. Watch also for the party holding it from P2 to the end (the Sway after a claim may need to drop less far, or the holder's drain to be weaker).

## Tuning knobs (new, placeholders)

`swayMax` (12), `swayPer` (3), `claimPoints` (3), `holdPoints` (2), `eclipseMult` (2), `chanterFill` (1), `ringCap` (5), `riteStep` (2), `kingRite` (3), `guardianHalves` (1), `guardianHp` (1.5), `briarHp` (8), `briarEvery` (2), `unwindMax` (3), `hardHold` (+1 to the horde's hold points).

## Open questions

1. **One circle or three stones?** Three stones (each with its own small Sway, like control points) would be a richer map and much harder to read. Start with one.
2. **Tug of war from the start** (one needle, party one end, horde the other) is an alternative to the shared fill. Simpler to draw, but it loses the snipe, which is the part that feels like a rebound.
3. Should a claim give the holder a buff (the circle's blessing: Armor +1 for heroes, or Sure for the horde) as well as points? More texture, one more rule.

## Teaching material to update when it's built

The title screen's encounter tiles, the Guide (a Standing Stones section and a Hold entry), term pop-ups (the Circle, Sway, Claim, Hold, the briar ward, the eclipse, the Rite), the scouting report (How they score: chanters fill the Sway; How you stop it: fill it yourself, or clear the ring; Watch for: the snipe), the Encounter screen card, the Powers List doc.
