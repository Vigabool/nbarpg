# The Dragon's Lair: a heist

A design for bringing the legacy app's Dragon's Lair into the game (`prototypes/play-calling/`), rebuilt around one story the way the Goblin Siege (the siege) and the Crypt (the Lich's transformation) were. Agreed with the user on Dec 4, 2026, and **built the same day** on branch `claude/tender-turing-od928j`: see "As built" at the end, which wins where the design sections below differ.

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

## Decisions (Dec 4, after the design)

1. **Slaying the dragon always wins:** the game ends with a bonus of the destroy-the-horde bonus or enough to win, whichever is more.
2. **Kobold guards must be cleared first:** a chest is locked while its guards stand.
3. **The Mimic is in, with no tell** to start.
4. **Some fixed traps** (fire vents), as an experiment: adjust or remove them if they don't work.

## As built (Dec 4, first pass)

Numbers are `DEFAULT_TUNING` in `prototypes/play-calling/src/engine.ts`.

**The sleep meter.** 30 noise wakes the dragon (`sleepMax`). Noise: a chest opened 3, a kobold down 1, a guardian down 2, an area move 2 (Spacing, Chain Lightning, Volley, Meteor; they also pass a sleeping dragon by), the Priest's chant 4. Single-target plays are quiet. The meter doesn't drain.

**The clock.** Asleep: the **sleeping breath** scores `snoreBase` 1 a turn, +1 per `snoreStep` 8 noise, +1 on Hard (`hardSnore`). Sanctuary holds it back. Awake: **Fire Breath** hits every hero every enemy turn for `breathMult` 0.35 × the dragon's hit (Armor counts, Quick doesn't dodge), +1 per `furyPer` 20 gold held when it woke (the fury). It scores `breathPoints` 3, and 4 per hero down. The dragon doesn't lead the horde's plays.

**The ambush.** A hit on the sleeping dragon deals ×`ambushMult` 1.5, and it wakes after the play. Area moves skip it, so waking it is always deliberate or the meter's doing.

**Chests.** `chests` 4: two at tip-off, one in Q2, one in Q3, each `chestHp` 12. Each quarter's kobolds guard that quarter's chests, at most `chestGuards` 2 each; the rest are loose. A locked chest refuses hits; a finisher on one is a turnover. Opening one scores `chestPoints` 2 and `chestGold` 15, and makes noise. Chests make no bucket.

**The Mimic.** One chest (by seed) is a Mimic (`mimicHp` 24). The first recorded hit reveals it (never a preview, so neither the builder nor the bots can spot it): it bites the hitter for `mimicDamage` 8 (Quick can't dodge), then joins the horde's hitters, worth 4.

**Gold and the getaway.** `lair.loot` is the gold held. It's kept (`lair.kept`) only on a win; a slain dragon adds `hoardGold` 100. The final screen, the recap and the box score show it.

**The guardians** (kobolds are the minions, 1 per 40 opposing points, `koboldHp` 8):

| Role | The Lair | Rule |
| --- | --- | --- |
| Top scorer | Kobold Firecaller | Leads the horde's called plays (its Hex is "Scorch") |
| Rebounder | Magma Drake | Armor 1, a hitter |
| Assists | Scale Priest | The chant: begins on one enemy turn, finishes on the next (`chantCharge` 2) for 4 noise; any damage on the turn it would finish breaks it. Awake, the chant heals the dragon `chantHeal` 10 × tier |
| Second scorer | Kobold Trapper (Q2) | A snare every `snareEvery` 2 turns: it springs next turn on the hero who finished the last play for `snareDamage` 6, unless a hit disarms it (`snareHp` 5, +1). Quick can't dodge it |
| Steals | Wyrmling | Quick. **Shiny Thief:** snatches `stealGold` 15 and runs; it reaches the hoard on the next enemy turn unless any hit lands first (it then drops it) |
| Best performance | The Dragon | `dragonHp` 2.25 × the boss's HP, worth `dragonPoints` 20 |

**Fire vents** (`vents` 2, `ventHp` 10): erupt every `ventEvery` 3 turns (staggered) on the hero who finished the last play for `ventDamage` 6, scoring like a hit. Blocking one scores 1. **Dragonscale:** the dragon, the Drake and the Wyrmling take half from fire (Fireball, Meteor).

**Slaying the dragon** ends the game at once with a win. The final headline is "Dragonslayers".

**Bots.** Paths `heist`, `grab` and `slayer` (`lairValue` in the engine): noise costs the snore's rise for the turns left (half on `grab`), waking costs Fire Breath (not on `slayer`), breaking the chant saves its noise, gold counts (`BOT.heistGold` 0.3 a gold on the heist, 0.04 otherwise), guards down and chest damage count toward the chest, blocking a vent or downing the Trapper saves its future hits, and on `slayer` dragon damage is progress (30 for the whole bar).

**Plans and first numbers** (smart bot, 32 built rosters, 2025–26, Normal / Hard):

| Plan | Book | Margin | Notes |
| --- | --- | --- | --- |
| Suggested book, no path | Critical Taunt, Marked Man, Shut It Down, Twin Smite | +15.8 / +3.5 | 45% close, 1.0 chests, 14 gold kept |
| Clean heist (`dl-heist`) | the same | +15.6 / −0.6 | 1.8 chests, 22 gold kept |
| Smash and grab (`dl-grab`) | Critical Taunt, Kick Out, Spread the Floor, Twin Smite | +20.4 / +7.2 | 2.1 chests, 23 gold kept |
| Dragonslayer (`dl-slayer`) | Critical Taunt, Marked Man, Frost Bolt, Crack the Shell | −14.3 / −15.1 | Wins 22 of 32 on Normal; slays it in 69% (about P10), loses big otherwise |

**How it got there.** Dragon HP 2.5 and breath 0.5 made the slayer hopeless (0 of 32 wins, −55); 2 made it near-certain (91% slain); 2.25 with breath 0.35 is the middle. The bots opened few chests while each late chest had 4 guards, hence `chestGuards` 2. The Wyrmling stole everything when only a takedown got the gold back (a 28-HP Quick target in one possession), hence "any hit". Hard was only 5 below Normal before `hardSnore`.

**Second pass, after four Hard playtests (Dec 4).** The user won all four (70–48, 69–60, 64–59, and a slay 87–48). Waking the dragon made the horde *weaker*: the snore at a nearly full meter (+5 on Hard) outscored Fire Breath (+3), and the guardians fell by P5–P6, leaving no called play in the second half. Changes:

- **The awake dragon strikes first in the horde's called plays** (`dragonCalls` 2; 1 puts it after the other hitters, 0 is off). When it wakes mid-turn it takes over that turn's play ("The Dragon joins the horde's play").
- **Loose kobolds roam** (`koboldRoam` 1): each enemy turn one loose kobold moves to the chest with the fewest guards, if it has fewer than `chestGuards`, and an unlocked chest locks again (the user's call). Horde calls shows it a turn ahead.
- **Noise is explained:** a "Noise +N (sources)" line after each play (in the log and recap too), the builder's note by source, a Horde calls row, and the sleep meter opens "What wakes the Dragon" with the rules and this game's tally (`lair.noiseBy`).
- Fire Breath's line names each hero's Armor cut. Sanctuary has Lair wording (`lairAction`): it holds back the sleeping breath; awake, it's only Armor +3.

| Plan (second pass) | Margin | Notes |
| --- | --- | --- |
| Suggested book, no path | +13.8 / −0.8 | 52% close; woke in 58% (95% before) |
| Clean heist | +15.0 / −1.7 | 0.8 chests, 7.5 gold (2.1 and 22 without roaming) |
| Smash and grab | +16.7 / +0.4 | 2.1 chests |
| Dragonslayer | −7.1 / −21.6 | Wins 26 of 32 on Normal; slain 73% Normal, 66% Hard |

`hardSnore` 0 would put the suggested book at +10.6 on Hard.

**Open after the first pass:** whether the meter should drain on a quiet possession; a tell for the Mimic; whether the vents earn their place; what gold buys; the Powers List doc and Smart pick weights for the Lair's roles.
