# The Dragon's Lair: a heist

A design for bringing the legacy app's Dragon's Lair into the game (`prototypes/play-calling/`), rebuilt around one story the way the Goblin Siege (the siege) and the Crypt (the Lich's transformation) were. Agreed with the user on Dec 4, 2026; **not built yet**. Open questions are marked as such. Numbers are placeholders to tune.

## The story

The party sneaks into a dragon's lair to **rob the hoard while it sleeps**. Everything serves that picture:

- **Noise** is the encounter's central rule. Every loud thing the party does stirs the dragon.
- **Treasure chests** pay a few points and **gold**, a currency the player keeps.
- **Lair guardians** (kobolds and the role Champions) defend the lair and are worth takedown points.
- **Traps** guard the lair.
- **The dragon** sleeps on the floor from tip-off. It's very hard to kill, and it never has to be fought.

The old Lair's idea (ambush the dragon early or let it sleep and face it late) survives as a dial the player turns every possession instead of one decision.

## Three ways to win

Each should be a viable plan, with its own bot path (`BotPath`) and book, as in the Crypt and the siege:

| Plan | Goes after | Pays in | Risk |
| --- | --- | --- | --- |
| **Clean heist** | Chests, quietly | Gold, a few points | Thin scoring: the guardians can outscore the party |
| **Smash and grab** | The guardians | Takedown points | Loud: the dragon wakes mid-game |
| **Dragonslayer** | The dragon (an ambush) | A huge takedown, the whole hoard, and the game | A loss if the party can't finish it |

The encounter must be winnable **without waking the dragon**, and winnable **with it awake** but not slain.

## Gold and the getaway (decided)

- **Gold is a tally for now.** Each game counts the gold won (shown in the log and the recap). What gold buys is designed later; candidates from the legacy app are gear, extra roster spots and short-term contracts.
- **The getaway: the party keeps its loot only by winning** (getting away) **or by slaying the dragon.** A loss forfeits all of it. No half share. This makes every chest a real choice between gold and points, and stops a player chasing chests while losing on purpose.
- Note: "gold" is also the Roster screen's salary cap. Keep the two apart in the UI's words (for example "gold won" against "gold left under the cap").

## Noise and the sleep meter

- The dragon has a **sleep meter** (shown on its card and in the objectives panel, like the gate's HP). When it fills, the dragon wakes.
- **What makes noise** (placeholders): opening a chest (a burst), each takedown, area attacks (Fireball, Spacing splash), a big hit. Quiet plays (single-target hits, setup moves) make little or none.
- **The Scale Priest's chant** fills it too (see the guardians).
- The builder's preview shows a play's noise before it's run ("🔔 +3 noise · 14/20"), the way it shows a ward opening in the Crypt. Every cancellation and every jump needs a visible reason.
- Open: does the meter drain a little on a quiet possession? (One more rule; off to start.)

## The horde's scoring

The pattern from the Crypt and the siege: two sources every possession, one hard to stop and one the party can cut down.

| Kind | Sources | The party's answer |
| --- | --- | --- |
| **The clock** (hard to stop) | While asleep: the dragon's **sleeping breath**, scaled by the sleep meter. Awake: **Fire Breath** | Asleep: stay quiet. Awake: only slain or outlasted |
| **Telegraphed threats** (fully preventable) | The Priest's chant, the Wyrmling's theft, the Trapper's traps | **Offense:** kill or interrupt before they go off |
| **Called plays** | Hits on heroes and takedowns | **Defense** (heroes off the ball), as everywhere |

### Sleeping breath (the clock while asleep)

Fire curls out with every snore and scorches the floor. Every enemy turn it scores for the horde, and its strength rises with the sleep meter, so noise costs points every possession, not only when the dragon wakes. It can't be stopped; the opposing team's FG% could set its size, as it sets the ram's in the siege.

### The dragon wakes (the second-half turn)

The meter decides when: early for a loud party, late or never for a quiet one, the way halftime decides the Lich.
- **Fire Breath** becomes the clock: every hero takes damage each enemy turn (Armor counts), scoring hits and takedowns. It's the Wail's role.
- The dragon may also lead the horde's called plays (to decide in the build).
- **Its fury scales with the gold taken** before it woke: the greedier the heist, the harder the fight. Open: by how much, and in what form (breath damage, or a bonus to its plays).

## The treasure chests

- **Several chests on the floor** from tip-off (to tune: 3–4, maybe more in later waves). Not Champions: hitting them scores no bucket, like the old loot wagon.
- **A chest opens after taking a set amount of damage** (its HP), scoring a few points (to tune: about 3) and gold.
- Opening a chest is **loud** (a burst of noise).
- Each possession spent on a chest is one not spent on the guardians, so gold costs points.
- **The Mimic** (open): one chest is a guardian in disguise that bites back when hit. It may show a tell so a careful player can spot it.

## The guardians

Kobold minions fill the waves. The role Champions mirror the opposing players' box scores as in every encounter:

| Role (box score) | The Lair | Its job |
| --- | --- | --- |
| Minions (opposing points) | Kobolds | Bodies on the floor, guarding the chests (open: do chests need their guards cleared first?) |
| Steals leader | **Wyrmling** | **Shiny Thief:** grabs gold from an opened chest and runs for the hoard. Kill it before it gets there, or that gold is lost. A telegraphed threat, like the Sappers |
| Assists leader | **Scale Priest** | **The chant:** fills the sleep meter over two enemy turns; any damage interrupts it, like the Shaman's bolt |
| Second scorer | **Kobold Trapper** | **Traps:** sets one with a countdown on the floor; it springs on a hero when the count runs out unless a hit disarms it |
| Top scorer | **Kobold Firecaller** | Leads the horde's called plays |
| Leading rebounder | **Magma Drake** | The muscle. Molten Hide (hitting it burns) is a candidate |
| Best opposing performance | **The Dragon** | The boss (see below) |

Traps have a source the party can kill (the Trapper), not only a timer. Open: whether the lair also has fixed traps (fire vents, pressure plates).

## The dragon

- **Asleep on the floor from tip-off.** Area attacks pass it by, so waking it is always deliberate or the meter's doing.
- **Very hard to kill:** huge HP; Dragonscale halves fire damage, as in the old Lair.
- **The ambush:** a hit while it sleeps deals bonus damage and wakes it at once, the way into the Dragonslayer plan. The old Lair's lesson: a full round-one combo killed the dragon outright in 72% of lineups at 1.5×, so the ambush and its HP are a fine edge to tune (it settled at 1.28× there).
- **Slaying the dragon ends the encounter** (decided). It scores a huge takedown (to tune) and opens the whole hoard (the biggest gold haul in the game). Open: whether slaying it always wins, or the score still decides (a clear-style bonus per possession left, like destroying the horde, would make it nearly always win).

## Lessons carried over

- **Taking out the linchpin must not end the horde's offense** (the Crypt's Wail, the siege's berserk Troll). Here the dragon's death ends the game instead, so the rule applies to waking it: the awake dragon must keep scoring.
- **Every cancellation needs a visible reason.**
- **The bots need to see threats coming:** noise, the chant, the theft and traps all need one-step lookahead in `project()`, or the bots' margins will understate the encounter.
- **Don't fix difficulty with enemy HP**, except the boss (the Lich's accepted exception applies to the dragon).

## Simulator and bots

- Bot paths for the three plans (`heist`, `grab`, `slayer`), and gold as a reported number beside the margin.
- Targets as every encounter: the smart bot near +16 on Normal and +6 on Hard on the suggested book, 20–45% close games, every plan viable, and the sample week and the cold-Wizard off night.
- New report: gold won per plan, to check that gold costs points.

## Tuning knobs (new, placeholders)

The sleep meter's size and each noise source; sleeping breath by meter level; Fire Breath; the fury per gold; chest count, HP, points and gold; Wyrmling theft; the chant's charge and fill; trap countdown and damage; dragon HP, the ambush multiplier, its takedown points.

## Teaching material to update when it's built

The title screen's encounter blurb, the Guide, the term pop-ups (noise, the sleep meter, chests, the getaway, the ambush), the Encounter screen card, the Powers List doc.
